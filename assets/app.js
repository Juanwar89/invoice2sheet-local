(function (global) {
  "use strict";

  const PDF = global.Invoice2SheetPDF;
  const Ext = global.Invoice2SheetExtractor;
  const Gate = global.Invoice2SheetGate;

  const I18N = {
    en: {
      privacyBadge: "Local browser parser · files stay on your PC",
      proBtn: "Pro",
      loadSampleBtn: "Load sample data",
      dropTitle: "Add PDF or text invoices",
      dropDesc: "Drag files here (.pdf, .txt, .eml) or select from disk.",
      pickFilesBtn: "Choose files",
      pasteTitle: "Paste raw invoice text",
      parsePasteBtn: "Parse text",
      clearAllBtn: "Clear",
      tableTitle: "Extracted Ledger",
      tableSub: "Click any cell to edit values before exporting.",
      presetStandard: "Excel CSV (Standard)",
      presetSiigo: "Siigo / Alegra CSV [Pro]",
      presetQuickBooks: "QuickBooks Bill CSV [Pro]",
      downloadCsvBtn: "Export .CSV",
      downloadJsonBtn: "JSON",
      colDate: "Date",
      colInvoiceNo: "Invoice #",
      colVendor: "Vendor",
      colTaxId: "Tax ID / NIT",
      colCurrency: "Curr",
      colSubtotal: "Subtotal",
      colTax: "Tax / IVA",
      colTotal: "Total",
      colStatus: "Check",
      faqTitle: "Technical Notes",
      faq1Q: "Local PDF parsing",
      faq1A:
        "Decompresses FlateDecode PDF text streams in-memory via the browser's standard DecompressionStream API. No document bytes are sent over the network.",
      faq2Q: "Number & tax formats",
      faq2A:
        "Handles US ($1,250.50, EIN), Colombia ($ 450.000 COP, NIT, IVA), Mexico ($1,160.00 MXN, RFC), Chile ($119.000 CLP, RUT), and European (952,00 EUR, VAT) formats.",
      faq3Q: "Scanned image PDFs & custom ERP pipelines",
      faq3A:
        "Image-only scans require OCR. If your team processes hundreds of scanned invoices or needs direct ERP integration, custom Python scripts are available via the developer link below.",
      hireLink: "Custom Python / ERP scripts",
      supportLink: "Ko-fi",
      proModalTitle: "Invoice2Sheet Pro",
      proModalDesc: "Standard CSV export (up to 5 files per batch) is free. Pro unlocks:",
      proFeat1: "Unlimited PDF/text batch drops",
      proFeat2: "Siigo / Alegra (Colombia) and QuickBooks Online column mappings",
      proFeat3: "Offline license validation (no account login required)",
      proKeyLabel: "License key",
      activateBtn: "Unlock",
      requestCustomBtn: "Custom script inquiry",
      earlyAccessBtn: "Get Pro key ($9)",
      emptyTable: "No rows yet. Drop PDF/text invoices above or click 'Load sample data'.",
      proRequiredToast: "ERP presets require a Pro key (Standard Excel CSV is free).",
      batchCappedToast: "Free mode processes 5 files per drop. Unlock Pro for unlimited batches.",
      feedbackPrompt: "Useful for your workflow?",
      starCta: "★ Star on GitHub",
      reportFormatCta: "Report unparsed invoice format / Feedback"
    },
    es: {
      privacyBadge: "Procesado local · tus archivos no salen del PC",
      proBtn: "Pro",
      loadSampleBtn: "Cargar datos de prueba",
      dropTitle: "Agregar facturas PDF o texto",
      dropDesc: "Arrastra archivos aquí (.pdf, .txt, .eml) o selecciónalos del disco.",
      pickFilesBtn: "Elegir archivos",
      pasteTitle: "Pegar texto de factura",
      parsePasteBtn: "Procesar texto",
      clearAllBtn: "Limpiar",
      tableTitle: "Libro Extraído",
      tableSub: "Haz clic en cualquier celda para corregir valores antes de exportar.",
      presetStandard: "Excel CSV (Estándar)",
      presetSiigo: "Siigo / Alegra CSV [Pro]",
      presetQuickBooks: "QuickBooks Bill CSV [Pro]",
      downloadCsvBtn: "Exportar .CSV",
      downloadJsonBtn: "JSON",
      colDate: "Fecha",
      colInvoiceNo: "N° Factura",
      colVendor: "Proveedor",
      colTaxId: "NIT / Tax ID",
      colCurrency: "Moneda",
      colSubtotal: "Subtotal",
      colTax: "IVA / Tax",
      colTotal: "Total",
      colStatus: "Estado",
      faqTitle: "Notas Técnicas",
      faq1Q: "Lectura local de PDF",
      faq1A:
        "Descomprime streams FlateDecode en memoria usando DecompressionStream del navegador. Ningún archivo viaja por red.",
      faq2Q: "Formatos numéricos y tributarios",
      faq2A:
        "Soporta Colombia ($ 450.000 COP, NIT, IVA), México ($1,160.00 MXN, RFC/CFDI), Chile ($119.000 CLP, RUT), EE. UU. ($1,250.50, EIN) y Europa (952,00 EUR, VAT).",
      faq3Q: "PDFs escaneados como imagen e integración ERP",
      faq3A:
        "Los escaneos en imagen requieren OCR. Si manejas cientos de facturas escaneadas o conexión directa con tu ERP, solicita un script Python a medida abajo.",
      hireLink: "Scripts Python / ERP a medida",
      supportLink: "Ko-fi",
      proModalTitle: "Invoice2Sheet Pro",
      proModalDesc: "La exportación CSV estándar (hasta 5 archivos por lote) es gratuita. Pro habilita:",
      proFeat1: "Lotes ilimitados de archivos PDF/texto",
      proFeat2: "Columnas directas para Siigo / Alegra (Colombia) y QuickBooks",
      proFeat3: "Validación offline de llave sin crear cuentas",
      proKeyLabel: "Llave de licencia",
      activateBtn: "Activar",
      requestCustomBtn: "Cotizar script a medida",
      earlyAccessBtn: "Obtener llave Pro ($9)",
      emptyTable: "Sin filas aún. Arrastra facturas PDF/texto arriba o pulsa 'Cargar datos de prueba'.",
      proRequiredToast: "Las plantillas ERP requieren llave Pro (Excel CSV estándar es gratis).",
      batchCappedToast: "El modo gratis procesa 5 archivos por lote. Pro habilita lotes ilimitados.",
      feedbackPrompt: "¿Te sirvió la extracción?",
      starCta: "★ Dar estrella en GitHub",
      reportFormatCta: "Reportar formato de factura / Dejar comentario"
    }
  };

  const state = {
    lang: "en",
    rows: [],
    toastTimer: null
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function clearEl(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v === undefined || v === null) return;
        if (k === "className") node.className = v;
        else if (k === "textContent") node.textContent = String(v);
        else if (k.startsWith("on") && typeof v === "function") {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    (children || []).forEach((c) => {
      if (c === null || c === undefined) return;
      if (typeof c === "string") node.appendChild(document.createTextNode(c));
      else node.appendChild(c);
    });
    return node;
  }

  function tr(key) {
    const dict = I18N[state.lang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  function showToast(msg) {
    const t = byId("toastEl");
    t.textContent = msg;
    t.classList.remove("is-hidden");
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => t.classList.add("is-hidden"), 2800);
  }

  function applyI18n() {
    document.documentElement.lang = state.lang;
    byId("langToggleBtn").textContent = state.lang === "en" ? "ES" : "EN";
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (key) node.textContent = tr(key);
    });
    updateProIndicators();
    renderTable();
  }

  function updateProIndicators() {
    const unlocked = Gate.isProUnlocked();
    byId("batchLimitPill").textContent = unlocked
      ? (state.lang === "es" ? "Pro activo · Lotes ilimitados" : "Pro Active · Unlimited batches")
      : (state.lang === "es" ? "Gratis: hasta 5 archivos/lote" : "Free: up to 5 files/batch");
    byId("openProModalBtn").textContent = unlocked ? "Pro Active" : tr("proBtn");
    const statusEl = byId("proStatusText");
    if (unlocked) {
      const lic = Gate.getSavedLicense();
      statusEl.textContent = "Pro active (" + (lic ? lic.key : "") + ")";
    } else {
      statusEl.textContent = "";
    }
  }

  function renderSummary() {
    const bar = byId("summaryBar");
    clearEl(bar);
    if (state.rows.length === 0) return;

    const byCurr = {};
    state.rows.forEach((r) => {
      const c = r.currency || "USD";
      byCurr[c] = (byCurr[c] || 0) + (Number(r.total) || 0);
    });

    bar.appendChild(
      el("div", { className: "sum-chip" }, [
        state.lang === "es" ? "Facturas:" : "Invoices:",
        el("strong", { textContent: String(state.rows.length) })
      ])
    );

    Object.keys(byCurr).forEach((curr) => {
      const val = Math.round(byCurr[curr] * 100) / 100;
      bar.appendChild(
        el("div", { className: "sum-chip" }, [
          "Total " + curr + ":",
          el("strong", { textContent: val.toLocaleString("en-US", { minimumFractionDigits: curr === "COP" ? 0 : 2 }) })
        ])
      );
    });

    let lifetimeInvoices = 0;
    try {
      lifetimeInvoices = parseInt(global.localStorage.getItem("i2s_lifetime_invoices") || "0", 10) || 0;
    } catch (_err) {
      lifetimeInvoices = 0;
    }
    const prevRows = state.lastRowCount || 0;
    if (state.rows.length > prevRows) {
      lifetimeInvoices += (state.rows.length - prevRows);
      try {
        global.localStorage.setItem("i2s_lifetime_invoices", String(lifetimeInvoices));
      } catch (_err) {
        // Ignore private mode errors
      }
    }
    state.lastRowCount = state.rows.length;

    const minsSaved = Math.max(1, Math.round(state.rows.length * 3.5));
    bar.appendChild(
      el("div", { className: "sum-chip sum-chip-win" }, [
        state.lang === "es"
          ? "⚡ ~" + minsSaved + " min ahorrados · Total PC: " + Math.max(lifetimeInvoices, state.rows.length)
          : "⚡ ~" + minsSaved + " min typing saved · PC total: " + Math.max(lifetimeInvoices, state.rows.length)
      ])
    );

    const inlineProBtn = byId("inlineProUpgradeBtn");
    if (inlineProBtn) {
      inlineProBtn.classList.toggle("is-hidden", Gate.isProUnlocked());
      inlineProBtn.textContent =
        state.lang === "es"
          ? "¿20+ facturas o plantillas Siigo / Alegra / QuickBooks? Desbloquea Pro ($9) →"
          : "Have 20+ PDFs or use Siigo / Alegra / QuickBooks? Unlock Pro ($9) →";
    }
  }

  function makeCellInput(row, field, isNumber) {
    const inp = el("input", {
      type: isNumber ? "number" : "text",
      className: "cell-input" + (isNumber ? " cell-num" : ""),
      value: String(row[field] === null || row[field] === undefined ? "" : row[field])
    });
    if (isNumber) inp.setAttribute("step", "0.01");
    inp.addEventListener("change", () => {
      row[field] = isNumber ? (parseFloat(inp.value) || 0) : inp.value.trim();
      renderSummary();
    });
    return inp;
  }

  function renderTable() {
    renderSummary();
    const tbody = byId("resultsTbody");
    clearEl(tbody);
    const fbStrip = byId("postValueStrip");
    if (fbStrip) {
      fbStrip.classList.toggle("is-hidden", state.rows.length === 0);
    }

    if (state.rows.length === 0) {
      const trNode = el("tr", {}, [
        el("td", { colspan: "10", className: "muted", textContent: tr("emptyTable") })
      ]);
      tbody.appendChild(trNode);
      return;
    }

    state.rows.forEach((row) => {
      const confClass =
        row.confidence === "high"
          ? "conf-pill conf-high"
          : row.confidence === "medium"
          ? "conf-pill conf-medium"
          : "conf-pill conf-review";

      const trNode = el("tr", {}, [
        el("td", {}, [makeCellInput(row, "date", false)]),
        el("td", {}, [makeCellInput(row, "invoiceNo", false)]),
        el("td", {}, [makeCellInput(row, "vendor", false)]),
        el("td", {}, [makeCellInput(row, "taxId", false)]),
        el("td", {}, [makeCellInput(row, "currency", false)]),
        el("td", {}, [makeCellInput(row, "subtotal", true)]),
        el("td", {}, [makeCellInput(row, "tax", true)]),
        el("td", {}, [makeCellInput(row, "total", true)]),
        el("td", {}, [el("span", { className: confClass, textContent: row.confidence })]),
        el("td", {}, [
          el("button", {
            type: "button",
            className: "del-row-btn",
            title: "Remove row",
            textContent: "×",
            onClick: () => {
              state.rows = state.rows.filter((r) => r.id !== row.id);
              renderTable();
            }
          })
        ])
      ]);
      tbody.appendChild(trNode);
    });
  }

  async function processFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const maxAllowed = Gate.isProUnlocked() ? files.length : Gate.PRO_CONFIG.freeMaxBatchFiles;
    const toProcess = files.slice(0, maxAllowed);
    const upsellBanner = byId("batchUpsellBanner");
    const upsellText = byId("batchUpsellText");
    if (files.length > maxAllowed) {
      showToast(tr("batchCappedToast"));
      if (upsellBanner && upsellText) {
        upsellBanner.classList.remove("is-hidden");
        upsellText.textContent =
          state.lang === "es"
            ? "Procesadas 5 de " + files.length + " facturas (límite gratis). Desbloquea lotes ilimitados + Siigo/QuickBooks para procesar las " + (files.length - 5) + " restantes al instante."
            : "Extracted 5 of " + files.length + " files (Free batch limit). Unlock Unlimited Batches + Siigo/QuickBooks to parse the remaining " + (files.length - 5) + " instantly.";
      }
    } else if (upsellBanner) {
      upsellBanner.classList.add("is-hidden");
    }

    let added = 0;
    for (let i = 0; i < toProcess.length; i += 1) {
      const file = toProcess[i];
      const lower = (file.name || "").toLowerCase();
      let rawText = "";
      if (lower.endsWith(".pdf") || file.type === "application/pdf") {
        const buf = await file.arrayBuffer();
        rawText = await PDF.extractTextFromPdfArrayBuffer(buf);
      } else {
        rawText = await file.text();
      }
      if (rawText && rawText.trim()) {
        state.rows.push(Ext.parseInvoiceText(rawText, file.name));
        added += 1;
      } else {
        state.rows.push({
          id: "inv_" + Math.random().toString(36).slice(2, 9),
          source: file.name,
          date: "",
          invoiceNo: "",
          vendor: file.name + " (Scanned PDF? Paste text)",
          taxId: "",
          currency: "USD",
          subtotal: 0,
          tax: 0,
          total: 0,
          confidence: "review"
        });
        added += 1;
      }
    }

    renderTable();
    showToast(
      state.lang === "es"
        ? added + " factura(s) procesadas localmente"
        : added + " invoice(s) extracted locally"
    );
  }

  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function parsePastedText() {
    const input = byId("pasteInput");
    const chunks = Ext.splitMultiInvoiceText(input.value);
    if (chunks.length === 0) return;
    chunks.forEach((chunk, idx) => {
      state.rows.push(Ext.parseInvoiceText(chunk, "Pasted #" + (idx + 1)));
    });
    input.value = "";
    renderTable();
    showToast(chunks.length + " invoice(s) extracted");
  }

  function exportCsv(preset) {
    if (state.rows.length === 0) return;
    if (preset !== "standard" && !Gate.isProUnlocked()) {
      showToast(tr("proRequiredToast"));
      byId("proModal").classList.remove("is-hidden");
      return;
    }
    const csv = Ext.buildCsv(state.rows, preset);
    const day = new Date().toISOString().slice(0, 10);
    downloadBlob("invoices-" + preset + "-" + day + ".csv", csv, "text/csv;charset=utf-8");
    showToast("Excel CSV downloaded");
  }

  function isShortcut(event) {
    return (event.ctrlKey || event.metaKey) && !event.altKey
      && !event.defaultPrevented && !event.isComposing && !event.repeat;
  }

  function bindEvents() {
    byId("langToggleBtn").addEventListener("click", () => {
      state.lang = state.lang === "en" ? "es" : "en";
      applyI18n();
    });

    byId("loadSampleBtn").addEventListener("click", () => {
      Ext.SAMPLE_INVOICES.forEach((s) => {
        state.rows.push(Ext.parseInvoiceText(s.text, s.name));
      });
      renderTable();
      showToast(
        state.lang === "es"
          ? "3 facturas de ejemplo extraídas (USD, COP, EUR)"
          : "3 sample invoices extracted (USD, COP, EUR)"
      );
    });

    byId("pickFilesBtn").addEventListener("click", () => byId("fileInput").click());
    byId("fileInput").addEventListener("change", (e) => {
      processFiles(e.target.files);
      e.target.value = "";
    });

    const dz = byId("dropZone");
    dz.addEventListener("dragover", (e) => {
      e.preventDefault();
      dz.classList.add("is-dragover");
    });
    dz.addEventListener("dragleave", () => dz.classList.remove("is-dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("is-dragover");
      if (e.dataTransfer && e.dataTransfer.files) {
        processFiles(e.dataTransfer.files);
      }
    });

    byId("parsePasteBtn").addEventListener("click", parsePastedText);
    byId("pasteInput").addEventListener("keydown", (event) => {
      if (!isShortcut(event) || event.shiftKey || event.key !== "Enter") return;
      event.preventDefault();
      parsePastedText();
    });

    byId("clearAllBtn").addEventListener("click", () => {
      state.rows = [];
      renderTable();
    });

    byId("downloadCsvBtn").addEventListener("click", () => {
      exportCsv(byId("exportPresetSelect").value);
    });
    document.addEventListener("keydown", (event) => {
      if (!isShortcut(event) || !event.shiftKey || event.key.toLowerCase() !== "e" || state.rows.length === 0) return;
      event.preventDefault();
      // A button click commits the active cell on blur. The shortcut keeps focus.
      const activeCell = document.activeElement;
      if (activeCell && activeCell.matches("#resultsTbody .cell-input")) {
        activeCell.dispatchEvent(new Event("change"));
      }
      exportCsv("standard");
    });

    byId("downloadJsonBtn").addEventListener("click", () => {
      if (state.rows.length === 0) return;
      const day = new Date().toISOString().slice(0, 10);
      downloadBlob(
        "invoices-" + day + ".json",
        JSON.stringify(state.rows, null, 2),
        "application/json;charset=utf-8"
      );
      showToast("JSON downloaded");
    });

    // Pro Modal
    const openPro = () => {
      updateProIndicators();
      byId("proModal").classList.remove("is-hidden");
    };
    byId("openProModalBtn").addEventListener("click", openPro);
    if (byId("inlineProUpgradeBtn")) byId("inlineProUpgradeBtn").addEventListener("click", openPro);
    if (byId("batchUpsellBtn")) byId("batchUpsellBtn").addEventListener("click", openPro);
    byId("closeProModalBtn").addEventListener("click", () => {
      byId("proModal").classList.add("is-hidden");
    });
    byId("activateProBtn").addEventListener("click", () => {
      const res = Gate.activateLocalLicenseKey(byId("proKeyInput").value);
      if (res.ok) {
        updateProIndicators();
        showToast("Pro unlocked locally!");
      } else {
        byId("proStatusText").textContent = "Format: I2S-PRO-XXXX-XXXX";
      }
    });
  }

  global.Invoice2SheetApp = {
    getRows: () => state.rows,
    processFiles
  };

  document.addEventListener("DOMContentLoaded", () => {
    try {
      const p = new URLSearchParams(global.location.search || "");
      if (p.get("lang") === "es") state.lang = "es";
    } catch (_err) {
      // Default EN
    }
    bindEvents();
    applyI18n();
  });
})(globalThis);
