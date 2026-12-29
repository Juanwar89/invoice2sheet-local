# Invoice2Sheet — Local PDF Bank Statement & Invoice to `.QBO` / CSV

[![Cloud QA & E2E](https://github.com/Juanwar89/invoice2sheet-local/actions/workflows/cloud_workers.yml/badge.svg)](https://github.com/Juanwar89/invoice2sheet-local/actions/workflows/cloud_workers.yml)

**Live App (Free, Zero Uploads):** https://juanwar89.github.io/invoice2sheet-local/

Convert digital PDF or CSV **bank & credit-card statements** (Chase, Bank of America, Amex, Mercury, Bancolombia, Davivienda) and **invoices** (`Date`, `Invoice #`, `Vendor`, `Tax ID / NIT / RFC / RUT / PEN RUC / EIN / VAT`, `Subtotal`, `Tax / IVA`, `Total`) into **balanced QuickBooks `.QBO` (Checking & Credit Card OFX Web Connect), QuickBooks 3-Column CSV, Xero CSV, Excel CSV, and Siigo / Alegra spreadsheets** — **100% locally in your browser with bundled Mozilla PDF.js and zero server uploads**.

## Key Capabilities
- **Zero Financial Data Leakage:** Invoices, bank CSVs, client names, and Tax IDs never leave your computer. Uses bundled Mozilla PDF.js + native browser `DecompressionStream('deflate')` offline.
- **QuickBooks `.QBO` `OL-222` Repair & `INTU.BID` Selector:** Drop `.qbo`, `.ofx`, or `.qfx` files to detect and fix unescaped `&`, `<NAME>` strings >32 chars, missing `OFXHEADER:100` headers, duplicate `<FITID>` tags, and configurable `<INTU.BID>` bank codes locally.
- **Credit Card `.QBO`, Sign Flip & Multi-Line PDF Parsing:** Supports Checking (`<BANKMSGSRSV1>`) and Credit Card (`<CREDITCARDMSGSRSV1>`) OFX Web Connect exports, 1-click `Flip +/-` sign inversion for backwards credit card imports, multi-line wrapped merchant descriptions, and explicit `MM/DD` vs `DD/MM` date ordering.
- **Multi-Locale Currency & Tax Engine:** Parses **US** (`$1,242.00 USD`, `EIN`), **Colombia** (`$ 450.000 COP`, `NIT`, `IVA 19%`), **Mexico** (`$1,160.00 MXN`, `RFC`), **Chile** (`$119.000 CLP`, `RUT`), and **Europe** (`952,00 EUR`, `VAT`) formats without rounding corruption.
- **Excel-Ready Export:** UTF-8 BOM `.csv` opens cleanly in Microsoft Excel and Google Sheets, alongside `.json` export and inline cell editing.
- **Accounting ERP Presets:** Includes Standard Excel CSV (Free up to 5 invoices / 15 bank rows) plus modular Pro presets ($9 one-time) for **QuickBooks `.QBO` (OFX Web Connect)**, **QuickBooks Online 3-Column Bank Feed CSV**, **Xero Bank & Bill CSV**, and **Siigo / Alegra (Colombia)** — with automatic local payee cleanup and expense categorization.

In the raw text field, press **Ctrl+Enter** (**Cmd+Enter** on macOS) to parse the pasted invoices.
With rows loaded, press **Ctrl+Shift+E** (**Cmd+Shift+E** on macOS) to download the standard Excel CSV.

## Use as an AI Agent Skill (`SKILL.md` + Zero-Dep Python CLI)
Compatible with Claude Code, Cursor, Codex, Antigravity, and Agensi via [SKILL.md](SKILL.md):
```bash
python scripts/extract_invoices.py invoice.pdf --format csv --preset standard --out ledger.csv
python scripts/extract_invoices.py invoice.pdf --format json
python scripts/extract_invoices.py invoice.pdf --format markdown
```

## Run Automated E2E Tests (Real Zlib PDF + Headless Chrome)
```bash
python -m unittest discover -s tests -v
```

## Contributing Regional Tax Formats
Want support for another country's tax format (Mexican `RFC/CFDI`, Chilean `RUT`, Brazilian `CNPJ`, Spanish `NIF`, Indian `GSTIN`)? Open an issue using our 1-click format template or submit a Pull Request with a masked sample in `tests/test_invoice2sheet.py` — Cloud QA runs automatically on every PR.
