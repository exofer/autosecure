const axios = require("axios");
const crypto = require("crypto");
const bip39 = require("bip39");
const litecore = require("litecore-lib");
const {
  ContainerBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require("discord.js");
const { queryParams } = require("../../../db/database");
const generate = require("../generate");
const { footer1 } = require("../../../config.json");
const { emojiText } = require("../../../autosecure/utils/emojis");

const invoicesMap = new Map();
const priceCache = new Map(); // coin -> { usd, fetchedAt }

const INVOICE_STATUS = {
  PENDING: "PENDING",
  CONFIRMING: "CONFIRMING",
  DELIVERING: "DELIVERING",
  PAID: "PAID",
  CLOSED: "CLOSED"
};

const STATUS_LABELS = {
  [INVOICE_STATUS.PENDING]: "Awaiting Payment",
  [INVOICE_STATUS.CONFIRMING]: "Awaiting Confirmations",
  [INVOICE_STATUS.DELIVERING]: "Delivering",
  [INVOICE_STATUS.PAID]: "Completed",
  [INVOICE_STATUS.CLOSED]: "Closed"
};

const CRYPTOS = {
  LTC: {
    code: "LTC",
    name: "Litecoin",
    emoji: "<:ltc:1579881911096967198>",
    address: "LadGwSniZ8NnRjCNrZweuGQ1RYzDoKyvW1",
    coingeckoId: "litecoin",
    ccSym: "LTC",
    decimals: 8,
    minConfirmations: 1
  },
  SOL: {
    code: "SOL",
    name: "Solana",
    emoji: "<:sol:1579881424637403290>",
    address: "5osc8pEPQvcWndYgQ35o6JYx76XsEvdopA9fGHAi54dr",
    coingeckoId: "solana",
    ccSym: "SOL",
    decimals: 6,
    minConfirmations: 1
  },
  ETH: {
    code: "ETH",
    name: "Ethereum",
    emoji: "<:eth:1579881812933742674>",
    address: "0x519cc15ABe426E156Cb33C258e4C2FA23245e291",
    coingeckoId: "ethereum",
    ccSym: "ETH",
    decimals: 6,
    minConfirmations: 1
  },
  BTC: {
    code: "BTC",
    name: "Bitcoin",
    emoji: "<:btc:1579881946790756553>",
    address: "bc1qmlsv72swtg0g8snhes78t7udfmlpm3h2erwegp",
    coingeckoId: "bitcoin",
    ccSym: "BTC",
    decimals: 8,
    minConfirmations: 1
  },
  GRAM: {
    code: "GRAM",
    name: "Gram (TON)",
    emoji: "<:gram:1579881978612818071>",
    address: "UQD_zjcqWpAvFSpIQNqZQ85v_xq4hgSVBMM6f6KDIieDSrpM",
    coingeckoId: "the-open-network",
    ccSym: "TON",
    decimals: 4,
    minConfirmations: 1
  },
  BNB: {
    code: "BNB",
    name: "BNB (BSC)",
    emoji: "<:bnb:1579881733988417577>",
    address: "0x519cc15ABe426E156Cb33C258e4C2FA23245e291",
    coingeckoId: "binancecoin",
    ccSym: "BNB",
    decimals: 6,
    minConfirmations: 1
  }
};

const PRODUCTS = {
  license: {
    id: "license",
    orderLabel: "LICENSE",
    title: "Purchase License",
    unitPriceUsd: 10,
    dropdownPlaceholder: "How many months do you want to buy",
    options: [
      { value: "1M", label: "1 Month — $10", months: 1, days: 30, usd: 10 },
      { value: "2M", label: "2 Months — $20", months: 2, days: 60, usd: 20 },
      { value: "3M", label: "3 Months — $30", months: 3, days: 90, usd: 30 },
      { value: "6M", label: "6 Months — $60", months: 6, days: 180, usd: 60 },
      { value: "1Y", label: "1 Year — $120", months: 12, days: 365, usd: 120 }
    ]
  },
  slot: {
    id: "slot",
    orderLabel: "BOT SLOTS",
    title: "Bot Slots",
    unitPriceUsd: 5,
    dropdownPlaceholder: "How many Bot slots do you want to buy",
    options: [
      { value: "1", label: "1 Bot Slot — $5/mo", quantity: 1, usd: 5 },
      { value: "2", label: "2 Bot Slots — $10/mo", quantity: 2, usd: 10 },
      { value: "3", label: "3 Bot Slots — $15/mo", quantity: 3, usd: 15 },
      { value: "5", label: "5 Bot Slots — $25/mo", quantity: 5, usd: 25 },
      { value: "10", label: "10 Bot Slots — $50/mo", quantity: 10, usd: 50 }
    ]
  },
  api: {
    id: "api",
    orderLabel: "API ACCESS",
    title: "API access",
    unitPriceUsd: 12,
    dropdownPlaceholder: "How many months do you want to buy",
    options: [
      { value: "1M", label: "1 Month — $12", months: 1, days: 30, usd: 12 },
      { value: "2M", label: "2 Months — $24", months: 2, days: 60, usd: 24 },
      { value: "3M", label: "3 Months — $36", months: 3, days: 90, usd: 36 },
      { value: "6M", label: "6 Months — $72", months: 6, days: 180, usd: 72 },
      { value: "1Y", label: "1 Year — $144", months: 12, days: 365, usd: 144 }
    ]
  }
};

async function fetchCryptoPrice(coinCode) {
  const coin = CRYPTOS[String(coinCode || "").toUpperCase()];
  if (!coin) return 0;

  const cached = priceCache.get(coin.code);
  if (cached && Date.now() - cached.fetchedAt < 60_000) {
    return cached.usd;
  }

  try {
    const res = await axios.get(
      `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(coin.coingeckoId)}&vs_currencies=usd`,
      { timeout: 8000 }
    );
    const usd = Number(res.data?.[coin.coingeckoId]?.usd || 0);
    if (usd > 0) {
      priceCache.set(coin.code, { usd, fetchedAt: Date.now() });
      return usd;
    }
  } catch (_) {}

  try {
    const res = await axios.get(
      `https://min-api.cryptocompare.com/data/price?fsym=${encodeURIComponent(coin.ccSym)}&tsyms=USD`,
      { timeout: 8000 }
    );
    const usd = Number(res.data?.USD || 0);
    if (usd > 0) {
      priceCache.set(coin.code, { usd, fetchedAt: Date.now() });
      return usd;
    }
  } catch (err) {
    console.error(`[PURCHASE] Failed to fetch ${coin.code} price:`, err.message);
  }
  return cached?.usd || 0;
}

async function fetchLtcPrice() {
  return fetchCryptoPrice("LTC");
}

function getAddressFromMnemonic(mnemonic) {
  try {
    if (!bip39.validateMnemonic(mnemonic)) throw new Error("Invalid mnemonic");
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const root = litecore.HDPrivateKey.fromSeed(seed);
    const child = root.derive("m/0'/0/0");
    return { success: true, address: child.privateKey.toAddress().toString() };
  } catch (err) {
    console.error("Error generating address:", err);
    return { success: false };
  }
}

function formatCoinAmount(amount, decimals = 8) {
  return Number(amount || 0).toFixed(decimals).replace(/\.?0+$/, (m) => (m.includes(".") ? "" : m));
}

function getPaymentQrUrl(invoice, coin, amountStr) {
  let uri = invoice.address;
  if (coin.code === "LTC") uri = `litecoin:${invoice.address}?amount=${amountStr}`;
  else if (coin.code === "BTC") uri = `bitcoin:${invoice.address}?amount=${amountStr}`;
  else if (coin.code === "SOL") uri = `solana:${invoice.address}?amount=${amountStr}`;
  else if (coin.code === "GRAM") {
    const nano = Math.round(Number(invoice.price || 0) * 1e9);
    uri = `ton://transfer/${invoice.address}?amount=${nano}`;
  }
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(uri)}`;
}

function buildInvoiceMessagePayload(invoice, client = null) {
  const coin = CRYPTOS[invoice.coin] || CRYPTOS.LTC;
  const prod = PRODUCTS[invoice.product_type] || PRODUCTS.license;
  const statusText = STATUS_LABELS[invoice.status] || "Awaiting Payment";
  const amountStr = Number(invoice.price || 0).toFixed(coin.decimals);
  const usdStr = `$${Number(invoice.usdPrice || 0).toFixed(2)}`;
  const isFinal = invoice.status === INVOICE_STATUS.PAID || invoice.status === INVOICE_STATUS.CLOSED;
  const qrUrl = getPaymentQrUrl(invoice, coin, amountStr);

  const infoSection = new SectionBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `Please send **${amountStr} ${coin.code}** (${usdStr}) to the address below`,
          "",
          `**${coin.code} Address**`,
          `\`${invoice.address}\``,
          "",
          `**Status:** ${statusText}`,
          invoice.txHash ? `-# TX: \`${invoice.txHash}\`` : `-# Invoice \`${invoice.invoiceId}\` • Expires <t:${Math.floor((invoice.availableUntil || Date.now()) / 1000)}:R>`
        ].join("\n")
      )
    )
    .setThumbnailAccessory(
      new ThumbnailBuilder()
        .setURL(qrUrl)
        .setDescription(`${coin.code} Payment QR Code`)
    );

  const container = new ContainerBuilder()
    .setAccentColor(invoice.status === INVOICE_STATUS.PAID ? 0x34d399 : invoice.status === INVOICE_STATUS.CLOSED ? 0xef4444 : 0xF06BCB)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# ${coin.emoji} ${prod.orderLabel} INVOICE`)
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addSectionComponents(infoSection)
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`inv_copy_addr|${invoice.invoiceId}`)
      .setLabel("Copy Address")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(isFinal),
    new ButtonBuilder()
      .setCustomId(`inv_copy_amt|${invoice.invoiceId}`)
      .setLabel("Copy Amount")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(isFinal),
    new ButtonBuilder()
      .setCustomId(`inv_close|${invoice.invoiceId}`)
      .setLabel("Close Invoice")
      .setStyle(ButtonStyle.Danger)
      .setDisabled(isFinal),
    new ButtonBuilder()
      .setCustomId(`inv_refresh|${invoice.invoiceId}`)
      .setLabel("Refresh")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(isFinal)
  );

  container.addActionRowComponents(row);

  return {
    flags: MessageFlags.IsComponentsV2,
    components: [container]
  };
}

