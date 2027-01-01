import {
  PRESETS,
  calculateEntropy,
  generateSingleCode,
  generateBatch,
  formatDiscountLabel,
  exportToCSV,
  exportToCanvaCSV,
  exportToJSON,
  exportToTXT,
  buildVoucherSVG,
  buildCodeBadgeSVG,
  buildScholarshipSVG,
} from './generator.js';

const STORAGE_KEY_HISTORY = 'voucherforge_history_v1';
const STORAGE_KEY_THEME = 'voucherforge_theme_v1';
const STORAGE_KEY_CARD_THEME = 'voucherforge_card_theme_v1';
const STORAGE_KEY_BRAND = 'coupon_generator_brand_v1';
const STORAGE_KEY_SCHOLARSHIP = 'coupon_generator_scholarship_v1';
const STORAGE_KEY_BRANDKIT = 'coupon_generator_brandkit_v1';
const PAGE_SIZE = 50;

const state = {
  mode: 'standard',
  cardTheme: 'aurora',
  brand: { logoDataUrl: null, name: '', logoSize: 44 },
  format: 'scholarship',
  scholarship: {
    subtitle: 'Student Ambassador Exclusive',
    title: 'SCHOLARSHIP COUPON',
    description: 'This certifies that the holder of this coupon is eligible to receive a full scholarship toward any selected beginner course provided on the education platform.',
    holderLabel: 'SA Name',
    holderName: '',
    validUntil: '31 Dec 2026',
    uploadAt: '',
    terms: 'This coupon is valid for redemption until the expiry date. To redeem, upload this entire image via the payment section on the platform. Non-exchangeable for cash or other benefits.',
    footer: '',
    accent: '#a87c1f',
  },
  codes: [],
  selectedCodeId: null,
  filterStatus: 'all',
  searchQuery: '',
  page: 1,
  history: [],
};

