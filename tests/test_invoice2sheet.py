"""Security hygiene, i18n parity, real FlateDecode PDF parsing, and Headless Chrome E2E tests."""

from __future__ import annotations

import base64
import functools
import http.server
import json
import re
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import unittest
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def find_chromium_binary() -> str | None:
    for cmd in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "msedge"):
        found = shutil.which(cmd)
        if found:
            return found
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    ]
    for p in candidates:
        if Path(p).is_file():
            return p
    return None


def make_compressed_sample_pdf_b64() -> str:
    """Build a valid minimal PDF containing a real zlib FlateDecode text stream."""
    content = (
        "BT\n"
        "/F1 12 Tf\n"
        "72 720 Td\n"
        "(Acme Cloud Hosting Inc.) Tj\n"
        "0 -18 Td\n"
        "(EIN: 99-1234567) Tj\n"
        "0 -18 Td\n"
        "(Invoice Number: INV-7742) Tj\n"
        "0 -18 Td\n"
        "(Date: 2026-12-09) Tj\n"
        "0 -18 Td\n"
        "(Subtotal: $1,000.00) Tj\n"
        "0 -18 Td\n"
        "(Sales Tax: $80.00) Tj\n"
        "0 -18 Td\n"
        "(Total Due: $1,080.00 USD) Tj\n"
        "ET\n"
    ).encode("latin1")
    compressed = zlib.compress(content)
    pdf = (
        b"%PDF-1.4\n"
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
        b"3 0 obj << /Type /Page /Parent 2 0 R /Contents 4 0 R >> endobj\n"
        b"4 0 obj << /Filter /FlateDecode /Length " + str(len(compressed)).encode("ascii") + b" >>\n"
        b"stream\n" + compressed + b"\nendstream\nendobj\n"
        b"%%EOF\n"
    )
    return base64.b64encode(pdf).decode("ascii")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        return


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def build_runner_js(pdf_b64: str) -> str:
    return f"""
(async function () {{
  const report = {{ assertions: [], errors: [] }};
  function check(name, cond, detail) {{
    report.assertions.push({{ name, ok: Boolean(cond), detail: detail || "" }});
    if (!cond) report.errors.push(name + (detail ? " -> " + detail : ""));
  }}
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  try {{
    await wait(120);

    // 1. Test real FlateDecode compressed PDF extraction directly in Chromium
    const binStr = atob("{pdf_b64}");
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i += 1) bytes[i] = binStr.charCodeAt(i);
    const pdfText = await window.Invoice2SheetPDF.extractTextFromPdfArrayBuffer(bytes.buffer);
    const parsedPdf = window.Invoice2SheetExtractor.parseInvoiceText(pdfText, "acme-inv-7742.pdf");
    check(
      "Real_FlateDecode_PDF_extracted",
      parsedPdf.vendor.includes("Acme Cloud Hosting") &&
        parsedPdf.invoiceNo === "INV-7742" &&
        parsedPdf.date === "2026-12-09" &&
        parsedPdf.taxId === "99-1234567" &&
        parsedPdf.total === 1080,
      JSON.stringify(parsedPdf)
    );

    // 2. Test 3 sample invoices UI button (USD, COP Colombian NIT/IVA, EUR) + post-value strip
    const pvBefore = document.getElementById("postValueStrip").classList.contains("is-hidden");
    document.getElementById("loadSampleBtn").click();
    await wait(60);
    const pvAfter = !document.getElementById("postValueStrip").classList.contains("is-hidden");
    check("Post_value_star_feedback_strip_triggers_only_after_extraction", pvBefore && pvAfter);
    const rows = window.Invoice2SheetApp.getRows();
    check("Three_sample_invoices_loaded", rows.length === 3, "rows=" + rows.length);
    check(
      "Colombian_COP_NIT_IVA_exact",
      rows[1].currency === "COP" &&
        rows[1].invoiceNo === "FE-8841" &&
        rows[1].taxId === "901.442.810-3" &&
        rows[1].subtotal === 378151 &&
        rows[1].tax === 71849 &&
        rows[1].total === 450000,
      JSON.stringify(rows[1])
    );
    check(
      "European_EUR_comma_decimal_exact",
      rows[2].currency === "EUR" && rows[2].subtotal === 800 && rows[2].tax === 152 && rows[2].total === 952,
      JSON.stringify(rows[2])
    );

    // 3. Standard CSV export & Siigo/QuickBooks Pro gate
    const stdCsv = window.Invoice2SheetExtractor.buildCsv(rows, "standard");
    check("Standard_CSV_valid", stdCsv.includes("FE-8841") && stdCsv.includes("1242") && stdCsv.includes("952"));

    check("Pro_locked_by_default", window.Invoice2SheetGate.isProUnlocked() === false);
    const badAct = window.Invoice2SheetGate.activateLocalLicenseKey("I2S-PRO-AB12-CD34");
    const goodAct = window.Invoice2SheetGate.activateLocalLicenseKey("I2S-PRO-TEST-01HK");
    check("Pro_license_gate_works", badAct.ok === false && goodAct.ok === true && window.Invoice2SheetGate.isProUnlocked() === true);
    const siigoCsv = window.Invoice2SheetExtractor.buildCsv(rows, "siigo_alegra");
    check("Siigo_CSV_preset_valid", siigoCsv.includes("NIT / Tax ID") && siigoCsv.includes("901.442.810-3"));

    // 4. Language toggle EN -> ES
    document.getElementById("langToggleBtn").click();
    await wait(40);
    check("Lang_toggled_to_es", document.documentElement.lang === "es");

    // 5. Mexican RFC/MXN and Chilean RUT/CLP extraction
    const mx = window.Invoice2SheetExtractor.parseInvoiceText(
      "Proveedor Demo SA de CV\\nRFC: XAXX010101000\\nFactura: FAC-101\\nTotal: $1,160.00 MXN",
      "mx-cfdi.pdf"
    );
    check("Mexican_RFC_MXN_extracted", mx.currency === "MXN" && mx.taxId === "XAXX010101000", JSON.stringify(mx));

    const cl = window.Invoice2SheetExtractor.parseInvoiceText(
      "Servicios Chile SpA\\nRUT: 76.123.456-K\\nFactura: FAC-202\\nTotal: $119.000 CLP",
      "cl-rut.pdf"
    );
    check("Chilean_RUT_CLP_extracted", cl.currency === "CLP" && cl.taxId === "76.123.456-K", JSON.stringify(cl));

    // 6. Peruvian and Spanish invoices with synthetic tax IDs
    const pe = window.Invoice2SheetExtractor.parseInvoiceText(
      "RUC: 20512345678\\nServicios Demo SAC\\nSubtotal: S/ 1,000.00\\nIGV 18%: S/ 180.00\\nTotal: S/ 1,180.00",
      "pe-ruc.pdf"
    );
    const pen = window.Invoice2SheetExtractor.parseInvoiceText("RUC: 10123456789\\nIGV 18%\\nTotal: PEN 9");
    const soles = window.Invoice2SheetExtractor.parseInvoiceText("Total: S/. 123.45");
    check(
      "Peruvian_RUC_PEN_IGV_extracted",
      pe.currency === "PEN" && pe.taxId === "20512345678" && pe.vendor === "Servicios Demo SAC" &&
        pe.subtotal === 1000 && pe.tax === 180 && pe.total === 1180 &&
        pen.currency === "PEN" && pen.taxId === "10123456789" && pen.tax === 0 && pen.total === 9 &&
        soles.currency === "PEN" && soles.total === 123.45,
      JSON.stringify([pe, pen, soles])
    );

    const es = window.Invoice2SheetExtractor.parseInvoiceText(
      "CIF: B12345678\\nEmpresa Demo SL\\nSubtotal: 1.000,00 EUR\\nIVA 21%: 210,00 EUR\\nTotal: 1.210,00 EUR",
      "es-cif.pdf"
    );
    const nif = window.Invoice2SheetExtractor.parseInvoiceText("NIF: 12345678Z\\nTotal: 121,00");
    check(
      "Spanish_CIF_NIF_EUR_extracted",
      es.currency === "EUR" && es.taxId === "B12345678" && es.vendor === "Empresa Demo SL" &&
        es.subtotal === 1000 && es.tax === 210 && es.total === 1210 &&
        nif.currency === "EUR" && nif.taxId === "12345678Z",
      JSON.stringify([es, nif])
    );

    // 7. Edge case: ignore "Total items: 12" and "Page total: 500" below real Grand Total
    const noisy = window.Invoice2SheetExtractor.parseInvoiceText(
      "Nordic Supply GmbH\\nVAT: DE123456789\\nPage total: 500,00 EUR\\nSubtotal: 1.000,00 EUR\\nVAT 19%: 190,00 EUR\\nGrand Total: 1.190,00 EUR\\nTotal items: 12",
      "eu-noisy.pdf"
    );
    check(
      "Ignore_total_items_and_page_total_noise",
      noisy.currency === "EUR" && noisy.subtotal === 1000 && noisy.tax === 190 && noisy.total === 1190,
      JSON.stringify(noisy)
    );
  }} catch (err) {{
    report.errors.push("Exception: " + (err && err.stack ? err.stack : String(err)));
  }}

  report.ok = report.errors.length === 0;
  const pre = document.createElement("pre");
  pre.id = "i2sReport";
  pre.textContent = JSON.stringify(report);
  document.body.appendChild(pre);
}})();
"""


