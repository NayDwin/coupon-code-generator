/**
 * Pure Coupon Code Generator Engine
 * Works in both modern browsers (Web Crypto API) and Node.js (node:crypto).
 */

export const CHARSETS = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
};

export const AMBIGUOUS_CHARS = new Set(['0', 'O', 'o', '1', 'I', 'l', '|']);

export const PRESETS = {
  scholarship: {
    id: 'scholarship', label: 'Scholarship', campaignName: 'Scholarship',
    mode: 'standard', prefix: 'SCH-', suffix: '', length: 8, segmentSize: 4, separator: '-',
    uppercase: true, lowercase: false, numbers: true, excludeAmbiguous: true,
    discountType: 'scholarship', discountValue: '', quantity: 25,
  },
  flash: {
    id: 'flash',
    label: 'Flash Sale',
    campaignName: 'Flash Sale 20%',
    mode: 'standard',
    prefix: 'FLASH-',
    suffix: '',
    length: 8,
    segmentSize: 4,
    separator: '-',
    uppercase: true,
    lowercase: false,
    numbers: true,
    excludeAmbiguous: true,
    discountType: 'percent',
    discountValue: '20',
    quantity: 25,
  },
  vip: {
    id: 'vip',
    label: 'VIP Member',
    campaignName: 'VIP Exclusive $50',
    mode: 'standard',
    prefix: 'VIP-',
    suffix: '',
    length: 12,
    segmentSize: 4,
    separator: '-',
    uppercase: true,
    lowercase: false,
    numbers: true,
    excludeAmbiguous: true,
    discountType: 'fixed',
    discountValue: '50',
    quantity: 10,
  },
  referral: {
    id: 'referral',
    label: 'Referral',
    campaignName: 'Friend Referral',
    mode: 'pattern',
    pattern: 'REF-@@@@-####',
    prefix: '',
    suffix: '',
    excludeAmbiguous: true,
    discountType: 'percent',
    discountValue: '15',
    quantity: 20,
  },
  pin: {
    id: 'pin',
    label: 'Numeric Voucher',
    campaignName: 'Gift Voucher PIN',
    mode: 'standard',
    prefix: '',
    suffix: '',
    length: 12,
    segmentSize: 4,
    separator: '-',
    uppercase: false,
    lowercase: false,
    numbers: true,
    excludeAmbiguous: false,
    discountType: 'fixed',
    discountValue: '25',
    quantity: 50,
  },
  shipping: {
    id: 'shipping',
    label: 'Free Shipping',
    campaignName: 'Free Express Shipping',
    mode: 'pattern',
    pattern: 'SHIP-****-2027',
    prefix: '',
    suffix: '',
    excludeAmbiguous: true,
    discountType: 'shipping',
    discountValue: '0',
    quantity: 15,
  },
};

function getRandomUint32() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0];
  }
  return Math.floor(Math.random() * 0x100000000);
}

/**
 * Unbiased random integer in [0, max) using rejection sampling.
 */
export function secureRandomInt(max) {
  if (max <= 1) return 0;
  const maxUint32 = 0x100000000;
  const limit = maxUint32 - (maxUint32 % max);
  let value;
  do {
    value = getRandomUint32();
  } while (value >= limit);
  return value % max;
}

/**
 * Builds the active character pool from options.
 */
export function buildCharset(options = {}) {
  let pool = '';
  if (options.uppercase) pool += CHARSETS.uppercase;
  if (options.lowercase) pool += CHARSETS.lowercase;
  if (options.numbers) pool += CHARSETS.numbers;

  if (options.excludeAmbiguous) {
    pool = [...pool].filter((ch) => !AMBIGUOUS_CHARS.has(ch)).join('');
  }
  return pool;
}

function getPatternPool(token, excludeAmbiguous) {
  let pool = '';
  if (token === '#') {
    pool = CHARSETS.numbers;
  } else if (token === '@') {
    pool = CHARSETS.uppercase;
  } else if (token === '$') {
    pool = CHARSETS.lowercase;
  } else if (token === '*') {
    pool = CHARSETS.uppercase + CHARSETS.numbers;
  } else {
    return null;
  }
  if (excludeAmbiguous) {
    pool = [...pool].filter((ch) => !AMBIGUOUS_CHARS.has(ch)).join('');
  }
  return pool;
}

