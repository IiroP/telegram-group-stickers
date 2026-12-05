import { Bot } from "grammy";
import { TOKEN } from "./utils/globals";
import {
  createPackController,
  createStickerController,
  packStatus,
  rotatePackController,
  textStickerController,
} from "./controller/bot";
import { isGroup, isPrivate } from "./utils/utils";
import { autoThread } from "@grammyjs/auto-thread";

const bot = new Bot(TOKEN);

// Better support for Topics
bot.use(autoThread());

bot.command("createPack", async (ctx) => {
  createPackController(ctx);
});

bot.command("packStatus", async (ctx) => {
  packStatus(ctx);
});

bot.command("rotatePack", async (ctx) => {
  rotatePackController(ctx);
});

bot.command("hello", (ctx) => {
  ctx.api.getUpdates({ offset: -1 });
  ctx.reply("Hello there!");
});

bot.command("start", (ctx) => {
  if (ctx.message && isPrivate(ctx.message)) {
    ctx.reply(
      "Bot activated! Use /createPack in any group you have admin rights to create a new sticker pack.",
    );
  }
});

bot.command("groupID", (ctx) => {
  if (ctx.message && isGroup(ctx.message)) {
    ctx.reply(`ID is ${ctx.chat.id}`);
  }
});

bot.on(":text").hears(/^#stiku/, (ctx) => {
  textStickerController(ctx);
});

// Listener for images
bot
  .on([":photo", ":animation", ":document", ":video"])
  .hears(/^#stiku/, (ctx) => {
    createStickerController(ctx);
  });

// Start the bot
bot.start();
console.info("Started the bot");
