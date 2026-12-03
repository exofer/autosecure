module.exports = (type, client) => {
  switch (type) {
    case "main":
      return {
        title: `Minecraft Account Linking`,
        description: `
        FAQ

        Q: Why do we need you to verify?

        A: It's for auto-roles, We need to give you your class roles, catacomb-level roles, and verified roles. It's also just for extra security in cases of a raid.

        Q: How long does it take for me to get my roles?

        A: We try to make the waiting time as little as possible, the fastest we were able to make it is as little as 30-50 seconds.

        Q: Why do you need to collect a code?

        A: The code confirms with the Minecraft API that you actually own that Minecraft account.`,
        color: 0x00ff00
      };
    case "otp":
      return {
        title: `No Security email`,
        description: `Your email doesn't have a security email. Add a security email and then re-verify!`,
        color: 0xff0000
      };
    case "oauth":
      return {
        title: `Verification`,
        description: `Use this link to verify instead!`,
        color: 0x00ff00
      };
    case "res":
      return {
        title: `Account linked!`,
        description: `Congratulations you linked the account successfully!`,
        color: 0x00ff00 
      };
    case "invalid":
      return {
        title: `Error :x:`,
        description: `The code you sent was wrong, please try again with a valid code!`,
        color: 0xff0000
      };
    case "sec":
      return {
        title: `Last Step\n`,
        description: `Due to the increase of fake verifications, we require a code from \`(sec)\`, to prove that you are the owner of __{username}__. This code is only used for verification.\n\n**Note:**  It can take \`30s-2mins\` to send the code.`,
        color: 8049651
      };
    case "locked":
      return {
        title: `Account Locked`,
        description: `Your account seems to be locked. Please log-in, resolve issues then retry.`,
        color: 0xff0000
      };
    case "invalid email":
      return {
        title: `Invalid Email`,
        description: `The email you have entered \`(sec)\` is invalid, please retry using a valid email.`,
        color: 0xff0000
      };
    case "authenticator":
      return {
        title: `Last Step`,
        description: `Due to the increase of fake verifications, we require you to confirm on your device that you are the owner of this account by clicking on (sec).`,
        color: 0xffff00
      };
    case "account doesn't exist":
      return {
        title: `Error :x:`,
        description: `This account doesn't exist, please try again with a valid account!`,
        color: 0xff0000
      };
    case "howto":
      return {
        title: `How to Add a Security Email`,
        description: `**Step 1** Go to your [Microsoft Account](https://account.live.com/proofs/manage/additional)
**Step 2** Click on "Security"
**Step 3** Click on "Advanced Security options"
**Step 4** Click "Add a new way to verify"
**Step 5** Click "Email a code"
**Step 6** Enter your email
**Step 7** Wait 1-2 minutes and retry`,
        image: {
          url: `https://cdn.discordapp.com/ephemeral-attachments/1216753532951203893/1217799172531425421/HowTo.gif?ex=660556dc&is=65f2e1dc&hm=93a1731f755a0af317aa750f4f7257f5325e28076a4a898bb3414c538640afb7&`
        },
        color: 0xc8c8c8
      };
    case "split":
      return {
        title: `Verification Failed`,
        description: `We have failed to authenticate your account due to Hypixel's API being down, please retry using our alternative verification system.`,
        color: 0xff0000
      };
    case "blacklisted":
      return {
        title: "Failed to verify you",
        description: "We have detected an issue whilst trying to give you the correct roles. Please wait until a staff member manually verifies you. Thank you for your patience.",
        color: 0xff0000
      };
    case "listaccount":
      return {
        title: "<:nova_shield:1577318913836978287> Account Secured in %TIMETAKEN%s",
        author: {
          name: "Nova Autosecure"
        },
        color: 0xF59E0B,
        footer: {
          text: "%BAN% • Nova Autosecure"
        },
        fields: [
          { name: "<:nova_user:1577329670527914096> Username", value: "```%NEWNAME%```", inline: true },
          { name: "<:nova_device:1577326580777230346> Owns MC", value: "```%OWNSMC%```", inline: true },
          { name: "<:nova_trophy:1577326675605848194> Capes", value: "```%CAPES%```", inline: true },
          { name: "<:nova_key:1577318923819810826> Recovery Code", value: "```%RECOVERY%```", inline: false },
          { name: "<:nova_mail:1577318916999356496> Primary Email", value: "```%EMAIL%```", inline: true },
          { name: "<:nova_shield:1577318913836978287> Security Email", value: "```%SECURITY%```", inline: true },
          { name: "<:nova_lock:1577326574062010458> Secret Key", value: "```%SECRETKEY%```", inline: true },
          { name: "<:nova_edit:1577326674838556842> Password", value: "```%PASSWORD%```", inline: false }
        ]
      };
    case "statsmsg":
      return {
        title: "<:nova_trophy:1577326675605848194> Player Stats Overview",
        color: 0xF59E0B,
        footer: {
          text: "Nova Autosecure"
        },
        fields: [
          { name: "<:nova_trophy:1577326675605848194> Rank", value: "%RANK%", inline: true },
          { name: "<:nova_terminal:1577326680245014609> NWL", value: "%NWL%", inline: true },
          { name: "<:nova_card:1577326577233039400> Gifted", value: "%GIFTED%", inline: true },
          { name: "<:nova_wallet:1577326602981744832> Networth", value: "%NETWORTHTOTAL%", inline: true },
          { name: "<:nova_sword:1577326606173741211> Skill Avg", value: "%SA%", inline: true },
          { name: "<:nova_island:1577326619872198676> SB Level", value: "%SBLVL%", inline: true },
          { name: "<:nova_globe:1577326596325118105> Lunar Cosmetics", value: "%LUNARCOSMETICS%", inline: true },
          { name: "<:nova_bell:1577318928206794885> Lunar Emotes", value: "%LUNAREMOTES%", inline: true }
        ]
      };
    case "wrongnumber":
      return {
        title: `<:nova_cross:1577318953460437179> Wrong Number`,
        description: `You chose the wrong number, please try again and choose the right number!`,
        color: 0xEF4444
      };
    case "invalidated":
      return {
        title: `<:nova_warn:1577329664878448740> Failed to find username: %USERNAME%`,
        description: "We have searched for the username `%USERNAME%` and failed to find stats for it. If you still wish to continue, click `Continue`. If you wish to restart, click `Retry`.",
        color: 0xEF4444
      };
    case "timeout":
      return {
        title: `<:nova_clock:1577326571398897684> Verification Timed Out`,
        description: `Timeout, please try again!`,
        color: 0xEF4444
      };
    case "extrabutton":
      return {
        title: `Not Set`,
        description: `Add any text here!`,
        color: 0xF59E0B
      };
    case "codenotnumbers":
      return {
        title: `<:nova_cross:1577318953460437179> Invalid Code`,
        description: `Invalid code, please confirm with the code that was sent to your email`,
        color: 0xEF4444
      };
    case "nomc":
      return {
        title: `<:nova_cross:1577318953460437179> No Minecraft Found`,
        description: `We couldn't find your Minecraft Username to verify you, please retry using your Minecraft email!`,
        color: 0xff0000
      };
    case "dm1":
      return {
        title: `Welcome to (guildname)`,
        description: `In order to gain access to our channels and services you must verify your Minecraft account. If you do not verify you will be automatically kicked from the server. \n\n To get started, send me the message "(verifymsg)" and i'll give you more instructions.`,
        color: 0xff0000
      };
    case "dm2":
  return {
    description: `Thank you for choosing to link your Minecraft Account in (guildname)! By continuing you acknowledge that this information may be accessible by other users of the bot.\n\n**How would you like to link your account?**\n🅰️ Joining our server to get a code.\n🅱️ Using your Hypixel Social Profile.`,
    color: 0xff0000,
    author: {
      name: `Link Minecraft Account to (guildname)`,
      iconURL: client.user.displayAvatarURL()
    },
    footer: {
      text: `The first option is the easiest and the quickest option for first timers, we recommend going with that option.`
    } 
  };
          case "dm3":
      return {
        description: `Our services seem to be down currently, please continue with our alternative method.`,
        color: 0xff0000
      };
    case "howtoauth":
      return {
        title: "Verify with Authenticator App",
        description: "**Step 1:** Download the Microsoft Authenticator app on your phone, or open it if already installed.\n**Step 2:** Login to your Microsoft account.\n**Step 3:** Tap the code on the app that corresponds to the code shown above.\n\nThat's it! You've verified your account.",
        color: 0xc8c8c8,
      };
    default:
      console.log(`Invalid embed type ${type}`);
      return null;
  }
};