// DOM References
const el = {
  presetChips: document.getElementById('presetChips'),
  modeTabs: document.querySelectorAll('.seg-btn'),
  standardControls: document.getElementById('standardControls'),
  patternControls: document.getElementById('patternControls'),

  prefixInput: document.getElementById('prefixInput'),
  suffixInput: document.getElementById('suffixInput'),
  lengthRange: document.getElementById('lengthRange'),
  lengthVal: document.getElementById('lengthVal'),
  segmentSize: document.getElementById('segmentSize'),
  separatorSelect: document.getElementById('separatorSelect'),
  chkUppercase: document.getElementById('chkUppercase'),
  chkLowercase: document.getElementById('chkLowercase'),
  chkNumbers: document.getElementById('chkNumbers'),
  chkAmbiguous: document.getElementById('chkAmbiguous'),
  patternInput: document.getElementById('patternInput'),

  campaignName: document.getElementById('campaignName'),
  discountType: document.getElementById('discountType'),
  discountValue: document.getElementById('discountValue'),
  discountValueField: document.getElementById('discountValueField'),
  quantityInput: document.getElementById('quantityInput'),
  usageLimitInput: document.getElementById('usageLimitInput'),
  expiryInput: document.getElementById('expiryInput'),

  sampleCode: document.getElementById('sampleCode'),
  entropyBadge: document.getElementById('entropyBadge'),
  refreshSampleBtn: document.getElementById('refreshSampleBtn'),
  errorBanner: document.getElementById('errorBanner'),
  generateBtn: document.getElementById('generateBtn'),

  voucherCard: document.getElementById('voucherCard'),
  cardThemeSwatches: document.getElementById('cardThemeSwatches'),
  cardCampaign: document.getElementById('cardCampaign'),
  cardDiscount: document.getElementById('cardDiscount'),
  cardExpiry: document.getElementById('cardExpiry'),
  cardUsage: document.getElementById('cardUsage'),
  cardCode: document.getElementById('cardCode'),
  cardCodeBtn: document.getElementById('cardCodeBtn'),
  cardBarcode: document.getElementById('cardBarcode'),
  downloadPngBtn: document.getElementById('downloadPngBtn'),
  downloadSvgBtn: document.getElementById('downloadSvgBtn'),
  downloadBadgeSvgBtn: document.getElementById('downloadBadgeSvgBtn'),
  printCardBtn: document.getElementById('printCardBtn'),
  cardBrand: document.getElementById('cardBrand'),
  cardLogo: document.getElementById('cardLogo'),
  cardBrandName: document.getElementById('cardBrandName'),
  logoInput: document.getElementById('logoInput'),
  uploadLogoBtn: document.getElementById('uploadLogoBtn'),
  removeLogoBtn: document.getElementById('removeLogoBtn'),
  brandNameInput: document.getElementById('brandNameInput'),
  logoSizeRange: document.getElementById('logoSizeRange'),
  formatBtns: document.querySelectorAll('.format-btn'),
  scholarshipCard: document.getElementById('scholarshipCard'),
  scholarshipFields: document.getElementById('scholarshipFields'),
  schLogo: document.getElementById('schLogo'),
  schBrand: document.getElementById('schBrand'),
  schBadgeStar: document.getElementById('schBadgeStar'),
  schBadgeLogo: document.getElementById('schBadgeLogo'),
  schSubtitle: document.getElementById('schSubtitle'),
  schTitle: document.getElementById('schTitle'),
  schDesc: document.getElementById('schDesc'),
  schLabel: document.getElementById('schLabel'),
  schHolder: document.getElementById('schHolder'),
  schValid: document.getElementById('schValid'),
  schUpload: document.getElementById('schUpload'),
  schTerms: document.getElementById('schTerms'),
  schFooter: document.getElementById('schFooter'),
  schAccent: document.getElementById('schAccent'),
  exportCanvaSvgBtn: document.getElementById('exportCanvaSvgBtn'),
  exportToCanvaBtn: document.getElementById('exportToCanvaBtn'),
  exportCanvaCsvBtn: document.getElementById('exportCanvaCsvBtn'),
  downloadSchPngBtn: document.getElementById('downloadSchPngBtn'),
  downloadSchJpegBtn: document.getElementById('downloadSchJpegBtn'),
  brandKitInput: document.getElementById('brandKitInput'),
  brandKitUploadBtn: document.getElementById('brandKitUploadBtn'),
  brandKitGallery: document.getElementById('brandKitGallery'),
  brandKitSwatches: document.getElementById('brandKitSwatches'),
  brandKitColorInput: document.getElementById('brandKitColorInput'),
  brandKitAddColorBtn: document.getElementById('brandKitAddColorBtn'),

  statTotal: document.getElementById('statTotal'),
  statActive: document.getElementById('statActive'),
  statRedeemed: document.getElementById('statRedeemed'),

  redeemForm: document.getElementById('redeemForm'),
  redeemInput: document.getElementById('redeemInput'),
  redeemResult: document.getElementById('redeemResult'),

  searchInput: document.getElementById('searchInput'),
  statusFilter: document.getElementById('statusFilter'),
  exportCanvaBtn: document.getElementById('exportCanvaBtn'),
  copyAllBtn: document.getElementById('copyAllBtn'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  exportTxtBtn: document.getElementById('exportTxtBtn'),

  codeTableBody: document.getElementById('codeTableBody'),
  emptyState: document.getElementById('emptyState'),
  paginationInfo: document.getElementById('paginationInfo'),
  prevPageBtn: document.getElementById('prevPageBtn'),
  nextPageBtn: document.getElementById('nextPageBtn'),

  historyBtn: document.getElementById('historyBtn'),
  historyCount: document.getElementById('historyCount'),
  historyOverlay: document.getElementById('historyOverlay'),
  closeHistoryBtn: document.getElementById('closeHistoryBtn'),
  historyList: document.getElementById('historyList'),
  clearHistoryBtn: document.getElementById('clearHistoryBtn'),

  themeToggle: document.getElementById('themeToggle'),
  toastContainer: document.getElementById('toastContainer'),
};

function getOptions() {
  return {
    mode: state.mode,
    prefix: el.prefixInput.value,
    suffix: el.suffixInput.value,
    length: Number(el.lengthRange.value),
    segmentSize: Number(el.segmentSize.value),
    separator: el.separatorSelect.value,
    uppercase: el.chkUppercase.checked,
    lowercase: el.chkLowercase.checked,
    numbers: el.chkNumbers.checked,
    excludeAmbiguous: el.chkAmbiguous.checked,
    pattern: el.patternInput.value,
    campaignName: el.campaignName.value,
    discountType: el.discountType.value,
    discountValue: el.discountValue.value,
    quantity: Number(el.quantityInput.value),
    usageLimit: Number(el.usageLimitInput.value),
    expiresAt: el.expiryInput.value,
  };
}

function showError(message) {
  if (!message) {
    el.errorBanner.classList.add('hidden');
    el.errorBanner.textContent = '';
    return;
  }
  el.errorBanner.textContent = message;
  el.errorBanner.classList.remove('hidden');
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  el.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, 2200);
}

async function copyText(text, label = 'Copied to clipboard') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
    showToast(label);
  }
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function renderBarcode(code) {
  el.cardBarcode.innerHTML = '';
  const bars = 28;
  let hash = 2166136261;
  for (let i = 0; i < code.length; i++) {
    hash ^= code.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < bars; i++) {
    const span = document.createElement('span');
    const bit = (hash >>> (i % 24)) & 3;
    span.style.width = `${bit === 0 ? 1 : bit === 1 ? 2 : 3}px`;
    el.cardBarcode.appendChild(span);
    hash = Math.imul(hash ^ (i + 17), 2654435761);
  }
}

function updateLivePreview() {
  const opts = getOptions();
  el.lengthVal.textContent = `${opts.length} chars`;

  const hideVal = ['shipping','bogo','scholarship'].includes(opts.discountType);
  el.discountValueField.classList.toggle('hidden', hideVal);

  const entropy = calculateEntropy(opts);
  const ratingMap = {
    invalid: 'Invalid',
    low: 'Low',
    moderate: 'Moderate',
    strong: 'Strong',
    cryptographic: 'Ultra-Secure',
  };
  el.entropyBadge.className = `entropy-badge ${entropy.rating}`;
  el.entropyBadge.textContent =
    entropy.rating === 'invalid'
      ? 'Invalid format'
      : `${ratingMap[entropy.rating]} • ${entropy.bits} bits`;

  try {
    const sample = generateSingleCode(opts);
    el.sampleCode.textContent = sample;
    showError('');
    if (!state.codes.length) {
      renderVoucherCard({
        code: sample,
        campaignName: opts.campaignName || 'Scholarship',
        discountLabel: formatDiscountLabel(opts.discountType, opts.discountValue),
        expiresAt: opts.expiresAt,
        usageLimit: opts.usageLimit,
      });
    }
  } catch (err) {
    el.sampleCode.textContent = '—';
    showError(err.message);
  }
}

