const config = require("../../../config.json");
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ChannelType,
  MessageFlags
} = require("discord.js");
const generateuid = require("../../../autosecure/utils/generateuid");
const { autosecurelogs } = require("../../../autosecure/utils/embeds/autosecurelogs");
const { emojiText, btnEmoji } = require("../../../autosecure/utils/emojis");
const {
  Invoice,
  invoicesMap,
  CRYPTOS,
  PRODUCTS,
  INVOICE_STATUS,
  STATUS_LABELS,
  fetchCryptoPrice,
  buildInvoiceMessagePayload,
  getInvoice,
  addInvoice
} = require("./combined");

const TRANSACTION_TIMEOUT = 60 * 60 * 1000; // 1 hour
const checkoutDrafts = new Map(); // `${userId}:${mode}` -> { option, coin }

function parseEmojiForSelect(rawEmoji) {
  const m = /^<(a?):([A-Za-z0-9_]+):(\d+)>$/.exec(String(rawEmoji || "").trim());
  if (!m) return undefined;
  return { animated: Boolean(m[1]), name: m[2], id: m[3] };
}

function buildCheckoutPayload(mode, draft = {}, client = null) {
  const prod = PRODUCTS[mode] || PRODUCTS.license;
  const userId = draft.userId || "";
  const selectedOpt = draft.option || null;
  const selectedCoin = draft.coin || null;
  const ready = Boolean(selectedOpt && selectedCoin);

  const optObj = prod.options.find((o) => o.value === selectedOpt);
  const coinObj = selectedCoin ? CRYPTOS[selectedCoin] : null;

  const summaryLines = [];
  if (optObj || coinObj) {
    summaryLines.push(
      `-# Selection: **${optObj ? optObj.label : "Pending"}** • **${coinObj ? `${coinObj.emoji} ${coinObj.code}` : "Select crypto"}**`
    );
  }

  const container = new ContainerBuilder()
    .setAccentColor(0xF06BCB)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [`# ${prod.title}`, ...summaryLines].join("\n")
      )
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );

  const optMenu = new StringSelectMenuBuilder()
    .setCustomId(`pay_opt|${prod.id}|${userId}`)
    .setPlaceholder(prod.dropdownPlaceholder)
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      prod.options.map((o) => ({
        label: o.label,
        value: o.value,
        default: o.value === selectedOpt
      }))
    );

  const coinMenu = new StringSelectMenuBuilder()
    .setCustomId(`pay_coin|${prod.id}|${userId}`)
    .setPlaceholder("Which crypto are you paying in")
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      Object.values(CRYPTOS).map((c) => ({
        label: c.code,
        description: c.name,
        value: c.code,
        emoji: parseEmojiForSelect(c.emoji),
        default: c.code === selectedCoin
      }))
    );

  container.addActionRowComponents(new ActionRowBuilder().addComponents(optMenu));
  container.addActionRowComponents(new ActionRowBuilder().addComponents(coinMenu));
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );

  const createBtn = new ButtonBuilder()
    .setCustomId(`pay_create|${prod.id}|${userId}`)
    .setLabel("Create Invoice")
    .setStyle(ButtonStyle.Primary)
    .setEmoji(btnEmoji("card", client))
    .setDisabled(!ready);

  container.addActionRowComponents(new ActionRowBuilder().addComponents(createBtn));

  return {
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    components: [container]
  };
}

async function openCheckoutInterface(interaction, mode) {
  if (!PRODUCTS[mode]) {
    return interaction.reply({
      content: `${emojiText("cross", interaction.client)} Invalid purchase mode.`,
      ephemeral: true
    });
  }

  const key = `${interaction.user.id}:${mode}`;
  const draft = { userId: interaction.user.id, option: null, coin: null };
  checkoutDrafts.set(key, draft);

  return interaction.reply(buildCheckoutPayload(mode, draft, interaction.client));
}

async function handleCheckoutSelect(interaction, action, mode, targetUserId) {
  if (targetUserId && interaction.user.id !== targetUserId) {
    return interaction.reply({
      content: `${emojiText("cross", interaction.client)} This checkout menu belongs to another user.`,
      ephemeral: true
    });
  }

  if (!PRODUCTS[mode]) {
    return interaction.reply({
      content: `${emojiText("cross", interaction.client)} Invalid product type.`,
      ephemeral: true
    });
  }

  const key = `${interaction.user.id}:${mode}`;
  const draft = checkoutDrafts.get(key) || { userId: interaction.user.id, option: null, coin: null };
  const val = interaction.values?.[0] || null;

  if (action === "pay_opt") {
    draft.option = val;
  } else if (action === "pay_coin") {
    draft.coin = val;
  }
  checkoutDrafts.set(key, draft);

  return interaction.update(buildCheckoutPayload(mode, draft, interaction.client));
}

