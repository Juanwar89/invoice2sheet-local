---
name: invoice2sheet-local
description: Extract structured accounting data (Date, Invoice #, Vendor, Tax ID for US EIN, Colombia NIT/COP, Mexico RFC/MXN, Chile RUT/CLP, EU VAT/EUR, Subtotal, Tax, Total) from local PDF or text invoices into Excel CSV (Standard, Siigo/Alegra, QuickBooks), JSON, or Markdown 100% offline with zero third-party dependencies.
---

# Invoice2Sheet Local — Offline Invoice-to-Spreadsheet Agent Skill

Use this skill whenever a user needs to parse local PDF or text invoices into structured accounting tables, Excel CSV, Siigo/Alegra CSV, QuickBooks CSV, or JSON **without uploading confidential financial documents to external cloud OCR APIs**.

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
