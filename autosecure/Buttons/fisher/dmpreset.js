const dmButton = require('./dm');

module.exports = {
  name: 'dmpreset',
  usedmbuttons: true,
  callback: async (client, interaction) => {
    return dmButton.callback(client, interaction);
  }
};