async function handleCreateInvoice(interaction, mode, targetUserId) {
  if (targetUserId && interaction.user.id !== targetUserId) {
    return interaction.reply({
      content: `${emojiText("cross", interaction.client)} This checkout menu belongs to another user.`,
      ephemeral: true
    });
  }

  const prod = PRODUCTS[mode];
  if (!prod) {
    return interaction.reply({
      content: `${emojiText("cross", interaction.client)} Invalid product type.`,
      ephemeral: true
    });
  }

  const key = `${interaction.user.id}:${mode}`;
  const draft = checkoutDrafts.get(key);
  if (!draft || !draft.option || !draft.coin) {
    return interaction.reply({
      content: `${emojiText("warn", interaction.client)} Please select an option in **both** dropdown menus before creating an invoice.`,
      ephemeral: true
    });
  }

  const optObj = prod.options.find((o) => o.value === draft.option);
  const coinObj = CRYPTOS[draft.coin];
  if (!optObj || !coinObj) {
    return interaction.reply({
      content: `${emojiText("cross", interaction.client)} Invalid selection. Please re-select your plan and cryptocurrency.`,
      ephemeral: true
    });
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    // Prevent duplicate active invoices for this customer
    for (const [, existing] of invoicesMap) {
      if (
        existing.user_id === interaction.user.id &&
        (existing.status === INVOICE_STATUS.PENDING || existing.status === INVOICE_STATUS.CONFIRMING) &&
        Date.now() < existing.availableUntil
      ) {
        return interaction.editReply({
          content: `${emojiText("warn", interaction.client)} You already have an active invoice (\`${existing.invoiceId}\`) in <#${existing.thread_id}>. Complete or close it first.`
        });
      }
    }

    const coinUsd = await fetchCryptoPrice(coinObj.code);
    if (coinUsd <= 0) {
      return interaction.editReply({
        content: `${emojiText("cross", interaction.client)} Could not fetch live ${coinObj.code} price. Please try again in a moment.`
      });
    }

    const usdPrice = optObj.usd;
    const baseAmount = usdPrice / coinUsd;
    const microOffset = (Math.floor(Math.random() * 89) + 10) / Math.pow(10, coinObj.decimals);
    const cryptoAmount = Number((baseAmount + microOffset).toFixed(coinObj.decimals));

    if (!interaction.channel || !interaction.channel.threads) {
      return interaction.editReply({
        content: `${emojiText("cross", interaction.client)} Invoices must be created inside a server text channel.`
      });
    }

    const thread = await interaction.channel.threads.create({
      name: `${prod.orderLabel} - ${interaction.user.username}`.slice(0, 100),
      autoArchiveDuration: 60,
      type: ChannelType.PrivateThread,
      reason: `${prod.orderLabel} checkout invoice`
    });

    const uid = await generateuid(8);
    const invoiceId = `INV-${uid}-${prod.id.toUpperCase().slice(0, 3)}`;

    const invoice = new Invoice(interaction.user.id, thread.id, invoiceId);
    invoice.coin = coinObj.code;
    invoice.price = cryptoAmount;
    invoice.usdPrice = usdPrice;
    invoice.address = coinObj.address;
    invoice.availableUntil = Date.now() + TRANSACTION_TIMEOUT;
    invoice.status = INVOICE_STATUS.PENDING;
    invoice.product_type = prod.id;
    invoice.optionValue = optObj.value;
    invoice.durationDays = optObj.days || 30;
    invoice.quantity = optObj.quantity || 1;

    await addInvoice(invoice);
    await thread.members.add(interaction.user.id);

    const sentMsg = await thread.send(buildInvoiceMessagePayload(invoice, interaction.client));
    invoice.messageId = sentMsg.id;
    await invoice.saveToDb();

    checkoutDrafts.delete(key);

    autosecurelogs(
      interaction.client,
      "purchase",
      interaction.user.id,
      `${prod.id}:${optObj.value}`,
      invoiceId,
      null,
      `${cryptoAmount.toFixed(coinObj.decimals)} ${coinObj.code} ($${usdPrice.toFixed(2)})`
    ).catch(() => {});

    return interaction.editReply({
      content: `${emojiText("check", interaction.client)} Checkout thread created: <#${thread.id}>`
    });
  } catch (error) {
    console.error("[PURCHASE] Error creating invoice:", error);
    return interaction.editReply({
      content: `${emojiText("cross", interaction.client)} Failed to create checkout thread: \`${error.message}\``
    });
  }
}

