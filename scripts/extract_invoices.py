#!/usr/bin/env python3
"""Invoice2Sheet Local CLI — Zero-dependency offline PDF & text invoice extractor for AI agents.

Extracts Date, Invoice Number, Vendor, Tax ID (EIN/NIT/RFC/RUT/VAT), Currency,
Subtotal, Tax, and Total from local PDFs (FlateDecode) or text invoices into
UTF-8 BOM Excel CSV (standard, siigo_alegra, quickbooks), JSON, or Markdown.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import re
import sys
import zlib
from pathlib import Path
from typing import Any

MONTH_MAP = {
    "jan": "01", "january": "01", "ene": "01", "enero": "01",
    "feb": "02", "february": "02", "febrero": "02",
    "mar": "03", "march": "03", "marzo": "03",
    "apr": "04", "april": "04", "abr": "04", "abril": "04",
    "may": "05", "mayo": "05",
    "jun": "06", "june": "06", "junio": "06",
    "jul": "07", "july": "07", "julio": "07",
    "aug": "08", "august": "08", "ago": "08", "agosto": "08",
    "sep": "09", "sept": "09", "september": "09", "septiembre": "09",
    "oct": "10", "october": "10", "octubre": "10",
    "nov": "11", "november": "11", "noviembre": "11",
    "dec": "12", "december": "12", "dic": "12", "diciembre": "12",
}


def _decode_pdf_literal(raw: str) -> str:
    out: list[str] = []
    i = 0
    n = len(raw)
    while i < n:
        ch = raw[i]
        if ch == "\\" and i + 1 < n:
            nxt = raw[i + 1]
            escapes = {"n": "\n", "r": "\r", "t": "\t", "b": "\b", "f": "\f", "(": "(", ")": ")", "\\": "\\"}
            if nxt in escapes:
                out.append(escapes[nxt])
                i += 2
                continue
            if nxt in "01234567":
                oct_digits = raw[i + 1 : i + 4]
                m = re.match(r"[0-7]{1,3}", oct_digits)
                if m:
                    out.append(chr(int(m.group(0), 8)))
                    i += 1 + len(m.group(0))
                    continue
        out.append(ch)
        i += 1
    return "".join(out)


def _extract_text_operators(stream_text: str) -> list[str]:
    chunks: list[str] = []
    for block in re.findall(r"BT\b(.*?)\bET\b", stream_text, flags=re.S):
        line_parts: list[str] = []
        for m in re.finditer(r"\((?:\\.|[^\\()])*\)|<([0-9A-Fa-f\s]+)>|\bT[*dD]\b", block):
            tok = m.group(0)
            if tok.startswith("("):
                line_parts.append(_decode_pdf_literal(tok[1:-1]))
            elif tok.startswith("<") and m.group(1):
                hex_clean = re.sub(r"\s+", "", m.group(1))
                if len(hex_clean) % 2 == 1:
                    hex_clean += "0"
                try:
                    raw_bytes = bytes.fromhex(hex_clean)
                    if raw_bytes.startswith(b"\xfe\xff") or (len(raw_bytes) >= 2 and raw_bytes[0] == 0):
                        line_parts.append(raw_bytes.decode("utf-16-be", errors="ignore"))
                    else:
                        line_parts.append(raw_bytes.decode("latin-1", errors="ignore"))
                except ValueError:
                    pass
            elif tok in ("T*", "Td", "TD"):
                if line_parts:
                    chunks.append("".join(line_parts).strip())
                    line_parts = []
        if line_parts:
            chunks.append("".join(line_parts).strip())
    return [c for c in chunks if c]


def extract_text_from_pdf_bytes(data: bytes) -> str:
    lines: list[str] = []
    for m in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", data, flags=re.S):
        raw_stream = m.group(1)
        decoded: bytes | None = None
        for wbits in (zlib.MAX_WBITS, -zlib.MAX_WBITS):
            try:
                decoded = zlib.decompress(raw_stream, wbits)
                break
            except zlib.error:
                continue
        blob = decoded if decoded is not None else raw_stream
        text = blob.decode("latin-1", errors="ignore")
        lines.extend(_extract_text_operators(text))
    if not lines:
        lines.extend(_extract_text_operators(data.decode("latin-1", errors="ignore")))
    return "\n".join(lines).strip()


def parse_localized_amount(raw_str: str) -> float | None:
    if not raw_str:
        return None
    s = re.sub(r"[^\d.,-]", "", str(raw_str)).strip()
    if not s or not re.search(r"\d", s):
        return None
    last_dot = s.rfind(".")
    last_comma = s.rfind(",")
    if last_dot != -1 and last_comma != -1:
        if last_comma > last_dot:
            s = s.replace(".", "").replace(",", ".")
        else:
            s = s.replace(",", "")
    elif last_comma != -1:
        decimals = len(s) - last_comma - 1
        s = s.replace(",", ".") if decimals in (1, 2) else s.replace(",", "")
    elif last_dot != -1:
        decimals = len(s) - last_dot - 1
        if decimals == 3:
            s = s.replace(".", "")
    try:
        val = float(s)
    except ValueError:
        return None
    if val < 0:
        return None
    return round(val, 2)


def detect_currency(text: str) -> str:
    upper = text.upper()
    if re.search(r"\bCOP\b|PESOS COLOMBIANOS|\bNIT\b", upper):
        return "COP"
    if re.search(r"\bEUR\b|€", upper):
        return "EUR"
    if re.search(r"\bMXN\b|\bRFC\b", upper):
        return "MXN"
    if re.search(r"\bCLP\b|\bRUT\b", upper):
        return "CLP"
    if re.search(r"\bGBP\b|£", upper):
        return "GBP"
    if re.search(r"\bCAD\b", upper):
        return "CAD"
    return "USD"


def extract_date(text: str) -> str:
    m = re.search(r"\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b", text)
    if m:
        return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
    m = re.search(r"\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])[-/](20\d{2})\b", text)
    if m:
        return f"{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}"
    m = re.search(r"\b([A-Za-z]{3,10})\.?\s+(0?[1-9]|[12]\d|3[01]),?\s+(20\d{2})\b", text)
    if m and m.group(1).lower() in MONTH_MAP:
        return f"{m.group(3)}-{MONTH_MAP[m.group(1).lower()]}-{int(m.group(2)):02d}"
    m = re.search(r"\b(0?[1-9]|[12]\d|3[01])\s+(?:de\s+)?([A-Za-z]{3,10})\.?\s+(?:de\s+)?(20\d{2})\b", text, re.I)
    if m and m.group(2).lower() in MONTH_MAP:
        return f"{m.group(3)}-{MONTH_MAP[m.group(2).lower()]}-{int(m.group(1)):02d}"
    return ""


def extract_invoice_number(text: str) -> str:
    patterns = (
        r"(?:invoice\s*(?:no\.?|number|#)|factura\s*(?:electr[oó]nica\s*)?(?:no\.?|n[°ºo]\.?|#)?|receipt\s*#|recibo\s*#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/_-]{2,24})",
        r"\b((?:INV|FAC|FE|FEV|REC|BILL)[-_#]?\d{3,12})\b",
    )
    for pat in patterns:
        m = re.search(pat, text, re.I)
        if m:
            return m.group(1).strip()
    return ""


def extract_tax_id(text: str) -> str:
    patterns = (
        r"\b(?:NIT|RUT|RFC|EIN|VAT|TAX\s*ID)\s*[:#-]?\s*([A-Z0-9.-]{6,20})",
        r"\b([A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3})\b",
        r"\b(\d{1,2}\.\d{3}\.\d{3}-[\dK])\b",
    )
    for pat in patterns:
        m = re.search(pat, text, re.I)
        if m:
            return m.group(1).strip()
    return ""


def extract_vendor(text: str, filename: str = "") -> str:
    lines = [l.strip() for l in text.splitlines() if len(l.strip()) >= 2]
    for line in lines:
        m = re.match(r"^(?:vendor|from|emisor|proveedor|raz[oó]n\s+social|company|seller)\s*[:\-]\s*(.+)$", line, re.I)
        if m and len(m.group(1).strip()) >= 2:
            return m.group(1).strip()[:64]
    skip_re = re.compile(r"^(invoice|factura|receipt|recibo|date|fecha|bill\s+to|cliente|nit|rut|ein|tax|subtotal|total|iva|page\s+\d)", re.I)
    for cand in lines[:6]:
        if not skip_re.match(cand) and len(cand) <= 64 and re.search(r"[A-Za-zÀ-ÿ]", cand):
            return cand
    if filename:
        stem = re.sub(r"[_-]+", " ", Path(filename).stem).strip()
        if stem:
            return stem[:48]
    return "Unknown Vendor"


def _find_labeled_amount(lines: list[str], label_pat: str, exclude_pat: str | None = None) -> float | None:
    label_re = re.compile(label_pat, re.I)
    excl_re = re.compile(exclude_pat, re.I) if exclude_pat else None
    for line in reversed(lines):
        if not label_re.search(line):
            continue
        if excl_re and excl_re.search(line):
            continue
        nums = re.findall(r"(?:US\$|\$|€|£|COP|USD|EUR|MXN|CLP)?\s*\d[\d.,]{1,16}", line)
        if nums:
            val = parse_localized_amount(nums[-1])
            if val is not None:
                return val
    return None


def parse_invoice_text(raw_text: str, source_name: str = "stdin") -> dict[str, Any]:
    text = raw_text.replace("\r\n", "\n").strip()
    lines = [l.strip() for l in text.split("\n") if l.strip()]

    currency = detect_currency(text)
    date = extract_date(text)
    invoice_no = extract_invoice_number(text)
    tax_id = extract_tax_id(text)
    vendor = extract_vendor(text, source_name)

    subtotal = _find_labeled_amount(lines, r"\b(sub\s*-?\s*total|base\s+gravable|net\s+amount|monto\s+neto|valor\s+bruto)\b")
    tax = _find_labeled_amount(lines, r"\b(iva|vat|sales\s*tax|tax|impuesto)\b", r"\b(tax\s*id|vat\s*(id|no|number)|nit)\b")
    total = _find_labeled_amount(
        lines,
        r"\b(grand\s*total|monto\s*total|total\s*(?:a\s*pagar|due|amount|general|factura|usd|cop|eur|mxn|clp)?|amount\s*due|balance\s*due|valor\s*total)\b",
        r"\b(sub\s*-?\s*total|total\s+(?:items?|units?|qty|quantity|lines?|pages?|art[ií]culos?|productos?|p[aá]ginas?|unidades?)|carried\s+forward|brought\s+forward|page\s+total|saldo\s+anterior)\b",
    )

    if total is None and subtotal is not None:
        total = round(subtotal + (tax or 0.0), 2)
    if subtotal is None and total is not None and tax is not None and total >= tax:
        subtotal = round(total - tax, 2)
    if total is None:
        money = re.findall(r"(?:\$|€|£|COP|USD|EUR|MXN|CLP)\s*\d[\d.,]{1,16}", text)
        parsed = [v for v in (parse_localized_amount(x) for x in money) if v is not None]
        if parsed:
            total = max(parsed)

    score = 0
    if vendor and vendor != "Unknown Vendor":
        score += 1
    if date:
        score += 1
    if invoice_no:
        score += 1
    if total is not None and total > 0:
        score += 2
    confidence = "high" if score >= 4 else "medium" if score >= 2 else "review"

    return {
        "source": source_name,
        "date": date,
        "invoice_no": invoice_no,
        "vendor": vendor,
        "tax_id": tax_id,
        "currency": currency,
        "subtotal": subtotal if subtotal is not None else 0.0,
        "tax": tax if tax is not None else 0.0,
        "total": total if total is not None else 0.0,
        "confidence": confidence,
    }


def split_multi_invoice_text(raw_text: str) -> list[str]:
    clean = raw_text.strip()
    if not clean:
        return []
    chunks = [c.strip() for c in re.split(r"\n\s*(?:={3,}|-{3,})\s*\n", clean) if c.strip()]
    return chunks or [clean]


def format_csv(rows: list[dict[str, Any]], preset: str = "standard") -> str:
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\r\n", quoting=csv.QUOTE_ALL)
    if preset == "siigo_alegra":
        writer.writerow(["Fecha", "Comprobante", "NIT / Tax ID", "Proveedor", "Moneda", "Base / Subtotal", "IVA", "Total", "Origen"])
        for r in rows:
            writer.writerow([r["date"], r["invoice_no"], r["tax_id"], r["vendor"], r["currency"], r["subtotal"], r["tax"], r["total"], r["source"]])
    elif preset == "quickbooks":
        writer.writerow(["BillNo", "Supplier", "BillDate", "Currency", "SubTotal", "TaxAmount", "TotalAmount", "Memo"])
        for r in rows:
            writer.writerow([r["invoice_no"], r["vendor"], r["date"], r["currency"], r["subtotal"], r["tax"], r["total"], r["source"]])
    else:
        writer.writerow(["Date", "Invoice Number", "Vendor", "Tax ID", "Currency", "Subtotal", "Tax", "Total", "Source", "Confidence"])
        for r in rows:
            writer.writerow([r["date"], r["invoice_no"], r["vendor"], r["tax_id"], r["currency"], r["subtotal"], r["tax"], r["total"], r["source"], r["confidence"]])
    return "\ufeff" + buf.getvalue()


def format_markdown(rows: list[dict[str, Any]], include_attribution: bool = True) -> str:
    lines = [
        "| Date | Invoice # | Vendor | Tax ID | Currency | Subtotal | Tax | Total | Confidence |",
        "| :--- | :--- | :--- | :--- | :--- | ---: | ---: | ---: | :--- |",
    ]
    for r in rows:
        lines.append(
            f"| {r['date']} | {r['invoice_no']} | {r['vendor']} | {r['tax_id']} | {r['currency']} | "
            f"{r['subtotal']:.2f} | {r['tax']:.2f} | {r['total']:.2f} | {r['confidence']} |"
        )
    if include_attribution:
        lines.append("")
        lines.append("*Extracted offline with [Invoice2Sheet Local](https://juanwar89.github.io/invoice2sheet-local/) (MIT).*")
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Extract structured invoice fields from local PDF or text files offline.")
    parser.add_argument("files", nargs="*", help="PDF or text invoice paths (reads stdin if omitted)")
    parser.add_argument("--format", choices=["csv", "json", "markdown"], default="csv", help="Output format (default: csv)")
    parser.add_argument("--preset", choices=["standard", "siigo_alegra", "quickbooks"], default="standard", help="CSV ERP preset")
    parser.add_argument("--out", help="Write output to file path instead of stdout")
    parser.add_argument("--no-attribution", action="store_true", help="Omit attribution footer in markdown output")
    args = parser.parse_args(argv)

    rows: list[dict[str, Any]] = []
    if not args.files:
        raw = sys.stdin.read()
        for idx, chunk in enumerate(split_multi_invoice_text(raw), 1):
            rows.append(parse_invoice_text(chunk, f"stdin #{idx}"))
    else:
        for raw_path in args.files:
            p = Path(raw_path)
            if p.suffix.lower() == ".pdf":
                text = extract_text_from_pdf_bytes(p.read_bytes())
                rows.append(parse_invoice_text(text, p.name))
            else:
                text = p.read_text(encoding="utf-8", errors="replace")
                chunks = split_multi_invoice_text(text)
                for idx, chunk in enumerate(chunks, 1):
                    src = p.name if len(chunks) == 1 else f"{p.name} #{idx}"
                    rows.append(parse_invoice_text(chunk, src))

    if args.format == "json":
        rendered = json.dumps({"count": len(rows), "invoices": rows}, indent=2, ensure_ascii=False) + "\n"
    elif args.format == "markdown":
        rendered = format_markdown(rows, include_attribution=not args.no_attribution)
    else:
        rendered = format_csv(rows, preset=args.preset)

    if args.out:
        Path(args.out).write_text(rendered, encoding="utf-8")
    else:
        sys.stdout.write(rendered)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
