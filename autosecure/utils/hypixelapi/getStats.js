const { queryParams } = require("../../../db/database")
const getData = require("./getData")
const refreshdelay = Number(process.env.HYPIXEL_CACHE_TTL_MS) || 43200000 /// 12h default
module.exports = async (ign, forceRefresh = false) => {
    try {
        // Check for existing stats
        let query = await queryParams(`SELECT * FROM stats WHERE name=?`, [ign], "all", "cache")
        if (query.length == 0) {
            let d = await getData(ign)
            if (!d) return null
            if (d.hasapi) {
                await queryParams(`INSERT INTO stats(name,stats,last_updated) VALUES(?,?,?)`, [ign, JSON.stringify(d), Date.now()], "all", "cache")
            }
            return d
        } else {
            let cachedStats = null
            try {
                cachedStats = JSON.parse(query[0].stats)
            } catch (e) {
                cachedStats = null
            }

            if (!forceRefresh && cachedStats && cachedStats.hasapi && Date.now() - refreshdelay < query[0].last_updated) {
                return cachedStats
            } else {
                let d = await getData(ign)
                if (d && d.hasapi) {
                    await queryParams(`UPDATE stats SET stats=?,last_updated=? WHERE name=?`, [JSON.stringify(d), Date.now(), ign], "all", "cache")
                    return d
                }
                // Preserve valid cached stats on rate-limit / expired API key / transient failure
                if (cachedStats) {
                    return cachedStats
                }
                return d || null
            }
        }
    } catch (e) {
        return null
    }
}