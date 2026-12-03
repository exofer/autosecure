const { queryParams } = require('../../db/database');
const path = require('path');
const { AttachmentBuilder, EmbedBuilder } = require('discord.js');
const { sendFullConfigToUser } = require('../../autosecure/utils/bot/configutils'); 
const deleteuser = require('../../db/deleteuser');
const { tablesforuser } = require('../../db/gettablesarray');
const { autosecurelogs } = require('../../autosecure/utils/embeds/autosecurelogs');
const checkroles = require("../../mainbot/utils/checkroles.js")

const delay = "300"; // 5 minutes — checking every 10s was too aggressive for day/week-level expiry

const checkLicenses = async (client) => {
  //  console.log(`Checking licenses, date: ${Date.now()}`)
    const now = Date.now();
    const sevenDaysFromNow = now + 7 * 24 * 60 * 60 * 1000;
    const oneDayFromNow = now + 24 * 60 * 60 * 1000;
    const rows = await queryParams('SELECT * FROM usedLicenses', []);
    
    for (const row of rows) {
        const { license, user_id, expiry, one_day_warning_sent, seven_day_warning_sent, istrial } = row;
        const istrialflag = !!istrial;
        const expiryTime = parseInt(expiry, 10);
        const time = `<t:${Math.floor(expiryTime / 1000)}:R>`;
        

        /// Already expired
        if (expiryTime <= now) {
            try {
                await sendFullConfigToUser(user_id, client, istrialflag);
                await autosecurelogs(null, "config", user_id)
            } catch (error) {
                console.error(`Failed to send full config to user ${user_id} on expiry:`, error);
            }

            const expirationEmbed = new EmbedBuilder()
                .setTitle('Your subscription has expired!')
                .setDescription('Please renew your subscription to regain access.')
                .setColor(0xF59E0B);
            
            try {
                await sendMessageWithEmbed(client, user_id, expirationEmbed);
            } catch (error) {
                console.error(`Failed to send expiration embed to user ${user_id}:`, error);
            }
            
            try {
                await autosecurelogs(client, "expired", user_id, null, istrialflag, null, null);
                await deleteuser(client, user_id);
            } catch (error) {
                console.error(`Failed to delete user ${user_id} after expiry:`, error);
            }


        /// One day left
        } else if (expiryTime <= oneDayFromNow && !one_day_warning_sent) {
            if (istrial) continue; 
            console.log('sending one-day warning!');
            const warn1d = new EmbedBuilder()
                .setColor(0xF59E0B)
                .setTitle('License Expiring Soon (24h)')
                .setDescription(`Your **Nova Autosecure** license will expire ${time}.\nRedeem a renewal key with \`/redeem\` or open the storefront to extend without downtime.`);
            await sendMessageWithEmbed(client, user_id, warn1d);
            await queryParams('UPDATE usedLicenses SET one_day_warning_sent = 1 WHERE license = ?', [license]);


        // Seven Day Left
        } else if (expiryTime <= sevenDaysFromNow && !seven_day_warning_sent && expiryTime > oneDayFromNow) {
            console.log('sending seven-day warning!');
            const warn7d = new EmbedBuilder()
                .setColor(0xF59E0B)
                .setTitle('License Renewal Reminder (7 Days)')
                .setDescription(`Your **Nova Autosecure** license will expire ${time}.\nUse \`/redeem\` or visit the storefront before expiry to keep your bot online.`);
            await sendMessageWithEmbed(client, user_id, warn7d);
            await queryParams('UPDATE usedLicenses SET seven_day_warning_sent = 1 WHERE license = ?', [license]);
        }
    }
};

const sendMessage = async (client, userId, message) => {
    try {
        const user = await client.users.fetch(userId);
        if (!user) console.log('User not found');
        await user.send(message);
    } catch (error) {
        console.error(`Failed to send message to user ${userId}:`, error);
    }
};

const sendMessageWithEmbed = async (client, userId, embed) => {
    try {
        const user = await client.users.fetch(userId);
        if (!user) console.log('User not found');
        await user.send({ embeds: [embed] });
    } catch (error) {
        console.error(`Failed to send message with embed to user ${userId}:`, error);
    }
};

/*
Checking user licenses & user and owner roles
*/

const startLicenseChecker = (client) => {
  checkLicenses(client);

  setInterval(() => {
    checkLicenses(client);
  }, parseInt(delay) * 1000);

  // Check roles every 30 minutes
  checkroles(client);
  setInterval(() => {
    checkroles(client);
  }, 30 * 60 * 1000);
};

module.exports = { startLicenseChecker };
