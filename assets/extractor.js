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

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function parseLocalizedAmount(rawStr, allowNegative) {
    if (!rawStr) return null;
    const raw = String(rawStr).trim();
    const isNeg = /^\(.*\)$/.test(raw) || /^-/.test(raw) || /-$/.test(raw);
    let s = raw.replace(/[^\d.,]/g, "").trim();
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
    if (!Number.isFinite(val)) return null;
    const signed = isNeg ? -val : val;
    if (!allowNegative && signed < 0) return null;
    return round2(signed);
  }

  const PERU_RUC = /\bRUC\s*[:#-]?\s*([12]0\d{9})\b/i;
  const SPAIN_TAX_ID = /\b(?:NIF|CIF)\s*[:#-]?\s*(\d{8}[A-Z]|[A-Z]\d{7}[A-Z0-9])\b/i;

  function detectCurrency(text) {
    const upper = String(text || "").toUpperCase();
    if (/\bCOP\b|PESOS COLOMBIANOS|\bNIT\b|\bBANCOLOMBIA\b|\bDAVIVIENDA\b|\bNEQUI\b|\bGMF\b/.test(upper)) return "COP";
    if (/\bEUR\b|€/.test(upper)) return "EUR";
    if (/\bMXN\b|\bRFC\b/.test(upper)) return "MXN";
    if (/\bCLP\b|\bRUT\b/.test(upper)) return "CLP";
    if (/\bGBP\b|£/.test(upper)) return "GBP";
    if (/\bAUD\b/.test(upper)) return "AUD";
    if (/\bCAD\b/.test(upper)) return "CAD";
    if (/\bUSD\b|\bEIN\b|US\$|\$/.test(upper)) return "USD";
    if (/\b(?:PEN|S\/\.?)[ \t]*\d|\d[ \t]*PEN\b|\b(?:CURRENCY|MONEDA)\s*:?\s*PEN\b/.test(upper)) return "PEN";
    if (PERU_RUC.test(upper)) return "PEN";
    if (SPAIN_TAX_ID.test(upper)) return "EUR";
    return "USD";
  }

  function extractDate(text) {
    const s = String(text || "");
    let m = s.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
    if (m) return m[1] + "-" + pad2(m[2]) + "-" + pad2(m[3]);

    m = s.match(/\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])[-/](20\d{2})\b/);
    if (m) return m[3] + "-" + pad2(m[2]) + "-" + pad2(m[1]);

    m = s.match(/\b([A-Za-z]{3,10})\.?\s+(0?[1-9]|[12]\d|3[01]),?\s+(20\d{2})\b/);
    if (m && MONTH_MAP[m[1].toLowerCase()]) {
      return m[3] + "-" + MONTH_MAP[m[1].toLowerCase()] + "-" + pad2(m[2]);
    }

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
      total = round2(subtotal + (tax || 0));
    }
    if (subtotal === null && total !== null && tax !== null && total >= tax) {
      subtotal = round2(total - tax);
    }
    if (total === null) {
      const allMoney = text.match(/(?:\$|€|£|COP|USD|EUR|MXN|CLP)\s*\d[\d.,]{1,16}/g) || [];
      const nums = allMoney.map((m) => parseLocalizedAmount(m, false)).filter((v) => v !== null);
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

  // --- Bank Statement Parser & Mathematical Reconciliation Engine ---

  function extractStatementYear(text) {
    const m = String(text || "").match(/\b(20\d{2})\b/);
    return m ? m[1] : String(new Date().getFullYear());
  }

  function extractSignedLabeledBalance(lines, labelRegex) {
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (!labelRegex.test(line)) continue;
      const matches = line.match(/[+-]?\s*\(?(?:US\$|\$|€|£|COP|USD|EUR|MXN|CLP)?\s*\d[\d.,]{0,18}\)?-?/g);
      if (matches && matches.length > 0) {
        const val = parseLocalizedAmount(matches[matches.length - 1], true);
        if (val !== null) return val;
      }
    }
    return null;
  }

  function normalizeTxDate(rawLine, defaultYear, dayFirst) {
    let m = rawLine.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
    if (m) return { iso: m[1] + "-" + pad2(m[2]) + "-" + pad2(m[3]), rest: rawLine.slice(m[0].length).trim() };

    m = rawLine.match(/^(\d{1,2})[-/](\d{1,2})[-/](20\d{2}|\d{2})\b/);
    if (m) {
      const a = parseInt(m[1], 10);
      const b = parseInt(m[2], 10);
      const yr = m[3].length === 2 ? "20" + m[3] : m[3];
      const useDayFirst = a > 12 ? true : b > 12 ? false : dayFirst;
      const day = useDayFirst ? a : b;
      const mon = useDayFirst ? b : a;
      if (mon >= 1 && mon <= 12 && day >= 1 && day <= 31) {
        return { iso: yr + "-" + pad2(mon) + "-" + pad2(day), rest: rawLine.slice(m[0].length).trim() };
      }
    }

    m = rawLine.match(/^(\d{1,2})[-/](\d{1,2})\b/);
    if (m) {
      const a = parseInt(m[1], 10);
      const b = parseInt(m[2], 10);
      const useDayFirst = a > 12 ? true : b > 12 ? false : dayFirst;
      const day = useDayFirst ? a : b;
      const mon = useDayFirst ? b : a;
      if (mon >= 1 && mon <= 12 && day >= 1 && day <= 31) {
        return { iso: defaultYear + "-" + pad2(mon) + "-" + pad2(day), rest: rawLine.slice(m[0].length).trim() };
      }
    }

    m = rawLine.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\b\.?/);
    if (m && MONTH_MAP[m[2].toLowerCase()]) {
      return { iso: defaultYear + "-" + MONTH_MAP[m[2].toLowerCase()] + "-" + pad2(m[1]), rest: rawLine.slice(m[0].length).trim() };
    }

    m = rawLine.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})\b/);
    if (m && MONTH_MAP[m[1].toLowerCase()]) {
      return { iso: defaultYear + "-" + MONTH_MAP[m[1].toLowerCase()] + "-" + pad2(m[2]), rest: rawLine.slice(m[0].length).trim() };
    }

    return null;
  }

  const CREDIT_KW = /\b(abono|consignaci[oó]n|n[oó]mina|reembolso|devoluci[oó]n|inter[eé]s|rendimiento|transferencia\s+recibida|pago\s+recibido|deposit|credit|payroll|refund|interest|ach\s+credit|wire\s+in|stripe\s+payout|credito)\b/i;
  const DEBIT_KW = /\b(retiro|compra|pago|comisi[oó]n|gmf|4x1000|cuota|transferencia\s+enviada|cargo|d[eé]bito|debito|withdrawal|debit|fee|charge|pos|atm|purchase|ach\s+debit|wire\s+out|check\s*#?)\b/i;
  const SECTION_CREDIT_RE = /\b(deposits?\s+and\s+(?:other\s+)?additions?|credits?\s+and\s+deposits?|other\s+credits?|abonos?\s+y\s+consignaciones?|ingresos?)\b/i;
  const SECTION_DEBIT_RE = /\b((?:atm\s*&\s*debit\s*card\s*)?withdrawals?(?:\s+and\s+debits?)?|electronic\s+withdrawals?|checks?\s+paid|fees?\s*(?:and\s+charges?)?|other\s+debits?|retiros?\s+y\s+pagos?|cargos?|egresos?)\b/i;

  function looksLikeBankStatement(rawText) {
    const text = String(rawText || "");
    if (!text.trim()) return false;
    const hasStatementHeader = /\b(opening\s+balance|beginning\s+balance|previous\s+balance|ending\s+balance|closing\s+balance|saldo\s+anterior|saldo\s+inicial|saldo\s+final|extracto|bank\s+statement|account\s+summary|deposits?\s+and\s+(?:other\s+)?additions?)\b/i.test(text);
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let datedTxLines = 0;
    for (let i = 0; i < lines.length; i += 1) {
      if (normalizeTxDate(lines[i], "2026", true) && /\d[.,]\d{2,3}/.test(lines[i])) {
        datedTxLines += 1;
      }
    }
    return hasStatementHeader ? datedTxLines >= 1 : datedTxLines >= 3;
  }

  const CATEGORY_RULES = [
    {
      category: "Bank Fees & GMF",
      re: /\b(gmf|4x1000|comisi[oó]n|cuota\s+de\s+manejo|bank\s+fee|monthly\s+fee|overdraft|wire\s+fee|atm\s+fee|interest\s+charge)\b/i
    },
    {
      category: "Software & Cloud",
      re: /\b(aws|amazon\s+web|google\s+(?:cloud|workspace)|azure|github|openai|anthropic|vercel|cloudflare|notion|figma|slack|zoom|microsoft\s+365|adobe|hosting)\b/i
    },
    {
      category: "Taxes & Gov",
      re: /\b(dian|irs|tax|impuesto|retenci[oó]n|ica|predial|industria\s+y\s+comercio|treasury)\b/i
    },
    {
      category: "Rent & Facilities",
      re: /\b(arriendo|alquiler|rent|lease|administraci[oó]n|wework|regus|hipoteca|mortgage)\b/i
    },
    {
      category: "Utilities & Telecom",
      re: /\b(energ[ií]a|acueducto|agua|gas\s+natural|internet|claro|movistar|tigo|etb|verizon|at&t|comcast|electric|water\s+bill)\b/i
    },
    {
      category: "Travel & Transport",
      re: /\b(uber|didi|cabify|lyft|avianca|latam|delta|united|american\s+air|airbnb|hotel|combustible|gasolina|terpel|shell|peaje)\b/i
    },
    {
      category: "Office & Supplies",
      re: /\b(office\s+depot|staples|panamericana|papeler[ií]a|mercadolibre|ferreter[ií]a|home\s+depot)\b/i
    }
  ];

  function cleanPayeeName(description) {
    let s = String(description || "").replace(/\s+/g, " ").trim();
    s = s.replace(
      /^(?:abono\s+transferencia|abono|consignaci[oó]n|compra\s+cloud\s+hosting|compra|pago|cobro|retiro|card\s+purchase|pos\s+purchase|ach\s+(?:debit|credit)|zelle\s+payment\s+from|transferencia(?:\s+recibida|\s+enviada)?)\s+/i,
      ""
    );
    s = s.replace(/\s+#?\d{3,10}$/, "").trim();
    return s || String(description || "Transaction").trim();
  }

  function categorizeTransaction(description, isCredit, customRules) {
    const desc = String(description || "");
    if (Array.isArray(customRules)) {
      for (let i = 0; i < customRules.length; i += 1) {
        const rule = customRules[i];
        if (rule && rule.keyword && rule.category && desc.toLowerCase().includes(String(rule.keyword).toLowerCase())) {
          return String(rule.category);
        }
      }
    }
    for (let i = 0; i < CATEGORY_RULES.length; i += 1) {
      if (CATEGORY_RULES[i].re.test(desc)) return CATEGORY_RULES[i].category;
    }
    if (isCredit && /\b(n[oó]mina|payroll|salary|salario|stripe\s+payout|shopify|cliente|abono|consignaci[oó]n|deposit|refund|reembolso|interest|rendimiento)\b/i.test(desc)) {
      return "Payroll & Income";
    }
    if (!isCredit && /\b(n[oó]mina|payroll|gusto|adp|seguridad\s+social|pila)\b/i.test(desc)) {
      return "Payroll & Income";
    }
    return isCredit ? "Income / Deposits" : "Uncategorized";
  }

  function resolveStatementOptions(optionsOrRules, currency) {
    const opts = Array.isArray(optionsOrRules) ? { customRules: optionsOrRules } : (optionsOrRules || {});
    const dateOrder = opts.dateOrder || "auto";
    let dayFirst;
    if (dateOrder === "dmy") {
      dayFirst = true;
    } else if (dateOrder === "mdy") {
      dayFirst = false;
    } else {
      dayFirst =
        currency === "COP" ||
        currency === "EUR" ||
        currency === "MXN" ||
        currency === "CLP" ||
        currency === "PEN" ||
        currency === "GBP" ||
        currency === "AUD";
    }
    return {
      customRules: Array.isArray(opts.customRules) ? opts.customRules : null,
      dayFirst: dayFirst,
      accountType: opts.accountType || "auto"
    };
  }

  function looksLikeCreditCardStatement(text) {
    return /\b(credit\s+card|tarjeta\s+de\s+cr[eé]dito|minimum\s+payment|pago\s+m[ií]nimo|credit\s+limit|cupo\s+total|purchases?\s+and\s+adjustments?|payments?\s+and\s+credits?|chase\s+sapphire|american\s+express|amex)\b/i.test(
      String(text || "")
    );
  }

  function parseCsvRows(csvText) {
    const raw = String(csvText || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const firstLine = (raw.split("\n").find((l) => l.trim().length > 0) || "");
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semiCount = (firstLine.match(/;/g) || []).length;
    const delim = semiCount > commaCount ? ";" : ",";

    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < raw.length; i += 1) {
      const ch = raw[i];
      if (inQuotes) {
        if (ch === '"' && raw[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\n") {
        row.push(cell.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
    return rows;
  }

  function looksLikeCsvStatement(rawText) {
    const rows = parseCsvRows(rawText);
    if (rows.length < 2 || rows[0].length < 3) return false;
    const header = rows[0].map((c) => c.toLowerCase()).join(" | ");
    const hasDate = /\b(date|fecha|posted|trans)\b/.test(header);
    const hasMoney = /\b(amount|valor|monto|debit|debito|d[eé]bito|credit|credito|cr[eé]dito|withdrawal|deposit|saldo|balance)\b/.test(header);
    return hasDate && hasMoney;
  }

  function parseBankStatementCsv(csvText, sourceName, optionsOrRules) {
    const table = parseCsvRows(csvText);
    const currency = detectCurrency(csvText);
    const opts = resolveStatementOptions(optionsOrRules, currency);
    const defaultYear = extractStatementYear(csvText);
    const isCreditCard =
      opts.accountType === "creditcard" ||
      (opts.accountType === "auto" && looksLikeCreditCardStatement(csvText));

    if (table.length < 2) {
      return { currency, openingBalance: null, closingBalance: null, accountType: isCreditCard ? "creditcard" : "checking", rows: [] };
    }

    const headers = table[0].map((h) => h.toLowerCase().replace(/\*/g, "").trim());
    const findCol = (re) => headers.findIndex((h) => re.test(h));

    const dateIdx = findCol(/^(?:posted\s*)?(?:trans(?:action)?\s*)?(?:date|fecha)$/);
    const descIdx = findCol(/^(?:description|descripci[oó]n|concepto|memo|details|narrative|merchant)$/);
    const payeeIdx = findCol(/^(?:payee|merchant|beneficiario|comercio)$/);
    const amtIdx = findCol(/^(?:amount|valor|monto|importe|net)$/);
    const debitIdx = findCol(/^(?:debit|d[eé]bito|debito|withdrawal|withdrawals|cargo|egreso|outflow)$/);
    const creditIdx = findCol(/^(?:credit|cr[eé]dito|credito|deposit|deposits|abono|ingreso|inflow)$/);
    const balIdx = findCol(/^(?:balance|saldo|running\s*balance)$/);
    const refIdx = findCol(/^(?:ref(?:erence)?|referencia|check\s*(?:no|number)?|cheque|id)$/);
    const catIdx = findCol(/^(?:category|categor[ií]a|tipo)$/);
    const currIdx = findCol(/^(?:currency|moneda|curr)$/);

    const rows = [];
    for (let r = 1; r < table.length; r += 1) {
      const cells = table[r];
      const rawDate = dateIdx >= 0 ? (cells[dateIdx] || "") : (cells[0] || "");
      const dateInfo = normalizeTxDate(rawDate, defaultYear, opts.dayFirst);
      if (!dateInfo) continue;

      const rawDesc = descIdx >= 0 ? (cells[descIdx] || "") : "";
      const rawPayee = payeeIdx >= 0 ? (cells[payeeIdx] || "") : "";
      const desc = (rawDesc || rawPayee || "Bank Transaction").replace(/\s+/g, " ").trim();
      const payee = rawPayee ? rawPayee.replace(/\s+/g, " ").trim() : cleanPayeeName(desc);

      let debit = 0;
      let credit = 0;
      if (debitIdx >= 0 || creditIdx >= 0) {
        const dVal = debitIdx >= 0 ? parseLocalizedAmount(cells[debitIdx], true) : null;
        const cVal = creditIdx >= 0 ? parseLocalizedAmount(cells[creditIdx], true) : null;
        debit = dVal !== null ? round2(Math.abs(dVal)) : 0;
        credit = cVal !== null ? round2(Math.abs(cVal)) : 0;
      } else if (amtIdx >= 0) {
        const aVal = parseLocalizedAmount(cells[amtIdx], true);
        if (aVal === null) continue;
        if (aVal < 0) {
          debit = round2(Math.abs(aVal));
        } else if (aVal > 0) {
          credit = round2(aVal);
        }
      } else {
        continue;
      }

      if (debit === 0 && credit === 0) continue;

      const balVal = balIdx >= 0 ? parseLocalizedAmount(cells[balIdx], true) : null;
      const rowCurr = (currIdx >= 0 && cells[currIdx]) ? cells[currIdx].toUpperCase().slice(0, 3) : currency;
      const rawCat = catIdx >= 0 ? (cells[catIdx] || "").trim() : "";
      const isCredit = credit > 0 && debit === 0;

      rows.push({
        id: "tx_" + Math.random().toString(36).slice(2, 9),
        source: sourceName || "Bank CSV",
        date: dateInfo.iso,
        description: desc,
        payee: payee,
        category: rawCat || categorizeTransaction(desc, isCredit, opts.customRules),
        reference: refIdx >= 0 ? (cells[refIdx] || "").trim() : "",
        currency: rowCurr || currency,
        debit: debit,
        credit: credit,
        balance: balVal !== null ? round2(balVal) : 0,
        hasBalance: balVal !== null
      });
    }

    return {
      currency: currency,
      openingBalance: null,
      closingBalance: null,
      accountType: isCreditCard ? "creditcard" : "checking",
      rows: rows
    };
  }

  function flipStatementSigns(rows) {
    (rows || []).forEach((r) => {
      const prevDebit = Number(r.debit) || 0;
      const prevCredit = Number(r.credit) || 0;
      r.debit = round2(prevCredit);
      r.credit = round2(prevDebit);
    });
    return rows;
  }

  function parseBankStatementText(rawText, sourceName, optionsOrRules) {
    const text = String(rawText || "").replace(/\r\n/g, "\n").trim();
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const currency = detectCurrency(text);
    const opts = resolveStatementOptions(optionsOrRules, currency);
    const dayFirst = opts.dayFirst;
    const defaultYear = extractStatementYear(text);
    const isCreditCard =
      opts.accountType === "creditcard" ||
      (opts.accountType === "auto" && looksLikeCreditCardStatement(text));

    const openingBalance = extractSignedLabeledBalance(
      lines,
      /\b(opening\s+balance|beginning\s+balance|previous\s+balance|starting\s+balance|saldo\s+anterior|saldo\s+inicial)\b/i
    );
    const closingBalance = extractSignedLabeledBalance(
      lines,
      /\b(closing\s+balance|ending\s+balance|new\s+balance|current\s+balance|saldo\s+final|nuevo\s+saldo|saldo\s+actual)\b/i
    );

    const skipLineRe = /^(fecha|date|descripci[oó]n|description|saldo\s+(?:anterior|inicial|final|actual)|opening\s+balance|beginning\s+balance|ending\s+balance|closing\s+balance|total\s+(?:debits|credits|cargos|abonos|deposits|withdrawals)|page\s+\d|p[aá]gina\s+\d)/i;
    const balanceOrHeaderLineRe = /\b(opening\s+balance|beginning\s+balance|previous\s+balance|ending\s+balance|closing\s+balance|saldo\s+(?:anterior|inicial|final|actual)|account\s+summary|statement\s+period|page\s+\d+\s+of\s+\d+|p[aá]gina\s+\d+\s+de\s+\d+)\b/i;
    const moneyTokenRe = /(?:^|\s)([+-]?\s*\(?(?:US\$|\$|€|£|COP|USD|EUR|MXN|CLP)?\s*(?:\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,]\d{1,2})?\)?-?(?:\s*(?:CR|DB))?)(?=\s|$)/gi;

    const rows = [];
    let prevBalance = openingBalance;
    let currentSection = null;
    let pendingDatedLine = null;

    for (let i = 0; i < lines.length; i += 1) {
      let line = lines[i];
      if (SECTION_CREDIT_RE.test(line) && !normalizeTxDate(line, defaultYear, dayFirst)) {
        currentSection = "credit";
        pendingDatedLine = null;
        continue;
      }
      if (SECTION_DEBIT_RE.test(line) && !normalizeTxDate(line, defaultYear, dayFirst)) {
        currentSection = "debit";
        pendingDatedLine = null;
        continue;
      }
      if (skipLineRe.test(line)) {
        pendingDatedLine = null;
        continue;
      }

      let dateInfo = normalizeTxDate(line, defaultYear, dayFirst);
      if (!dateInfo && pendingDatedLine) {
        const combined = pendingDatedLine + " " + line;
        const combinedDateInfo = normalizeTxDate(combined, defaultYear, dayFirst);
        if (combinedDateInfo) {
          line = combined;
          dateInfo = combinedDateInfo;
        }
        pendingDatedLine = null;
      }

      if (!dateInfo) {
        // Multi-line wrapped merchant / location continuation for previous row
        if (
          rows.length > 0 &&
          !rows[rows.length - 1]._hasContinuation &&
          !balanceOrHeaderLineRe.test(line) &&
          line.length <= 80 &&
          /[A-Za-zÀ-ÿ]{2,}/.test(line) &&
          !/^\d[\d.,\s$€£+-]+$/.test(line)
        ) {
          const prevRow = rows[rows.length - 1];
          prevRow.description = (prevRow.description + " " + line).replace(/\s+/g, " ").trim();
          prevRow.payee = cleanPayeeName(prevRow.description);
          const wasCredit = prevRow.credit > 0 && prevRow.debit === 0;
          if (prevRow.category === "Uncategorized" || prevRow.category === "Income / Deposits") {
            prevRow.category = categorizeTransaction(prevRow.description, wasCredit, opts.customRules);
          }
          prevRow._hasContinuation = true;
        }
        continue;
      }

      const rest = dateInfo.rest;
      const tokens = [];
      let tm;
      moneyTokenRe.lastIndex = 0;
      while ((tm = moneyTokenRe.exec(rest)) !== null) {
        const rawTok = tm[1].trim();
        const hasDecimalOrSep = /[.,$€£+-]|\(|\)|\b(?:CR|DB)\b/i.test(rawTok);
        if (!hasDecimalOrSep) continue;
        const val = parseLocalizedAmount(rawTok, true);
        if (val !== null) {
          tokens.push({ raw: rawTok, val: val, index: tm.index });
        }
      }
      if (tokens.length === 0) {
        pendingDatedLine = line;
        continue;
      }
      pendingDatedLine = null;

      const lastTok = tokens[tokens.length - 1];
      const prevTok = tokens.length >= 2 ? tokens[tokens.length - 2] : null;
      const lastLooksSignedOnly =
        prevTok !== null &&
        prevBalance === null &&
        openingBalance === null &&
        closingBalance === null &&
        (lastTok.val < 0 || /^\(.*\)$/.test(lastTok.raw) || /\b(?:CR|DB)\b/i.test(lastTok.raw)) &&
        !/[+-]|\(|\)|\b(?:CR|DB)\b/i.test(prevTok.raw);

      let amountToken = lastTok;
      let balance = null;
      let firstAmtIdx = lastTok.index;
      if (tokens.length >= 2 && !lastLooksSignedOnly) {
        amountToken = prevTok;
        balance = lastTok.val;
        firstAmtIdx = prevTok.index;
      }

      let descPart = rest.slice(0, firstAmtIdx).replace(/\s+/g, " ").trim();
      let reference = "";
      const refMatch = descPart.match(/(?:\bREF[:#-]?\s*|\bCHQ[:#-]?\s*|\s)(\d{4,10})$/i);
      if (refMatch) {
        reference = refMatch[1];
        descPart = descPart.slice(0, descPart.length - refMatch[0].length).trim();
      }
      if (!descPart) descPart = "Bank Transaction";

      const absAmt = Math.abs(amountToken.val);
      let isCredit = false;
      const rawLower = amountToken.raw.toLowerCase();

      if (isCreditCard) {
        if (
          /\bcr\b/.test(rawLower) ||
          amountToken.val < 0 ||
          /^\(.*\)$/.test(amountToken.raw) ||
          /-$/.test(rawLower) ||
          currentSection === "credit" ||
          /\b(payment\s*(?:thank\s+you)?|autopay|pago\s+tarjeta|abono|refund|reembolso|cashback|credit\s+adjustment)\b/i.test(descPart)
        ) {
          isCredit = true;
        } else {
          isCredit = false;
        }
      } else if (/\bcr\b/.test(rawLower) || /^\+/.test(amountToken.raw)) {
        isCredit = true;
      } else if (/\bdb\b/.test(rawLower) || amountToken.val < 0 || /^\(.*\)$/.test(amountToken.raw) || /-$/.test(rawLower)) {
        isCredit = false;
      } else if (prevBalance !== null && balance !== null && Math.abs(Math.abs(balance - prevBalance) - absAmt) < 0.05) {
        isCredit = balance > prevBalance;
      } else if (currentSection !== null) {
        isCredit = currentSection === "credit";
      } else if (CREDIT_KW.test(descPart) && !DEBIT_KW.test(descPart)) {
        isCredit = true;
      } else {
        isCredit = false;
      }

      if (balance !== null) prevBalance = balance;

      rows.push({
        id: "tx_" + Math.random().toString(36).slice(2, 9),
        source: sourceName || "Bank Statement",
        date: dateInfo.iso,
        description: descPart,
        payee: cleanPayeeName(descPart),
        category: categorizeTransaction(descPart, isCredit, opts.customRules),
        reference: reference,
        currency: currency,
        debit: isCredit ? 0 : round2(absAmt),
        credit: isCredit ? round2(absAmt) : 0,
        balance: balance !== null ? round2(balance) : 0,
        hasBalance: balance !== null
      });
    }

    rows.forEach((r) => {
      delete r._hasContinuation;
    });

    return {
      currency: currency,
      openingBalance: openingBalance,
      closingBalance: closingBalance,
      accountType: isCreditCard ? "creditcard" : "checking",
      rows: rows
    };
  }

  function computeStatementReconciliation(rows, openingBalance, closingBalance) {
    let totalDebits = 0;
    let totalCredits = 0;
    (rows || []).forEach((r) => {
      totalDebits += Number(r.debit) || 0;
      totalCredits += Number(r.credit) || 0;
    });
    totalDebits = round2(totalDebits);
    totalCredits = round2(totalCredits);
    const netChange = round2(totalCredits - totalDebits);
    const hasOpening = openingBalance !== null && openingBalance !== undefined && Number.isFinite(Number(openingBalance));
    const hasClosing = closingBalance !== null && closingBalance !== undefined && Number.isFinite(Number(closingBalance));
    const expectedClosing = hasOpening ? round2(Number(openingBalance) + netChange) : null;
    const difference = hasOpening && hasClosing ? round2(Number(closingBalance) - expectedClosing) : null;
    const isReconciled = difference !== null && Math.abs(difference) < 0.01;

    return {
      totalDebits,
      totalCredits,
      netChange,
      expectedClosing,
      difference,
      isReconciled
    };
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
    } else if (mode === "xero") {
      // Official Xero Bills Import CSV format
      lines.push(
        ["*ContactName", "*InvoiceNumber", "*InvoiceDate", "*DueDate", "Description", "*Quantity", "*UnitAmount", "*AccountCode", "*TaxType", "Currency"]
          .map(escapeCsvCell)
          .join(",")
      );
      rows.forEach((r) => {
        const unitAmt = Number(r.subtotal) > 0 ? r.subtotal : r.total;
        const taxType = Number(r.tax) > 0 ? "Tax on Purchases" : "Tax Exempt";
        lines.push(
          [r.vendor, r.invoiceNo, r.date, r.date, r.source, 1, unitAmt, "400", taxType, r.currency]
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

  function buildStatementCsv(rows, preset) {
    const mode = preset || "standard";
    const lines = [];

    if (mode === "quickbooks") {
      // Official QuickBooks Online 3-Column Bank Feed CSV format (Date, Description, Amount)
      lines.push(["Date", "Description", "Amount"].map(escapeCsvCell).join(","));
      rows.forEach((r) => {
        const net = round2((Number(r.credit) || 0) - (Number(r.debit) || 0));
        lines.push([r.date, r.description, net].map(escapeCsvCell).join(","));
      });
    } else if (mode === "xero") {
      // Official Xero Bank Statement CSV format (*Date,*Amount,Payee,Description,Reference)
      lines.push(["*Date", "*Amount", "Payee", "Description", "Reference"].map(escapeCsvCell).join(","));
      rows.forEach((r) => {
        const net = round2((Number(r.credit) || 0) - (Number(r.debit) || 0));
        const payee = r.payee || cleanPayeeName(r.description);
        const desc = r.category ? "[" + r.category + "] " + r.description : r.description;
        lines.push([r.date, net, payee, desc, r.reference].map(escapeCsvCell).join(","));
      });
    } else if (mode === "siigo_alegra") {
      lines.push(
        ["Fecha", "Concepto", "Categoria", "Referencia", "Moneda", "Debito", "Credito", "Saldo", "Origen"]
          .map(escapeCsvCell)
          .join(",")
      );
      rows.forEach((r) => {
        lines.push(
          [r.date, r.description, r.category || "", r.reference, r.currency, r.debit, r.credit, r.balance, r.source]
            .map(escapeCsvCell)
            .join(",")
        );
      });
    } else {
      lines.push(
        ["Date", "Description", "Payee", "Category", "Reference", "Currency", "Debit", "Credit", "Balance", "Source"]
          .map(escapeCsvCell)
          .join(",")
      );
      rows.forEach((r) => {
        lines.push(
          [r.date, r.description, r.payee || cleanPayeeName(r.description), r.category || "", r.reference, r.currency, r.debit, r.credit, r.balance, r.source]
            .map(escapeCsvCell)
            .join(",")
        );
      });
    }

    return "\uFEFF" + lines.join("\r\n");
  }

  function decodeOfxEntities(val) {
    return String(val === null || val === undefined ? "" : val)
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&apos;/gi, "'");
  }

  function escapeOfx(val) {
    return decodeOfxEntities(val)
      .replace(/[\x00-\x1F\x7F]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function sanitizeOfxText(val, maxLen) {
    let raw = decodeOfxEntities(val)
      .replace(/[\x00-\x1F\x7F]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!maxLen || maxLen <= 0) return escapeOfx(raw);
    let escaped = escapeOfx(raw);
    while (escaped.length > maxLen && raw.length > 0) {
      raw = raw.slice(0, -1).trimEnd();
      escaped = escapeOfx(raw);
    }
    return escaped;
  }

  function looksLikeOfxQbo(rawText) {
    const src = String(rawText || "");
    return /<\s*OFX\s*>/i.test(src) || (/OFXHEADER\s*:/i.test(src) && /<\s*STMTTRN\s*>/i.test(src));
  }

  function extractOfxTag(block, tagName) {
    const escapedTag = String(tagName || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("<" + escapedTag + ">\\s*([^<\\r\\n]+)", "i");
    const m = re.exec(String(block || ""));
    return m ? decodeOfxEntities(m[1]).trim() : "";
  }

  function parseOfxDateToIso(rawDate) {
    const digits = String(rawDate || "").replace(/[^0-9]/g, "");
    if (digits.length >= 8) {
      return digits.slice(0, 4) + "-" + digits.slice(4, 6) + "-" + digits.slice(6, 8);
    }
    return new Date().toISOString().slice(0, 10);
  }

  function auditQboIssues(rawText) {
    const src = String(rawText || "");
    const issues = [];
    if (!/OFXHEADER\s*:\s*100/i.test(src) || !/DATA\s*:\s*OFXSGML/i.test(src)) {
      issues.push("missing_sgml_header");
    }
    const intuBid = extractOfxTag(src, "INTU.BID");
    if (!intuBid || !/^\d{1,6}$/.test(intuBid) || /^0+$/.test(intuBid)) {
      issues.push("invalid_intu_bid");
    }
    if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/i.test(src)) {
      issues.push("unescaped_ampersand");
    }
    if (/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(src)) {
      issues.push("control_characters");
    }
    const nameMatches = src.match(/<NAME>\s*([^<\r\n]+)/gi) || [];
    if (nameMatches.some((line) => line.replace(/^<NAME>\s*/i, "").trim().length > 32)) {
      issues.push("name_over_32_chars");
    }
    const fitIds = (src.match(/<FITID>\s*([^<\r\n]+)/gi) || []).map((s) =>
      s.replace(/^<FITID>\s*/i, "").trim()
    );
    const seen = new Set();
    let dupFit = false;
    fitIds.forEach((fid) => {
      if (!fid || seen.has(fid)) dupFit = true;
      seen.add(fid);
    });
    if (dupFit || (/<STMTTRN>/i.test(src) && fitIds.length === 0)) {
      issues.push("duplicate_or_missing_fitid");
    }
    return {
      issues,
      issueCount: issues.length
    };
  }

  function parseOfxQboStatement(rawText, sourceName) {
    const src = String(rawText || "");
    const ol222Audit = auditQboIssues(src);
    const isCreditCard = /<CREDITCARDMSGSRSV1>/i.test(src) || /<CCSTMTRS>/i.test(src);
    const currency = (extractOfxTag(src, "CURDEF") || "USD").toUpperCase().slice(0, 3) || "USD";
    const intuBidRaw = extractOfxTag(src, "INTU.BID").replace(/[^0-9]/g, "");
    const acctId = extractOfxTag(src, "ACCTID");
    const balRaw = extractOfxTag(src, "BALAMT").replace(/,/g, "");
    const closingVal = balRaw !== "" && Number.isFinite(Number(balRaw)) ? round2(Number(balRaw)) : null;

    const blocks = [];
    const blockRe = /<STMTTRN>([\s\S]*?)(?:<\/STMTTRN>|(?=<STMTTRN>|<\/BANKTRANLIST>|<LEDGERBAL>|<\/OFX>|$))/gi;
    let match;
    while ((match = blockRe.exec(src)) !== null) {
      blocks.push(match[1]);
    }

    const rows = blocks
      .map((blk) => {
        const dtPosted = extractOfxTag(blk, "DTPOSTED");
        const amtRaw = extractOfxTag(blk, "TRNAMT").replace(/,/g, "");
        const amt = Number.parseFloat(amtRaw);
        if (!Number.isFinite(amt)) return null;
        const rawName = extractOfxTag(blk, "NAME");
        const rawMemo = extractOfxTag(blk, "MEMO");
        const fitId = extractOfxTag(blk, "FITID");
        const refNum = extractOfxTag(blk, "CHECKNUM") || extractOfxTag(blk, "REFNUM") || fitId;
        const desc = [rawName, rawMemo && rawMemo !== rawName ? rawMemo : ""].filter(Boolean).join(" — ") || "Transaction";
        const isCredit = amt >= 0;
        const absAmt = round2(Math.abs(amt));
        return {
          id: "tx_" + Math.random().toString(36).slice(2, 9),
          source: sourceName || "OFX/QBO",
          date: parseOfxDateToIso(dtPosted),
          description: desc,
          payee: cleanPayeeName(rawName || desc),
          category: categorizeTransaction(desc, isCredit),
          reference: refNum,
          currency: currency,
          debit: isCredit ? 0 : absAmt,
          credit: isCredit ? absAmt : 0,
          balance: 0,
          hasBalance: false
        };
      })
      .filter(Boolean);

    return {
      currency,
      openingBalance: null,
      closingBalance: closingVal,
      accountType: isCreditCard ? "creditcard" : "checking",
      intuBid: intuBidRaw,
      acctId,
      ol222Audit,
      rows
    };
  }

  function toOfxDate(isoDate) {
    const clean = String(isoDate || "").replace(/[^0-9]/g, "");
    if (clean.length >= 8) return clean.slice(0, 8) + "000000";
    return new Date().toISOString().slice(0, 10).replace(/-/g, "") + "000000";
  }

  function fnv1aHex(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16).toUpperCase().padStart(8, "0");
  }

  function buildStatementQbo(rows, meta) {
    const list = rows || [];
    const info = meta || {};
    const isCreditCard = info.accountType === "creditcard";
    const curr = escapeOfx((info.currency || (list[0] && list[0].currency) || "USD").toUpperCase());
    const rec = computeStatementReconciliation(list, info.openingBalance, info.closingBalance);
    const hasClosing = info.closingBalance !== null && info.closingBalance !== undefined && Number.isFinite(Number(info.closingBalance));
    const ledgerBal = hasClosing
      ? round2(Number(info.closingBalance))
      : rec.expectedClosing !== null
      ? rec.expectedClosing
      : rec.netChange;

    const sortedDates = list.map((r) => String(r.date || "")).filter(Boolean).sort();
    const dtStart = toOfxDate(sortedDates[0] || "");
    const dtEnd = toOfxDate(sortedDates[sortedDates.length - 1] || "");
    const nowTag = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);

    const intuBidDigits = String(info.intuBid || "3000").replace(/[^0-9]/g, "") || "3000";
    const acctId = sanitizeOfxText(info.acctId || (isCreditCard ? "I2S-CARD" : "I2S-LOCAL"), 22) || "I2S-LOCAL";

    const trns = list
      .map((r, idx) => {
        const net = round2((Number(r.credit) || 0) - (Number(r.debit) || 0));
        const trnType = net >= 0 ? "CREDIT" : "DEBIT";
        const dtPosted = toOfxDate(r.date);
        const payee = sanitizeOfxText(r.payee || cleanPayeeName(r.description), 32);
        const memo = sanitizeOfxText((r.category ? "[" + r.category + "] " : "") + (r.description || ""), 255);
        const fitId = dtPosted.slice(0, 8) + "-" + String(idx + 1) + "-" + fnv1aHex(r.date + "|" + r.description + "|" + net);
        return [
          "<STMTTRN>",
          "<TRNTYPE>" + trnType,
          "<DTPOSTED>" + dtPosted,
          "<TRNAMT>" + net.toFixed(2),
          "<FITID>" + fitId,
          "<NAME>" + payee,
          "<MEMO>" + memo,
          "</STMTTRN>"
        ].join("\n");
      })
      .join("\n");

    const acctHeader = isCreditCard
      ? [
          "<CREDITCARDMSGSRSV1>",
          "<CCSTMTTRNRS>",
          "<TRNUID>1",
          "<STATUS>",
          "<CODE>0",
          "<SEVERITY>INFO",
          "</STATUS>",
          "<CCSTMTRS>",
          "<CURDEF>" + curr,
          "<CCACCTFROM>",
          "<ACCTID>" + acctId,
          "</CCACCTFROM>"
        ]
      : [
          "<BANKMSGSRSV1>",
          "<STMTTRNRS>",
          "<TRNUID>1",
          "<STATUS>",
          "<CODE>0",
          "<SEVERITY>INFO",
          "</STATUS>",
          "<STMTRS>",
          "<CURDEF>" + curr,
          "<BANKACCTFROM>",
          "<BANKID>000000000",
          "<ACCTID>" + acctId,
          "<ACCTTYPE>CHECKING",
          "</BANKACCTFROM>"
        ];

    const acctFooter = isCreditCard
      ? [
          "</CCSTMTRS>",
          "</CCSTMTTRNRS>",
          "</CREDITCARDMSGSRSV1>"
        ]
      : [
          "</STMTRS>",
          "</STMTTRNRS>",
          "</BANKMSGSRSV1>"
        ];

    return [
      "OFXHEADER:100",
      "DATA:OFXSGML",
      "VERSION:102",
      "SECURITY:NONE",
      "ENCODING:UTF-8",
      "CHARSET:NONE",
      "COMPRESSION:NONE",
      "OLDFILEUID:NONE",
      "NEWFILEUID:NONE",
      "",
      "<OFX>",
      "<SIGNONMSGSRSV1>",
      "<SONRS>",
      "<STATUS>",
      "<CODE>0",
      "<SEVERITY>INFO",
      "</STATUS>",
      "<DTSERVER>" + nowTag,
      "<LANGUAGE>ENG",
      "<INTU.BID>" + intuBidDigits,
      "</SONRS>",
      "</SIGNONMSGSRSV1>"
    ]
      .concat(acctHeader)
      .concat([
        "<BANKTRANLIST>",
        "<DTSTART>" + dtStart,
        "<DTEND>" + dtEnd,
        trns,
        "</BANKTRANLIST>",
        "<LEDGERBAL>",
        "<BALAMT>" + ledgerBal.toFixed(2),
        "<DTASOF>" + dtEnd,
        "</LEDGERBAL>"
      ])
      .concat(acctFooter)
      .concat(["</OFX>"])
      .join("\n");
  }

  const SAMPLE_INVOICES = [
    {
      name: "cloudhost-inv-2026-104.pdf",
      text: [
        "CloudHost Infrastructure LLC",
        "EIN: 84-3910221",
        "Invoice Number: INV-2026-104",
        "Date: 2026-12-04",
        "Subtotal: $1,150.00",
        "Sales Tax: $92.00",
        "Total Due: $1,242.00 USD"
      ].join("\n")
    },
    {
      name: "dian-colombia-fe-8841.pdf",
      text: [
        "Razon Social: Suministros Andinos SAS",
        "NIT: 901.442.810-3",
        "Factura Electronica: FE-8841",
        "Fecha: 06/12/2026",
        "Subtotal: $ 378.151",
        "IVA 19%: $ 71.849",
        "Total a pagar: $ 450.000 COP"
      ].join("\n")
    },
    {
      name: "eu-consulting-2026-19.pdf",
      text: [
        "Nordic Design Studio GmbH",
        "VAT: DE298114502",
        "Invoice #EU-2026-19",
        "Date: Dec 08, 2026",
        "Subtotal: 800,00 EUR",
        "VAT 19%: 152,00 EUR",
        "Total: 952,00 EUR"
      ].join("\n")
    }
  ];

  const SAMPLE_STATEMENT = {
    name: "bancolombia-extracto-2026-12.pdf",
    text: [
      "Bancolombia Extracto Cuenta Corriente COP",
      "Saldo Anterior: $ 2.500.000",
      "2026-12-02  ABONO TRANSFERENCIA CLIENTE 1042  $ 1.200.000  $ 3.700.000",
      "2026-12-04  PAGO ARRIENDO LOCAL CENTRO 8821  $ 850.000  $ 2.850.000",
      "2026-12-06  COMPRA CLOUD HOSTING AWS 3319  $ 180.000  $ 2.670.000",
      "2026-12-06  COBRO GMF 4X1000  $ 3.400  $ 2.666.600",
      "2026-12-09  CONSIGNACION CLIENTE ANDINO 4402  $ 640.000  $ 3.306.600",
      "Saldo Final: $ 3.306.600"
    ].join("\n")
  };

  global.Invoice2SheetExtractor = {
    parseLocalizedAmount,
    detectCurrency,
    extractDate,
    parseInvoiceText,
    splitMultiInvoiceText,
    looksLikeBankStatement,
    looksLikeCsvStatement,
    looksLikeOfxQbo,
    looksLikeCreditCardStatement,
    auditQboIssues,
    parseOfxQboStatement,
    parseCsvRows,
    parseBankStatementCsv,
    flipStatementSigns,
    cleanPayeeName,
    categorizeTransaction,
    parseBankStatementText,
    computeStatementReconciliation,
    buildCsv,
    buildStatementCsv,
    buildStatementQbo,
    SAMPLE_INVOICES,
    SAMPLE_STATEMENT
  };
})(globalThis);
