const defaultAxios = require("axios");
const getAliases = require("./getAliases");

module.exports = async (name, canary2, amrp, amsc, httpClient = null) => {
  try {
    const client = httpClient || defaultAxios;
    const headers = {
      "Content-Type": "application/x-www-form-urlencoded",
      "Referer": "https://account.live.com/AddAssocId",
      "Origin": "https://account.live.com",
    };
    if (!httpClient) {
      headers.Cookie = `AMRPSSecAuth=${amrp}; amsc=${amsc};`;
    }

    const res = await client.post(
      "https://account.live.com/AddAssocId",
      `canary=${encodeURIComponent(canary2)}&PostOption=NONE&SingleDomain=outlook.com&UpSell=&AddAssocIdOptions=LIVE&AssociatedIdLive=${encodeURIComponent(name)}`,
      {
        headers,
        maxRedirects: 0,
        validateStatus: (status) => status >= 200 && status < 400,
      }
    );

    const data = typeof res?.data === "string" ? res.data : JSON.stringify(res?.data || "");
    const location = res?.headers?.location || "";

    if (data.includes("We limit how frequently you can change your primary alias.") || data.includes('code="1213"')) {
      console.log("[ADDALIAS] Alias changes are rate-limited by Microsoft.");
      return false;
    }

    const match = data.match(/alias=.+?(;)/);
    if ((match && match[0]) || location.includes("Note_AssociatedIdAdded") || data.includes("Note_AssociatedIdAdded")) {
      console.log(`[ADDALIAS] Added ${name}@outlook.com!`);
      return true;
    }

    // Fallback: verify via /names/manage if session client is available
    if (httpClient) {
      try {
        const check = await getAliases(httpClient);
        const target = `${name}@outlook.com`.toLowerCase();
        if (Array.isArray(check?.[0]) && check[0].some((a) => String(a).toLowerCase() === target)) {
          console.log(`[ADDALIAS] Verified ${target} on /names/manage!`);
          return true;
        }
      } catch {}
    }

    console.log(`[ADDALIAS] Failed (status=${res?.status}, location=${location || "none"})`);
    return false;
  } catch (error) {
    console.error("Error during addAlias POST request:", error.message);
    return false;
  }
};