class Invoice {
  constructor(user_id, thread_id, invoiceId) {
    this.user_id = user_id;
    this.thread_id = thread_id;
    this.messageId = null;
    this.invoiceId = invoiceId;
    this.coin = "LTC";
    this.price = 0;       // crypto amount
    this.usdPrice = 0;    // USD total
    this.address = "";
    this.mnemonic = "";
    this.availableUntil = 0;
    this.createdAt = Date.now();
    this.status = INVOICE_STATUS.PENDING;
    this.product_type = "license";
    this.optionValue = "1M";
    this.durationDays = 30;
    this.quantity = 1;
    this.paidAmount = 0;
    this.txHash = null;
    this.confirmations = 0;
    this.deliveryStatus = "PENDING";
    this._delivering = false;
  }

  async saveToDb() {
    try {
      await ensureInvoicesTable();
      await queryParams(
        `INSERT OR REPLACE INTO invoices (
          invoice_id, user_id, thread_id, message_id, coin, price, usd_price, address,
          status, product_type, option_value, duration_days, quantity, paid_amount,
          tx_hash, confirmations, delivery_status, created_at, available_until
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          this.invoiceId, this.user_id, this.thread_id, this.messageId, this.coin,
          this.price, this.usdPrice, this.address, this.status, this.product_type,
          this.optionValue, this.durationDays, this.quantity, this.paidAmount,
          this.txHash, this.confirmations, this.deliveryStatus, this.createdAt, this.availableUntil
        ]
      );
    } catch (err) {
      console.error(`[PURCHASE] Failed saving invoice ${this.invoiceId}:`, err.message);
    }
  }

  async updateInvoiceMessage(client) {
    await this.saveToDb();
    if (!client || !this.thread_id || !this.messageId) return;
    try {
      const ch = await client.channels.fetch(this.thread_id).catch(() => null);
      if (!ch) return;
      const msg = await ch.messages.fetch(this.messageId).catch(() => null);
      if (!msg) return;
      await msg.edit(buildInvoiceMessagePayload(this, client));
    } catch (err) {
      console.error(`[PURCHASE] Failed updating invoice ${this.invoiceId} message:`, err.message);
    }
  }

  async checkForTransactions() {
    if (this.status === INVOICE_STATUS.CLOSED || this.status === INVOICE_STATUS.PAID) {
      return this.status === INVOICE_STATUS.PAID;
    }

    const coin = CRYPTOS[this.coin] || CRYPTOS.LTC;
    const minAccepted = this.price * 0.995; // allow 0.5% rounding tolerance
    const createdSec = Math.floor(this.createdAt / 1000) - 60;

    try {
      if (coin.code === "LTC") {
        // Primary: LitecoinSpace, Fallback: BlockCypher
        try {
          const res = await axios.get(`https://litecoinspace.org/api/address/${this.address}/txs`, { timeout: 8000 });
          const txs = Array.isArray(res.data) ? res.data : [];
          for (const tx of txs) {
            const txTime = tx.status?.block_time || Math.floor(Date.now() / 1000);
            if (tx.status?.confirmed && txTime < createdSec) continue;
            const receivedSat = (tx.vout || [])
              .filter((v) => v.scriptpubkey_address === this.address)
              .reduce((sum, v) => sum + Number(v.value || 0), 0);
            const receivedLtc = receivedSat / 1e8;
            if (receivedLtc >= minAccepted) {
              this.paidAmount = receivedLtc;
              this.txHash = tx.txid;
              if (tx.status?.confirmed) {
                this.confirmations = 1;
                this.status = INVOICE_STATUS.DELIVERING;
                return true;
              } else {
                this.confirmations = 0;
                this.status = INVOICE_STATUS.CONFIRMING;
                return false;
              }
            }
          }
        } catch (_) {
          const res = await axios.get(`https://api.blockcypher.com/v1/ltc/main/addrs/${this.address}`, { timeout: 8000 });
          const txrefs = [...(res.data.txrefs || []), ...(res.data.unconfirmed_txrefs || [])];
          for (const tx of txrefs) {
            if (tx.tx_output_n >= 0) {
              const txMs = tx.confirmed ? new Date(tx.confirmed).getTime() : (tx.received ? new Date(tx.received).getTime() : Date.now());
              const receivedLtc = Number(tx.value || 0) / 1e8;
              if (txMs >= this.createdAt - 60000 && receivedLtc >= minAccepted) {
                this.paidAmount = receivedLtc;
                this.txHash = tx.tx_hash;
                if ((tx.confirmations || 0) >= coin.minConfirmations) {
                  this.confirmations = tx.confirmations || 1;
                  this.status = INVOICE_STATUS.DELIVERING;
                  return true;
                } else {
                  this.confirmations = 0;
                  this.status = INVOICE_STATUS.CONFIRMING;
                  return false;
                }
              }
            }
          }
        }
      } else if (coin.code === "BTC") {
        const res = await axios.get(`https://mempool.space/api/address/${this.address}/txs`, { timeout: 8000 });
        const txs = Array.isArray(res.data) ? res.data : [];
        for (const tx of txs) {
          const txTime = tx.status?.block_time || Math.floor(Date.now() / 1000);
          if (tx.status?.confirmed && txTime < createdSec) continue;
          const receivedSat = (tx.vout || [])
            .filter((v) => v.scriptpubkey_address === this.address)
            .reduce((sum, v) => sum + Number(v.value || 0), 0);
          const receivedBtc = receivedSat / 1e8;
          if (receivedBtc >= minAccepted) {
            this.paidAmount = receivedBtc;
            this.txHash = tx.txid;
            if (tx.status?.confirmed) {
              this.confirmations = 1;
              this.status = INVOICE_STATUS.DELIVERING;
              return true;
            } else {
              this.confirmations = 0;
              this.status = INVOICE_STATUS.CONFIRMING;
              return false;
            }
          }
        }
      } else if (coin.code === "SOL") {
        const sigRes = await axios.post(
          "https://api.mainnet-beta.solana.com",
          { jsonrpc: "2.0", id: 1, method: "getSignaturesForAddress", params: [this.address, { limit: 10 }] },
          { timeout: 8000 }
        );
        const sigs = sigRes.data?.result || [];
        for (const s of sigs) {
          if (s.err) continue;
          if (s.blockTime && s.blockTime < createdSec) continue;
          const txRes = await axios.post(
            "https://api.mainnet-beta.solana.com",
            { jsonrpc: "2.0", id: 2, method: "getTransaction", params: [s.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0 }] },
            { timeout: 8000 }
          );
          const txData = txRes.data?.result;
          if (!txData?.meta) continue;
          const keys = txData.transaction?.message?.accountKeys?.map((k) => (typeof k === "string" ? k : k.pubkey)) || [];
          const idx = keys.indexOf(this.address);
          if (idx >= 0) {
            const deltaSol = ((txData.meta.postBalances[idx] || 0) - (txData.meta.preBalances[idx] || 0)) / 1e9;
            if (deltaSol >= minAccepted) {
              this.paidAmount = deltaSol;
              this.txHash = s.signature;
              if (s.confirmationStatus === "finalized" || s.confirmationStatus === "confirmed") {
                this.confirmations = 1;
                this.status = INVOICE_STATUS.DELIVERING;
                return true;
              } else {
                this.confirmations = 0;
                this.status = INVOICE_STATUS.CONFIRMING;
                return false;
              }
            }
          }
        }
      } else if (coin.code === "ETH" || coin.code === "BNB") {
        const apiBase = coin.code === "ETH"
          ? "https://eth.blockscout.com/api/v2"
          : "https://bsc.blockscout.com/api/v2";
        const res = await axios.get(`${apiBase}/addresses/${this.address}/transactions`, { timeout: 8000 });
        const items = res.data?.items || [];
        for (const tx of items) {
          if (tx.to?.hash?.toLowerCase() !== this.address.toLowerCase()) continue;
          const txMs = tx.timestamp ? new Date(tx.timestamp).getTime() : Date.now();
          if (txMs < this.createdAt - 60000) continue;
          const valCoin = Number(tx.value || 0) / 1e18;
          if (valCoin >= minAccepted) {
            this.paidAmount = valCoin;
            this.txHash = tx.hash;
            if (tx.status === "ok" || (tx.confirmations || 0) >= 1) {
              this.confirmations = tx.confirmations || 1;
              this.status = INVOICE_STATUS.DELIVERING;
              return true;
            } else {
              this.confirmations = 0;
              this.status = INVOICE_STATUS.CONFIRMING;
              return false;
            }
          }
        }
      } else if (coin.code === "GRAM") {
        const res = await axios.get(
          `https://toncenter.com/api/v2/getTransactions?address=${encodeURIComponent(this.address)}&limit=10`,
          { timeout: 8000 }
        );
        const txs = res.data?.result || [];
        for (const tx of txs) {
          if ((tx.utime || 0) < createdSec) continue;
          const valTon = Number(tx.in_msg?.value || 0) / 1e9;
          if (valTon >= minAccepted) {
            this.paidAmount = valTon;
            this.txHash = tx.transaction_id?.hash || "ton-confirmed";
            this.confirmations = 1;
            this.status = INVOICE_STATUS.DELIVERING;
            return true;
          }
        }
      }
    } catch (err) {
      console.error(`[PURCHASE] Network check failed for ${coin.code} (${this.invoiceId}):`, err.message);
    }

    return false;
  }

  async deliverProduct(client) {
    if (this.deliveryStatus === "DELIVERED" || this._delivering || this.status === INVOICE_STATUS.CLOSED) return;
    this._delivering = true;

    try {
      this.status = INVOICE_STATUS.DELIVERING;
      await this.updateInvoiceMessage(client);

      const deliveredItems = [];
      let label = "License";

      if (this.product_type === "slot") {
        label = `${this.quantity} Extra Bot Slot${this.quantity > 1 ? "s" : ""}`;
        for (let i = 0; i < (this.quantity || 1); i++) {
          const key = `extraslot-${generate(16)}`;
          await queryParams("INSERT INTO unusedslots(unusedslots) VALUES(?)", [key]);
          deliveredItems.push(key);
        }
      } else if (this.product_type === "api") {
        label = `API Access (${this.optionValue})`;
        const rawHex = crypto.randomBytes(24).toString("hex");
        const fullKey = `sc_live_${rawHex}`;
        const prefix = fullKey.slice(0, 14);
        const hash = crypto.createHash("sha256").update(fullKey).digest("hex");
        const today = new Date().toISOString().slice(0, 10);
        const month = today.slice(0, 7);
        const now = Date.now();
        try {
          await queryParams(
            `INSERT INTO api_keys (
              key_hash, key_prefix, name, user_id, web_user_id, tier,
              rate_limit_per_min, daily_quota, monthly_quota,
              requests_today, requests_month, last_reset_day, last_reset_month, is_active, created_at
            ) VALUES (?, ?, ?, ?, ?, 'pro', 120, 5000, 100000, 0, 0, ?, ?, 1, ?)`,
            [hash, prefix, `API Access (${this.optionValue})`, this.user_id, null, today, month, now]
          );
          deliveredItems.push(fullKey);
        } catch (apiErr) {
          // Fallback license key if api_keys table is not initialized yet
          const fallbackKey = `${footer1 || "secured"}-API-${generate(16)}`;
          await queryParams("INSERT INTO licenses(license, duration) VALUES(?, ?)", [fallbackKey, this.durationDays || 30]);
          deliveredItems.push(fallbackKey);
        }
      } else {
        label = `License (${this.optionValue})`;
        const key = `${footer1 || "secured"}-${generate(16)}`;
        await queryParams("INSERT INTO licenses(license, duration) VALUES(?, ?)", [key, this.durationDays || 30]);
        deliveredItems.push(key);
      }

      this.status = INVOICE_STATUS.PAID;
      this.deliveryStatus = "DELIVERED";
      await this.updateInvoiceMessage(client);

      const keysText = deliveredItems.map((k) => `\`\`\`${k}\`\`\``).join("\n");
      const footerHint = this.product_type === "api"
        ? "Use this API key in your Authorization: Bearer header."
        : "Use /redeem to activate your key!";

      const deliveryContainer = new ContainerBuilder()
        .setAccentColor(0x34d399)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# ${emojiText("check", client)} Payment Confirmed`)
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        )
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `Thank you for purchasing **${label}**!`,
              "",
              "**Delivered Key(s):**",
              keysText,
              `-# ${footerHint}`
            ].join("\n")
          )
        );

      const payload = { flags: MessageFlags.IsComponentsV2, components: [deliveryContainer] };

      try {
        const user = await client.users.fetch(this.user_id);
        if (user) await user.send(payload);
      } catch (e) {
        console.error(`[PURCHASE] Failed to DM user ${this.user_id}:`, e.message);
      }

      try {
        const thread = await client.channels.fetch(this.thread_id);
        if (thread) {
          await thread.send({ content: `<@${this.user_id}>` }).catch(() => {});
          await thread.send(payload);
        }
      } catch (e) {
        console.error(`[PURCHASE] Failed to send to thread ${this.thread_id}:`, e.message);
      }

      console.log(`[PURCHASE] Delivered ${this.product_type} (${this.optionValue}) to ${this.user_id}`);
    } catch (error) {
      console.error("[PURCHASE] Error during product delivery:", error);
    } finally {
      this._delivering = false;
    }
  }
}

