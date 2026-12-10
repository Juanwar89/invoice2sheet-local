# Invoice2Sheet Local — Private PDF & Text Invoice to Excel CSV Extractor

**Live App (100% Free, Zero Uploads):** https://juanwar89.github.io/invoice2sheet-local/

Extract structured accounting columns (`Date`, `Invoice #`, `Vendor`, `Tax ID / NIT / EIN / VAT`, `Currency`, `Subtotal`, `Tax / IVA`, `Total`) from **real PDF files (including `FlateDecode` compressed streams)** and invoice text — **100% locally in your browser with zero server uploads**.

## Why Local-First?
- **Zero Financial Data Leakage:** Invoices, client names, and Tax IDs never leave your device. Uses native browser `DecompressionStream('deflate')` to read PDF text streams offline.
- **Multi-Locale Currency & Number Engine:** Automatically handles US (`$1,242.00 USD`), Colombian (`$ 450.000 COP` + `NIT` + `IVA 19%`), and European (`952,00 EUR` + `VAT`) number formats cleanly.
- **Excel-Ready Export:** UTF-8 BOM `.csv` opens with proper accents in Microsoft Excel & Google Sheets, plus clean `.json` output and inline cell editing.
- **Freemium / Pro Ready:** Free forever for up to 5 files/batch & Standard Excel CSV; modular Pro preset architecture ready for Siigo / Alegra (Colombia) & QuickBooks Online templates.

## Run Automated Tests (including Real Zlib PDF + Headless Chrome E2E)
```bash
python -m unittest discover -s tests -v
```

Need a custom batch Python automation for 1,000+ scanned PDFs or ERP integration? Visit https://juanwar89.github.io/
