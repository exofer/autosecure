const { syncBotEmojis } = require("../../utils/emojis");

module.exports = async (client) => {
  await syncBotEmojis(client);
};