let invoicesTableReady = false;
async function ensureInvoicesTable() {
  if (invoicesTableReady) return;
  await queryParams(
    `CREATE TABLE IF NOT EXISTS invoices(
      invoice_id TEXT PRIMARY KEY,
      user_id TEXT,
      thread_id TEXT,
      message_id TEXT,
      coin TEXT,
      price REAL,
      usd_price REAL,
      address TEXT,
      status TEXT,
      product_type TEXT,
      option_value TEXT,
      duration_days INTEGER,
      quantity INTEGER,
      paid_amount REAL,
      tx_hash TEXT,
      confirmations INTEGER,
      delivery_status TEXT,
      created_at INTEGER,
      available_until INTEGER
    )`
  );
  invoicesTableReady = true;
}

function invoiceFromRow(r) {
  const inv = new Invoice(r.user_id, r.thread_id, r.invoice_id);
  inv.messageId = r.message_id || null;
  inv.coin = r.coin || "LTC";
  inv.price = Number(r.price || 0);
  inv.usdPrice = Number(r.usd_price || 0);
  inv.address = r.address || "";
  inv.status = r.status || INVOICE_STATUS.PENDING;
  inv.product_type = r.product_type || "license";
  inv.optionValue = r.option_value || "1M";
  inv.durationDays = Number(r.duration_days || 30);
  inv.quantity = Number(r.quantity || 1);
  inv.paidAmount = Number(r.paid_amount || 0);
  inv.txHash = r.tx_hash || null;
  inv.confirmations = Number(r.confirmations || 0);
  inv.deliveryStatus = r.delivery_status || "PENDING";
  inv.createdAt = Number(r.created_at || Date.now());
  inv.availableUntil = Number(r.available_until || Date.now());
  return inv;
}