def build_keyboard_runner_js() -> str:
    return r"""
window.addEventListener("DOMContentLoaded", async () => {
  const report = { assertions: [], errors: [] };
  const check = (name, ok) => {
    report.assertions.push({ name, ok: Boolean(ok) });
    if (!ok) report.errors.push(name);
  };
  const key = (target, name, modifiers) => {
    const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...modifiers });
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };

  const input = document.getElementById("pasteInput");
  const clear = document.getElementById("clearAllBtn");
  const rows = window.Invoice2SheetApp.getRows;
  const first = 'Vendor: Alder, "Café" <b>Lab</b>\nInvoice Number: INV-701\nTotal Due: $12.50 USD';
  const second = "Vendor: Harbor Supplies\nInvoice Number: INV-702\nTotal Due: $8.25 USD";
  const blobs = [];
  const filenames = [];
  const createUrl = URL.createObjectURL;
  const anchorClick = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = (blob) => {
    blobs.push(blob);
    return createUrl.call(URL, blob);
  };
  HTMLAnchorElement.prototype.click = function () { filenames.push(this.download); };

  try {
    check("Empty export leaves browser default alone",
      !key(document.body, "E", { ctrlKey: true, shiftKey: true }) && filenames.length === 0);
    input.closest("details").open = true;
    input.focus();
    input.value = first + "\n---\n" + second;
    key(document.getElementById("loadSampleBtn"), "Enter", { ctrlKey: true });
    key(input, "Enter", {});
    key(input, "Enter", { ctrlKey: true, isComposing: true });
    check("Ordinary Enter, outside target and IME leave text unparsed",
      rows().length === 0 && input.value.includes("INV-702"));
    const parsed = key(input, "Enter", { ctrlKey: true });
    check("Control Enter parses two invoices inside the paste field",
      parsed && rows().map((row) => row.invoiceNo).join() === "INV-701,INV-702");
    check("Parsing clears the field and keeps focus", input.value === "" && document.activeElement === input);
    check("Vendor markup stays plain text",
      rows()[0]?.vendor === 'Alder, "Café" <b>Lab</b>' && !document.querySelector("#resultsTbody b"));
    check("Invoice totals are unchanged", rows()[0]?.total === 12.5 && rows()[1]?.total === 8.25);

    key(input, "E", { ctrlKey: true });
    check("Export requires Shift", filenames.length === 0);
    const exported = key(input, "E", { ctrlKey: true, shiftKey: true });
    const csv = await blobs[0]?.text();
    check("Control Shift E requests one standard CSV",
      exported && filenames.length === 1 && /^invoices-standard-\d{4}-\d{2}-\d{2}\.csv$/.test(filenames[0]));
    check("The CSV contains both invoices with escaped literal vendor text",
      csv?.includes('"INV-701","Alder, ""Café"" <b>Lab</b>"') && csv.includes('"INV-702"'));
    const vendorCell = document.querySelector("#resultsTbody tr td:nth-child(3) input");
    vendorCell.focus();
    vendorCell.value = "Alder Studio, revised";
    key(vendorCell, "E", { ctrlKey: true, shiftKey: true });
    check("Keyboard export includes the active cell edit without moving focus",
      document.activeElement === vendorCell && (await blobs[1]?.text())?.includes('"Alder Studio, revised"'));
    clear.click();
    input.value = second;
    check("Meta Enter parses inside the paste field",
      key(input, "Enter", { metaKey: true }) && rows().length === 1 && rows()[0].invoiceNo === "INV-702");
    const exportedMeta = key(document.body, "E", { metaKey: true, shiftKey: true });
    key(document.body, "E", { metaKey: true, shiftKey: true, repeat: true });
    check("Meta Shift E exports exactly once outside the paste field",
      exportedMeta && filenames.length === 3 && (await blobs[2]?.text())?.includes('"INV-702"'));
  } catch (err) {
    report.errors.push(String(err));
  } finally {
    URL.createObjectURL = createUrl;
    HTMLAnchorElement.prototype.click = anchorClick;
  }
  report.ok = report.errors.length === 0;
  const pre = document.createElement("pre");
  pre.id = "i2sReport";
  pre.textContent = JSON.stringify(report);
  document.body.appendChild(pre);
});
"""