function renderVoucherCard(record) {
  if (!record) return;
  el.cardCampaign.textContent = (record.campaignName || 'Scholarship').toUpperCase();
  el.cardDiscount.textContent = record.discountLabel;
  el.cardExpiry.textContent = record.expiresAt ? `Expires ${record.expiresAt}` : 'No expiration';
  el.cardUsage.textContent =
    record.usageLimit > 1 ? `Up to ${record.usageLimit} uses` : 'Single use';
  el.cardCode.textContent = record.code;
  renderBarcode(record.code);
  if (typeof renderScholarship === 'function' && el.scholarshipCard) renderScholarship();
}

function getFilteredCodes() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.codes.filter((item) => {
    if (state.filterStatus !== 'all' && item.status !== state.filterStatus) return false;
    if (q && !item.code.toLowerCase().includes(q) && !item.campaignName.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
}

function renderStats() {
  const total = state.codes.length;
  const redeemed = state.codes.filter((c) => c.status === 'redeemed').length;
  const active = total - redeemed;

  el.statTotal.textContent = total.toLocaleString();
  el.statActive.textContent = active.toLocaleString();
  el.statRedeemed.textContent = redeemed.toLocaleString();

  const hasCodes = total > 0;
  el.exportCanvaBtn.disabled = !hasCodes;
  el.copyAllBtn.disabled = !hasCodes;
  el.exportCsvBtn.disabled = !hasCodes;
  el.exportJsonBtn.disabled = !hasCodes;
  el.exportTxtBtn.disabled = !hasCodes;
}

function renderTable() {
  renderStats();
  const filtered = getFilteredCodes();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  state.page = Math.min(state.page, totalPages);

  const start = (state.page - 1) * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);

  el.codeTableBody.innerHTML = '';

  if (!slice.length) {
    el.emptyState.classList.remove('hidden');
    el.paginationInfo.textContent = 'Showing 0 codes';
    el.prevPageBtn.disabled = true;
    el.nextPageBtn.disabled = true;
    return;
  }

  el.emptyState.classList.add('hidden');
  const fragment = document.createDocumentFragment();

  slice.forEach((item, idx) => {
    const tr = document.createElement('tr');
    if (item.id === state.selectedCodeId) tr.classList.add('selected-row');

    const statusLabel = item.status === 'redeemed' ? 'Redeemed' : 'Active';

    tr.innerHTML = `
      <td>${start + idx + 1}</td>
      <td><span class="code-cell" data-action="preview" data-id="${item.id}" title="Click to preview card">${escapeHtml(item.code)}</span></td>
      <td>${escapeHtml(item.discountLabel)}</td>
      <td><span class="status-badge ${item.status}">${statusLabel}</span></td>
      <td>${item.uses} / ${item.usageLimit}</td>
      <td>${item.expiresAt ? escapeHtml(item.expiresAt) : '—'}</td>
      <td class="align-right">
        <div class="row-actions">
          <button type="button" class="action-btn" data-action="copy" data-id="${item.id}">Copy</button>
          <button type="button" class="action-btn" data-action="toggle" data-id="${item.id}">
            ${item.status === 'redeemed' ? 'Reset' : 'Redeem'}
          </button>
        </div>
      </td>
    `;
    fragment.appendChild(tr);
  });

  el.codeTableBody.appendChild(fragment);

  const end = Math.min(start + PAGE_SIZE, filtered.length);
  el.paginationInfo.textContent = `Showing ${start + 1}–${end} of ${filtered.length.toLocaleString()} codes (Page ${state.page}/${totalPages})`;
  el.prevPageBtn.disabled = state.page <= 1;
  el.nextPageBtn.disabled = state.page >= totalPages;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function setMode(mode) {
  state.mode = mode;
  el.modeTabs.forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  el.standardControls.classList.toggle('hidden', mode !== 'standard');
  el.patternControls.classList.toggle('hidden', mode !== 'pattern');
  updateLivePreview();
}

function applyPreset(presetId) {
  const preset = PRESETS[presetId];
  if (!preset) return;

  el.presetChips.querySelectorAll('.chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.preset === presetId);
  });

  setMode(preset.mode);
  el.campaignName.value = preset.campaignName;
  el.discountType.value = preset.discountType;
  el.discountValue.value = preset.discountValue;
  el.quantityInput.value = preset.quantity;
  el.chkAmbiguous.checked = Boolean(preset.excludeAmbiguous);

  if (preset.mode === 'standard') {
    el.prefixInput.value = preset.prefix || '';
    el.suffixInput.value = preset.suffix || '';
    el.lengthRange.value = preset.length;
    el.segmentSize.value = String(preset.segmentSize ?? 0);
    el.separatorSelect.value = preset.separator ?? '-';
    el.chkUppercase.checked = Boolean(preset.uppercase);
    el.chkLowercase.checked = Boolean(preset.lowercase);
    el.chkNumbers.checked = Boolean(preset.numbers);
  } else {
    el.patternInput.value = preset.pattern || 'PROMO-@@@@-####';
  }

  updateLivePreview();
}

function handleGenerate() {
  const opts = getOptions();
  try {
    const batch = generateBatch(opts);
    showError('');
    state.codes = batch;
    state.selectedCodeId = batch[0]?.id || null;
    state.page = 1;
    el.redeemResult.textContent = '';
    el.redeemResult.className = 'redeem-result';

    renderVoucherCard(batch[0]);
    renderTable();
    saveBatchToHistory(batch);
    showToast(`Generated ${batch.length.toLocaleString()} unique coupon codes`);
  } catch (err) {
    showError(err.message);
  }
}

function redeemCodeByValue(rawInput) {
  const target = rawInput.trim();
  if (!target) {
    el.redeemResult.className = 'redeem-result err';
    el.redeemResult.textContent = 'Enter a coupon code to validate.';
    return;
  }

  const found = state.codes.find((c) => c.code.toLowerCase() === target.toLowerCase());
  if (!found) {
    el.redeemResult.className = 'redeem-result err';
    el.redeemResult.textContent = `Code "${target}" was not found in the active batch.`;
    return;
  }

  if (found.expiresAt) {
    const today = new Date().toISOString().slice(0, 10);
    if (found.expiresAt < today) {
      el.redeemResult.className = 'redeem-result err';
      el.redeemResult.textContent = `Code ${found.code} expired on ${found.expiresAt}.`;
      return;
    }
  }

  if (found.uses >= found.usageLimit) {
    el.redeemResult.className = 'redeem-result warn';
    el.redeemResult.textContent = `Code ${found.code} has already reached its usage limit (${found.uses}/${found.usageLimit}).`;
    return;
  }

  found.uses += 1;
  if (found.uses >= found.usageLimit) {
    found.status = 'redeemed';
    found.redeemedAt = new Date().toISOString();
  }

  state.selectedCodeId = found.id;
  renderVoucherCard(found);
  renderTable();
  syncActiveBatchInHistory();

  el.redeemResult.className = 'redeem-result ok';
  el.redeemResult.textContent = `Applied ${found.discountLabel} with ${found.code} (${found.uses}/${found.usageLimit} uses).`;
}

// Local History Persistence
function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    state.history = raw ? JSON.parse(raw) : [];
  } catch {
    state.history = [];
  }
  renderHistory();
}

