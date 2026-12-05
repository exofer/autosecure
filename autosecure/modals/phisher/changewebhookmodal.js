const { isvalidwebhook } = require("../../../autosecure/utils/process/helpers");
const editphishermsg = require("../../../autosecure/utils/responses/editphishermsg");
const { queryParams } = require("../../../db/database");

module.exports = {
  name: "changewebhookmodal",
  editphisher: true,
  callback: async (client, interaction) => {
    try {
      const [t, botnumber, ownerid] = interaction.customId.split("|");

             await interaction.deferUpdate();

            let webhook = interaction.components[0].components[0].value.trim();

      if (!webhook || webhook.length === 0) {
        await queryParams(
          `UPDATE autosecure SET webhook = NULL WHERE user_id = ? AND botnumber = ?`,
          [ownerid, botnumber]
        );
        const settingsResponse = await editphishermsg(botnumber, ownerid, interaction.user.id);
        settingsResponse.content = `<:sc_check:1578646668742754443> Removed your webhook!`;
        return interaction.editReply(settingsResponse);
      }

if (!(await isvalidwebhook(webhook))) {
  await interaction.editReply({
    content: `<:sc_cross:1578646679815585864> Invalid URL! Please enter a valid webhook URL.`,
    ephemeral: true
  });
  return;
}


      await queryParams(
        `UPDATE autosecure SET webhook = ? WHERE user_id = ? AND botnumber = ?`,
        [webhook, ownerid, botnumber]
      );

      const settingsResponse = await editphishermsg(botnumber, ownerid, interaction.user.id);
      settingsResponse.content = `<:sc_check:1578646668742754443> Set your webhook.`;
      return interaction.editReply(settingsResponse);

    } catch (error) {
      console.error("Error in changewebhookmodal:", error);
      return interaction.editReply({
        content: `<:sc_cross:1578646679815585864> An unexpected error occurred.`,
        ephemeral: true
      });
    }
  }
};

const isValidUrl = (urlString) => {
  try {
    new URL(urlString);
    return true;
  } catch {
    return false;
  }
};

const isValidWebhookUrl = (url) => {
  const regex = /^https:\/\/(canary\.|ptb\.)?discord(app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/;
  return regex.test(url);
};
