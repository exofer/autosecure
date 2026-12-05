const makePrimary = require("../secure/makePrimary")
const addAlias = require("../secure/addAlias")
const removeAlias = require("../secure/removeAlias")
const getAliases = require("../secure/getAliases")
const {
    updateStatus,
    updateExtraInformation,
    logDuration,
    getAcc,
    initializesecure,
    newgamertag,
    generateValidGamertag
} = require("../process/helpers");
const generate = require("../generate")

module.exports = async function aliasses(
    axios,
    canary2,
    uid,
    acc,
    aliases,
    primary,
    settings,
    apicanary,
    cookiedata,
    amsc
) {

    console.log(`Got into alias!`)

    if (!canary2 || !apicanary) {
        try {
            const refreshed = await getAliases(axios);
            if (!canary2 && refreshed?.[1]) canary2 = refreshed[1];
            if (Array.isArray(refreshed?.[0]) && (!aliases || aliases.length === 0)) aliases = refreshed[0];
            if (refreshed?.[2] && !primary) primary = refreshed[2];
            if (refreshed?.[3]) apicanary = refreshed[3];
        } catch (e) {
            console.log(`[ALIASSES] Failed to refresh canary:`, e.message);
        }
    }

    console.log(`Aliasses canary: ${apicanary}`)
    console.log(`Canary 2: ${canary2}`)

    const shouldChangePrimary = settings.changeprimary === true || Number(settings.changeprimary) === 1;

    if (shouldChangePrimary) {
        const leadingLetter = String.fromCharCode(97 + Math.floor(Math.random() * 26));
        let primaryAlias = `${leadingLetter}${generate(15)}`.toLowerCase();
        let isAdded = await addAlias(primaryAlias, canary2, cookiedata?.cookies?.amrp, amsc, axios);

        if (isAdded) {
            console.log(`[✔] Added alias ${primaryAlias}@outlook.com to the Account!`);
            // Refresh apiCanary from /names/manage right before MakePrimary to avoid stale-canary rejection
            try {
                const postAddInfo = await getAliases(axios);
                if (postAddInfo?.[3]) apicanary = postAddInfo[3];
                if (postAddInfo?.[1]) canary2 = postAddInfo[1];
            } catch {}
            let email = primaryAlias + "@outlook.com";
            let isPrimary = await makePrimary(cookiedata, email, apicanary, amsc, 0, axios);

            if (isPrimary) {
                acc.email = email;
                await updateStatus(uid, "email", acc.email);
                console.log(`[✔] Set ${primaryAlias}@outlook.com as a Primary Alias for the Account!`);

                await Promise.all((aliases || []).map(async (alias) => {
                    if (!alias || typeof alias !== 'string' || alias.toLowerCase() === email.toLowerCase()) return;
                    await removeAlias(axios, alias, canary2);
                }));
            } else {
                console.log(`[X] Failed to Set ${primaryAlias}@outlook.com as a Primary Alias for the Account!`);
                await Promise.all((aliases || []).map(async (alias) => {
                    if (!alias || typeof alias !== 'string' || (primary && alias.includes(primary))) return;
                    await removeAlias(axios, alias, canary2);
                }));
            }
        } else {
            console.log(`[X] Failed to add ${primaryAlias}@outlook.com as an Alias for the Account!`);
            acc.email = primary || acc.email;
            await updateStatus(uid, "email", acc.email);
            await Promise.all((aliases || []).map(async (alias) => {
                if (!alias || typeof alias !== 'string' || alias === primary) return;
                await removeAlias(axios, alias, canary2);
            }));
        }
    } else {
        console.log(`[*] Removing non-primary aliases as changeprimary is disabled`);
        await Promise.all((aliases || []).map(async (alias) => {
            if (!alias || typeof alias !== 'string' || alias === primary) return;
            await removeAlias(axios, alias, canary2);
        }));
        await updateStatus(uid, "email", acc.email);
    }

    return acc
}