/**
 * Formats a raw body string into segments separated by `separator`.
 */
export function formatSegments(raw, segmentSize, separator) {
  if (!segmentSize || segmentSize <= 0 || !separator || segmentSize >= raw.length) {
    return raw;
  }
  const parts = [];
  for (let i = 0; i < raw.length; i += segmentSize) {
    parts.push(raw.slice(i, i + segmentSize));
  }
  return parts.join(separator);
}

/**
 * Calculates theoretical keyspace size & entropy bits.
 */
export function calculateEntropy(options = {}) {
  const excludeAmbiguous = Boolean(options.excludeAmbiguous);

  if (options.mode === 'pattern') {
    const pattern = String(options.pattern || '');
    let bits = 0;
    let space = 1;
    let overflow = false;

    for (const ch of pattern) {
      const pool = getPatternPool(ch, excludeAmbiguous);
      if (pool && pool.length > 0) {
        bits += Math.log2(pool.length);
        if (!overflow) {
          space *= pool.length;
          if (space > 1e15) overflow = true;
        }
      }
    }
    return {
      bits: Math.round(bits * 10) / 10,
      keyspace: overflow ? Infinity : Math.floor(space),
      rating: getEntropyRating(bits),
    };
  }

  const pool = buildCharset(options);
  const length = Math.max(0, Number(options.length) || 0);
  if (!pool.length || !length) {
    return { bits: 0, keyspace: 0, rating: 'invalid' };
  }
  const bits = length * Math.log2(pool.length);
  const keyspace = bits > 50 ? Infinity : Math.floor(Math.pow(pool.length, length));
  return {
    bits: Math.round(bits * 10) / 10,
    keyspace,
    rating: getEntropyRating(bits),
  };
}

function getEntropyRating(bits) {
  if (bits <= 0) return 'invalid';
  if (bits < 24) return 'low';
  if (bits < 40) return 'moderate';
  if (bits < 64) return 'strong';
  return 'cryptographic';
}

/**
 * Generates a single code string according to options.
 */
export function generateSingleCode(options = {}) {
  const prefix = String(options.prefix || '');
  const suffix = String(options.suffix || '');
  const excludeAmbiguous = Boolean(options.excludeAmbiguous);

  if (options.mode === 'pattern') {
    const pattern = String(options.pattern || '');
    if (!pattern.trim()) {
      throw new Error('Pattern cannot be empty.');
    }
    let out = '';
    for (const ch of pattern) {
      const pool = getPatternPool(ch, excludeAmbiguous);
      if (pool) {
        out += pool[secureRandomInt(pool.length)];
      } else {
        out += ch;
      }
    }
    return `${prefix}${out}${suffix}`;
  }

  const pool = buildCharset(options);
  if (!pool.length) {
    throw new Error('Select at least one character set (Uppercase, Lowercase, or Numbers).');
  }
  const length = Math.max(1, Math.min(64, Number(options.length) || 8));
  let raw = '';
  for (let i = 0; i < length; i++) {
    raw += pool[secureRandomInt(pool.length)];
  }

  const formatted = formatSegments(raw, Number(options.segmentSize) || 0, options.separator ?? '');
  return `${prefix}${formatted}${suffix}`;
}

/**
 * Formats a human-readable discount badge label.
 */
export function formatDiscountLabel(discountType, discountValue) {
  const val = String(discountValue ?? '').trim();
  switch (discountType) {
    case 'percent':
      return `${val || '0'}% OFF`;
    case 'fixed':
      return `$${val || '0'} OFF`;
    case 'shipping':
      return 'FREE SHIPPING';
    case 'bogo':
      return 'BUY 1 GET 1';
    case 'scholarship':
      return 'Full Scholarship';
    default:
      return val || 'SPECIAL OFFER';
  }
}

/**
 * Generates a batch of guaranteed-unique coupon records.
 */
