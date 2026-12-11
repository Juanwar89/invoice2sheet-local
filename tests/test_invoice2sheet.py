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


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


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

    // 6. Edge case: ignore "Total items: 12" and "Page total: 500" below real Grand Total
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


class Invoice2SheetTestCase(unittest.TestCase):
    def test_security_and_i18n_parity(self) -> None:
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIsNone(re.search(r"<script(?![^>]*\bsrc=)[^>]*>", html, re.I))
        self.assertIsNone(re.search(r"\son[a-z]+\s*=", html, re.I))
        self.assertIsNone(re.search(r"\sstyle\s*=", html, re.I))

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

    def test_real_flatedecode_pdf_and_ui_in_headless_chrome(self) -> None:
        browser = find_chromium_binary()
        if not browser:
            self.skipTest("Chrome/Edge not installed")

        pdf_b64 = make_compressed_sample_pdf_b64()
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            shutil.copytree(ROOT / "assets", work / "assets")
            (work / "_runner.js").write_text(build_runner_js(pdf_b64), encoding="utf-8")
            idx = (ROOT / "index.html").read_text(encoding="utf-8")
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
                            "--no-first-run",
                            f"--user-data-dir={prof}",
                            "--virtual-time-budget=8000",
                            "--dump-dom",
                            f"http://127.0.0.1:{port}/index_e2e.html",
                        ],
                        text=True,
                        encoding="utf-8",
                        errors="replace",
                        timeout=25,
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
                rep = json.loads(raw)
                self.assertTrue(rep["ok"], f"Invoice2Sheet E2E errors:\n{json.dumps(rep, indent=2)}")
                self.assertEqual(len(rep["assertions"]), 13)
            finally:
                httpd.shutdown()
                httpd.server_close()


if __name__ == "__main__":
    unittest.main()
