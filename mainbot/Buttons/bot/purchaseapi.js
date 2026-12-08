const { openCheckoutInterface } = require("../../utils/purchase/purchasethread");

module.exports = {
  name: "purchaseapi",
  callback: async (client, interaction) => {
    return await openCheckoutInterface(interaction, "api");
  }
};
