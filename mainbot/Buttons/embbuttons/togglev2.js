const { queryParams } = require('../../../db/database');
const defaultEmbeds = require('../../../autosecure/utils/responses/defaultEmbeds');
const verificationMessage = require('../../../autosecure/utils/responses/verificationMessage');

module.exports = {
  name: 'togglev2',
  callback: async (client, interaction) => {
    const [, type, botnumberRaw, userid] = interaction.customId.split('|');
    const botnumber = Number(botnumberRaw) || client.botnumber || 1;
    const ownerId = userid || client.username || interaction.user.id;

    const existing = await queryParams(
      'SELECT id, embed FROM embeds WHERE user_id = ? AND type = ? AND botnumber = ? LIMIT 1',
      [ownerId, type, botnumber]
    );

    let embedObj = defaultEmbeds(type, client);
    if (existing && existing.length > 0 && existing[0].embed) {
      try {
        embedObj = JSON.parse(existing[0].embed);
      } catch (_) {}
    }

    embedObj.componentsV2 = !Boolean(embedObj.componentsV2);
    if (embedObj.separator === undefined) embedObj.separator = true;
    const jsonStr = JSON.stringify(embedObj);

    if (existing && existing.length > 0) {
      await queryParams('UPDATE embeds SET embed = ? WHERE id = ?', [jsonStr, existing[0].id]);
    } else {
      await queryParams(
        'INSERT INTO embeds (user_id, type, embed, botnumber) VALUES (?, ?, ?, ?)',
        [ownerId, type, jsonStr, botnumber]
      );
    }

    const updatedMsg = await verificationMessage(client, ownerId, type, botnumber);
    return interaction.update(updatedMsg);
  }
};
