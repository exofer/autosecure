const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const recoverycodesecure = require('../../utils/secure/recoveryCodeSecure');
const generate = require('../../utils/generate');
const { queryParams } = require('../../../db/database');
const { domains } = require('../../../config.json');
const { checkCooldown, startCooldown, acquireLock, releaseLock } = require('../../../mainbot/utils/cooldownGuard');

const MAX_BULK = 7;
const BULK_COOLDOWN_MS = 15 * 1000;
const STAGGER_MS = 350;

module.exports = {
    name: "bulkrecsecure",
    userOnly: true,
    callback: async (client, interaction) => {
        let lockKey = null;
        try {
            const cooldownKey = `bulkrec:${interaction.user.id}`;
            const cd = checkCooldown(cooldownKey, BULK_COOLDOWN_MS);
            if (!cd.allowed) {
                return interaction.reply({
                    content: `<:sc_clock:1578646672106323992> Please wait **${cd.retryAfterSec}s** before starting another bulk recovery run.`,
                    ephemeral: true
                });
            }

            lockKey = `bulkrec_lock:${interaction.user.id}`;
            if (!acquireLock(lockKey)) {
                return interaction.reply({
                    content: '<:sc_clock:1578646672106323992> You already have a bulk recovery job running. Please wait for it to finish.',
                    ephemeral: true
                });
            }

            await interaction.deferReply({ ephemeral: true });

            // Settings lookup uses interaction.user.id (the Discord user), not client.username (the bot account)
            let settings = await queryParams(
                `SELECT * FROM secureconfig WHERE user_id=?`,
                [interaction.user.id]
            );

            if (settings.length === 0) {
                return interaction.editReply({ content: `Couldn't get your settings! Run /secure config first.` });
            }
            settings = settings[0];

            const accountsRaw = interaction.fields.getTextInputValue('accounts');
            const targetEmailsRaw = interaction.fields.getTextInputValue('target_emails') || '';

            const accountLines = accountsRaw.trim().split('\n').map(l => l.trim()).filter(Boolean);
            const targetEmailLines = targetEmailsRaw.trim() ? targetEmailsRaw.trim().split('\n').map(l => l.trim()).filter(Boolean) : [];

            if (accountLines.length === 0) {
                return interaction.editReply('Please provide at least one account to secure.');
            }
            if (accountLines.length > MAX_BULK) {
                return interaction.editReply(`Too many accounts! Please provide at most **${MAX_BULK}** accounts at a time.`);
            }

            await interaction.editReply({
                embeds: [{
                    title: `<:sc_clock:1578646672106323992> Bulk Securing ${accountLines.length} account(s)...`,
                    description: `Results will be sent to you via DM as each one completes.\nPlease keep your DMs open.`,
                    color: 0xF06BCB
                }]
            });

            // Process accounts with gentle stagger to avoid auth rate-limit bursts
            const securePromises = accountLines.map(async (line, i) => {
                if (i > 0) await new Promise(r => setTimeout(r, i * STAGGER_MS));
                const parts = line.split(':');
                if (parts.length < 2) {
                    return interaction.user.send({
                        embeds: [{
                            title: `<:sc_cross:1578646679815585864> Invalid Format`,
                            description: `**Line ${i + 1}:** \`${line}\`\nExpected format: \`email:recoverycode\``,
                            color: 0xff4444
                        }]
                    }).catch(() => {});
                }

                const [email, recoveryCode] = parts;

                // Determine target email/password
                let secEmail, password;
                if (i < targetEmailLines.length && targetEmailLines[i]) {
                    const targetParts = targetEmailLines[i].split(':');
                    if (targetParts.length >= 2) {
                        secEmail = targetParts[0].trim();
                        password = targetParts[1].trim();
                    } else {
                        secEmail = targetEmailLines[i].trim();
                        password = generate(16);
                    }
                } else {
                    secEmail = `${generate(16)}@${settings.domain || domains[0]}`;
                    password = generate(16);
                }

                try {
                    console.log(`[BULK] Securing ${email} → ${secEmail}`);
                    const result = await recoverycodesecure(email, recoveryCode, secEmail, password);

                    let dmContent;

                    if (result === null) {
                        dmContent = {
                            embeds: [{ title: `<:sc_cross:1578646679815585864> Account Not Found`, description: `Email: \`${email}\`\nReason: Account does not exist or is invalid.`, color: 0xff4444 }]
                        };
                    } else if (result === 'invalid') {
                        dmContent = {
                            embeds: [{ title: `<:sc_cross:1578646679815585864> Invalid Recovery Code`, description: `Email: \`${email}\`\nThe recovery code provided was incorrect.`, color: 0xff4444 }]
                        };
                    } else if (result === 'tfa') {
                        dmContent = {
                            embeds: [{ title: `<:sc_warn:1578646764091609148> 2FA Blocked`, description: `Email: \`${email}\`\n2FA is enabled on this account. Use a different secure method.`, color: 0xffaa00 }]
                        };
                    } else if (result === 'same') {
                        dmContent = {
                            embeds: [{ title: `<:sc_warn:1578646764091609148> Same Details`, description: `Email: \`${email}\`\nThe new security email/password is the same as the old one.`, color: 0xffaa00 }]
                        };
                    } else if (result === 'unknown') {
                        dmContent = {
                            embeds: [{ title: `<:sc_cross:1578646679815585864> Unknown Error`, description: `Email: \`${email}\`\nAn unknown error occurred during securing.`, color: 0xff4444 }]
                        };
                    } else {
                        // Success
                        let recsecId = generate(32);
                        await queryParams(
                            `INSERT INTO actions(id, action) VALUES(?, ?)`,
                            [recsecId, `copyrec|${result.email2}|${result.secEmail}|${result.password}|${result.recoveryCode}`]
                        );

                        dmContent = {
                            embeds: [{
                                title: `<:sc_check:1578646668742754443> Account Secured Successfully!`,
                                fields: [
                                    { name: 'Email', value: `\`\`\`\n${result.email2}\n\`\`\``, inline: true },
                                    { name: 'Security Email', value: `\`\`\`\n${result.secEmail}\n\`\`\``, inline: true },
                                    { name: 'Password', value: `\`\`\`\n${result.password}\n\`\`\``, inline: false },
                                    { name: 'Recovery Code', value: `\`\`\`\n${result.recoveryCode}\n\`\`\``, inline: false }
                                ],
                                color: 0x57f287
                            }],
                            components: [
                                new ActionRowBuilder().addComponents(
                                    new ButtonBuilder()
                                        .setCustomId(`copyrec|${recsecId}`)
                                        .setLabel('<:sc_edit:1578646690674507858> Copy Text')
                                        .setStyle(ButtonStyle.Secondary)
                                )
                            ]
                        };
                    }

                    await interaction.user.send(dmContent).catch(() => {});
                } catch (err) {
                    console.error(`[BULK] Error processing ${email}:`, err);
                    await interaction.user.send({
                        embeds: [{
                            title: `<:sc_cross:1578646679815585864> Error`,
                            description: `Email: \`${email}\`\nAn unexpected error occurred while securing this account.`,
                            color: 0xff4444
                        }]
                    }).catch(() => {});
                }
            });

            await Promise.all(securePromises);
            startCooldown(`bulkrec:${interaction.user.id}`, BULK_COOLDOWN_MS);

            await interaction.editReply({
                embeds: [{
                    title: `<:sc_check:1578646668742754443> Bulk Secure Complete`,
                    description: `Processed **${accountLines.length}** account(s). Check your DMs for individual results.`,
                    color: 0x57f287
                }]
            });

        } catch (error) {
            console.error('[BULK] Fatal error in bulkrecsecure:', error);
            try {
                if (interaction.deferred || interaction.replied) {
                    await interaction.editReply('An unexpected error occurred while processing. Please try again.');
                } else {
                    await interaction.reply({ content: 'An unexpected error occurred.', ephemeral: true });
                }
            } catch (_) {}
        } finally {
            if (lockKey) releaseLock(lockKey);
        }
    }
};