function persistHistory() {
  try {
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(state.history.slice(0, 15)));
  } catch {
    // Ignore storage quota issues for massive batches
  }
  renderHistory();
}

function saveBatchToHistory(batch) {
  if (!batch.length) return;
  const entry = {
    id: `batch-${Date.now()}`,
    campaignName: batch[0].campaignName,
    discountLabel: batch[0].discountLabel,
    createdAt: batch[0].createdAt,
    count: batch.length,
    // Store up to 500 codes per history entry to stay well within localStorage limits
    codes: batch.slice(0, 500),
    truncated: batch.length > 500,
  };
  state.history.unshift(entry);
  state.history = state.history.slice(0, 15);
  persistHistory();
}

function syncActiveBatchInHistory() {
  if (!state.history.length || !state.codes.length) return;
  const latest = state.history[0];
  if (latest.codes[0]?.id === state.codes[0]?.id) {
    latest.codes = state.codes.slice(0, 500);
    persistHistory();
  }
}

function renderHistory() {
  el.historyCount.textContent = state.history.length ? `(${state.history.length})` : '';
  el.historyList.innerHTML = '';

  if (!state.history.length) {
    el.historyList.innerHTML =
      '<div class="empty-state"><p>No saved campaigns yet. Generate a batch to save it automatically.</p></div>';
    return;
  }

  state.history.forEach((entry) => {
    const div = document.createElement('div');
    div.className = 'history-item';
    const dateStr = new Date(entry.createdAt).toLocaleString();
    div.innerHTML = `
      <div class="history-item-top">
        <span class="history-title">${escapeHtml(entry.campaignName)}</span>
        <span class="pill-count">${escapeHtml(entry.discountLabel)}</span>
      </div>
      <div class="history-meta">
        <span>${entry.count.toLocaleString()} codes${entry.truncated ? ' (first 500 saved)' : ''}</span>
        <span>${escapeHtml(dateStr)}</span>
      </div>
    `;
    div.addEventListener('click', () => {
      state.codes = structuredClone(entry.codes);
      state.selectedCodeId = state.codes[0]?.id || null;
      state.page = 1;
      renderVoucherCard(state.codes[0]);
      renderTable();
      closeHistoryDrawer();
      showToast(`Loaded "${entry.campaignName}"`);
    });
    el.historyList.appendChild(div);
  });
}

function openHistoryDrawer() {
  el.historyOverlay.classList.remove('hidden');
  el.historyOverlay.setAttribute('aria-hidden', 'false');
}

function closeHistoryDrawer() {
  el.historyOverlay.classList.add('hidden');
  el.historyOverlay.setAttribute('aria-hidden', 'true');
}

function getActiveRecordForExport() {
  const selected = state.codes.find((c) => c.id === state.selectedCodeId) || state.codes[0];
  if (selected) return selected;
  const opts = getOptions();
  return {
    code: el.cardCode.textContent || 'PROMO-XXXX',
    campaignName: opts.campaignName || 'Scholarship',
    discountLabel: formatDiscountLabel(opts.discountType, opts.discountValue),
    expiresAt: opts.expiresAt,
    usageLimit: opts.usageLimit,
  };
}

