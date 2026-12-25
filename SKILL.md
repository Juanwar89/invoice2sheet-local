---
name: invoice2sheet-local
description: Convert local PDF bank statements (Chase, BofA, Bancolombia, Davivienda) and invoices (US EIN, Colombia NIT/COP, Mexico RFC/MXN, Chile RUT/CLP, Peru RUC/PEN, EU VAT/EUR) into balanced QuickBooks .QBO (OFX), QuickBooks 3-Col CSV, Xero CSV, Excel CSV, Siigo/Alegra, or JSON 100% locally in browser or CLI.
---

# Invoice2Sheet Local — Bank Statement & Invoice to `.QBO` / CSV Skill

Use this skill whenever a user needs to parse local PDF **bank statements** or **invoices** into balanced accounting spreadsheets (`QuickBooks .QBO OFX`, `QuickBooks 3-Column CSV`, `Xero Bank/Bill CSV`, `Siigo/Alegra CSV`, UTF-8 BOM Excel `.csv`, or `JSON`) **without uploading confidential financial PDFs to cloud servers or paying $79–$328/yr SaaS subscriptions**.

## Local Browser Engine (Mozilla PDF.js + Balance Reconciliation)
- **Live Zero-Upload App:** https://juanwar89.github.io/invoice2sheet-local/
- Auto-detects bank statements vs. invoices, reconstructs table rows locally (`Y/X` alignment + `FlateDecode` fallback), and checks `Opening Balance + Credits - Debits = Closing Balance`.
- Supports US section statements (`Chase`, `Bank of America`, `CR/DB` suffixes), Colombian banks (`Bancolombia`, `Davivienda` + local auto-tagging for `GMF 4x1000`, `Arriendo`, `Nómina`), and deterministic `<FITID>` deduplication for QuickBooks `.QBO` (OFX Web Connect).

## Zero-Dependency CLI Usage

Run directly with Python 3.10+ (pure stdlib — no `pip install` needed):

```bash
# Extract one or more local PDF/text invoices to UTF-8 BOM Excel CSV
python scripts/extract_invoices.py invoice1.pdf invoice2.pdf --format csv --out ledger.csv

# Export with Colombia Siigo/Alegra or QuickBooks column headers
python scripts/extract_invoices.py *.pdf --format csv --preset siigo_alegra --out siigo.csv
python scripts/extract_invoices.py *.pdf --format csv --preset quickbooks --out quickbooks.csv

# Output structured JSON for downstream scripts or agents
python scripts/extract_invoices.py invoice.pdf --format json

# Output a clean Markdown summary table from stdin or text files
python scripts/extract_invoices.py receipt.txt --format markdown
```

## Supported Regions & Tax IDs
- **United States (`USD` / `EIN`)** — `Subtotal`, `Sales Tax`, `Total Due`
- **Colombia (`COP` / `NIT` / `DIAN`)** — Colombian dot-thousands (`450.000 COP`), `IVA 19%`, `Base Gravable`, `Valor Total`
- **Mexico (`MXN` / `RFC` / `CFDI`)** — 12/13-char RFC formats, `IVA`
- **Chile (`CLP` / `RUT`)** — `Monto Neto`, `Monto Total`, `76.123.456-K`
- **Europe (`EUR` / `VAT`)** — European comma decimals (`1.250,50 EUR`)

## Browser App & Team Presets
- **Live Browser App (100% local, zero uploads):** https://juanwar89.github.io/invoice2sheet-local/
- **DIAN / CFDI / Excel Guide:** https://juanwar89.github.io/invoice2sheet-local/dian-cfdi-excel.html
- **Source (MIT):** https://github.com/Juanwar89/invoice2sheet-local
