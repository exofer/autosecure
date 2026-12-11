const { EmbedBuilder } = require("discord.js");

module.exports = {
  name: "commercial_bulk_modal",
  callback: async (client, interaction) => {
    try {
      await interaction.deferReply({ ephemeral: true });
      const raw = interaction.fields.getTextInputValue("bulk_payload").trim();
      let entries = [];

      if (raw.startsWith("[") || raw.startsWith("{")) {
        try {
          const parsed = JSON.parse(raw);
          entries = Array.isArray(parsed) ? parsed : [parsed];
        } catch {
          return interaction.editReply({ content: "Invalid JSON format." });
        }
      } else {
        entries = raw
          .split(/\r?\n/)
          .map(l => l.trim())
          .filter(Boolean)
          .map(line => {
            const [email, secret] = line.split(/[:|,]/).map(s => s.trim());
            return { email, secret };
          });
      }

      if (!entries.length) {
        return interaction.editReply({ content: "No valid entries found in your submission." });
      }

      let queued = 0;
      for (const item of entries.slice(0, 25)) {
        const label = String(item.username || item.ign || item.email || `bulk_${queued + 1}`).slice(0, 32);
        await client.queryParams(
          "INSERT INTO unclaimed (user_id, username, date, data) VALUES (?, ?, ?, ?)",
          [client.username, label, Date.now(), JSON.stringify({ commercial_bulk: true, payload: item, submitted_by: interaction.user.id })]
        ).catch(() => {});
        queued++;
      }

      await client.queryParams(
        `INSERT INTO bot_audit_logs (bot_user_id, botnumber, action, actor_id, details, created_at) VALUES (?, 1, ?, ?, ?, ?)`,
        [client.username, "commercial_bulk", interaction.user.id, `Queued ${queued} bulk entry(ies)`, Date.now()]
      ).catch(() => {});

      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xF06BCB)
            .setTitle("Bulk Verification Queued")
            .setDescription(`Successfully queued **${queued}** account(s) for processing.`)
        ]
      });
    } catch (err) {
      console.error("[commercial_bulk_modal] Error:", err);
      return interaction.editReply({ content: "Failed to parse bulk submission." }).catch(() => {});
    }
  }
};