function setCardTheme(themeId) {
  state.cardTheme = themeId;
  el.voucherCard.setAttribute('data-card-theme', themeId);
  el.cardThemeSwatches.querySelectorAll('.swatch').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cardTheme === themeId);
  });
  localStorage.setItem(STORAGE_KEY_CARD_THEME, themeId);
}

function renderBrand() {
  const has = Boolean(state.brand.logoDataUrl || state.brand.name);
  el.cardBrand.hidden = !has;
  el.cardLogo.hidden = !state.brand.logoDataUrl;
  if (state.brand.logoDataUrl) el.cardLogo.src = state.brand.logoDataUrl;
  el.cardLogo.style.height = `${state.brand.logoSize}px`;
  el.cardBrandName.textContent = state.brand.name || '';
  el.removeLogoBtn.hidden = !state.brand.logoDataUrl;
  el.uploadLogoBtn.textContent = state.brand.logoDataUrl ? 'Change logo' : 'Upload logo';
  renderScholarship();
}
function saveBrand() {
  try { localStorage.setItem(STORAGE_KEY_BRAND, JSON.stringify(state.brand)); } catch (e) { /* logo too large to save; keep for session */ }
  renderBrand();
}
function loadBrand() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_BRAND) || 'null');
    if (saved) state.brand = { ...state.brand, ...saved };
  } catch (e) { /* ignore */ }
  el.brandNameInput.value = state.brand.name || '';
  el.logoSizeRange.value = state.brand.logoSize || 44;
  renderBrand();
}
function handleLogoFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { showToast('Please choose an image file for the logo'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const max = 512;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      if (scale >= 1 && file.size < 400000) {
        state.brand.logoDataUrl = reader.result;
      } else {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        state.brand.logoDataUrl = canvas.toDataURL('image/png');
      }
      saveBrand();
      showToast('Brand logo added');
    };
    img.onerror = () => showToast('Could not read that logo image');
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

const SCH_THEMES = {
  navy:    { bg: '#04141f', panel: '#06202e', accent: '#39f88f', ink: '#ffffff', muted: '#cfe8d8' },
  ink:     { bg: '#171310', panel: '#241d16', accent: '#d9a83c', ink: '#f2e9d8', muted: '#b8a888' },
  emerald: { bg: '#0d2b1a', panel: '#143a24', accent: '#99ee22', ink: '#ffffff', muted: '#cfe8d8' },
  clay:    { bg: '#33180c', panel: '#47220f', accent: '#f38d2d', ink: '#fff4e8', muted: '#ecd9c4' },
  teal:    { bg: '#0a2e3a', panel: '#103f4f', accent: '#3ec6e0', ink: '#ffffff', muted: '#c8e6ee' },
  pearl:   { bg: '#f8f6f1', panel: '#fffefa', accent: '#a87c1f', ink: '#211a10', muted: '#6f6450' },
};
function setSchTheme(themeId) {
  const t = SCH_THEMES[themeId] || SCH_THEMES.navy;
  state.scholarship.theme = themeId;
  Object.assign(state.scholarship, { bg: t.bg, panel: t.panel, accent: t.accent, ink: t.ink, muted: t.muted });
  el.schAccent.value = t.accent;
  document.querySelectorAll('#schThemeSwatches .swatch').forEach((b) => b.classList.toggle('active', b.dataset.schTheme === themeId));
  saveScholarship();
}
function renderScholarship() {
  const f = state.scholarship;
  const card = el.scholarshipCard;
  if (!card) return;
  card.setAttribute('data-sch-theme', f.theme || 'navy');
  card.style.setProperty('--accent', f.accent || '#a87c1f');
  card.style.setProperty('--sch-bg', f.bg || '#04141f');
  card.style.setProperty('--sch-panel', f.panel || '#06202e');
  card.style.setProperty('--sch-ink', f.ink || '#ffffff');
  card.style.setProperty('--sch-muted', f.muted || '#cfe8d8');
  document.querySelectorAll('#schThemeSwatches .swatch').forEach((b) => b.classList.toggle('active', b.dataset.schTheme === (f.theme || 'navy')));
  el.schLogo.hidden = !state.brand.logoDataUrl;
  if (state.brand.logoDataUrl) el.schLogo.src = state.brand.logoDataUrl;
  el.schBadgeLogo.hidden = !state.brand.logoDataUrl;
  el.schBadgeStar.hidden = Boolean(state.brand.logoDataUrl);
  if (state.brand.logoDataUrl) el.schBadgeLogo.src = state.brand.logoDataUrl;
  el.schBrand.textContent = state.brand.name || '';
  document.getElementById('schSubtitleOut').textContent = f.subtitle;
  document.getElementById('schTitleOut').textContent = f.title;
  document.getElementById('schDescOut').textContent = f.description;
  document.getElementById('schLabelOut').textContent = f.holderLabel;
  document.getElementById('schHolderOut').textContent = f.holderName || el.cardCode.textContent || 'Name';
  document.getElementById('schValidOut').textContent = f.validUntil;
  document.getElementById('schUploadOut').textContent = f.uploadAt;
  document.getElementById('schTermsOut').textContent = f.terms;
  document.getElementById('schFooterOut').textContent = f.footer;
}
function saveScholarship() {
  try { localStorage.setItem(STORAGE_KEY_SCHOLARSHIP, JSON.stringify(state.scholarship)); } catch (e) { /* ignore */ }
  renderScholarship();
}
function loadScholarship() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_SCHOLARSHIP) || 'null');
    if (saved) { state.scholarship = { ...state.scholarship, ...saved }; if(state.scholarship.uploadAt==='www.example.com') state.scholarship.uploadAt=''; if(state.scholarship.footer==='@yourbrand') state.scholarship.footer=''; }
  } catch (e) { /* ignore */ }
  const f = state.scholarship;
  el.schSubtitle.value = f.subtitle; el.schTitle.value = f.title; el.schDesc.value = f.description;
  el.schLabel.value = f.holderLabel; el.schHolder.value = f.holderName; el.schValid.value = f.validUntil;
  el.schUpload.value = f.uploadAt; el.schTerms.value = f.terms; el.schFooter.value = f.footer;
  el.schAccent.value = f.accent || '#a87c1f';
  renderScholarship();
}
function setFormat(format) {
  const lbl=document.getElementById('exportZoneLabel'); if(lbl) lbl.textContent = format==='scholarship' ? 'Export this coupon' : 'Export this ticket';
  const th=document.getElementById('themeSwatchesWrap'); if(th) th.hidden = format!=='ticket';
  const sth=document.getElementById('schThemeWrap'); if(sth) sth.hidden = format!=='scholarship';
  state.format = format;
  el.formatBtns.forEach((b) => b.classList.toggle('active', b.dataset.format === format));
  el.voucherCard.hidden = format !== 'ticket';
  el.scholarshipCard.hidden = format !== 'scholarship';
  el.scholarshipFields.hidden = format !== 'scholarship';
  renderScholarship();
}
function buildActiveCardSVG(rec) {
  return state.format === 'scholarship'
    ? buildScholarshipSVG(rec, state.scholarship, state.brand)
    : buildVoucherSVG(rec, state.cardTheme, state.brand);
}