export function generateBatch(options = {}) {
  const quantity = Math.max(1, Math.min(5000, Number(options.quantity) || 1));
  const entropy = calculateEntropy(options);

  if (entropy.rating === 'invalid') {
    throw new Error(
      options.mode === 'pattern'
        ? 'Pattern must include at least one wildcard (#, @, $, or *).'
        : 'Select at least one character set and a valid length.'
    );
  }

  if (Number.isFinite(entropy.keyspace) && quantity > entropy.keyspace) {
    throw new Error(
      `Cannot generate ${quantity.toLocaleString()} unique codes: only ${entropy.keyspace.toLocaleString()} unique combinations exist with these settings.`
    );
  }

  const existing = new Set(options.existingCodes || []);
  const generated = new Set();
  const maxAttempts = Math.max(quantity * 20, 500);
  let attempts = 0;

  while (generated.size < quantity) {
    attempts++;
    if (attempts > maxAttempts) {
      throw new Error(
        `Could not reach ${quantity} unique codes without excessive collisions. Increase code length or character sets.`
      );
    }
    const code = generateSingleCode(options);
    if (!existing.has(code) && !generated.has(code)) {
      generated.add(code);
    }
  }

  const createdAt = new Date().toISOString();
  const campaignName = String(options.campaignName || 'Untitled Campaign').trim() || 'Untitled Campaign';
  const discountType = options.discountType || 'percent';
  const discountValue = options.discountValue ?? '10';
  const discountLabel = formatDiscountLabel(discountType, discountValue);
  const expiresAt = options.expiresAt || '';
  const usageLimit = Math.max(1, Number(options.usageLimit) || 1);

  return [...generated].map((code, index) => ({
    id: `${Date.now()}-${index}`,
    code,
    campaignName,
    discountType,
    discountValue,
    discountLabel,
    expiresAt,
    usageLimit,
    uses: 0,
    status: 'active',
    createdAt,
    redeemedAt: null,
  }));
}

/**
 * Escapes a CSV field cleanly according to RFC 4180.
 */
