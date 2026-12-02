const path = require("path");
const { AttachmentBuilder } = require("discord.js");

const NOVA_LOGO_PATH = path.join(__dirname, "assets/logos/nova_logo.png");
const NOVA_LOGO_URL = "attachment://nova_logo.png";

function getNovaLogoAttachment() {
  return new AttachmentBuilder(NOVA_LOGO_PATH, { name: "nova_logo.png" });
}

module.exports = {
  NOVA_LOGO_PATH,
  NOVA_LOGO_URL,
  getNovaLogoAttachment,
};