const brandKit = { assets: [], colors: ['#a87c1f','#8a6414','#c9a227','#211a10','#6f6450','#f0e3c2','#fffdf8','#7a4a21'] };
function saveBrandKit() {
  try { localStorage.setItem(STORAGE_KEY_BRANDKIT, JSON.stringify(brandKit)); } catch (e) { showToast('Brand Kit storage is full — remove some assets'); }
  renderBrandKit();
}
function loadBrandKit() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_BRANDKIT) || 'null');
    if (saved) { brandKit.assets = saved.assets || []; const neon=['#99ee22','#39f88f','#d6ff3e']; brandKit.colors = (saved.colors||[]).filter(c=>!neon.includes(String(c).toLowerCase())); if(!brandKit.colors.length) brandKit.colors=['#a87c1f','#8a6414','#c9a227','#211a10','#6f6450','#f0e3c2','#fffdf8','#7a4a21']; }
  } catch (e) { /* ignore */ }
  renderBrandKit();
}
function renderBrandKit() {
  el.brandKitGallery.innerHTML = brandKit.assets.length ? '' : '<span class="brandkit-empty">No assets yet — upload logos, icons or graphics.</span>';
  brandKit.assets.forEach((asset, i) => {
    const item = document.createElement('div');
    item.className = 'brandkit-item';
    const img = document.createElement('img');
    img.src = asset.dataUrl; img.alt = asset.name; img.title = `${asset.name} — click to use as logo`;
    img.addEventListener('click', () => { state.brand.logoDataUrl = asset.dataUrl; saveBrand(); showToast(`Logo set: ${asset.name}`); });
    const del = document.createElement('button');
    del.type = 'button'; del.textContent = '×'; del.className = 'brandkit-del'; del.title = 'Remove asset';
    del.addEventListener('click', () => { brandKit.assets.splice(i, 1); saveBrandKit(); });
    const name = document.createElement('span');
    name.textContent = asset.name;
    item.append(img, del, name);
    el.brandKitGallery.appendChild(item);
  });
  el.brandKitSwatches.innerHTML = '';
  brandKit.colors.forEach((color) => {
    const sw = document.createElement('button');
    sw.type = 'button'; sw.className = 'brandkit-swatch'; sw.style.background = color; sw.title = `${color} — click to use as accent`;
    sw.addEventListener('click', () => { state.scholarship.accent = color; el.schAccent.value = color; saveScholarship(); showToast(`Accent color set: ${color}`); });
    el.brandKitSwatches.appendChild(sw);
  });
}
function handleBrandKitFiles(files) {
  [...files].forEach((file) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 512;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        let dataUrl = reader.result;
        if (scale < 1 || file.size >= 400000) {
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL('image/png');
        }
        brandKit.assets.push({ name: file.name, dataUrl });
        saveBrandKit();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function downloadSvgAsPng(svgString, filename, width = 1600, height = 640, mimeType = 'image/png') {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (mimeType === 'image/jpeg') { ctx.fillStyle = '#04141f'; ctx.fillRect(0, 0, width, height); }
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);
    canvas.toBlob((pngBlob) => {
      if (!pngBlob) return;
      const pngUrl = URL.createObjectURL(pngBlob);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(pngUrl), 500);
      showToast(`Downloaded ${filename}`);
    }, mimeType, 0.95);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    showToast('Could not render PNG — try Card SVG instead');
  };
  img.src = url;
}