def make_xref_pdf_b64() -> str:
    """Build a standard PDF 1.4 with xref table + trailer so Mozilla PDF.js parses it end-to-end."""
    stream_data = (
        "BT\n"
        "/F1 11 Tf\n"
        "50 740 Td (Bancolombia Extracto) Tj\n"
        "0 -16 Td (Saldo Anterior: $ 1.000.000) Tj\n"
        "0 -16 Td (2026-12-03  ABONO NOMINA 1102  $ 500.000  $ 1.500.000) Tj\n"
        "0 -16 Td (2026-12-05  COMPRA SUPERMERCADO 4412  $ 200.000  $ 1.300.000) Tj\n"
        "0 -16 Td (Saldo Final: $ 1.300.000) Tj\n"
        "ET\n"
    ).encode("latin1")
    objs = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        b"5 0 obj\n<< /Length " + str(len(stream_data)).encode("ascii") + b" >>\nstream\n" + stream_data + b"endstream\nendobj\n",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objs:
        offsets.append(len(out))
        out.extend(obj)
    xref_pos = len(out)
    out.extend(f"xref\n0 {len(offsets)}\n".encode("ascii"))
    out.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    out.extend(
        (
            f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\n"
            f"startxref\n{xref_pos}\n%%EOF\n"
        ).encode("ascii")
    )
    return base64.b64encode(bytes(out)).decode("ascii")


