const fs = require("fs");
const path = require("path");
const { queryParams } = require("./db");

function getConfiguredHypixelKey() {
  const envKey = process.env.HYPIXEL_API_KEY && process.env.HYPIXEL_API_KEY.trim();
  if (envKey) return envKey;

  try {
    const configPath = path.join(__dirname, "../config.json");
    if (fs.existsSync(configPath)) {
      const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
      const cfgKey = cfg && typeof cfg.hypixelApiKey === "string" ? cfg.hypixelApiKey.trim() : "";
      if (cfgKey) return cfgKey;
    }
  } catch (error) {
    console.error("Error reading hypixelApiKey from config.json:", error.message);
  }
  return null;
}

async function haslifetimekey() {
  try {
    if (getConfiguredHypixelKey()) {
      return true;
    }

    const lifetime = await queryParams("SELECT apikey, time FROM apikey WHERE id = ?", [2]);

    if (Array.isArray(lifetime) && lifetime.length > 0 && lifetime[0]?.apikey) {
      return true;
    } else {
      return false;
    }
  } catch (error) {
    console.error("Error checking lifetime API key:", error);
    return false;
  }
}

async function getHypixelApiKey() {
  const configuredKey = getConfiguredHypixelKey();
  if (configuredKey) {
    return configuredKey;
  }

  let key;
  const lifetime = await queryParams("SELECT apikey, time FROM apikey WHERE id = ?", [2]);
  if (Array.isArray(lifetime) && lifetime.length > 0 && lifetime[0]?.apikey) {
    key = lifetime[0].apikey;
  }

  if (!key) {
    const results = await queryParams("SELECT apikey, time FROM apikey WHERE id = ?", [1]);
    if (Array.isArray(results) && results.length > 0 && results[0]?.apikey) {
      key = results[0].apikey;
    }
  }

  if (!key) {
    return null;
  }
  return key;
}

module.exports = {
  getHypixelApiKey,
  haslifetimekey
};