// Theme
function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEY_THEME);
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  setTheme(theme);

  const savedCardTheme = localStorage.getItem(STORAGE_KEY_CARD_THEME) || 'aurora';
  setCardTheme(savedCardTheme);
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(STORAGE_KEY_THEME, theme);
  document.querySelectorAll('.bg-theme-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.bgTheme === theme);
    btn.setAttribute('aria-pressed', String(btn.dataset.bgTheme === theme));
  });
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  setTheme(current === 'dark' ? 'light' : 'dark');
}

// Event Listeners
function bindEvents() {
  el.presetChips.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (btn) applyPreset(btn.dataset.preset);
  });

  el.modeTabs.forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  const liveInputs = [
    el.prefixInput,
    el.suffixInput,
    el.lengthRange,
    el.segmentSize,
    el.separatorSelect,
    el.chkUppercase,
    el.chkLowercase,
    el.chkNumbers,
    el.chkAmbiguous,
    el.patternInput,
    el.campaignName,
    el.discountType,
    el.discountValue,
    el.usageLimitInput,
    el.expiryInput,
  ];
  liveInputs.forEach((node) => {
    node.addEventListener('input', updateLivePreview);
    node.addEventListener('change', updateLivePreview);
  });

  el.refreshSampleBtn.addEventListener('click', updateLivePreview);
  el.generateBtn.addEventListener('click', handleGenerate);

  el.cardThemeSwatches.addEventListener('click', (e) => {
    const btn = e.target.closest('.swatch');
    if (btn) setCardTheme(btn.dataset.cardTheme);
  });

  el.cardCodeBtn.addEventListener('click', () => {
    copyText(el.cardCode.textContent, `Copied ${el.cardCode.textContent}`);
  });

  el.downloadSvgBtn.addEventListener('click', () => {
    const rec = getActiveRecordForExport();
    const svg = buildActiveCardSVG(rec);
    const filename = `${slugify(rec.code)}-coupon-card.svg`;
    downloadFile(filename, svg, 'image/svg+xml;charset=utf-8');
    showToast(`Downloaded ${filename}`);
  });

  el.downloadBadgeSvgBtn.addEventListener('click', () => {
    const rec = getActiveRecordForExport();
    const svg = buildCodeBadgeSVG(rec);
    const filename = `${slugify(rec.code)}-code-badge.svg`;
    downloadFile(filename, svg, 'image/svg+xml;charset=utf-8');
    showToast(`Downloaded ${filename}`);
  });

  el.downloadPngBtn.addEventListener('click', () => {
    const rec = getActiveRecordForExport();
    const svg = buildActiveCardSVG(rec);
    const filename = `${slugify(rec.code)}-coupon-card.png`;
    if (state.format === 'scholarship') downloadSvgAsPng(svg, filename, 1200, 2130); else downloadSvgAsPng(svg, filename, 1600, 640);
  });

  el.printCardBtn.addEventListener('click', () => window.print());

  el.uploadLogoBtn.addEventListener('click', () => el.logoInput.click());
  el.logoInput.addEventListener('change', () => { handleLogoFile(el.logoInput.files[0]); el.logoInput.value = ''; });
  el.removeLogoBtn.addEventListener('click', () => { state.brand.logoDataUrl = null; saveBrand(); showToast('Brand logo removed'); });
  el.brandNameInput.addEventListener('input', () => { state.brand.name = el.brandNameInput.value.trim(); saveBrand(); });
  el.logoSizeRange.addEventListener('input', () => { state.brand.logoSize = Number(el.logoSizeRange.value); saveBrand(); });
  el.formatBtns.forEach((b) => b.addEventListener('click', () => setFormat(b.dataset.format)));
  el.exportToCanvaBtn.addEventListener('click', () => {
    window.open('https://www.canva.com/brand', '_blank', 'noopener');
    showToast('Opening your Canva Brand Kit — no download needed');
  });
  el.exportCanvaSvgBtn.addEventListener('click', () => {
    const rec = getActiveRecordForExport();
    const svg = buildScholarshipSVG(rec, state.scholarship, state.brand);
    downloadFile('scholarship-coupon-canva.svg', svg, 'image/svg+xml;charset=utf-8');
    showToast('Downloaded scholarship-coupon-canva.svg — upload it in Canva and ungroup to edit');
  });
  el.downloadSchPngBtn.addEventListener('click', () => {
    const rec = getActiveRecordForExport();
    downloadSvgAsPng(buildScholarshipSVG(rec, state.scholarship, state.brand), 'scholarship-coupon.png', 1200, 2130, 'image/png');
  });
  el.downloadSchJpegBtn.addEventListener('click', () => {
    const rec = getActiveRecordForExport();
    downloadSvgAsPng(buildScholarshipSVG(rec, state.scholarship, state.brand), 'scholarship-coupon.jpg', 1200, 2130, 'image/jpeg');
  });
  document.getElementById('schThemeSwatches')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.swatch');
    if (btn) setSchTheme(btn.dataset.schTheme);
  });
  el.brandKitUploadBtn.addEventListener('click', () => el.brandKitInput.click());
  el.brandKitInput.addEventListener('change', () => { handleBrandKitFiles(el.brandKitInput.files); el.brandKitInput.value = ''; });
  el.brandKitAddColorBtn.addEventListener('click', () => {
    const color = el.brandKitColorInput.value;
    if (!brandKit.colors.includes(color)) brandKit.colors.push(color);
    saveBrandKit();
  });
  el.exportCanvaCsvBtn.addEventListener('click', () => {
    const records = state.codes.length ? getFilteredCodes() : [getActiveRecordForExport()];
    const csv = exportToCanvaCSV(records, { ...state.scholarship, brandName: state.brand.name });
    downloadFile('scholarship-coupons-canva-bulk.csv', csv, 'text/csv;charset=utf-8');
    showToast('Downloaded Canva Bulk CSV');
  });
  const schMap = [[el.schSubtitle,'subtitle'],[el.schTitle,'title'],[el.schDesc,'description'],[el.schLabel,'holderLabel'],[el.schHolder,'holderName'],[el.schValid,'validUntil'],[el.schUpload,'uploadAt'],[el.schTerms,'terms'],[el.schFooter,'footer'],[el.schAccent,'accent']];
  schMap.forEach(([node, key]) => node.addEventListener('input', () => { state.scholarship[key] = node.value; saveScholarship(); }));

  el.redeemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    redeemCodeByValue(el.redeemInput.value);
  });

  el.searchInput.addEventListener('input', () => {
    state.searchQuery = el.searchInput.value;
    state.page = 1;
    renderTable();
  });

  el.statusFilter.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    state.filterStatus = pill.dataset.filter;
    state.page = 1;
    el.statusFilter.querySelectorAll('.pill').forEach((p) => p.classList.toggle('active', p === pill));
    renderTable();
  });

  el.codeTableBody.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const { action, id } = target.dataset;
    const record = state.codes.find((c) => c.id === id);
    if (!record) return;

    if (action === 'preview') {
      state.selectedCodeId = record.id;
      renderVoucherCard(record);
      renderTable();
    } else if (action === 'copy') {
      copyText(record.code, `Copied ${record.code}`);
    } else if (action === 'toggle') {
      if (record.status === 'redeemed') {
        record.status = 'active';
        record.uses = 0;
        record.redeemedAt = null;
        showToast(`Reset ${record.code} to Active`);
      } else {
        record.status = 'redeemed';
        record.uses = record.usageLimit;
        record.redeemedAt = new Date().toISOString();
        showToast(`Marked ${record.code} as Redeemed`);
      }
      state.selectedCodeId = record.id;
      renderVoucherCard(record);
      renderTable();
      syncActiveBatchInHistory();
    }
  });

  el.prevPageBtn.addEventListener('click', () => {
    if (state.page > 1) {
      state.page -= 1;
      renderTable();
    }
  });

  el.nextPageBtn.addEventListener('click', () => {
    state.page += 1;
    renderTable();
  });

  el.exportCanvaBtn.addEventListener('click', () => {
    const filtered = getFilteredCodes();
    const slug = slugify(el.campaignName.value || 'coupons');
    downloadFile(
      `${slug}-canva-bulk.csv`,
      exportToCanvaCSV(filtered, { ...state.scholarship, brandName: state.brand.name }),
      'text/csv;charset=utf-8'
    );
    showToast(`Downloaded Canva Bulk CSV (${filtered.length.toLocaleString()} codes)`);
  });

  el.copyAllBtn.addEventListener('click', () => {
    const filtered = getFilteredCodes();
    copyText(exportToTXT(filtered), `Copied ${filtered.length.toLocaleString()} codes`);
  });

  el.exportCsvBtn.addEventListener('click', () => {
    const filtered = getFilteredCodes();
    const slug = slugify(el.campaignName.value || 'coupons');
    downloadFile(`${slug}-coupons.csv`, exportToCSV(filtered), 'text/csv;charset=utf-8');
    showToast(`Exported ${filtered.length.toLocaleString()} codes as CSV`);
  });

  el.exportJsonBtn.addEventListener('click', () => {
    const filtered = getFilteredCodes();
    const slug = slugify(el.campaignName.value || 'coupons');
    downloadFile(
      `${slug}-coupons.json`,
      exportToJSON(filtered, { campaignName: el.campaignName.value }),
      'application/json'
    );
    showToast(`Exported ${filtered.length.toLocaleString()} codes as JSON`);
  });

  el.exportTxtBtn.addEventListener('click', () => {
    const filtered = getFilteredCodes();
    const slug = slugify(el.campaignName.value || 'coupons');
    downloadFile(`${slug}-coupons.txt`, exportToTXT(filtered), 'text/plain;charset=utf-8');
    showToast(`Exported ${filtered.length.toLocaleString()} codes as TXT`);
  });

  el.historyBtn.addEventListener('click', openHistoryDrawer);
  el.closeHistoryBtn.addEventListener('click', closeHistoryDrawer);
  el.historyOverlay.addEventListener('click', (e) => {
    if (e.target === el.historyOverlay) closeHistoryDrawer();
  });

  el.clearHistoryBtn.addEventListener('click', () => {
    state.history = [];
    persistHistory();
    showToast('History cleared');
  });

  el.themeToggle?.addEventListener('click', toggleTheme);
  document.querySelectorAll('.bg-theme-btn').forEach((btn) => {
    btn.addEventListener('click', () => setTheme(btn.dataset.bgTheme));
  });
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'coupons';
}

// Initialize
initTheme();
  loadBrand();
  loadScholarship();
  loadBrandKit();
loadHistory();
bindEvents();
applyPreset('scholarship');
handleGenerate();