function csvEscape(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCSV(records) {
  const headers = [
    'code',
    'campaign_name',
    'discount',
    'discount_type',
    'discount_value',
    'status',
    'uses',
    'usage_limit',
    'expires_at',
    'created_at',
    'redeemed_at',
  ];
  const rows = records.map((r) =>
    [
      r.code,
      r.campaignName,
      r.discountLabel,
      r.discountType,
      r.discountValue,
      r.status,
      r.uses,
      r.usageLimit,
      r.expiresAt,
      r.createdAt,
      r.redeemedAt || '',
    ]
      .map(csvEscape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function exportToJSON(records, meta = {}) {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      count: records.length,
      ...meta,
      coupons: records,
    },
    null,
    2
  );
}

export function exportToTXT(records) {
  return records.map((r) => r.code).join('\n');
}

/**
 * Exports a Canva Bulk Create–ready CSV with clean designer-friendly columns.
 * In Canva: Apps -> Bulk Create -> Upload CSV -> connect fields to text layers.
 */
export function exportToCanvaCSV(records, extra = {}) {
  const headers = [
    'Coupon Code',
    'Discount',
    'Campaign Name',
    'Expiry Date',
    'Usage Terms',
    'Status',
    'Subtitle',
    'Title',
    'SA Name',
    'Valid Until',
    'Upload At',
    'Brand Name',
  ];
  const rows = records.map((r) => {
    const expiryText = r.expiresAt ? `Valid until ${r.expiresAt}` : 'No expiration';
    const usageText = r.usageLimit > 1 ? `Up to ${r.usageLimit} uses` : 'Single use only';
    return [
      r.code,
      r.discountLabel,
      r.campaignName,
      expiryText,
      usageText,
      r.status === 'redeemed' ? 'Redeemed' : 'Active',
      extra.subtitle || '',
      extra.title || '',
      extra.holderName || r.code,
      extra.validUntil || expiryText,
      extra.uploadAt || '',
      extra.brandName || '',
    ]
      .map(csvEscape)
      .join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export const CARD_THEMES = {
  aurora: {
    id: 'aurora',
    label: 'Aurora',
    stops: ['#1e1b4b', '#4f46e5', '#06b6d4'],
    accent: '#a5f3fc',
  },
  noir: {
    id: 'noir',
    label: 'Noir Gold',
    stops: ['#09090b', '#18181b', '#78350f'],
    accent: '#fde68a',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    stops: ['#064e3b', '#059669', '#0d9488'],
    accent: '#a7f3d0',
  },
  sunset: {
    id: 'sunset',
    label: 'Sunset',
    stops: ['#4c0519', '#e11d48', '#f97316'],
    accent: '#fed7aa',
  },
  ocean: {
    id: 'ocean',
    label: 'Deep Ocean',
    stops: ['#0f172a', '#1d4ed8', '#38bdf8'],
    accent: '#bae6fd',
  },
};

function xmlEscape(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Deterministic barcode bar widths for visual coupon cards & vector exports.
 */
export function computeBarcodePattern(code, count = 30) {
  const widths = [];
  let hash = 2166136261;
  const text = String(code || 'COUPON');
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < count; i++) {
    const bit = (hash >>> (i % 24)) & 3;
    widths.push(bit === 0 ? 2 : bit === 1 ? 3.5 : 5);
    hash = Math.imul(hash ^ (i + 17), 2654435761);
  }
  return widths;
}

/**
 * Builds a clean, editable vector SVG of the full coupon card (800x320)
 * ready to import into Canva, Figma, Illustrator, or print workflows.
 */
export function buildVoucherSVG(record, themeId = 'aurora', brand = null) {
  const theme = CARD_THEMES[themeId] || CARD_THEMES.aurora;
  const campaign = xmlEscape((record.campaignName || 'PROMO CAMPAIGN').toUpperCase());
  const discount = xmlEscape(record.discountLabel || 'Full Scholarship');
  const code = xmlEscape(record.code || 'CODE-XXXX');
  const expiry = xmlEscape(record.expiresAt ? `Expires ${record.expiresAt}` : 'No expiration');
  const usage = xmlEscape(record.usageLimit > 1 ? `Up to ${record.usageLimit} uses` : 'Single use');

  const bars = computeBarcodePattern(record.code, 28);
  let barX = 516;
  const barRects = bars
    .map((w) => {
      const rect = `<rect x="${barX.toFixed(1)}" y="206" width="${w}" height="34" rx="1" fill="#0f172a"/>`;
      barX += w + 3.2;
      return rect;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="320" viewBox="0 0 800 320" fill="none">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="800" y2="320" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${theme.stops[0]}"/>
      <stop offset="55%" stop-color="${theme.stops[1]}"/>
      <stop offset="100%" stop-color="${theme.stops[2]}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.2" cy="0.1" r="0.8">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <mask id="ticketMask">
      <rect width="800" height="320" rx="28" fill="#ffffff"/>
      <circle cx="448" cy="0" r="20" fill="#000000"/>
      <circle cx="448" cy="320" r="20" fill="#000000"/>
    </mask>
  </defs>

  <g mask="url(#ticketMask)">
    <rect width="800" height="320" fill="url(#bgGrad)"/>
    <rect width="800" height="320" fill="url(#glow)"/>
    <rect x="1" y="1" width="798" height="318" rx="27" stroke="#ffffff" stroke-opacity="0.18" stroke-width="2"/>

    <!-- Dashed Divider -->
    <line x1="448" y1="28" x2="448" y2="292" stroke="#ffffff" stroke-opacity="0.32" stroke-width="2.5" stroke-dasharray="8 8"/>

    ${brand && brand.logoDataUrl ? `<image x="44" y="30" width="${Math.round((brand.logoSize || 44) * 2.6)}" height="${brand.logoSize || 44}" href="${brand.logoDataUrl}" preserveAspectRatio="xMinYMid meet"/>` : ''}
    ${brand && brand.name ? `<text x="${brand.logoDataUrl ? 44 + Math.round((brand.logoSize || 44) * 2.6) + 14 : 44}" y="${30 + Math.round((brand.logoSize || 44) * 0.68)}" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Inter, sans-serif" font-size="22" font-weight="800">${xmlEscape(brand.name)}</text>` : ''}

    <!-- Left Offer Section -->
    <rect x="44" y="52" width="240" height="30" rx="15" fill="#ffffff" fill-opacity="0.16"/>
    <text x="60" y="72" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Inter, sans-serif" font-size="13" font-weight="700" letter-spacing="1.4">${campaign.slice(0, 26)}</text>

    <text x="44" y="172" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Inter, sans-serif" font-size="68" font-weight="800" letter-spacing="-2">${discount}</text>

    <text x="44" y="232" fill="${theme.accent}" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Inter, sans-serif" font-size="16" font-weight="600">${expiry}  •  ${usage}</text>
    <text x="44" y="266" fill="#ffffff" fill-opacity="0.65" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Inter, sans-serif" font-size="13">Apply code at checkout to redeem offer</text>

    <!-- Right Code & Barcode Section -->
    <text x="624" y="88" text-anchor="middle" fill="#ffffff" fill-opacity="0.75" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Inter, sans-serif" font-size="12" font-weight="700" letter-spacing="2.2">PROMO CODE</text>

    <rect x="488" y="106" width="272" height="62" rx="14" fill="#ffffff" fill-opacity="0.14" stroke="#ffffff" stroke-opacity="0.38" stroke-width="1.5"/>
    <text x="624" y="145" text-anchor="middle" fill="#ffffff" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="22" font-weight="700" letter-spacing="1.5">${code}</text>

    <rect x="498" y="196" width="252" height="54" rx="10" fill="#ffffff" fill-opacity="0.96"/>
    ${barRects}
  </g>
</svg>`;
}

/**
 * Builds a transparent-background Code + Barcode SVG badge (460x180)
 * ideal for dropping directly onto custom Canva/Figma templates.
 */
export function buildCodeBadgeSVG(record) {
  const code = xmlEscape(record.code || 'CODE-XXXX');
  const discount = xmlEscape(record.discountLabel || 'SPECIAL OFFER');
  const bars = computeBarcodePattern(record.code, 34);
  let barX = 48;
  const barRects = bars
    .map((w) => {
      const rect = `<rect x="${barX.toFixed(1)}" y="108" width="${w}" height="38" rx="1" fill="#0f172a"/>`;
      barX += w + 3.6;
      return rect;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="460" height="180" viewBox="0 0 460 180" fill="none">
  <rect x="8" y="8" width="444" height="164" rx="20" fill="#ffffff" stroke="#0f172a" stroke-width="2" stroke-dasharray="8 6"/>
  <text x="230" y="38" text-anchor="middle" fill="#4f46e5" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Inter, sans-serif" font-size="12" font-weight="800" letter-spacing="2">USE CODE • ${discount}</text>
  <text x="230" y="84" text-anchor="middle" fill="#0f172a" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="30" font-weight="800" letter-spacing="2">${code}</text>
  ${barRects}
</svg>`;
}


function wrapText(text, maxChars) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars && line) { lines.push(line); line = w; }
    else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  return lines;
}

export function buildScholarshipSVG(record, fields = {}, brand = null) {
  const accent = fields.accent || '#3ee06f';
  const bg = fields.bg || '#04141f';
  const panel = fields.panel || '#06202e';
  const ink = fields.ink || '#ffffff';
  const muted = fields.muted || '#cfe8d8';
  const subtitle = xmlEscape(fields.subtitle || 'Student Ambassador Exclusive');
  const titleLines = wrapText((fields.title || 'SCHOLARSHIP COUPON').toUpperCase(), 14);
  const descLines = wrapText(fields.description || '', 52);
  const label = xmlEscape(fields.holderLabel || 'SA Name');
  const holder = xmlEscape(fields.holderName || record.code || 'Name');
  const valid = xmlEscape(fields.validUntil || '31 Dec 2026');
  const upload = xmlEscape(fields.uploadAt || 'www.example.com');
  const termLines = wrapText(fields.terms || '', 62);
  const footer = xmlEscape(fields.footer || '');
  const brandName = xmlEscape((brand && brand.name) || '');
  const titleSvg = titleLines.map((l, i) => `<text x="400" y="${300 + i * 86}" text-anchor="middle" fill="${accent}" font-family="Arial, Helvetica, sans-serif" font-size="80" font-weight="900" letter-spacing="1">${xmlEscape(l)}</text>`).join('');
  const descY = 300 + titleLines.length * 86 + 190;
  const descSvg = descLines.map((l, i) => `<text x="400" y="${descY + i * 34}" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="25">${xmlEscape(l)}</text>`).join('');
  const labelY = descY + descLines.length * 34 + 70;
  const termsY = labelY + 330;
  const termSvg = termLines.map((l, i) => `<text x="400" y="${termsY + 56 + i * 28}" text-anchor="middle" fill="${muted}" font-family="Arial, Helvetica, sans-serif" font-size="20">${xmlEscape(l)}</text>`).join('');
  const logoSvg = brand && brand.logoDataUrl
    ? `<image x="${400 - Math.round((brand.logoSize || 44) * 1.3)}" y="56" width="${Math.round((brand.logoSize || 44) * 2.6)}" height="${brand.logoSize || 44}" href="${brand.logoDataUrl}" preserveAspectRatio="xMidYMid meet"/>`
    : '';
  const badgeLogo = brand && brand.logoDataUrl
    ? `<image x="352" y="${descY - 196}" width="96" height="72" href="${brand.logoDataUrl}" preserveAspectRatio="xMidYMid meet"/>`
    : `<text x="400" y="${descY - 138}" text-anchor="middle" fill="${accent}" font-size="64">★</text>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1420" viewBox="0 0 800 1420">
  <rect width="800" height="1420" fill="${bg}"/>
  <rect x="18" y="18" width="764" height="1384" rx="36" fill="none" stroke="${accent}" stroke-width="5"/>
  <rect x="34" y="34" width="732" height="1352" rx="28" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
  ${logoSvg}
  ${brandName ? `<text x="400" y="${120 + (brand.logoSize || 44)}" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="800" letter-spacing="2">${brandName.toUpperCase()}</text>` : ''}
  <text x="400" y="238" text-anchor="middle" fill="${accent}" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="600">${subtitle}</text>
  ${titleSvg}
  <line x1="90" y1="${descY - 160}" x2="300" y2="${descY - 160}" stroke="${accent}" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.1 22"/>
  <line x1="500" y1="${descY - 160}" x2="710" y2="${descY - 160}" stroke="${accent}" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.1 22"/>
  <circle cx="400" cy="${descY - 160}" r="76" fill="${panel}" stroke="${accent}" stroke-width="4"/>
  ${badgeLogo}
  ${descSvg}
  <text x="400" y="${labelY}" text-anchor="middle" fill="${accent}" font-family="Arial, Helvetica, sans-serif" font-size="52" font-weight="800">${label}</text>
  <rect x="110" y="${labelY + 36}" width="580" height="104" rx="28" fill="${panel}" stroke="${accent}" stroke-width="4"/>
  <text x="400" y="${labelY + 104}" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="44" font-weight="700">${holder}</text>
  <text x="255" y="${labelY + 230}" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700">Valid Until</text>
  <text x="255" y="${labelY + 272}" text-anchor="middle" fill="${accent}" font-family="Arial, Helvetica, sans-serif" font-size="28">${valid}</text>
  <line x1="400" y1="${labelY + 196}" x2="400" y2="${labelY + 282}" stroke="${accent}" stroke-opacity="0.6" stroke-width="2"/>
  <text x="545" y="${labelY + 230}" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700">Upload at</text>
  <text x="545" y="${labelY + 272}" text-anchor="middle" fill="${accent}" font-family="Arial, Helvetica, sans-serif" font-size="28">${upload}</text>
  <text x="400" y="${termsY}" text-anchor="middle" fill="${accent}" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="700">Terms &amp; Conditions</text>
  ${termSvg}
  ${footer ? `<text x="400" y="1352" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700">${footer}</text>` : ''}
</svg>`;
}