def build_statement_runner_js(xref_pdf_b64: str) -> str:
    return f"""
window.addEventListener("DOMContentLoaded", async () => {{
  const report = {{ assertions: [], errors: [] }};
  const check = (name, ok, detail) => {{
    report.assertions.push({{ name, ok: Boolean(ok), detail: detail || "" }});
    if (!ok) report.errors.push(name + (detail ? " -> " + detail : ""));
  }};
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const blobs = [];
  const filenames = [];
  const createUrl = URL.createObjectURL;
  const anchorClick = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = (blob) => {{
    blobs.push(blob);
    return createUrl.call(URL, blob);
  }};
  HTMLAnchorElement.prototype.click = function () {{ filenames.push(this.download); }};

  try {{
    check("PdfJs_loaded_locally", Boolean(window.pdfjsLib && window.pdfjsLib.getDocument));

    // 1. Parse real PDF with xref table via Mozilla PDF.js into Bank Statement mode
    document.getElementById("modeStatementsBtn").click();
    await wait(40);
    const binStr = atob("{xref_pdf_b64}");
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i += 1) bytes[i] = binStr.charCodeAt(i);
    const pdfText = await window.Invoice2SheetPDF.extractTextFromPdfArrayBuffer(bytes.buffer);
    const parsedPdfStmt = window.Invoice2SheetExtractor.parseBankStatementText(pdfText, "bancolombia.pdf");
    check(
      "PdfJs_extracts_bank_statement_and_tieout",
      parsedPdfStmt.currency === "COP" &&
        parsedPdfStmt.openingBalance === 1000000 &&
        parsedPdfStmt.closingBalance === 1300000 &&
        parsedPdfStmt.rows.length === 2 &&
        parsedPdfStmt.rows[0].credit === 500000 &&
        parsedPdfStmt.rows[1].debit === 200000,
      JSON.stringify(parsedPdfStmt)
    );

    // 2. Load sample Bancolombia statement via UI & check Reconciliation Tie-Out
    document.getElementById("loadSampleBtn").click();
    await wait(50);
    const stmtRows = window.Invoice2SheetApp.getStatementRows();
    const rec = window.Invoice2SheetApp.getReconciliation();
    const recBadge = document.getElementById("reconcileBadge");
    check(
      "Statement_reconciles_to_zero_diff",
      stmtRows.length === 5 &&
        rec.totalCredits === 1840000 &&
        rec.totalDebits === 1033400 &&
        rec.isReconciled === true &&
        recBadge.classList.contains("is-ok"),
      JSON.stringify(rec)
    );

    // 3. Verify free export cap cannot be bypassed via JSON or appending batches
    const bulkLines = ["2026-12-01  TX 1  $10.00  $990.00"];
    for (let k = 2; k <= 16; k += 1) {{
      bulkLines.push("2026-12-" + (k < 10 ? "0" + k : k) + "  TX " + k + "  $10.00");
    }}
    const parsedBulk = window.Invoice2SheetExtractor.parseBankStatementText(bulkLines.join("\\n"), "bulk.txt");
    check("Bulk_parsed_16_rows", parsedBulk.rows.length === 16);
    check(
      "Export_gate_blocks_over_15_statement_rows_when_locked",
      window.Invoice2SheetGate.canExportRows("statements", 16, "standard").ok === false &&
        window.Invoice2SheetGate.canExportRows("invoices", 6, "standard").ok === false
    );

    // 3b. JSON button enforces free row cap and opens Pro modal when locked (>15 statement rows)
    document.getElementById("pasteInput").value = bulkLines.join("\\n");
    document.getElementById("parsePasteBtn").click();
    await wait(30);
    document.getElementById("downloadJsonBtn").click();
    await wait(30);
    check(
      "Json_export_blocked_over_15_rows_when_locked",
      !document.getElementById("proModal").classList.contains("is-hidden") && filenames.length === 0
    );
    document.getElementById("closeProModalBtn").click();

    // 3c. US Chase/BofA section-based statement & auto-detect mode switch from Invoices mode
    document.getElementById("clearAllBtn").click();
    document.getElementById("modeInvoicesBtn").click();
    await wait(20);
    const chaseStmt = [
      "JPMorgan Chase Bank Statement 2026",
      "Beginning Balance: $1,000.00",
      "DEPOSITS AND ADDITIONS",
      "12/03  ZELLE PAYMENT FROM CLIENT  $500.00",
      "ATM & DEBIT CARD WITHDRAWALS",
      "12/05  CARD PURCHASE OFFICE DEPOT  $125.50",
      "Ending Balance: $1,374.50"
    ].join("\\n");
    document.getElementById("pasteInput").value = chaseStmt;
    document.getElementById("parsePasteBtn").click();
    await wait(30);
    const autoRec = window.Invoice2SheetApp.getReconciliation();
    const autoRows = window.Invoice2SheetApp.getStatementRows();
    check(
      "Auto_detects_statement_and_reconciles_US_sections",
      document.getElementById("modeStatementsBtn").classList.contains("is-active") &&
        autoRows.length === 2 &&
        autoRows[0].credit === 500 &&
        autoRows[1].debit === 125.5 &&
        autoRec.isReconciled === true,
      JSON.stringify({{ rows: autoRows, rec: autoRec }})
    );

    // 4. Activate lifetime key and export QuickBooks 3-Column Bank Feed CSV
    window.Invoice2SheetGate.activateLocalLicenseKey("I2S-PRO-TEST-01HK");
    const selectEl = document.getElementById("exportPresetSelect");
    selectEl.value = "quickbooks";
    document.getElementById("downloadCsvBtn").click();
    await wait(40);
    const qboCsv = await blobs[0]?.text();
    check(
      "QuickBooks_3col_bank_feed_csv_exported",
      filenames.length === 1 &&
        qboCsv?.includes('"Date","Description","Amount"') &&
        qboCsv?.includes('"500"') &&
        qboCsv?.includes('"-125.5"'),
      qboCsv
    );
  }} catch (err) {{
    report.errors.push("Exception: " + (err && err.stack ? err.stack : String(err)));
  }} finally {{
    URL.createObjectURL = createUrl;
    HTMLAnchorElement.prototype.click = anchorClick;
  }}

  report.ok = report.errors.length === 0;
  const pre = document.createElement("pre");
  pre.id = "i2sReport";
  pre.textContent = JSON.stringify(report);
  document.body.appendChild(pre);
}});
"""


