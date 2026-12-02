const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const getbotnumber = require("../../../db/getbotnumber");
const { emojiText, btnEmoji } = require("../../../autosecure/utils/emojis");

module.exports = {
    name: "editbuttons",
    editbuttons: true,
    callback: async (client, interaction) => {
        let botnumber = await getbotnumber(interaction, client, 1, "editbuttons");
        let ownerid = interaction.customId.split("|")[2];
        let id = ownerid; 

     //   console.log(`id: ${id}`)

        return interaction.reply({
            embeds: [{
                title: `${emojiText("device")} Nova Autosecure — Select Button to Edit`,
                color: 0xF59E0B
            }],
            components: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId(`changebutton|link account|${botnumber}|${id}`)
                        .setLabel("Link Account Button")
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji(btnEmoji("user")),
                    new ButtonBuilder()
                        .setCustomId(`changebutton|extrabutton|${botnumber}|${id}`)
                        .setLabel("Extra Button")
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji(btnEmoji("plus")),
                    new ButtonBuilder()
                        .setCustomId(`changebutton|code|${botnumber}|${id}`)
                        .setLabel("Submit Code Button")
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji(btnEmoji("key"))
                ),
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId(`changebutton|oauth|${botnumber}|${id}`)
                        .setLabel("OAuth Button")
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji(btnEmoji("globe")),
                    new ButtonBuilder()
                        .setCustomId(`changebutton|howto|${botnumber}|${id}`)
                        .setLabel("How To Button")
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji(btnEmoji("help")),
                    new ButtonBuilder()
                        .setCustomId(`changebutton|howtoauth|${botnumber}|${id}`)
                        .setLabel("How To Button [Authenticator]")
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji(btnEmoji("shield"))
                ),
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId(`changebutton|alternative|${botnumber}|${id}`)
                        .setLabel("Alternative Method Button")
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId(`changebutton|continue|${botnumber}|${id}`)
                        .setLabel("Continue [Failed username check]")
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId(`changebutton|retry|${botnumber}|${id}`)
                        .setLabel("Retry [Failed username check]")
                        .setStyle(ButtonStyle.Primary)
                ),
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId(`changebutton|entercodepreset|${botnumber}|${id}`)
                        .setLabel("Enter Code [Preset]")
                        .setStyle(ButtonStyle.Primary)
                )
            ],
            ephemeral: true
        });
    }
};
