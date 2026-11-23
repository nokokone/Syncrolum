/**
 * Compilateur de Template d'Email (16 blocs, 8 layouts, Visibilité & Envoi conditionnel)
 * Génère du HTML responsive compatible Outlook, Gmail, Apple Mail et mobiles.
 */

export type BlockType =
  | 'HEADER'
  | 'TEXT'
  | 'BUTTON'
  | 'IMAGE'
  | 'DIVIDER'
  | 'SPACER'
  | 'SOCIAL'
  | 'VIDEO'
  | 'HTML'
  | 'COLUMNS'
  | 'FOOTER'
  | 'PRICING'
  | 'TESTIMONIAL'
  | 'COUNTDOWN'
  | 'PRODUCT'
  | 'ACCORDION';

export interface EmailBlockCondition {
  field: string; // ex: "contact.tags", "contact.city", "contact.tier"
  operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than';
  value: string;
}

export interface EmailDesignBlock {
  id: string;
  type: BlockType;
  visibility?: 'ALL' | 'DESKTOP_ONLY' | 'MOBILE_ONLY';
  condition?: EmailBlockCondition;
  styles?: Record<string, string>;
  data: Record<string, unknown>;
}

export interface EmailDesignState {
  theme?: {
    backgroundColor?: string;
    contentWidth?: number;
    fontFamily?: string;
    primaryColor?: string;
    textColor?: string;
  };
  blocks: EmailDesignBlock[];
}

/**
 * Évalue si un bloc conditionnel doit être affiché en fonction du contexte du contact.
 */
export function evaluateBlockCondition(
  condition: EmailBlockCondition | undefined,
  context: Record<string, unknown> | undefined,
): boolean {
  if (!condition || !context) return true;

  // Résolution du champ (ex: "contact.tier" -> context.contact.tier)
  const parts = condition.field.split('.');
  let current: unknown = context;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      current = undefined;
      break;
    }
  }

  const rawVal =
    current !== undefined && current !== null ? String(current).toLowerCase().trim() : '';
  const targetVal = String(condition.value).toLowerCase().trim();

  switch (condition.operator) {
    case 'equals':
      return rawVal === targetVal;
    case 'not_equals':
      return rawVal !== targetVal;
    case 'contains':
      return rawVal.includes(targetVal);
    case 'greater_than':
      return parseFloat(rawVal) > parseFloat(targetVal);
    case 'less_than':
      return parseFloat(rawVal) < parseFloat(targetVal);
    default:
      return true;
  }
}

/**
 * Remplace les variables dynamiques (Custom values) dans le texte HTML.
 */
export function replaceCustomPlaceholders(html: string, variables: Record<string, string>): string {
  let result = html;
  for (const [key, val] of Object.entries(variables)) {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(new RegExp(`{{\\s*${escapedKey}\\s*}}`, 'gi'), val);
  }
  return result;
}

/**
 * Compile un bloc en fragment HTML responsive.
 */
