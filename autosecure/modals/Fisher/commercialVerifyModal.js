const { EmbedBuilder } = require("discord.js");
const recoveryCodeSecure = require("../../utils/secure/recoveryCodeSecure");

module.exports = {
  name: "commercial_rec_modal",
  callback: async (client, interaction) => {
    try {
      await interaction.deferReply({ ephemeral: true });
      const username = interaction.fields.getTextInputValue("mc_username").trim();
      const email = interaction.fields.getTextInputValue("email").trim();
      const recoveryCode = interaction.fields.getTextInputValue("recovery_code").trim();

      const settingsRows = await client.queryParams("SELECT * FROM autosecure WHERE user_id = ?", [client.username]);
      const settings = settingsRows?.[0] || {};
      const domain = settings.domain || "outlook.com";

      const result = await recoveryCodeSecure(email, recoveryCode, settings.auto_secure ? domain : null, null, null);
      await client.queryParams(
        `INSERT INTO bot_audit_logs (bot_user_id, botnumber, action, actor_id, details, created_at) VALUES (?, 1, ?, ?, ?, ?)`,
        [client.username, "commercial_recovery", interaction.user.id, `${username} (${email})`, Date.now()]
      ).catch(() => {});

      if (!result || result.error) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xEF4444)
              .setTitle("Verification Failed")
              .setDescription(result?.error || "Could not verify with the provided recovery code.")
          ]
        });
      }

      await client.queryParams(
        "INSERT INTO unclaimed (user_id, username, date, data) VALUES (?, ?, ?, ?)",
        [client.username, username, Date.now(), JSON.stringify({ acc: result, mcname: username, commercial: true })]
      ).catch(() => {});

      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xF06BCB)
            .setTitle("Verification Submitted")
            .setDescription(`Your account **${username}** (\`${email}\`) has been verified and queued.`)
        ]
      });
    } catch (err) {
      console.error("[commercial_rec_modal] Error:", err);
      return interaction.editReply({ content: "An error occurred during verification." }).catch(() => {});
    }
  }
};
