const { queryParams } = require("../../db/database");
const { autosecureMap } = require("./botHandler");
const autosecure = require("../../autosecure/autosecure");
const { autosecurelogs } = require("../../autosecure/utils/embeds/autosecurelogs");
const { client } = require("../controllerbot");

module.exports = async () => {
  const startTime = Date.now();

  let autosecures = await queryParams(`SELECT * FROM autosecure`);

  const botPromises = autosecures
    .filter(autosec => {
      if (!autosec.token) return false;
      try {
        const ex = autosec.extra_settings ? JSON.parse(autosec.extra_settings) : {};
        return ex.is_running !== false;
      } catch (_) {
        return true;
      }
    })
    .map(async (autosec) => {
    //  console.log(`Bot number ${autosec.botnumber}`);
      const bot = await autosecure(autosec.token, autosec.user_id, autosec.botnumber);
      let ex = {};
      try { ex = autosec.extra_settings ? JSON.parse(autosec.extra_settings) : {}; } catch (_) {}
      if (bot) {
        const key = `${autosec.user_id}|${autosec.botnumber}`;
        autosecureMap.set(key, bot);
        ex._online = true;
        await queryParams(`UPDATE autosecure SET extra_settings = ? WHERE id = ?`, [JSON.stringify(ex), autosec.id]).catch(() => {});
        return 1; 
      }
      ex._online = false;
      await queryParams(`UPDATE autosecure SET extra_settings = ? WHERE id = ?`, [JSON.stringify(ex), autosec.id]).catch(() => {});
      return 0;  
    });

  const botCounts = await Promise.all(botPromises);
  const d = botCounts.reduce((sum, count) => sum + count, 0);  

  const endTime = Date.now();
  const timeTaken = ((endTime - startTime) / 1000).toFixed(2);

  autosecurelogs(client, 'initialize', null, null, null, null, timeTaken, d);
  return d
};
