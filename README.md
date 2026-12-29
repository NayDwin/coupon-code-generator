# VoucherForge — Coupon Code Generator Web App

A fast, zero-dependency, cryptographically secure coupon & promo code generator studio built with modern HTML5, CSS3, and ES modules.

## Features
- **Cryptographically Secure Generation**: Uses `crypto.getRandomValues()` with unbiased rejection sampling.
- **Two Generation Modes**:
  - **Standard Mode**: Prefix, suffix, length (4–24), character sets (`A–Z`, `a–z`, `0–9`), grouping & separators.
  - **Custom Pattern Mode**: Flexible masks (`@` uppercase, `$` lowercase, `#` digits, `*` alphanumeric, plus literal characters).
- **Ambiguity Filter**: Optionally removes easily confused characters (`0`, `O`, `1`, `I`, `l`).
- **Entropy & Keyspace Guard**: Displays bit strength in real time and prevents impossible unique-batch requests.
- **Interactive Voucher Card**: Live ticket preview with deterministic barcode graphic, one-click copy, and print-friendly layout.
- **Live Redeem Simulator**: Test, validate, and track redemptions and usage limits right inside the app.
- **Modernized Glass & Aurora Theme**: Ambient mesh gradients in Light/Dark mode plus 5 selectable coupon card color themes (*Aurora, Noir Gold, Emerald, Sunset, Deep Ocean*).
- **Canva & Design Tool Exports**:
  - **Canva Bulk CSV**: Ready for *Canva → Apps → Bulk Create* to auto-generate unique coupon cards in bulk.
  - **Card PNG (2x High-Res)**, **Card SVG (Editable Vector)**, and **Code Badge SVG (Transparent)** for Canva, Figma, Illustrator, and print workflows.
- **Bulk Export**: Copy all or download batches as **Canva Bulk CSV**, **CSV**, **JSON**, or **TXT**.
- **Saved Campaigns & Dark Mode**: Persisted locally via `localStorage`.

## Run Locally

```bash
python3 -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080) in your browser.

## Run Unit Tests

```bash
node --test generator.test.js
```
