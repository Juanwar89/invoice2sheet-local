(function (global) {
  "use strict";

  const MONTH_MAP = {
    jan: "01", january: "01", ene: "01", enero: "01",
    feb: "02", february: "02", febrero: "02",
    mar: "03", march: "03", marzo: "03",
    apr: "04", april: "04", abr: "04", abril: "04",
    may: "05", mayo: "05",
    jun: "06", june: "06", junio: "06",
    jul: "07", july: "07", julio: "07",
    aug: "08", august: "08", ago: "08", agosto: "08",
    sep: "09", sept: "09", september: "09", septiembre: "09",
    oct: "10", october: "10", octubre: "10",
    nov: "11", november: "11", noviembre: "11",
    dec: "12", december: "12", dic: "12", diciembre: "12"
  };

  function pad2(v) {
    const n = parseInt(String(v), 10);
    return n < 10 ? "0" + n : String(n);
  }

  function parseLocalizedAmount(rawStr) {
    if (!rawStr) return null;
    let s = String(rawStr).replace(/[^\d.,-]/g, "").trim();
    if (!s || !/\d/.test(s)) return null;

    const lastDot = s.lastIndexOf(".");
    const lastComma = s.lastIndexOf(",");

    if (lastDot !== -1 && lastComma !== -1) {
      if (lastComma > lastDot) {
        // European / Latam: 1.250,50
        s = s.replace(/\./g, "").replace(",", ".");
      } else {
        // US: 1,250.50
        s = s.replace(/,/g, "");
      }
    } else if (lastComma !== -1) {
      const decimals = s.length - lastComma - 1;
      if (decimals === 2 || decimals === 1) {
        s = s.replace(",", ".");
      } else {
        s = s.replace(/,/g, "");
      }
    } else if (lastDot !== -1) {
      const decimals = s.length - lastDot - 1;
      // Colombian COP / thousands separator: 450.000 or 1.250.000
      if (decimals === 3) {
        s = s.replace(/\./g, "");
      }
    }

    const val = parseFloat(s);
    if (!Number.isFinite(val) || val < 0) return null;
    return Math.round(val * 100) / 100;
  }

  const PERU_RUC = /\bRUC\s*[:#-]?\s*([12]0\d{9})\b/i;
  const SPAIN_TAX_ID = /\b(?:NIF|CIF)\s*[:#-]?\s*(\d{8}[A-Z]|[A-Z]\d{7}[A-Z0-9])\b/i;

  function detectCurrency(text) {
    const upper = String(text || "").toUpperCase();
    if (/\bCOP\b|PESOS COLOMBIANOS|\bNIT\b/.test(upper)) return "COP";
    if (/\bEUR\b|€/.test(upper)) return "EUR";
    if (/\bMXN\b|\bRFC\b/.test(upper)) return "MXN";
    if (/\bCLP\b|\bRUT\b/.test(upper)) return "CLP";
    if (/\bGBP\b|£/.test(upper)) return "GBP";
    if (/\bCAD\b/.test(upper)) return "CAD";
    if (/\bUSD\b|\bEIN\b|US\$|\$/.test(upper)) return "USD";
    if (/\b(?:PEN|S\/\.?)[ \t]*\d|\d[ \t]*PEN\b|\b(?:CURRENCY|MONEDA)\s*:?\s*PEN\b/.test(upper)) return "PEN";
    if (PERU_RUC.test(upper)) return "PEN";
    if (SPAIN_TAX_ID.test(upper)) return "EUR";
    return "USD";
  }

  function extractDate(text) {
    const s = String(text || "");
    // YYYY-MM-DD or YYYY/MM/DD
    let m = s.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
    if (m) return m[1] + "-" + pad2(m[2]) + "-" + pad2(m[3]);

    // DD/MM/YYYY or DD-MM-YYYY
    m = s.match(/\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])[-/](20\d{2})\b/);
    if (m) return m[3] + "-" + pad2(m[2]) + "-" + pad2(m[1]);

    // Dec 09, 2026 / December 9, 2026
    m = s.match(/\b([A-Za-z]{3,10})\.?\s+(0?[1-9]|[12]\d|3[01]),?\s+(20\d{2})\b/);
    if (m && MONTH_MAP[m[1].toLowerCase()]) {
      return m[3] + "-" + MONTH_MAP[m[1].toLowerCase()] + "-" + pad2(m[2]);
    }

    // 9 dic 2026 / 09 de diciembre de 2026
    m = s.match(/\b(0?[1-9]|[12]\d|3[01])\s+(?:de\s+)?([A-Za-z]{3,10})\.?\s+(?:de\s+)?(20\d{2})\b/i);
    if (m && MONTH_MAP[m[2].toLowerCase()]) {
      return m[3] + "-" + MONTH_MAP[m[2].toLowerCase()] + "-" + pad2(m[1]);
    }
    return "";
  }

  function extractInvoiceNumber(text) {
    const patterns = [
      /(?:invoice\s*(?:no\.?|number|#)|factura\s*(?:electr[oó]nica\s*)?(?:no\.?|n[°ºo]\.?|#)?|receipt\s*#|recibo\s*#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/_-]{2,24})/i,
      /\b((?:INV|FAC|FE|FEV|REC|BILL)[-_#]?\d{3,12})\b/i
    ];
    for (let i = 0; i < patterns.length; i += 1) {
      const m = String(text || "").match(patterns[i]);
      if (m && m[1]) return m[1].trim();
    }
    return "";
  }

  function extractTaxId(text) {
    const patterns = [
      PERU_RUC,
      SPAIN_TAX_ID,
      /\b(?:NIT|RUT|RFC|EIN|VAT|TAX\s*ID)\s*[:#-]?\s*([A-Z0-9.-]{6,20})/i,
      /\b([A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3})\b/i,
      /\b(\d{1,2}\.\d{3}\.\d{3}-[\dK])\b/i
    ];
    for (let i = 0; i < patterns.length; i += 1) {
      const m = String(text || "").match(patterns[i]);
      if (m && m[1]) return m[1].trim();
    }
    return "";
  }

  function extractVendor(text, filename) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 2);

    for (let i = 0; i < lines.length; i += 1) {
      const m = lines[i].match(/^(?:vendor|from|emisor|proveedor|raz[oó]n\s+social|company|seller)\s*[:\-]\s*(.+)$/i);
      if (m && m[1].trim().length >= 2) {
        return m[1].trim().slice(0, 64);
      }
    }

    const skipRe = /^(invoice|factura|receipt|recibo|date|fecha|bill\s+to|cliente|nit|rut|ruc\b|nif\b|cif\b|ein|tax|subtotal|total|iva|igv\b|page\s+\d)/i;
    for (let i = 0; i < Math.min(6, lines.length); i += 1) {
      const candidate = lines[i];
      if (!skipRe.test(candidate) && candidate.length <= 64 && /[A-Za-zÀ-ÿ]/.test(candidate)) {
        return candidate;
      }
    }

    if (filename) {
      return String(filename).replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 48);
    }
    return "Unknown Vendor";
  }

  function findLabeledAmount(lines, labelRegex, excludeRegex) {
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      const line = lines[i];
      if (!labelRegex.test(line)) continue;
      if (excludeRegex && excludeRegex.test(line)) continue;
      // A tax rate alone (e.g. "IGV 18%") is not an amount.
      const withoutRates = line.replace(/\d+(?:[.,]\d+)?\s*%/g, "");
      const numMatches = withoutRates.match(/(?:US\$|\$|€|£|COP|USD|EUR|MXN|CLP|PEN)?\s*\d[\d.,]{0,16}/g);
      if (numMatches && numMatches.length > 0) {
        const val = parseLocalizedAmount(numMatches[numMatches.length - 1]);
        if (val !== null) return val;
      }
    }
    return null;
  }

  function parseInvoiceText(rawText, sourceName) {
    const text = String(rawText || "").replace(/\r\n/g, "\n").trim();
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

    const currency = detectCurrency(text);
    const date = extractDate(text);
    const invoiceNo = extractInvoiceNumber(text);
    const taxId = extractTaxId(text);
    const vendor = extractVendor(text, sourceName);

    let subtotal = findLabeledAmount(
      lines,
      /\b(sub\s*-?\s*total|base\s+gravable|net\s+amount|monto\s+neto|valor\s+bruto)\b/i,
      null
    );
    let tax = findLabeledAmount(
      lines,
      /\b(iva|igv|vat|sales\s*tax|tax|impuesto)\b/i,
      /\b(tax\s*id|vat\s*(id|no|number)|nit)\b/i
    );
    let total = findLabeledAmount(
      lines,
      /\b(grand\s*total|monto\s*total|total\s*(?:a\s*pagar|due|amount|general|factura|usd|cop|eur|mxn|clp|pen)?|amount\s*due|balance\s*due|valor\s*total)\b/i,
      /\b(sub\s*-?\s*total|total\s+(?:items?|units?|qty|quantity|lines?|pages?|art[ií]culos?|productos?|p[aá]ginas?|unidades?)|carried\s+forward|brought\s+forward|page\s+total|saldo\s+anterior)\b/i
    );

    if (total === null && subtotal !== null) {
      total = Math.round((subtotal + (tax || 0)) * 100) / 100;
    }
    if (subtotal === null && total !== null && tax !== null && total >= tax) {
      subtotal = Math.round((total - tax) * 100) / 100;
    }
    if (total === null) {
      // Fallback: largest monetary amount detected in text
      const allMoney = text.match(/(?:\$|€|£|COP|USD|EUR|MXN|CLP)\s*\d[\d.,]{1,16}/g) || [];
      const nums = allMoney.map(parseLocalizedAmount).filter((v) => v !== null);
      if (nums.length > 0) {
        total = Math.max.apply(null, nums);
      }
    }

    let score = 0;
    if (vendor && vendor !== "Unknown Vendor") score += 1;
    if (date) score += 1;
    if (invoiceNo) score += 1;
    if (total !== null && total > 0) score += 2;
    const confidence = score >= 4 ? "high" : score >= 2 ? "medium" : "review";

    return {
      id: "inv_" + Math.random().toString(36).slice(2, 9),
      source: sourceName || "Pasted Text",
      date: date,
      invoiceNo: invoiceNo,
      vendor: vendor,
      taxId: taxId,
      currency: currency,
      subtotal: subtotal !== null ? subtotal : 0,
      tax: tax !== null ? tax : 0,
      total: total !== null ? total : 0,
      confidence: confidence
    };
  }

  function splitMultiInvoiceText(rawText) {
    const clean = String(rawText || "").trim();
    if (!clean) return [];
    const chunks = clean
      .split(/\n\s*(?:={3,}|-{3,})\s*\n/)
      .map((c) => c.trim())
      .filter(Boolean);
    return chunks.length > 0 ? chunks : [clean];
  }

  function escapeCsvCell(val) {
    return '"' + String(val === null || val === undefined ? "" : val).replace(/"/g, '""') + '"';
  }

  function buildCsv(rows, preset) {
    const mode = preset || "standard";
    const lines = [];

    if (mode === "siigo_alegra") {
      lines.push(
        ["Fecha", "Comprobante", "NIT / Tax ID", "Proveedor", "Moneda", "Base / Subtotal", "IVA", "Total", "Origen"]
          .map(escapeCsvCell)
          .join(",")
      );
      rows.forEach((r) => {
        lines.push(
          [r.date, r.invoiceNo, r.taxId, r.vendor, r.currency, r.subtotal, r.tax, r.total, r.source]
            .map(escapeCsvCell)
            .join(",")
        );
      });
    } else if (mode === "quickbooks") {
      lines.push(
        ["BillNo", "Supplier", "BillDate", "Currency", "SubTotal", "TaxAmount", "TotalAmount", "Memo"]
          .map(escapeCsvCell)
          .join(",")
      );
      rows.forEach((r) => {
        lines.push(
          [r.invoiceNo, r.vendor, r.date, r.currency, r.subtotal, r.tax, r.total, r.source]
            .map(escapeCsvCell)
            .join(",")
        );
      });
    } else {
      lines.push(
        ["Date", "Invoice Number", "Vendor", "Tax ID", "Currency", "Subtotal", "Tax", "Total", "Source", "Confidence"]
          .map(escapeCsvCell)
          .join(",")
      );
      rows.forEach((r) => {
        lines.push(
          [r.date, r.invoiceNo, r.vendor, r.taxId, r.currency, r.subtotal, r.tax, r.total, r.source, r.confidence]
            .map(escapeCsvCell)
            .join(",")
        );
      });
    }

    return "\uFEFF" + lines.join("\r\n");
  }

  const SAMPLE_INVOICES = [
    {
      name: "cloudhost-inv-2026-104.pdf",
      text: [
        "CloudHost Infrastructure LLC",
        "EIN: 84-2910442",
        "Invoice Number: INV-2026-104",
        "Date: Dec 04, 2026",
        "Dedicated Compute & Bandwidth Plan",
        "Subtotal: $1,150.00",
        "Sales Tax (8%): $92.00",
        "Total Due: $1,242.00 USD"
      ].join("\n")
    },
    {
      name: "ferreteria-caqueta-FE8841.pdf",
      text: [
        "Ferretería Industrial del Sur S.A.S.",
        "NIT: 901.442.810-3",
        "Factura Electrónica No: FE-8841",
        "Fecha: 08/12/2026",
        "Materiales y herramientas varias",
        "Subtotal: $ 378.151 COP",
        "IVA 19%: $ 71.849 COP",
        "Valor Total: $ 450.000 COP"
      ].join("\n")
    },
    {
      name: "design-studio-eu-992.txt",
      text: [
        "Vendor: Nordik UI Studio GmbH",
        "VAT: DE294810221",
        "Invoice #INV-992",
        "Date: 2026-12-01",
        "Subtotal: 800,00 EUR",
        "VAT 19%: 152,00 EUR",
        "Grand Total: 952,00 EUR"
      ].join("\n")
    }
  ];

  global.Invoice2SheetExtractor = {
    parseLocalizedAmount,
    parseInvoiceText,
    splitMultiInvoiceText,
    buildCsv,
    SAMPLE_INVOICES
  };
})(globalThis);
