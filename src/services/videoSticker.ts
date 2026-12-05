import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { promisify } from "node:util";
import type { Message } from "grammy/types";

const run = promisify(execFile);
const MAX_STICKER_BYTES = 256 * 1024;
export const MAX_ANIMATION_BYTES = 20 * 1024 * 1024;

export class VideoStickerError extends Error {}

export const getAnimationFile = (
  message: Pick<Message, "animation" | "document" | "video">,
) => {
  // Telegram may send GIFs as silent MP4 animations, with or without a filename.
  if (message.animation) {
    return message.animation;
  }

  const file = message.document ?? message.video;
  const extension = extname(file?.file_name ?? "").toLowerCase();
  if (
    extension === ".gif" ||
    extension === ".webm" ||
    file?.mime_type === "image/gif" ||
    file?.mime_type === "video/webm"
  ) {
    return file;
  }
};

const inputFormat = (input: Buffer) => {
  const header = input.toString("ascii", 0, 6);
  if (header === "GIF87a" || header === "GIF89a") {
    return "gif";
  }
  if (input.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) {
    return "matroska";
  }
  if (input.toString("ascii", 4, 8) === "ftyp") {
    return "mov";
  }
  throw new VideoStickerError(
    "Could not read the animation. Send a valid GIF or WebM.",
  );
};

export const encodeVideoSticker = async (input: Buffer): Promise<Buffer> => {
  const format = inputFormat(input);
  const directory = await mkdtemp(join(tmpdir(), "stiku-"));
  const source = join(directory, "input");
  const output = join(directory, "sticker.webm");
  const options = { timeout: 15_000, maxBuffer: 64 * 1024 };

  try {
    await writeFile(source, input);
    const inputArgs = ["-protocol_whitelist", "file", "-f", format];
    if (format === "matroska") {
      const { stdout } = await run(
        "ffprobe",
        [
          "-v",
          "error",
          ...inputArgs,
          "-select_streams",
          "v:0",
          "-show_entries",
          "stream=codec_name",
          "-of",
          "csv=p=0",
          source,
        ],
        options,
      );
      // FFmpeg's native VP8/VP9 decoders discard the WebM alpha channel.
      const codec = stdout.trim();
      if (codec === "vp8" || codec === "vp9") {
        inputArgs.push("-c:v", codec === "vp8" ? "libvpx" : "libvpx-vp9");
      }
    }

    // Keep the aspect ratio, with one side at 512 and both sides even.
    const scale =
      "scale=w='if(gte(iw,ih),512,max(2,2*round(256*iw/ih)))':" +
      "h='if(gte(iw,ih),max(2,2*round(256*ih/iw)),512)'";

    for (const { fps, crf } of [
      { fps: 30, crf: 34 },
      { fps: 30, crf: 48 },
      { fps: 15, crf: 60 },
    ]) {
      await run(
        "ffmpeg",
        [
          "-nostdin",
          "-v",
          "error",
          "-y",
          "-abort_on",
          "empty_output",
          ...inputArgs,
          "-threads",
          "2",
          "-i",
          source,
          "-map",
          "0:v:0",
          "-vf",
          `fps=${fps}:eof_action=pass,${scale},setsar=1`,
          "-t",
          "3",
          "-an",
          "-map_metadata",
          "-1",
          "-map_chapters",
          "-1",
          "-c:v",
          "libvpx-vp9",
          "-pix_fmt",
          "yuva420p",
          "-b:v",
          "0",
          "-crf",
          String(crf),
          "-deadline",
          "good",
          "-cpu-used",
          "5",
          "-threads",
          "2",
          output,
        ],
        options,
      );
      const { size } = await stat(output);
      if (size <= MAX_STICKER_BYTES) {
        return await readFile(output);
      }
    }
  } catch (error) {
    console.error("Could not encode video sticker", error);
    throw new VideoStickerError(
      "Could not convert that GIF or WebM to a video sticker.",
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }

  throw new VideoStickerError(
    "The converted sticker exceeds Telegram’s 256 KB limit.",
  );
};
