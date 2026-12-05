const path = require("path");
const { AttachmentBuilder } = require("discord.js");

const SC_LOGO_PATH = path.join(__dirname, "assets/logos/secured_cat_logo.png");
const SC_LOGO_URL = "attachment://secured_cat_logo.png";

function getLogoAttachment() {
  return new AttachmentBuilder(SC_LOGO_PATH, { name: "secured_cat_logo.png" });
}

module.exports = {
  SC_LOGO_PATH,
  SC_LOGO_URL,
  getLogoAttachment,
  NOVA_LOGO_PATH: SC_LOGO_PATH,
  NOVA_LOGO_URL: SC_LOGO_URL,
  getNovaLogoAttachment: getLogoAttachment,
};