async function getInvoice(invoiceId) {
  if (invoicesMap.has(invoiceId)) return invoicesMap.get(invoiceId);
  try {
    await ensureInvoicesTable();
    const rows = await queryParams("SELECT * FROM invoices WHERE invoice_id = ? LIMIT 1", [invoiceId]);
    if (rows && rows.length > 0) {
      const inv = invoiceFromRow(rows[0]);
      if (inv.status === INVOICE_STATUS.PENDING || inv.status === INVOICE_STATUS.CONFIRMING || inv.status === INVOICE_STATUS.DELIVERING) {
        invoicesMap.set(inv.invoiceId, inv);
      }
      return inv;
    }
  } catch (err) {
    console.error("[PURCHASE] Failed loading invoice from DB:", err.message);
  }
  return null;
}

async function loadPendingInvoices() {
  try {
    await ensureInvoicesTable();
    const rows = await queryParams(
      "SELECT * FROM invoices WHERE status IN (?, ?, ?)",
      [INVOICE_STATUS.PENDING, INVOICE_STATUS.CONFIRMING, INVOICE_STATUS.DELIVERING]
    );
    let restored = 0;
    for (const r of rows || []) {
      const inv = invoiceFromRow(r);
      invoicesMap.set(inv.invoiceId, inv);
      restored++;
    }
    if (restored > 0) {
      console.log(`[PURCHASE] Restored ${restored} open invoice(s) from database.`);
    }
  } catch (err) {
    console.error("[PURCHASE] Failed restoring invoices:", err.message);
  }
}

