const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags
} = require('discord.js');

function resolveColorInt(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const clean = raw.trim().replace(/^#/, '');
    const parsed = parseInt(clean, 16);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 0xF06BCB;
}

function buildComponentsV2Container(embedData = {}) {
  const container = new ContainerBuilder().setAccentColor(resolveColorInt(embedData.color));
  const useSeparators = embedData.separator !== false;

  const headerParts = [];
  if (embedData.author?.name || embedData.authorName) {
    headerParts.push(`-# ${embedData.author?.name || embedData.authorName}`);
  }
  if (embedData.title) {
    headerParts.push(`## ${embedData.title}`);
  }

  if (headerParts.length) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(headerParts.join('\n'))
    );
    if (useSeparators && (embedData.description || (embedData.fields && embedData.fields.length))) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
    }
  }

  if (embedData.description) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(String(embedData.description))
    );
  }

  if (Array.isArray(embedData.fields) && embedData.fields.length > 0) {
    if (useSeparators && embedData.description) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
    }
    const fieldText = embedData.fields
      .map(f => `**${f.name || 'Field'}**\n${f.value || ''}`)
      .join('\n\n');
    if (fieldText.trim()) {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(fieldText)
      );
    }
  }

  const imageUrl = typeof embedData.image === 'object' ? embedData.image?.url : embedData.image;
  if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
    try {
      container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder().setURL(imageUrl)
        )
      );
    } catch (_) {}
  }

  const footerText = embedData.footer?.text || embedData.footerText;
  if (footerText) {
    if (useSeparators) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
    }
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# ${footerText}`)
    );
  }

  // Fallback so container is never empty
  if (!headerParts.length && !embedData.description && !(embedData.fields && embedData.fields.length)) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent('Empty Components V2 container')
    );
  }

  return container;
}

function toComponentsV2Message(embedData, extraActionRows = [], fallbackContent = '') {
  if (embedData && embedData.componentsV2) {
    const container = buildComponentsV2Container(embedData);
    return {
      flags: MessageFlags.IsComponentsV2,
      components: [container, ...(Array.isArray(extraActionRows) ? extraActionRows : [])]
    };
  }

  return {
    ...(fallbackContent ? { content: fallbackContent } : {}),
    embeds: [embedData],
    components: Array.isArray(extraActionRows) ? extraActionRows : []
  };
}

module.exports = {
  buildComponentsV2Container,
  toComponentsV2Message
};
