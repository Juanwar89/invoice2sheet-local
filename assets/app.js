(function (global) {
  "use strict";

  const PDF = global.Invoice2SheetPDF;
  const Ext = global.Invoice2SheetExtractor;
  const Gate = global.Invoice2SheetGate;

  const I18N = {
    en: {
      privacyBadge: "100% Browser Local · Zero Server Uploads",
      proBtn: "Pro Plan",
      heroTitle: "Extract PDF & Text Invoices into Clean Excel CSV — 100% Offline in Your Browser",
      heroSub:
        "Never upload confidential financial PDFs or Tax IDs to unknown cloud servers. Drop PDFs or paste invoice text (USD, COP, EUR) and export accounting-ready spreadsheets in seconds.",
      loadSampleBtn: "Try 3 Sample Invoices (USD, COP, EUR)",
      howItWorksBtn: "How Privacy Works",
      dropTitle: "1. Drop PDF or Text Invoices",
      dropDesc: "Drag & drop PDF, TXT, EML, or CSV files here. Text extraction happens strictly in your browser memory.",
      pickFilesBtn: "Select PDF / Text Files",
      pasteTitle: "Or Paste Invoice / Receipt Text",
      parsePasteBtn: "Extract From Text",
      clearAllBtn: "Clear Table",
      tableTitle: "2. Review, Edit Inline & Export to Excel",
      tableSub: "Click any cell to fix a vendor name, date, or total before downloading.",
      presetStandard: "Standard Excel CSV (Free)",
      presetSiigo: "Siigo / Alegra Colombia (Pro)",
      presetQuickBooks: "QuickBooks Bill CSV (Pro)",
      downloadCsvBtn: "Download Excel (.csv)",
      downloadJsonBtn: "JSON",
      colDate: "Date",
      colInvoiceNo: "Invoice #",
      colVendor: "Vendor",
      colTaxId: "Tax ID / NIT",
      colCurrency: "Curr",
      colSubtotal: "Subtotal",
      colTax: "Tax / IVA",
      colTotal: "Total",
      colStatus: "Match",
      faqTitle: "Why Freelancers & Bookkeepers Use Local Invoice Extraction",
      faq1Q: "Are my PDF invoices uploaded to any server?",
      faq1A:
        "No. Invoice2Sheet Local decompresses and parses PDF text streams directly inside your browser using native Web Streams. Disconnect your Wi-Fi and it still works.",
      faq2Q: "Does it handle US, Colombian (COP/NIT), and European formats?",
      faq2A:
        "Yes. It automatically distinguishes US decimals ($1,250.50), Colombian thousands ($ 450.000 COP + NIT/IVA), and European decimals (952,00 EUR + VAT).",
      faq3Q: "Need custom Python automation for 1,000+ scanned PDFs?",
      faq3A:
        "For scanned image PDFs (OCR) or automated daily ERP syncs, you can request a custom Python pipeline directly on the developer portfolio below.",
      hireLink: "Need Custom Automation? Hire Me",
      supportLink: "Support",
      proModalTitle: "Invoice2Sheet Pro — Built for Heavy Accounting",
      proModalDesc:
        "The free tool handles up to 5 files/batch & Standard Excel CSV forever. Pro unlocks heavy workflow presets:",
      proFeat1: "Unlimited PDF/text batch processing in one drop",
      proFeat2: "Direct Siigo / Alegra (Colombia) & QuickBooks Online CSV presets",
      proFeat3: "100% local privacy — license key validated locally",
      proKeyLabel: "Have an Early-Access / Polar License Key?",
      activateBtn: "Activate",
      requestCustomBtn: "Request Custom ERP Script ($50+)",
      earlyAccessBtn: "Early Access ($9/mo)",
      emptyTable: "Drop PDF/text invoices above or click 'Try 3 Sample Invoices' to see instant extraction.",
      proRequiredToast: "That ERP preset is a Pro feature (use Standard Excel CSV free or activate Pro).",
      batchCappedToast: "Free batch processes 5 files at once. Pro unlocks unlimited batches."
    },
    es: {
      privacyBadge: "100% Local en Navegador · Cero Subidas",
      proBtn: "Plan Pro",
      heroTitle: "Extrae Facturas PDF y Texto a Excel CSV Limpio — 100% Privado en tu Navegador",
      heroSub:
        "No subas facturas ni NITs confidenciales a servidores desconocidos. Arrastra tus PDFs o pega texto de facturas (COP, USD, EUR) y exporta a Excel en segundos.",
      loadSampleBtn: "Probar 3 Facturas de Ejemplo (USD, COP, EUR)",
      howItWorksBtn: "Cómo Funciona la Privacidad",
      dropTitle: "1. Arrastra Facturas PDF o Texto",
      dropDesc: "Suelta aquí archivos PDF, TXT, EML o CSV. Toda la extracción ocurre dentro de la memoria de tu navegador.",
      pickFilesBtn: "Seleccionar Archivos PDF / Texto",
      pasteTitle: "O Pega Texto de Facturas / Recibos",
      parsePasteBtn: "Extraer del Texto",
      clearAllBtn: "Limpiar Tabla",
      tableTitle: "2. Revisa, Edita en Línea y Exporta a Excel",
      tableSub: "Haz clic en cualquier celda para ajustar proveedor, fecha o total antes de descargar.",
      presetStandard: "Excel CSV Estándar (Gratis)",
      presetSiigo: "Siigo / Alegra Colombia (Pro)",
      presetQuickBooks: "QuickBooks Bill CSV (Pro)",
      downloadCsvBtn: "Descargar Excel (.csv)",
      downloadJsonBtn: "JSON",
      colDate: "Fecha",
      colInvoiceNo: "N° Factura",
      colVendor: "Proveedor",
      colTaxId: "NIT / Tax ID",
      colCurrency: "Moneda",
      colSubtotal: "Subtotal",
      colTax: "IVA / Tax",
      colTotal: "Total",
      colStatus: "Nivel",
      faqTitle: "Por Qué Contadores y Freelancers Usan Extracción Local",
      faq1Q: "¿Mis facturas PDF se suben a algún servidor?",
      faq1A:
        "No. Invoice2Sheet Local descomprime y lee el texto del PDF directamente en tu navegador. Incluso desconectado de internet sigue funcionando.",
      faq2Q: "¿Reconoce formatos de Colombia (COP/NIT/IVA), EE. UU. y Europa?",
      faq2A:
        "Sí. Diferencia automáticamente miles colombianos ($ 450.000 COP + NIT/IVA), decimales de EE. UU. ($1,250.50) y formato europeo (952,00 EUR).",
      faq3Q: "¿Necesitas automatizar 1.000+ PDFs escaneados con Python?",
      faq3A:
        "Para facturas escaneadas como imagen (OCR) o sincronización automática con ERP, puedes cotizar un script a medida en el portafolio del desarrollador.",
      hireLink: "¿Automatización a medida? Contrátame",
      supportLink: "Apoyar",
      proModalTitle: "Invoice2Sheet Pro — Para Contabilidad Pesada",
      proModalDesc:
        "La versión gratuita procesa hasta 5 archivos por lote y Excel CSV estándar para siempre. Pro desbloquea:",
      proFeat1: "Lotes ilimitados de archivos PDF/texto en un solo arrastre",
      proFeat2: "Plantillas directas para Siigo / Alegra (Colombia) y QuickBooks",
      proFeat3: "Privacidad 100% local con llave de licencia verificada en el equipo",
      proKeyLabel: "¿Tienes una llave Pro / Polar de acceso anticipado?",
      activateBtn: "Activar",
      requestCustomBtn: "Pedir Script ERP a Medida ($50+)",
      earlyAccessBtn: "Acceso Anticipado ($9/mes)",
      emptyTable: "Arrastra facturas PDF/texto arriba o pulsa 'Probar 3 Facturas de Ejemplo'.",
      proRequiredToast: "Esa plantilla ERP es Pro (usa Excel CSV Estándar gratis o activa Pro).",
      batchCappedToast: "El modo gratis procesa 5 archivos por lote. Pro desbloquea lotes ilimitados."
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
    if (files.length > maxAllowed) {
      showToast(tr("batchCappedToast"));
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

    byId("parsePasteBtn").addEventListener("click", () => {
      const chunks = Ext.splitMultiInvoiceText(byId("pasteInput").value);
      if (chunks.length === 0) return;
      chunks.forEach((chunk, idx) => {
        state.rows.push(Ext.parseInvoiceText(chunk, "Pasted #" + (idx + 1)));
      });
      byId("pasteInput").value = "";
      renderTable();
      showToast(chunks.length + " invoice(s) extracted");
    });

    byId("clearAllBtn").addEventListener("click", () => {
      state.rows = [];
      renderTable();
    });

    byId("downloadCsvBtn").addEventListener("click", () => {
      if (state.rows.length === 0) return;
      const preset = byId("exportPresetSelect").value;
      if (preset !== "standard" && !Gate.isProUnlocked()) {
        showToast(tr("proRequiredToast"));
        byId("proModal").classList.remove("is-hidden");
        return;
      }
      const csv = Ext.buildCsv(state.rows, preset);
      const day = new Date().toISOString().slice(0, 10);
      downloadBlob("invoices-" + preset + "-" + day + ".csv", csv, "text/csv;charset=utf-8");
      showToast("Excel CSV downloaded");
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
    byId("openProModalBtn").addEventListener("click", () => {
      updateProIndicators();
      byId("proModal").classList.remove("is-hidden");
    });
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