function canManageInvoice(interaction, invoice) {
  const owners = Array.isArray(config.owners) ? config.owners : [];
  return interaction.user.id === invoice.user_id || owners.includes(interaction.user.id);
}

async function handleCopyAddress(interaction, invoiceId) {
  const invoice = await getInvoice(invoiceId);
  if (!invoice) {
    return interaction.reply({ content: `${emojiText("cross", interaction.client)} Invoice not found or expired.`, ephemeral: true });
  }
  return interaction.reply({
    content: invoice.address,
    ephemeral: true
  });
}

async function handleCopyAmount(interaction, invoiceId) {
  const invoice = await getInvoice(invoiceId);
  if (!invoice) {
    return interaction.reply({ content: `${emojiText("cross", interaction.client)} Invoice not found or expired.`, ephemeral: true });
  }
  const coin = CRYPTOS[invoice.coin] || CRYPTOS.LTC;
  return interaction.reply({
    content: Number(invoice.price || 0).toFixed(coin.decimals),
    ephemeral: true
  });
}

async function handleCopyButton(interaction, invoiceId) {
  return handleCopyAddress(interaction, invoiceId);
}

async function handleCloseButton(interaction, invoiceId) {
  const invoice = await getInvoice(invoiceId);
  if (!invoice || invoice.status === INVOICE_STATUS.CLOSED) {
    return interaction.reply({ content: `${emojiText("cross", interaction.client)} Invoice not found or already closed.`, ephemeral: true });
  }

  if (!canManageInvoice(interaction, invoice)) {
    return interaction.reply({ content: `${emojiText("cross", interaction.client)} You do not have permission to close this invoice.`, ephemeral: true });
  }

  if (invoice.status === INVOICE_STATUS.PAID || invoice.status === INVOICE_STATUS.DELIVERING) {
    return interaction.reply({ content: `${emojiText("warn", interaction.client)} This invoice has already been paid and cannot be closed.`, ephemeral: true });
  }

  await interaction.deferReply({ ephemeral: true });
  invoice.status = INVOICE_STATUS.CLOSED;
  await invoice.updateInvoiceMessage(interaction.client);
  invoicesMap.delete(invoiceId);

  try {
    const ch = await interaction.client.channels.fetch(invoice.thread_id).catch(() => null);
    if (ch && ch.isThread()) {
      await ch.send({ content: `${emojiText("warn", interaction.client)} Invoice closed by <@${interaction.user.id}>.` }).catch(() => {});
      setTimeout(() => {
        ch.setLocked(true).catch(() => {});
        ch.setArchived(true).catch(() => {});
      }, 2000);
    }
  } catch (_) {}

  return interaction.editReply({ content: `${emojiText("check", interaction.client)} Invoice \`${invoiceId}\` closed.` });
}

async function handleConfirmClose(interaction, invoiceId) {
  return handleCloseButton(interaction, invoiceId);
}

async function handleRefreshInvoice(interaction, invoiceId) {
  const invoice = await getInvoice(invoiceId);
  if (!invoice) {
    return interaction.reply({ content: `${emojiText("cross", interaction.client)} Invoice not found, closed, or expired.`, ephemeral: true });
  }

  if (!canManageInvoice(interaction, invoice)) {
    return interaction.reply({ content: `${emojiText("cross", interaction.client)} You do not have permission to refresh this invoice.`, ephemeral: true });
  }

  await interaction.deferReply({ ephemeral: true });

  if (invoice.status === INVOICE_STATUS.CLOSED) {
    return interaction.editReply({ content: `${emojiText("warn", interaction.client)} This invoice is closed.` });
  }

  const confirmed = await invoice.checkForTransactions();
  if (confirmed) {
    await invoice.deliverProduct(interaction.client);
  } else {
    await invoice.updateInvoiceMessage(interaction.client);
  }

  const statusText = STATUS_LABELS[invoice.status] || "Awaiting Payment";
  return interaction.editReply({
    content: `${emojiText("refresh", interaction.client)} Invoice refreshed — **Status:** ${statusText}`
  });
}

module.exports = {
  purchasethread: openCheckoutInterface,
  openCheckoutInterface,
  handleCheckoutSelect,
  handleCreateInvoice,
  handleCopyAddress,
  handleCopyAmount,
  handleCopyButton,
  handleCloseButton,
  handleConfirmClose,
  handleRefreshInvoice
};