async function addInvoice(invoice) {
  invoicesMap.set(invoice.invoiceId, invoice);
  await invoice.saveToDb();
}

let checkerInterval = null;
async function startInvoiceChecker(client) {
  if (checkerInterval) return;
  await loadPendingInvoices();
  console.log("[PURCHASE] Starting automated multi-chain invoice checker (20s interval)...");
  checkerInterval = setInterval(async () => {
    for (const [invoiceId, invoice] of invoicesMap) {
      if (invoice.status === INVOICE_STATUS.PENDING || invoice.status === INVOICE_STATUS.CONFIRMING) {
        const prevStatus = invoice.status;
        const confirmed = await invoice.checkForTransactions();
        if (confirmed) {
          await invoice.deliverProduct(client);
        } else if (invoice.status !== prevStatus) {
          await invoice.updateInvoiceMessage(client);
        }
      }

      if (invoice.status === INVOICE_STATUS.CLOSED || (invoice.status !== INVOICE_STATUS.PAID && Date.now() > invoice.availableUntil)) {
        if (invoice.status !== INVOICE_STATUS.CLOSED && invoice.status !== INVOICE_STATUS.PAID) {
          invoice.status = INVOICE_STATUS.CLOSED;
          await invoice.updateInvoiceMessage(client);
        }
        invoicesMap.delete(invoiceId);
      }
    }
  }, 20_000);
}

module.exports = {
  Invoice,
  invoicesMap,
  CRYPTOS,
  PRODUCTS,
  INVOICE_STATUS,
  STATUS_LABELS,
  fetchCryptoPrice,
  fetchLtcPrice,
  getAddressFromMnemonic,
  formatCoinAmount,
  buildInvoiceMessagePayload,
  getInvoice,
  addInvoice,
  startInvoiceChecker
};