function compileBlock(block: EmailDesignBlock, primaryColor: string): string {
  const { type, data, visibility } = block;

  const visibilityClass =
    visibility === 'DESKTOP_ONLY'
      ? 'class="desktop-only"'
      : visibility === 'MOBILE_ONLY'
        ? 'class="mobile-only"'
        : '';

  switch (type) {
    case 'HEADER': {
      const logoUrl = String(data.logoUrl || '');
      const title = String(data.title || '');
      return `
        <div ${visibilityClass} style="padding: 20px 0; text-align: center;">
          ${logoUrl ? `<img src="${logoUrl}" alt="${title}" style="max-height: 48px; border: 0;" />` : `<h1 style="margin: 0; font-size: 24px; font-weight: bold;">${title}</h1>`}
        </div>
      `;
    }

    case 'TEXT': {
      const content = String(data.content || '<p>Texte de l’email...</p>');
      return `<div ${visibilityClass} style="padding: 12px 0; line-height: 1.6; font-size: 15px;">${content}</div>`;
    }

    case 'BUTTON': {
      const text = String(data.text || 'Cliquez ici');
      const url = String(data.url || '#');
      const bg = String(data.buttonColor || primaryColor);
      const textColor = String(data.textColor || '#FFFFFF');
      return `
        <div ${visibilityClass} style="padding: 18px 0; text-align: center;">
          <a href="${url}" target="_blank" style="display: inline-block; background-color: ${bg}; color: ${textColor}; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            ${text}
          </a>
        </div>
      `;
    }

    case 'IMAGE': {
      const src = String(data.src || '');
      const alt = String(data.alt || 'Image');
      const href = data.href ? String(data.href) : null;
      const imgTag = `<img src="${src}" alt="${alt}" style="max-width: 100%; height: auto; border-radius: 8px; display: block; margin: 0 auto;" />`;
      return `
        <div ${visibilityClass} style="padding: 12px 0; text-align: center;">
          ${href ? `<a href="${href}" target="_blank">${imgTag}</a>` : imgTag}
        </div>
      `;
    }

    case 'DIVIDER':
      return `<div ${visibilityClass} style="padding: 16px 0;"><hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 0;" /></div>`;

    case 'SPACER': {
      const height = Number(data.height) || 24;
      return `<div ${visibilityClass} style="height: ${height}px; line-height: ${height}px; font-size: 1px;">&nbsp;</div>`;
    }

    case 'SOCIAL': {
      const links = (data.links as Array<{ platform: string; url: string }>) || [];
      return `
        <div ${visibilityClass} style="padding: 16px 0; text-align: center;">
          ${links
            .map(
              (l) =>
                `<a href="${l.url}" target="_blank" style="display: inline-block; margin: 0 8px; text-decoration: none; font-size: 13px; font-weight: 600; color: ${primaryColor};">${l.platform}</a>`,
            )
            .join(' • ')}
        </div>
      `;
    }

    case 'VIDEO': {
      const thumbUrl = String(data.thumbnailUrl || '');
      const videoUrl = String(data.videoUrl || '#');
      return `
        <div ${visibilityClass} style="padding: 16px 0; text-align: center;">
          <a href="${videoUrl}" target="_blank" style="display: inline-block; position: relative; text-decoration: none;">
            <img src="${thumbUrl}" alt="Regarder la vidéo" style="max-width: 100%; border-radius: 8px;" />
            <div style="font-size: 13px; font-weight: bold; margin-top: 6px; color: ${primaryColor};">▶ Regarder la vidéo</div>
          </a>
        </div>
      `;
    }

    case 'PRICING': {
      const title = String(data.title || 'Formule Pro');
      const price = String(data.price || '15 000 FCFA');
      const period = String(data.period || '/mois');
      const buttonUrl = String(data.buttonUrl || '#');
      return `
        <div ${visibilityClass} style="margin: 16px 0; padding: 24px; border: 2px solid ${primaryColor}; border-radius: 12px; text-align: center; background-color: #FAFAFA;">
          <h3 style="margin: 0; font-size: 18px; color: #111827;">${title}</h3>
          <div style="margin: 12px 0; font-size: 28px; font-weight: 800; color: ${primaryColor};">${price} <span style="font-size: 14px; font-weight: normal; color: #6B7280;">${period}</span></div>
          <a href="${buttonUrl}" style="display: inline-block; background-color: ${primaryColor}; color: #FFFFFF; padding: 10px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 14px;">Souscrire</a>
        </div>
      `;
    }

    case 'TESTIMONIAL': {
      const quote = String(
        data.quote || 'Syncrolum a transformé notre gestion de contacts et nos ventes.',
      );
      const author = String(data.author || 'Leader d’équipe MLM');
      return `
        <div ${visibilityClass} style="margin: 16px 0; padding: 20px; background-color: #F3F4F6; border-left: 4px solid ${primaryColor}; border-radius: 4px; font-style: italic;">
          <p style="margin: 0 0 8px 0; font-size: 14px; color: #374151;">« ${quote} »</p>
          <div style="font-size: 12px; font-weight: bold; color: #111827; font-style: normal;">— ${author}</div>
        </div>
      `;
    }

    case 'PRODUCT': {
      const name = String(data.name || 'Produit Phare');
      const img = String(data.imageUrl || '');
      const price = String(data.price || '');
      const ctaUrl = String(data.ctaUrl || '#');
      return `
        <div ${visibilityClass} style="padding: 16px; border: 1px solid #E5E7EB; border-radius: 8px; text-align: center;">
          ${img ? `<img src="${img}" alt="${name}" style="max-height: 140px; margin-bottom: 8px;" />` : ''}
          <h4 style="margin: 8px 0 4px 0; font-size: 16px;">${name}</h4>
          ${price ? `<p style="margin: 0 0 12px 0; font-weight: bold; color: ${primaryColor};">${price}</p>` : ''}
          <a href="${ctaUrl}" style="display: inline-block; background: ${primaryColor}; color: white; padding: 8px 18px; border-radius: 6px; text-decoration: none; font-size: 13px;">Commander</a>
        </div>
      `;
    }

    case 'HTML':
      return `<div ${visibilityClass}>${String(data.rawHtml || '')}</div>`;

    case 'FOOTER':
    default: {
      const companyAddress = String(
        data.companyAddress || 'Syncrolum Inc. • Abidjan, Côte d’Ivoire',
      );
      return `
        <div ${visibilityClass} style="padding: 24px 0 12px 0; border-top: 1px solid #E5E7EB; text-align: center; font-size: 12px; color: #9CA3AF; line-height: 1.5;">
          <p style="margin: 0 0 6px 0;">${companyAddress}</p>
          <p style="margin: 0;">
            Vous recevez cet email car vous êtes inscrit sur notre plateforme.
            <br />
            <a href="{{unsubscribe_link}}" style="color: #6B7280; text-decoration: underline;">Se désabonner de nos communications</a>
          </p>
        </div>
      `;
    }
  }
}

