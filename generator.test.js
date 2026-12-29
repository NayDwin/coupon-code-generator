import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBIGUOUS_CHARS,
  buildCharset,
  formatSegments,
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
} from './generator.js';

test('buildCharset combines sets and excludes ambiguous characters when enabled', () => {
  const full = buildCharset({ uppercase: true, lowercase: false, numbers: true, excludeAmbiguous: false });
  assert.equal(full.length, 36);

  const clean = buildCharset({ uppercase: true, lowercase: true, numbers: true, excludeAmbiguous: true });
  for (const ch of clean) {
    assert.ok(!AMBIGUOUS_CHARS.has(ch), `Unexpected ambiguous char: ${ch}`);
  }
});

test('formatSegments splits raw strings into clean groups', () => {
  assert.equal(formatSegments('ABCDEFGH', 4, '-'), 'ABCD-EFGH');
  assert.equal(formatSegments('ABCDEFG', 3, '_'), 'ABC_DEF_G');
  assert.equal(formatSegments('ABCD', 0, '-'), 'ABCD');
});

test('generateSingleCode respects standard prefix, suffix, length, and grouping', () => {
  const code = generateSingleCode({
    mode: 'standard',
    prefix: 'SAVE-',
    suffix: '-VIP',
    length: 8,
    segmentSize: 4,
    separator: '-',
    uppercase: true,
    lowercase: false,
    numbers: true,
    excludeAmbiguous: true,
  });

  assert.match(code, /^SAVE-[A-Z2-9]{4}-[A-Z2-9]{4}-VIP$/);
});

test('generateSingleCode supports custom pattern masks', () => {
  const code = generateSingleCode({
    mode: 'pattern',
    pattern: 'REF-@@@@-####-$$',
    excludeAmbiguous: false,
  });
  assert.match(code, /^REF-[A-Z]{4}-[0-9]{4}-[a-z]{2}$/);
});

test('generateBatch guarantees uniqueness across large batches', () => {
  const batch = generateBatch({
    mode: 'standard',
    prefix: 'TEST-',
    length: 8,
    segmentSize: 4,
    separator: '-',
    uppercase: true,
    numbers: true,
    excludeAmbiguous: true,
    quantity: 500,
    campaignName: 'Launch Test',
    discountType: 'percent',
    discountValue: '25',
  });

  assert.equal(batch.length, 500);
  const unique = new Set(batch.map((item) => item.code));
  assert.equal(unique.size, 500);
  assert.equal(batch[0].discountLabel, '25% OFF');
  assert.equal(batch[0].status, 'active');
});

test('generateBatch rejects impossible keyspace requests cleanly', () => {
  assert.throws(() => {
    generateBatch({
      mode: 'pattern',
      pattern: 'PIN-##',
      excludeAmbiguous: false,
      quantity: 101,
    });
  }, /only 100 unique combinations/i);
});

test('calculateEntropy returns expected ratings and bits', () => {
  const low = calculateEntropy({ mode: 'pattern', pattern: '###', excludeAmbiguous: false });
  assert.equal(low.rating, 'low');
  assert.equal(low.keyspace, 1000);

  const strong = calculateEntropy({
    mode: 'standard',
    length: 12,
    uppercase: true,
    numbers: true,
    excludeAmbiguous: true,
  });
  assert.ok(strong.bits > 55);
  assert.equal(strong.rating, 'strong');
});

test('formatDiscountLabel formats all discount types', () => {
  assert.equal(formatDiscountLabel('percent', 15), '15% OFF');
  assert.equal(formatDiscountLabel('fixed', 50), '$50 OFF');
  assert.equal(formatDiscountLabel('shipping', 0), 'FREE SHIPPING');
  assert.equal(formatDiscountLabel('bogo', 0), 'BUY 1 GET 1');
});

test('exporters output valid CSV, JSON, and TXT', () => {
  const batch = generateBatch({
    mode: 'standard',
    prefix: 'EXP-',
    length: 6,
    uppercase: true,
    numbers: true,
    quantity: 3,
    campaignName: 'Holiday, "Special" Offer',
    discountType: 'fixed',
    discountValue: '10',
  });

  const csv = exportToCSV(batch);
  const csvLines = csv.split('\n');
  assert.equal(csvLines.length, 4);
  assert.ok(csvLines[1].includes('"Holiday, ""Special"" Offer"'));

  const json = JSON.parse(exportToJSON(batch, { campaignName: 'Holiday' }));
  assert.equal(json.count, 3);
  assert.equal(json.coupons.length, 3);

  const txt = exportToTXT(batch);
  assert.equal(txt.split('\n').length, 3);
});

test('exportToCanvaCSV creates Canva Bulk Create columns with readable values', () => {
  const batch = generateBatch({
    mode: 'standard',
    prefix: 'CANVA-',
    length: 6,
    uppercase: true,
    numbers: true,
    quantity: 2,
    campaignName: 'Spring Drop',
    discountType: 'percent',
    discountValue: '30',
    expiresAt: '2027-05-01',
    usageLimit: 1,
  });

  const canvaCsv = exportToCanvaCSV(batch);
  const lines = canvaCsv.split('\n');
  assert.equal(lines.length, 3);
  assert.equal(lines[0], 'Coupon Code,Discount,Campaign Name,Expiry Date,Usage Terms,Status,Subtitle,Title,SA Name,Valid Until,Upload At,Brand Name');
  assert.ok(lines[1].includes('30% OFF'));
  assert.ok(lines[1].includes('Valid until 2027-05-01'));
  assert.ok(lines[1].includes('Single use only'));
});

test('buildVoucherSVG and buildCodeBadgeSVG output valid escaped SVG markup', () => {
  const sample = {
    code: 'VIP-A7K9',
    campaignName: 'R&D <Special>',
    discountLabel: '$50 OFF',
    expiresAt: '2027-12-31',
    usageLimit: 2,
  };

  const cardSvg = buildVoucherSVG(sample, 'noir');
  assert.ok(cardSvg.startsWith('<?xml version="1.0"'));
  assert.ok(cardSvg.includes('viewBox="0 0 800 320"'));
  assert.ok(cardSvg.includes('R&amp;D &lt;SPECIAL&gt;'));
  assert.ok(cardSvg.includes('VIP-A7K9'));

  const badgeSvg = buildCodeBadgeSVG(sample);
  assert.ok(badgeSvg.includes('viewBox="0 0 460 180"'));
  assert.ok(badgeSvg.includes('VIP-A7K9'));
  assert.ok(badgeSvg.includes('$50 OFF'));
});