class Invoice2SheetTestCase(unittest.TestCase):
    def test_security_and_i18n_parity(self) -> None:
        for page_name in ("index.html", "pdf-bank-statement-to-qbo.html", "fix-qbo-ol-222.html", "dian-cfdi-excel.html"):
            page_path = ROOT / page_name
            self.assertTrue(page_path.is_file(), f"Missing {page_name}")
            html = page_path.read_text(encoding="utf-8")
            self.assertIsNone(re.search(r"<script(?![^>]*\bsrc=)[^>]*>", html, re.I))
            self.assertIsNone(re.search(r"\son[a-z]+\s*=", html, re.I))
            self.assertIsNone(re.search(r"\sstyle\s*=", html, re.I))
        sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
        self.assertIn("pdf-bank-statement-to-qbo.html", sitemap)
        self.assertIn("fix-qbo-ol-222.html", sitemap)

        for js_name in ("pdf_local.js", "extractor.js", "license_gate.js", "app.js"):
            src = (ROOT / "assets" / js_name).read_text(encoding="utf-8")
            for bad in ("innerHTML", "outerHTML", "insertAdjacentHTML", "document.write(", "eval(", "new Function("):
                self.assertNotIn(bad, src, f"Forbidden '{bad}' in {js_name}")

        app_src = (ROOT / "assets" / "app.js").read_text(encoding="utf-8")
        en_block = re.search(r"\ben:\s*\{(.*?)\n\s*\},\s*\n\s*es:", app_src, re.S)
        es_block = re.search(r"\bes:\s*\{(.*?)\n\s*\}\s*\n\s*\};", app_src, re.S)
        self.assertIsNotNone(en_block)
        self.assertIsNotNone(es_block)
        en_keys = set(re.findall(r"^\s*([A-Za-z0-9_]+)\s*:", en_block.group(1), re.M))
        es_keys = set(re.findall(r"^\s*([A-Za-z0-9_]+)\s*:", es_block.group(1), re.M))
        self.assertEqual(en_keys, es_keys)

    def run_browser_e2e(self, runner_js: str) -> dict:
        browser = find_chromium_binary()
        if not browser:
            self.skipTest("Chrome/Edge not installed")

        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            shutil.copytree(ROOT / "assets", work / "assets")
            (work / "_runner.js").write_text(runner_js, encoding="utf-8")
            idx = (ROOT / "index.html").read_text(encoding="utf-8")
            idx = re.sub(r'<script[^>]*gc\.zgo\.at[^>]*></script>', "", idx)
            blob_shim = (
                "const _OrigBlob = window.Blob;\n"
                "window.Blob = function(parts, opts) {\n"
                "  const b = new _OrigBlob(parts, opts);\n"
                "  if (Array.isArray(parts) && parts.every((p) => typeof p === 'string')) {\n"
                "    const joined = parts.join('');\n"
                "    b.text = () => Promise.resolve(joined);\n"
                "  }\n"
                "  return b;\n"
                "};\n"
            )
            (work / "_runner.js").write_text(blob_shim + runner_js, encoding="utf-8")
            (work / "index_e2e.html").write_text(
                idx.replace("</body>", '  <script src="./_runner.js"></script>\n</body>'),
                encoding="utf-8",
            )

            handler = functools.partial(QuietHandler, directory=str(work))
            httpd = ReusableTCPServer(("127.0.0.1", 0), handler)
            port = httpd.server_address[1]
            t = threading.Thread(target=httpd.serve_forever, daemon=True)
            t.start()
            try:
                with tempfile.TemporaryDirectory() as prof:
                    dom = subprocess.check_output(
                        [
                            browser,
                            "--headless=new",
                            "--no-sandbox",
                            "--disable-dev-shm-usage",
                            "--disable-gpu",
                            "--disable-background-networking",
                            "--disable-component-update",
                            "--proxy-server=http://127.0.0.1:1",
                            "--proxy-bypass-list=127.0.0.1",
                            "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
                            "--no-first-run",
                            f"--user-data-dir={prof}",
                            "--virtual-time-budget=20000",
                            "--dump-dom",
                            f"http://127.0.0.1:{port}/index_e2e.html",
                        ],
                        text=True,
                        encoding="utf-8",
                        errors="replace",
                        timeout=35,
                    )
                m = re.search(r'<pre id="i2sReport">(.*?)</pre>', dom, re.S)
                self.assertIsNotNone(m, f"Missing report:\n{dom[:1200]}")
                raw = (
                    m.group(1)
                    .replace("&quot;", '"')
                    .replace("&amp;", "&")
                    .replace("&lt;", "<")
                    .replace("&gt;", ">")
                )
                return json.loads(raw)
            finally:
                httpd.shutdown()
                httpd.server_close()

    def test_real_flatedecode_pdf_and_ui_in_headless_chrome(self) -> None:
        rep = self.run_browser_e2e(build_runner_js(make_compressed_sample_pdf_b64()))
        self.assertTrue(rep["ok"], f"Invoice2Sheet E2E errors:\n{json.dumps(rep, indent=2)}")
        self.assertEqual(len(rep["assertions"]), 15)

    def test_keyboard_shortcuts_in_headless_chrome(self) -> None:
        rep = self.run_browser_e2e(build_keyboard_runner_js())
        self.assertTrue(rep["ok"], f"Invoice2Sheet keyboard E2E errors:\n{json.dumps(rep, indent=2)}")
        self.assertEqual(len(rep["assertions"]), 12)

    def test_bank_statement_reconciliation_and_pdfjs_in_headless_chrome(self) -> None:
        rep = self.run_browser_e2e(build_statement_runner_js(make_xref_pdf_b64()))
        self.assertTrue(rep["ok"], f"Invoice2Sheet statement E2E errors:\n{json.dumps(rep, indent=2)}")
        self.assertEqual(len(rep["assertions"]), 8)

    def test_qbo_xero_and_autocategory_in_headless_chrome(self) -> None:
        runner = r"""
window.addEventListener("DOMContentLoaded", async () => {
  const report = { assertions: [], errors: [] };
  const check = (name, ok, detail) => {
    report.assertions.push({ name, ok: Boolean(ok), detail: detail || "" });
    if (!ok) report.errors.push(name + (detail ? " -> " + detail : ""));
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const blobs = [];
  const filenames = [];
  const createUrl = URL.createObjectURL;
  const anchorClick = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = (blob) => {
    blobs.push(blob);
    return createUrl.call(URL, blob);
  };
  HTMLAnchorElement.prototype.click = function () { filenames.push(this.download); };

  try {
    document.getElementById("modeStatementsBtn").click();
    await wait(30);
    document.getElementById("loadSampleBtn").click();
    await wait(40);

    const rows = window.Invoice2SheetApp.getStatementRows();
    const categories = rows.map((r) => r.category);
    check(
      "Auto_categorizes_Bancolombia_sample_rows",
      categories[1] === "Rent & Facilities" &&
        categories[2] === "Software & Cloud" &&
        categories[3] === "Bank Fees & GMF" &&
        categories[4] === "Payroll & Income",
      JSON.stringify(categories)
    );

    // Pro gate blocks .QBO when locked
    const sel = document.getElementById("exportPresetSelect");
    sel.value = "quickbooks_qbo";
    sel.dispatchEvent(new Event("change"));
    check("Export_button_updates_to_QBO_label", document.getElementById("downloadCsvBtn").textContent.includes(".QBO"));
    document.getElementById("downloadCsvBtn").click();
    await wait(20);
    check(
      "QBO_blocked_when_pro_locked",
      !document.getElementById("proModal").classList.contains("is-hidden") && filenames.length === 0
    );
    document.getElementById("closeProModalBtn").click();

    // Unlock Pro and add row with XML characters to verify SGML escaping
    window.Invoice2SheetGate.activateLocalLicenseKey("I2S-PRO-TEST-01HK");
    rows[2].description = "AWS <Cloud> & Billing";
    document.getElementById("downloadCsvBtn").click();
    await wait(40);
    const qboText = await blobs[0]?.text();
    check(
      "QBO_OFX_exports_valid_SGML_with_FITID_and_LEDGERBAL",
      filenames[0]?.endsWith(".qbo") &&
        qboText?.includes("OFXHEADER:100") &&
        qboText?.includes("<CURDEF>COP") &&
        qboText?.includes("<TRNTYPE>DEBIT") &&
        qboText?.includes("<TRNAMT>-180000.00") &&
        qboText?.includes("<FITID>20261206-3-") &&
        qboText?.includes("AWS &lt;Cloud&gt; &amp; Billing") &&
        qboText?.includes("<BALAMT>3306600.00"),
      qboText
    );

    // Export Xero Bank Statement CSV
    sel.value = "xero";
    sel.dispatchEvent(new Event("change"));
    document.getElementById("downloadCsvBtn").click();
    await wait(40);
    const xeroStmtCsv = await blobs[1]?.text();
    check(
      "Xero_bank_statement_csv_exported",
      filenames[1]?.endsWith(".csv") &&
        xeroStmtCsv?.includes('"*Date","*Amount","Payee","Description","Reference"') &&
        xeroStmtCsv?.includes('"-180000"') &&
        xeroStmtCsv?.includes("[Software & Cloud]"),
      xeroStmtCsv
    );

    // Category propagation when editing one row with matching payee
    document.getElementById("clearAllBtn").click();
    document.getElementById("pasteInput").value = [
      "2026-12-01  RAPPI COLOMBIA  $25.000",
      "2026-12-02  RAPPI COLOMBIA  $30.000"
    ].join("\n");
    document.getElementById("parsePasteBtn").click();
    await wait(30);
    const firstCatInput = document.querySelector("#resultsTbody tr:first-child td:nth-child(3) input");
    firstCatInput.value = "Meals & Delivery";
    firstCatInput.dispatchEvent(new Event("change"));
    await wait(20);
    const updatedRows = window.Invoice2SheetApp.getStatementRows();
    check(
      "Editing_category_propagates_to_same_payee",
      updatedRows.length === 2 && updatedRows[0].category === "Meals & Delivery" && updatedRows[1].category === "Meals & Delivery",
      JSON.stringify(updatedRows)
    );
  } catch (err) {
    report.errors.push("Exception: " + (err && err.stack ? err.stack : String(err)));
  } finally {
    URL.createObjectURL = createUrl;
    HTMLAnchorElement.prototype.click = anchorClick;
  }

  report.ok = report.errors.length === 0;
  const pre = document.createElement("pre");
  pre.id = "i2sReport";
  pre.textContent = JSON.stringify(report);
  document.body.appendChild(pre);
});
"""
        rep = self.run_browser_e2e(runner)
        self.assertTrue(rep["ok"], f"Invoice2Sheet QBO/Xero E2E errors:\n{json.dumps(rep, indent=2)}")
        self.assertEqual(len(rep["assertions"]), 6)

    def test_csv_import_credit_card_qbo_multiline_and_date_order(self) -> None:
        runner = r"""
window.addEventListener("DOMContentLoaded", async () => {
  const report = { assertions: [], errors: [] };
  const check = (name, ok, detail) => {
    report.assertions.push({ name, ok: Boolean(ok), detail: detail || "" });
    if (!ok) report.errors.push(name + (detail ? " -> " + detail : ""));
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const blobs = [];
  const createUrl = URL.createObjectURL;
  URL.createObjectURL = (blob) => {
    blobs.push(blob);
    return createUrl.call(URL, blob);
  };
  HTMLAnchorElement.prototype.click = function () {};

  try {
    // 1. Auto-switch from Invoices mode on CSV statement paste + Flip +/- signs
    const csvSample = [
      'Date,Description,Amount',
      '04/05/2026,"AMAZON.COM*2B8, SEATTLE",-45.50',
      '04/06/2026,"STRIPE PAYOUT",250.00'
    ].join("\n");
    document.getElementById("pasteInput").value = csvSample;
    document.getElementById("parsePasteBtn").click();
    await wait(40);
    const csvRows = window.Invoice2SheetApp.getStatementRows();
    check(
      "CSV_statement_auto_switched_and_parsed_quoted_fields",
      csvRows.length === 2 &&
        csvRows[0].date === "2026-04-05" &&
        csvRows[0].description === "AMAZON.COM*2B8, SEATTLE" &&
        csvRows[0].debit === 45.5 &&
        csvRows[1].credit === 250,
      JSON.stringify(csvRows)
    );

    // Flip +/- button swaps debit and credit
    document.getElementById("flipSignsBtn").click();
    await wait(20);
    check(
      "Flip_signs_button_swaps_debit_and_credit",
      csvRows[0].credit === 45.5 && csvRows[0].debit === 0 && csvRows[1].debit === 250,
      JSON.stringify(csvRows)
    );

    // Free 3-row .QBO test import works without Pro license
    const selFree = document.getElementById("exportPresetSelect");
    selFree.value = "quickbooks_qbo";
    selFree.dispatchEvent(new Event("change"));
    document.getElementById("downloadCsvBtn").click();
    await wait(40);
    const freeTrialQbo = await blobs[0]?.text();
    check(
      "Free_3row_QBO_trial_import_allowed",
      window.Invoice2SheetGate.isProUnlocked() === false &&
        freeTrialQbo?.includes("OFXHEADER:100") &&
        freeTrialQbo?.includes("<TRNAMT>"),
      freeTrialQbo
    );

    // 2. Date Order DD/MM + Multi-line PDF description + Credit Card .QBO (<CREDITCARDMSGSRSV1>)
    document.getElementById("clearAllBtn").click();
    document.getElementById("dateOrderSelect").value = "dmy";
    document.getElementById("dateOrderSelect").dispatchEvent(new Event("change"));
    const ccText2 = [
      "Chase Sapphire Credit Card Statement",
      "Opening Balance: $0.00",
      "04/05/2026  AWS CLOUD SERVICES  $120.00",
      "SEATTLE WA",
      "04/06/2026  PAYMENT THANK YOU",
      "-$120.00",
      "Closing Balance: $0.00"
    ].join("\n");
    document.getElementById("pasteInput").value = ccText2;
    document.getElementById("parsePasteBtn").click();
    await wait(30);
    const ccRows = window.Invoice2SheetApp.getStatementRows();
    check(
      "Credit_card_multiline_and_DDMM_date_order",
      ccRows.length === 2 &&
        ccRows[0].date === "2026-05-04" &&
        ccRows[0].description.includes("SEATTLE WA") &&
        ccRows[0].debit === 120 &&
        ccRows[1].date === "2026-06-04" &&
        ccRows[1].credit === 120,
      JSON.stringify(ccRows)
    );

    window.Invoice2SheetGate.activateLocalLicenseKey("I2S-PRO-TEST-01HK");
    const sel = document.getElementById("exportPresetSelect");
    sel.value = "quickbooks_qbo";
    sel.dispatchEvent(new Event("change"));
    document.getElementById("downloadCsvBtn").click();
    await wait(40);
    const qboCc = await blobs[1]?.text();
    check(
      "Credit_card_QBO_emits_CREDITCARDMSGSRSV1",
      qboCc?.includes("<CREDITCARDMSGSRSV1>") &&
        qboCc?.includes("<CCSTMTRS>") &&
        qboCc?.includes("<CCACCTFROM>") &&
        qboCc?.includes("<TRNAMT>-120.00") &&
        qboCc?.includes("<TRNAMT>120.00"),
      qboCc
    );
  } catch (err) {
    report.errors.push("Exception: " + (err && err.stack ? err.stack : String(err)));
  } finally {
    URL.createObjectURL = createUrl;
  }

  report.ok = report.errors.length === 0;
  const pre = document.createElement("pre");
  pre.id = "i2sReport";
  pre.textContent = JSON.stringify(report);
  document.body.appendChild(pre);
});
"""
        rep = self.run_browser_e2e(runner)
        self.assertTrue(rep["ok"], f"Invoice2Sheet CSV/CC E2E errors:\n{json.dumps(rep, indent=2)}")
        self.assertEqual(len(rep["assertions"]), 5)

    def test_qbo_ol222_repair_and_intu_bid(self) -> None:
        runner = r"""
window.addEventListener("DOMContentLoaded", async () => {
  const report = { assertions: [], errors: [] };
  const check = (name, ok, detail) => {
    report.assertions.push({ name, ok: Boolean(ok), detail: detail || "" });
    if (!ok) report.errors.push(name + (detail ? " -> " + detail : ""));
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const blobs = [];
  const createUrl = URL.createObjectURL;
  URL.createObjectURL = (blob) => {
    blobs.push(blob);
    return createUrl.call(URL, blob);
  };
  HTMLAnchorElement.prototype.click = function () {};

  try {
    // Broken QFX/OFX with multiple OL-222 triggers: missing OFXHEADER:100, invalid INTU.BID, unescaped &, >32 char NAME, duplicate FITID
    const brokenOfx = [
      "<OFX>",
      "<SIGNONMSGSRSV1><SONRS><STATUS><CODE>0<SEVERITY>INFO</STATUS><DTSERVER>20261229<LANGUAGE>ENG<INTU.BID>0</SONRS></SIGNONMSGSRSV1>",
      "<BANKMSGSRSV1><STMTTRNRS><TRNUID>1<STMTRS><CURDEF>USD<BANKACCTFROM><ACCTID>9988<ACCTTYPE>CHECKING</BANKACCTFROM>",
      "<BANKTRANLIST><DTSTART>20261201<DTEND>20261210",
      "<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261202<TRNAMT>-49.95<FITID>DUP1<NAME>AT&T & SONS SUPERMARKET ONLINE PURCHASE<MEMO>AT&T & WIRELESS BILL</STMTTRN>",
      "<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261205<TRNAMT>500.00<FITID>DUP1<NAME>STRIPE PAYOUT<MEMO>SETTLEMENT</STMTTRN>",
      "</BANKTRANLIST><LEDGERBAL><BALAMT>450.05<DTASOF>20261210</LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1>",
      "</OFX>"
    ].join("\n");

    document.getElementById("pasteInput").value = brokenOfx;
    document.getElementById("parsePasteBtn").click();
    await wait(40);

    const rows = window.Invoice2SheetApp.getStatementRows();
    const summaryText = document.getElementById("summaryBar").textContent || "";
    check(
      "OFX_auto_switched_and_detected_OL222_issues",
      document.getElementById("modeStatementsBtn").classList.contains("is-active") &&
        document.getElementById("exportPresetSelect").value === "quickbooks_qbo" &&
        rows.length === 2 &&
        rows[0].debit === 49.95 &&
        rows[1].credit === 500 &&
        summaryText.includes("OL-222"),
      JSON.stringify({ rows, summaryText })
    );

    // Set custom INTU.BID (2430 Chase) and export repaired .QBO (2 rows allowed in free 3-row test)
    const bidInput = document.getElementById("intuBidInput");
    bidInput.value = "2430";
    bidInput.dispatchEvent(new Event("change"));
    document.getElementById("downloadCsvBtn").click();
    await wait(40);

    const repairedQbo = await blobs[0]?.text();
    const nameMatch = /<NAME>([^\r\n<]+)/.exec(repairedQbo || "");
    const fitIds = Array.from((repairedQbo || "").matchAll(/<FITID>([^\r\n<]+)/g)).map((m) => m[1]);
    const unescapedAmp = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(repairedQbo || "");
    check(
      "Repaired_QBO_passes_OL222_rules_and_uses_selected_INTU_BID",
      Boolean(repairedQbo) &&
        repairedQbo.includes("OFXHEADER:100") &&
        repairedQbo.includes("DATA:OFXSGML") &&
        repairedQbo.includes("<INTU.BID>2430") &&
        repairedQbo.includes("&amp;") &&
        !unescapedAmp &&
        Boolean(nameMatch && nameMatch[1].length <= 32 && !nameMatch[1].endsWith("&am")) &&
        fitIds.length === 2 &&
        new Set(fitIds).size === 2,
      repairedQbo
    );
  } catch (err) {
    report.errors.push("Exception: " + (err && err.stack ? err.stack : String(err)));
  } finally {
    URL.createObjectURL = createUrl;
  }

  report.ok = report.errors.length === 0;
  const pre = document.createElement("pre");
  pre.id = "i2sReport";
  pre.textContent = JSON.stringify(report);
  document.body.appendChild(pre);
});
"""
        rep = self.run_browser_e2e(runner)
        self.assertTrue(rep["ok"], f"Invoice2Sheet OL-222 repair E2E errors:\n{json.dumps(rep, indent=2)}")
        self.assertEqual(len(rep["assertions"]), 2)

    def test_agent_skill_cli_extracts_real_pdf_and_formats(self) -> None:
        skill_md = (ROOT / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("name: invoice2sheet-local", skill_md)
        cli = ROOT / "scripts" / "extract_invoices.py"
        self.assertTrue(cli.is_file())

        with tempfile.TemporaryDirectory() as tmp:
            pdf_path = Path(tmp) / "sample_inv.pdf"
            pdf_path.write_bytes(base64.b64decode(make_compressed_sample_pdf_b64()))

            res_json = subprocess.run(
                [sys.executable, str(cli), str(pdf_path), "--format", "json"],
                capture_output=True,
                text=True,
                encoding="utf-8",
                check=True,
            )
            data = json.loads(res_json.stdout)
            self.assertEqual(data["count"], 1)
            inv = data["invoices"][0]
            self.assertEqual(inv["currency"], "USD")
            self.assertEqual(inv["invoice_no"], "INV-7742")
            self.assertAlmostEqual(inv["total"], 1080.0, places=2)

            res_md = subprocess.run(
                [sys.executable, str(cli), str(pdf_path), "--format", "markdown"],
                capture_output=True,
                text=True,
                encoding="utf-8",
                check=True,
            )
            self.assertIn("INV-7742", res_md.stdout)
            self.assertIn("https://juanwar89.github.io/invoice2sheet-local/", res_md.stdout)

            out_csv = Path(tmp) / "out.csv"
            subprocess.run(
                [sys.executable, str(cli), str(pdf_path), "--format", "csv", "--preset", "siigo_alegra", "--out", str(out_csv)],
                check=True,
            )
            csv_txt = out_csv.read_text(encoding="utf-8")
            self.assertTrue(csv_txt.startswith("\ufeff"))
            self.assertIn("NIT / Tax ID", csv_txt)
            self.assertIn("1080.0", csv_txt)


if __name__ == "__main__":
    unittest.main()
