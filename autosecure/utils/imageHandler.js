const { makeCard } = require("./drawhit.js");
const fs = require("fs");
const path = require("path");
const { AttachmentBuilder } = require("discord.js");

function getHitImageChannelId() {
  try {
    const cfgPath = path.join(__dirname, "../../config.json");
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
      const id = cfg.hitImageChannel || cfg.hitsChannel || cfg.hitimagechannel;
      if (id && String(id).trim()) return String(id).trim();
    }
  } catch (_) {}
  return "1459536907955343392";
}

async function generateAndSendImage(acc, interaction) {
  try {
    // Skip if no Minecraft account
    if (!acc.newName || acc.newName === "No Minecraft!") {
      return;
    }

    const stats = {
      username: acc.newName,
      rank: acc.rank || acc.stats?.rank || "NONE",
      networth: acc.networth || "Unknown",
      bedwars: acc.bedwarsLevel || "0",
      networkLevel: acc.networkLevel || "1",
      sbLevel: acc.sbLevel || "0",
      duelKDR: acc.duelKDR || "0",
      duelWinstreak: acc.duelWinstreak || "0",
      plusColour: acc.plusColour || "None",
      gifted: acc.gifted || "0",
    };

    const outputPath = path.join(
      __dirname,
      "temp",
      `${acc.newName}_stats.png`
    );

    // Ensure temp directory exists
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    // Generate image
    const buffer = await makeCard(stats, outputPath);

    const attachment = new AttachmentBuilder(buffer, {
      name: `${acc.newName}_stats.png`,
    });

    // Fetch channel from config.json (hitImageChannel)
    const targetChannelId = getHitImageChannelId();
    const channel = await interaction.client.channels.fetch(targetChannelId);

    if (!channel) return;

    // SEND IMAGE ONLY (NO CONTENT)
    await channel.send({
      files: [attachment],
    });

    // Cleanup
    if (fs.existsSync(outputPath)) {
      fs.unlinkSync(outputPath);
    }

  } catch (error) {
    console.error("[IMAGE_HANDLER] Failed to send image:", error);
  }
}

async function getSkinAttachment(name, sensored = false) {
  if (sensored) return null;
  try {
    const attachment = new AttachmentBuilder(`https://minotar.net/armor/body/${name}/100.png`, { name: 'skin.png' });
    return attachment;
  } catch (error) {
    console.error("[IMAGE_HANDLER] Failed to get skin attachment:", error);
    return null;
  }
}

module.exports = { generateAndSendImage, getSkinAttachment };
