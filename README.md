# Telegram Group Sticker pack bot

This bot can be used to create collaborative sticker packs for Telegram groups. The code is still WIP, so expect there to be bugs and uncaught errors.

## How to use?

_This part is subject to change_

1. Group admin/owner adds the bot into the group, and sends command `/createPack`
   - Before this, user who wishes to create pack has to authorize the bot by sending `/start` to the bot with direct message (not in a group).
   - This creates the initial Sticker pack with Hello World sticker
2. Send a photo, GIF, or WebM with a caption starting with `#stiku`, optionally followed by emoji (for example, `#stiku 😄`). You can also reply to the upload with `#stiku`. Send WebM as a file so Telegram keeps the format.
   - GIF and WebM uploads up to 20 MB are converted to Telegram video stickers. The bot uses the first 3 seconds and removes audio.
   - Reply to an existing sticker with `#stiku` to add it to the pack. Animated (.tgs) and video (.webm) stickers keep their original animation.

The user who initially ran the `/createPack` command owns the sticker pack and can also manually edit the contents

When the pack is full (120 stickers), a group admin can send `/rotatePack` to create a new pack that the group uses from then on. The admin who ran the command owns the new pack, so they must have authorized the bot first. `/packStatus` shows the fill level of the current pack.

## How to run the bot?

1. Clone this repository and install dependencies with `pnpm install`
2. Add `.env` file with following contents:

```
BOT_TOKEN=<insert your bot token here>
BOT_NAME=<insert your bot username here>
```

3. Build the app with `pnpm build`
4. Run the app with `pnpm start`

## Testing

For generating stickers from text messages there are manual tests you can run with `pnpm test:manual`. This outputs sticker images to scrips/out directory (gitignored).

### Docker

You can also use Docker to run the application, build with `docker compose build` and run with `docker compose up`

A prebuilt multi-arch (amd64 and arm64) image is published to GitHub Container Registry on every push to `main` once CI passes: `docker pull ghcr.io/IiroP/telegram-group-stickers:latest`

## Requirements

For GIF and WebM uploads, install FFmpeg with `ffmpeg` and `ffprobe` on your PATH and libvpx support enabled. The Docker image built from this repository includes these tools.

If your system is not directly supported by [node-canvas](https://github.com/Automattic/node-canvas), check what system packages you have to install before running this app.

## FAQ

- _Why are emojis not rendered? / Why are emojis rendered using wrong font?_
  - `node-canvas` uses system emoji font to render emojis. Use Docker if you need other emoji version.

## Contributing

Feel free to submit PR:s to this repo. All code should be formatted with `pnpm format`.