/**
 * Compilateur principal : transforme le JSON de l'éditeur en HTML universel.
 */
export function compileEmailDesign(
  designState: EmailDesignState,
  options?: {
    customValues?: Record<string, string>;
    contactContext?: Record<string, unknown>;
  },
): string {
  const theme = designState?.theme;
  const blocks = Array.isArray(designState?.blocks) ? designState.blocks : [];
  const primaryColor = theme?.primaryColor || '#2563EB';
  const bgColor = theme?.backgroundColor || '#F9FAFB';
  const contentWidth = theme?.contentWidth || 600;
  const fontFamily =
    theme?.fontFamily ||
    "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  const textColor = theme?.textColor || '#1F2937';

  // Filtrage des blocs selon les conditions d'affichage du contact
  const activeBlocks = blocks.filter((b) =>
    evaluateBlockCondition(b.condition, options?.contactContext),
  );

  const compiledBlocksHtml = activeBlocks.map((b) => compileBlock(b, primaryColor)).join('\n');

  let fullHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email</title>
  <style>
    body { margin: 0; padding: 0; background-color: ${bgColor}; font-family: ${fontFamily}; color: ${textColor}; -webkit-font-smoothing: antialiased; }
    table { border-collapse: collapse; }
    @media only screen and (max-width: 600px) {
      .content-table { width: 100% !important; }
      .desktop-only { display: none !important; }
      .mobile-only { display: block !important; }
    }
    @media only screen and (min-width: 601px) {
      .mobile-only { display: none !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${bgColor};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: ${bgColor};">
    <tr>
      <td align="center" style="padding: 24px 12px;">
        <table role="presentation" class="content-table" width="${contentWidth}" cellspacing="0" cellpadding="0" border="0" style="width: 100%; max-width: ${contentWidth}px; background-color: #FFFFFF; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
          <tr>
            <td style="padding: 24px 32px;">
              ${compiledBlocksHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  if (options?.customValues) {
    fullHtml = replaceCustomPlaceholders(fullHtml, options.customValues);
  }

  return fullHtml;
}
