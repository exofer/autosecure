const { ButtonBuilder, ButtonStyle } = require("discord.js")
const { queryParams } = require("../../../db/database")
const defaultButtons = require("./defaultButtons")
const { remapBotEmojis } = require("../emojis")

module.exports = async (client, type, obj) => {
  //  console.log(`Getting called!`)
    let id = client.username
    let button = await client.queryParams(`SELECT * FROM buttons WHERE user_id=? AND type=?`, [id, type])
    if (button.length == 0) {
        const def = defaultButtons(type, obj)
        if (def?.data) def.data = remapBotEmojis(def.data, client)
        return def
    } else {
        let data = JSON.parse(button[0].button)
        if (type == "oauth") {
            data.url = obj.url
        }
        button = new ButtonBuilder()
        button.data = remapBotEmojis(data, client)
        return button
    }
}