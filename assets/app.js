(function (global) {
  "use strict";

  const PDF = global.Invoice2SheetPDF;
  const Ext = global.Invoice2SheetExtractor;
  const Gate = global.Invoice2SheetGate;

  const I18N = {
    en: {
      privacyBadge: "PDF.js local engine · files stay on your PC",
      modeInvoices: "Invoices",
      modeStatements: "Bank Statements",
      proBtn: "Pro ($9 once)",
      loadSampleBtn: "Load sample data",
      dropTitle: "Add PDF or text invoices",
      dropTitleStatements: "Add PDF, CSV, or .QBO/.OFX bank statements",
      dropDesc: "Drag files here (.pdf, .csv, .qbo, .ofx, .txt) or select from disk.",
      pickFilesBtn: "Choose files",
      pasteTitle: "Paste raw invoice or statement text",
      parsePasteBtn: "Parse text",
      clearAllBtn: "Clear",
      tableTitle: "Extracted Ledger",
      tableTitleStatements: "Bank Transactions & Tie-Out",
      tableSub: "Click any cell to edit values before exporting.",
      presetStandard: "Excel CSV (Standard)",
      presetSiigo: "Siigo / Alegra CSV [Pro]",
      presetQuickBooks: "QuickBooks 3-Col CSV [Pro]",
      presetQuickBooksQbo: "QuickBooks .QBO (OFX) [Pro]",
      presetXero: "Xero Bank / Bill CSV [Pro]",
      downloadCsvBtn: "Export .CSV",
      downloadQboBtn: "Export .QBO",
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
      colDesc: "Description",
      colCategory: "Category",
      colRef: "Ref",
      colDebit: "Debit (-)",
      colCredit: "Credit (+)",
      colBalance: "Balance",
      openingLbl: "Opening",
      creditsLbl: "Credits (+)",
      debitsLbl: "Debits (-)",
      closingLbl: "Closing",
      acctTypeLbl: "Account",
      acctChecking: "Checking",
      acctCreditCard: "Credit Card",
      dateOrderLbl: "Dates",
      dateAuto: "Auto",
      dateMdy: "MM/DD",
      dateDmy: "DD/MM",
      flipSignsBtn: "Flip +/-",
      scannedPdfToast: "Scanned image PDF detected (no text layer). Run external OCR or paste statement text.",
      flippedSignsToast: "Flipped Debit / Credit signs across ",
      faqTitle: "Technical Notes",
      faq1Q: "Local PDF.js engine (Zero cloud uploads)",
      faq1A:
        "Parses digital PDFs (ToUnicode CMaps, ObjStm, FlateDecode) locally using bundled Mozilla PDF.js with Y/X row alignment. No financial bytes leave your browser.",
      faq2Q: "Bank reconciliation & regional formats",
      faq2A:
        "Verifies Opening + Credits - Debits = Closing on statements (Bancolombia, Davivienda, Chase, BofA) and parses USD/EIN, COP/NIT, MXN/RFC, CLP/RUT, PEN/RUC, and EUR/VAT.",
      faq3Q: "One-time license & scanned PDFs",
      faq3A:
        "No recurring subscription or annual lock-in ($9 one-time unlocks unlimited rows, QuickBooks .QBO OFX Web Connect, Xero CSV & Siigo). Image-only scans require external OCR.",
      hireLink: "Custom Python / ERP scripts",
      supportLink: "Ko-fi",
      proModalTitle: "Invoice2Sheet Pro — $9 One-Time",
      proModalDesc:
        "Preview & reconcile unlimited PDFs free. Export up to 5 invoices / 15 CSV rows, or run a 3-row .QBO / Xero / Siigo test import free. One-time $9 license (no subscription) unlocks:",
      proFeat1: "Unlimited invoice & bank statement CSV exports",
      proFeat2: "QuickBooks .QBO (OFX Web Connect), QuickBooks 3-Col CSV, Xero CSV & Siigo / Alegra (Colombia) templates",
      proFeat3: "Offline lifetime key (no account login, no recurring billing trap)",
      proKeyLabel: "License key",
      activateBtn: "Unlock",
      requestCustomBtn: "Custom script inquiry",
      earlyAccessBtn: "Get Lifetime Key ($9 once)",
      emptyTable: "No rows yet. Drop PDF/text files above or click 'Load sample data'.",
      proRequiredToast: "Free .QBO / Xero / Siigo test import covers up to 3 rows. Unlock $9 lifetime Pro for full statements.",
      qboStatementsOnlyToast: "QuickBooks .QBO (OFX) applies to Bank Statements — switch to Bank Statements or pick QuickBooks 3-Col CSV.",
      exportCapToast: "Free export covers up to 5 invoices / 15 statement rows. Unlock $9 lifetime Pro for full export.",
      batchCappedToast: "Free mode processes 5 files per drop. Unlock $9 lifetime Pro for unlimited drops.",
      feedbackPrompt: "Useful for your workflow?",
      starCta: "★ Star on GitHub",
      reportFormatCta: "Report unparsed PDF / Feedback",
      autoSwitchedStatement: "Bank statement detected — switched to Bank Statements mode",
      autoSwitchedOfx: "OFX/QBO file detected — switched to Bank Statements (.QBO repair)"
    },
    es: {
      privacyBadge: "Motor local PDF.js · tus archivos no salen del PC",
      modeInvoices: "Facturas",
      modeStatements: "Extractos Bancarios",
      proBtn: "Pro ($9 único)",
      loadSampleBtn: "Cargar datos de prueba",
      dropTitle: "Agregar facturas PDF o texto",
      dropTitleStatements: "Agregar extractos PDF, CSV o .QBO/.OFX",
      dropDesc: "Arrastra archivos aquí (.pdf, .csv, .qbo, .ofx, .txt) o selecciónalos del disco.",
      pickFilesBtn: "Elegir archivos",
      pasteTitle: "Pegar texto de factura o extracto",
      parsePasteBtn: "Procesar texto",
      clearAllBtn: "Limpiar",
      tableTitle: "Libro Extraído",
      tableTitleStatements: "Movimientos y Cuadre Matemático",
      tableSub: "Haz clic en cualquier celda para corregir valores antes de exportar.",
      presetStandard: "Excel CSV (Estándar)",
      presetSiigo: "Siigo / Alegra CSV [Pro]",
      presetQuickBooks: "QuickBooks 3-Col CSV [Pro]",
      presetQuickBooksQbo: "QuickBooks .QBO (OFX) [Pro]",
      presetXero: "Xero Bank / Bill CSV [Pro]",
      downloadCsvBtn: "Exportar .CSV",
      downloadQboBtn: "Exportar .QBO",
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
      colDesc: "Descripción",
      colCategory: "Categoría",
      colRef: "Ref",
      colDebit: "Débito (-)",
      colCredit: "Crédito (+)",
      colBalance: "Saldo",
      openingLbl: "Saldo inicial",
      creditsLbl: "Entradas (+)",
      debitsLbl: "Salidas (-)",
      closingLbl: "Saldo final",
      acctTypeLbl: "Cuenta",
      acctChecking: "Corriente / Ahorros",
      acctCreditCard: "Tarjeta Crédito",
      dateOrderLbl: "Fechas",
      dateAuto: "Auto",
      dateMdy: "MM/DD",
      dateDmy: "DD/MM",
      flipSignsBtn: "Invertir +/-",
      scannedPdfToast: "PDF escaneado sin texto seleccionable. Usa OCR externo o pega el texto del extracto.",
      flippedSignsToast: "Signos Débito / Crédito invertidos en ",
      faqTitle: "Notas Técnicas",
      faq1Q: "Motor local PDF.js (Cero subida a la nube)",
      faq1A:
        "Extrae PDFs digitales (ToUnicode, ObjStm, FlateDecode) en memoria con Mozilla PDF.js y alineación de filas Y/X. Ningún dato financiero sale de tu navegador.",
      faq2Q: "Conciliación bancaria y formatos por país",
      faq2A:
        "Verifica Saldo inicial + Entradas - Salidas = Saldo final (Bancolombia, Davivienda, Chase, BofA) y soporta COP/NIT, USD/EIN, MXN/RFC, CLP/RUT, PEN/RUC y EUR/VAT.",
      faq3Q: "Pago único sin suscripciones y PDFs escaneados",
      faq3A:
        "Sin cobros mensuales ni trampas anuales ($9 pago único desbloquea filas ilimitadas, QuickBooks .QBO OFX, Xero CSV y Siigo). Escaneos de imagen requieren OCR.",
      hireLink: "Scripts Python / ERP a medida",
      supportLink: "Ko-fi",
      proModalTitle: "Invoice2Sheet Pro — $9 Pago Único",
      proModalDesc:
        "Previsualiza y cuadra PDFs gratis. Exporta hasta 5 facturas / 15 movimientos CSV, o prueba hasta 3 filas en .QBO / Xero / Siigo gratis. La llave Pro ($9 pago único) habilita:",
      proFeat1: "Exportación CSV ilimitada de facturas y extractos bancarios",
      proFeat2: "QuickBooks .QBO (OFX Web Connect), QuickBooks 3 columnas, Xero CSV y plantillas Siigo / Alegra",
      proFeat3: "Llave vitalicia offline (sin crear cuentas ni cobros recurrentes)",
      proKeyLabel: "Llave de licencia",
      activateBtn: "Activar",
      requestCustomBtn: "Cotizar script a medida",
      earlyAccessBtn: "Obtener llave vitalicia ($9)",
      emptyTable: "Sin filas aún. Arrastra PDFs arriba o pulsa 'Cargar datos de prueba'.",
      proRequiredToast: "La prueba gratis de .QBO / Xero / Siigo cubre hasta 3 filas. Activa Pro ($9 único) para extractos completos.",
      qboStatementsOnlyToast: "QuickBooks .QBO (OFX) es para Extractos Bancarios — cambia a Extractos o elige QuickBooks 3-Col CSV.",
      exportCapToast: "El modo gratis exporta hasta 5 facturas o 15 movimientos. Activa Pro ($9 pago único).",
      batchCappedToast: "El modo gratis procesa 5 archivos por lote. Pro ($9 pago único) habilita lotes ilimitados.",
      feedbackPrompt: "¿Te sirvió la extracción?",
      starCta: "★ Dar estrella en GitHub",
      reportFormatCta: "Reportar PDF no leído / Dejar comentario",
      autoSwitchedStatement: "Extracto bancario detectado — cambiado a modo Extractos",
      autoSwitchedOfx: "Archivo OFX/QBO detectado — cambiado a modo Extractos (reparación .QBO)"
    }
  };

  const state = {
    lang: "en",
    mode: "invoices",
    rows: [],
    statementRows: [],
    openingBalance: null,
    closingBalance: null,
    statementCurrency: "USD",
    statementAccountType: "checking",
    statementDateOrder: "auto",
    statementIntuBid: "3000",
    ol222Audit: null,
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

  function activeRows() {
    return state.mode === "statements" ? state.statementRows : state.rows;
  }

  function updateModeCopy() {
    const isStmt = state.mode === "statements";
    byId("modeInvoicesBtn").classList.toggle("is-active", !isStmt);
    byId("modeStatementsBtn").classList.toggle("is-active", isStmt);
    byId("dropTitleEl").textContent = isStmt ? tr("dropTitleStatements") : tr("dropTitle");
    byId("tableTitleEl").textContent = isStmt ? tr("tableTitleStatements") : tr("tableTitle");
    const recBar = byId("reconcileBar");
    if (recBar) recBar.classList.toggle("is-hidden", !isStmt);
  }

  function applyI18n() {
    document.documentElement.lang = state.lang;
    byId("langToggleBtn").textContent = state.lang === "en" ? "ES" : "EN";
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (key) node.textContent = tr(key);
    });
    updateExportBtnLabel();
    updateModeCopy();
    updateProIndicators();
    renderTable();
  }

  function updateProIndicators() {
    const unlocked = Gate.isProUnlocked();
    byId("batchLimitPill").textContent = unlocked
      ? (state.lang === "es" ? "Pro activo · Exportación ilimitada" : "Pro Active · Unlimited exports")
      : (state.lang === "es" ? "Gratis: 5 fact / 15 mov CSV · 3 mov .QBO prueba" : "Free: 5 inv / 15 CSV · 3-row .QBO test");
    byId("openProModalBtn").textContent = unlocked ? "Pro Active" : tr("proBtn");
    const statusEl = byId("proStatusText");
    if (unlocked) {
      const lic = Gate.getSavedLicense();
      statusEl.textContent = "Pro active (" + (lic ? lic.key : "") + ")";
    } else {
      statusEl.textContent = "";
    }
  }

  function fmtMoney(val, curr) {
    const dec = curr === "COP" || curr === "CLP" ? 0 : 2;
    return (Number(val) || 0).toLocaleString("en-US", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    });
  }

  function renderReconciliation() {
    if (state.mode !== "statements") return;
    const rec = Ext.computeStatementReconciliation(
      state.statementRows,
      state.openingBalance,
      state.closingBalance
    );
    const curr = state.statementCurrency || "USD";
    byId("recCreditsVal").textContent = fmtMoney(rec.totalCredits, curr);
    byId("recDebitsVal").textContent = fmtMoney(rec.totalDebits, curr);

    const openInp = byId("openingBalanceInput");
    const closeInp = byId("closingBalanceInput");
    if (document.activeElement !== openInp) {
      openInp.value = state.openingBalance !== null ? String(state.openingBalance) : "";
    }
    if (document.activeElement !== closeInp) {
      closeInp.value = state.closingBalance !== null ? String(state.closingBalance) : "";
    }

    const badge = byId("reconcileBadge");
    badge.className = "rec-badge";
    if (state.statementRows.length === 0) {
      badge.textContent = state.lang === "es" ? "Carga un extracto para cuadrar saldos" : "Load a statement to reconcile";
      return;
    }
    if (rec.difference === null) {
      badge.textContent = state.lang === "es"
        ? "Ingresa saldo inicial y final para verificar cuadre"
        : "Enter opening & closing balance to tie out";
      return;
    }
    if (rec.isReconciled) {
      badge.classList.add("is-ok");
      badge.textContent = state.lang === "es"
        ? "✓ Cuadrado (Dif: " + fmtMoney(0, curr) + " " + curr + ")"
        : "✓ Reconciled (Diff: " + fmtMoney(0, curr) + " " + curr + ")";
    } else {
      badge.classList.add("is-warn");
      badge.textContent = state.lang === "es"
        ? "⚠ Diferencia: " + fmtMoney(rec.difference, curr) + " " + curr
        : "⚠ Discrepancy: " + fmtMoney(rec.difference, curr) + " " + curr;
    }
  }

  function renderSummary() {
    const bar = byId("summaryBar");
    clearEl(bar);
    const rows = activeRows();
    if (rows.length === 0) return;

    if (state.mode === "statements") {
      const rec = Ext.computeStatementReconciliation(rows, state.openingBalance, state.closingBalance);
      const curr = state.statementCurrency || "USD";
      bar.appendChild(
        el("div", { className: "sum-chip" }, [
          state.lang === "es" ? "Movimientos:" : "Txns:",
          el("strong", { textContent: String(rows.length) })
        ])
      );
      bar.appendChild(
        el("div", { className: "sum-chip" }, [
          state.lang === "es" ? "Neto:" : "Net:",
          el("strong", { textContent: fmtMoney(rec.netChange, curr) + " " + curr })
        ])
      );
      if (state.ol222Audit) {
        const cnt = state.ol222Audit.issueCount || 0;
        bar.appendChild(
          el("div", { className: "sum-chip" }, [
            cnt > 0
              ? (state.lang === "es" ? "OL-222 reparables:" : "OL-222 fixes ready:")
              : "OFX/QBO:",
            el("strong", { textContent: cnt > 0 ? String(cnt) : "OK" })
          ])
        );
      }
    } else {
      const byCurr = {};
      rows.forEach((r) => {
        const c = r.currency || "USD";
        byCurr[c] = (byCurr[c] || 0) + (Number(r.total) || 0);
      });

      bar.appendChild(
        el("div", { className: "sum-chip" }, [
          state.lang === "es" ? "Facturas:" : "Invoices:",
          el("strong", { textContent: String(rows.length) })
        ])
      );

      Object.keys(byCurr).forEach((curr) => {
        const val = Math.round(byCurr[curr] * 100) / 100;
        bar.appendChild(
          el("div", { className: "sum-chip" }, [
            "Total " + curr + ":",
            el("strong", { textContent: fmtMoney(val, curr) })
          ])
        );
      });
    }

    const minsSaved = Math.max(1, Math.round(rows.length * 3));
    bar.appendChild(
      el("div", { className: "sum-chip sum-chip-win" }, [
        state.lang === "es"
          ? "⚡ ~" + minsSaved + " min ahorrados"
          : "⚡ ~" + minsSaved + " min typing saved"
      ])
    );

    const inlineProBtn = byId("inlineProUpgradeBtn");
    if (inlineProBtn) {
      inlineProBtn.classList.toggle("is-hidden", Gate.isProUnlocked());
      inlineProBtn.textContent =
        state.lang === "es"
          ? "¿Exportar lote completo o QuickBooks / Siigo? Pro $9 pago único →"
          : "Need unlimited rows or QuickBooks / Siigo CSV? $9 one-time →";
    }
  }

  function updateExportBtnLabel() {
    const sel = byId("exportPresetSelect");
    const btn = byId("downloadCsvBtn");
    if (!sel || !btn) return;
    btn.textContent = sel.value === "quickbooks_qbo" ? tr("downloadQboBtn") : tr("downloadCsvBtn");
  }

  function makeCellInput(row, field, isNumber) {
    const inp = el("input", {
      type: isNumber ? "number" : "text",
      className: "cell-input" + (isNumber ? " cell-num" : ""),
      value: String(row[field] === null || row[field] === undefined ? "" : row[field])
    });
    if (isNumber) inp.setAttribute("step", "0.01");
    inp.addEventListener("change", () => {
      const nextVal = isNumber ? (parseFloat(inp.value) || 0) : inp.value.trim();
      row[field] = nextVal;
      if (field === "category" && state.mode === "statements" && row.payee && nextVal) {
        let propagated = 0;
        state.statementRows.forEach((other) => {
          if (other.id !== row.id && other.payee === row.payee && other.category !== nextVal) {
            other.category = nextVal;
            propagated += 1;
          }
        });
        if (propagated > 0) renderTable();
      }
      renderSummary();
      renderReconciliation();
    });
    return inp;
  }

  function renderTableHeader() {
    const thead = byId("sheetThead");
    clearEl(thead);
    if (state.mode === "statements") {
      thead.appendChild(
        el("tr", {}, [
          el("th", { className: "col-date", textContent: tr("colDate") }),
          el("th", { className: "col-vendor", textContent: tr("colDesc") }),
          el("th", { className: "col-taxid", textContent: tr("colCategory") }),
          el("th", { className: "col-taxid", textContent: tr("colRef") }),
          el("th", { className: "col-curr", textContent: tr("colCurrency") }),
          el("th", { className: "col-num", textContent: tr("colDebit") }),
          el("th", { className: "col-num", textContent: tr("colCredit") }),
          el("th", { className: "col-num", textContent: tr("colBalance") }),
          el("th", { className: "col-act" })
        ])
      );
      return;
    }
    thead.appendChild(
      el("tr", {}, [
        el("th", { className: "col-date", textContent: tr("colDate") }),
        el("th", { className: "col-inv", textContent: tr("colInvoiceNo") }),
        el("th", { className: "col-vendor", textContent: tr("colVendor") }),
        el("th", { className: "col-taxid", textContent: tr("colTaxId") }),
        el("th", { className: "col-curr", textContent: tr("colCurrency") }),
        el("th", { className: "col-num", textContent: tr("colSubtotal") }),
        el("th", { className: "col-num", textContent: tr("colTax") }),
        el("th", { className: "col-num", textContent: tr("colTotal") }),
        el("th", { className: "col-status", textContent: tr("colStatus") }),
        el("th", { className: "col-act" })
      ])
    );
  }

  function renderTable() {
    renderTableHeader();
    renderSummary();
    renderReconciliation();

    const tbody = byId("resultsTbody");
    clearEl(tbody);
    const rows = activeRows();
    const colsCount = state.mode === "statements" ? 9 : 10;

    const fbStrip = byId("postValueStrip");
    if (fbStrip) {
      fbStrip.classList.toggle("is-hidden", rows.length === 0);
    }

    if (rows.length === 0) {
      tbody.appendChild(
        el("tr", {}, [
          el("td", { colspan: String(colsCount), className: "muted", textContent: tr("emptyTable") })
        ])
      );
      return;
    }

    if (state.mode === "statements") {
      rows.forEach((row) => {
        tbody.appendChild(
          el("tr", {}, [
            el("td", {}, [makeCellInput(row, "date", false)]),
            el("td", {}, [makeCellInput(row, "description", false)]),
            el("td", {}, [makeCellInput(row, "category", false)]),
            el("td", {}, [makeCellInput(row, "reference", false)]),
            el("td", {}, [makeCellInput(row, "currency", false)]),
            el("td", {}, [makeCellInput(row, "debit", true)]),
            el("td", {}, [makeCellInput(row, "credit", true)]),
            el("td", {}, [makeCellInput(row, "balance", true)]),
            el("td", {}, [
              el("button", {
                type: "button",
                className: "del-row-btn",
                title: "Remove row",
                textContent: "×",
                onClick: () => {
                  state.statementRows = state.statementRows.filter((r) => r.id !== row.id);
                  renderTable();
                }
              })
            ])
          ])
        );
      });
      return;
    }

    rows.forEach((row) => {
      const confClass =
        row.confidence === "high"
          ? "conf-pill conf-high"
          : row.confidence === "medium"
          ? "conf-pill conf-medium"
          : "conf-pill conf-review";

      tbody.appendChild(
        el("tr", {}, [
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
        ])
      );
    });
  }

  function appendStatementText(rawText, sourceName) {
    const opts = {
      dateOrder: state.statementDateOrder,
      accountType: state.statementAccountType === "creditcard" ? "creditcard" : "auto"
    };
    const isOfx = Ext.looksLikeOfxQbo(rawText);
    const isCsv = !isOfx && Ext.looksLikeCsvStatement(rawText);
    const parsed = isOfx
      ? Ext.parseOfxQboStatement(rawText, sourceName)
      : isCsv
      ? Ext.parseBankStatementCsv(rawText, sourceName, opts)
      : Ext.parseBankStatementText(rawText, sourceName, opts);
    if (isOfx) {
      state.ol222Audit = parsed.ol222Audit || null;
      if (parsed.intuBid && /^(3000|2430)$/.test(parsed.intuBid)) {
        state.statementIntuBid = parsed.intuBid;
        const bidInp = byId("intuBidInput");
        if (bidInp) bidInp.value = parsed.intuBid;
      }
    }
    if (parsed.currency) state.statementCurrency = parsed.currency;
    if (parsed.accountType === "creditcard") {
      state.statementAccountType = "creditcard";
      const acctSel = byId("accountTypeSelect");
      if (acctSel) acctSel.value = "creditcard";
    }
    if (parsed.openingBalance !== null && state.openingBalance === null) {
      state.openingBalance = parsed.openingBalance;
    }
    if (parsed.closingBalance !== null) {
      state.closingBalance = parsed.closingBalance;
    }
    parsed.rows.forEach((r) => state.statementRows.push(r));
    return parsed.rows.length;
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
            ? "Procesados 5 de " + files.length + " archivos (límite por lote gratis). Desbloquea Pro ($9 pago único) para lotes ilimitados."
            : "Extracted 5 of " + files.length + " files (free drop cap). Unlock Lifetime Pro ($9 once) for unlimited drops.";
      }
    } else if (upsellBanner) {
      upsellBanner.classList.add("is-hidden");
    }

    let added = 0;
    let autoSwitched = false;
    let isOfxFile = false;
    let hadEmptyPdf = false;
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

      if (state.mode === "invoices" && rawText && Ext.looksLikeOfxQbo(rawText)) {
        const probeOfx = Ext.parseOfxQboStatement(rawText, file.name);
        if (probeOfx.rows.length >= 1) {
          setMode("statements");
          const presetSel = byId("exportPresetSelect");
          if (presetSel) {
            presetSel.value = "quickbooks_qbo";
            updateExportBtnLabel();
          }
          autoSwitched = true;
          isOfxFile = true;
        }
      } else if (state.mode === "invoices" && rawText && (Ext.looksLikeCsvStatement(rawText) || Ext.looksLikeBankStatement(rawText))) {
        const probe = Ext.looksLikeCsvStatement(rawText)
          ? Ext.parseBankStatementCsv(rawText, file.name, { dateOrder: state.statementDateOrder })
          : Ext.parseBankStatementText(rawText, file.name, { dateOrder: state.statementDateOrder });
        if (probe.rows.length >= 2) {
          setMode("statements");
          autoSwitched = true;
        }
      }

      if (state.mode === "statements") {
        if (!rawText || !rawText.trim()) {
          hadEmptyPdf = true;
        } else {
          added += appendStatementText(rawText, file.name);
        }
      } else if (rawText && rawText.trim()) {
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
    if (added === 0 && hadEmptyPdf) {
      showToast(tr("scannedPdfToast"));
      return;
    }
    showToast(
      autoSwitched
        ? (isOfxFile ? tr("autoSwitchedOfx") : tr("autoSwitchedStatement")) + " (" + added + ")"
        : state.lang === "es"
        ? added + (state.mode === "statements" ? " movimiento(s) extraídos" : " factura(s) procesadas")
        : added + (state.mode === "statements" ? " transaction(s) extracted" : " invoice(s) extracted")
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
    const raw = String(input.value || "").trim();
    if (!raw) return;

    if (state.mode === "invoices" && Ext.looksLikeOfxQbo(raw)) {
      const probeOfx = Ext.parseOfxQboStatement(raw, "Pasted OFX/QBO");
      if (probeOfx.rows.length >= 1) {
        setMode("statements");
        const presetSel = byId("exportPresetSelect");
        if (presetSel) {
          presetSel.value = "quickbooks_qbo";
          updateExportBtnLabel();
        }
        const count = appendStatementText(raw, "Pasted OFX/QBO");
        input.value = "";
        renderTable();
        showToast(tr("autoSwitchedOfx") + " (" + count + ")");
        return;
      }
    }

    if (state.mode === "invoices" && (Ext.looksLikeCsvStatement(raw) || Ext.looksLikeBankStatement(raw))) {
      const probe = Ext.looksLikeCsvStatement(raw)
        ? Ext.parseBankStatementCsv(raw, "Pasted Statement", { dateOrder: state.statementDateOrder })
        : Ext.parseBankStatementText(raw, "Pasted Statement", { dateOrder: state.statementDateOrder });
      if (probe.rows.length >= 2) {
        setMode("statements");
        const count = appendStatementText(raw, "Pasted Statement");
        input.value = "";
        renderTable();
        showToast(tr("autoSwitchedStatement") + " (" + count + ")");
        return;
      }
    }

    if (state.mode === "statements") {
      const count = appendStatementText(raw, "Pasted Statement");
      input.value = "";
      renderTable();
      showToast(count + " transaction(s) extracted");
      return;
    }

    const chunks = Ext.splitMultiInvoiceText(raw);
    if (chunks.length === 0) return;
    chunks.forEach((chunk, idx) => {
      state.rows.push(Ext.parseInvoiceText(chunk, "Pasted #" + (idx + 1)));
    });
    input.value = "";
    renderTable();
    showToast(chunks.length + " invoice(s) extracted");
  }

  function exportCsv(preset) {
    const rows = activeRows();
    if (rows.length === 0) return;

    if (preset === "quickbooks_qbo" && state.mode !== "statements") {
      showToast(tr("qboStatementsOnlyToast"));
      return;
    }

    const gateCheck = Gate.canExportRows(state.mode, rows.length, preset);
    if (!gateCheck.ok) {
      showToast(gateCheck.reason === "preset_pro" ? tr("proRequiredToast") : tr("exportCapToast"));
      byId("proModal").classList.remove("is-hidden");
      return;
    }

    const day = new Date().toISOString().slice(0, 10);
    if (preset === "quickbooks_qbo") {
      const bidInp = byId("intuBidInput");
      const rawBid = bidInp ? bidInp.value : state.statementIntuBid;
      const intuBid = String(rawBid || "3000").replace(/[^0-9]/g, "") || "3000";
      const qbo = Ext.buildStatementQbo(rows, {
        currency: state.statementCurrency,
        openingBalance: state.openingBalance,
        closingBalance: state.closingBalance,
        accountType: state.statementAccountType,
        intuBid
      });
      downloadBlob("statements-quickbooks-" + day + ".qbo", qbo, "application/vnd.intu.qbo;charset=utf-8");
      showToast("QuickBooks .QBO downloaded");
      return;
    }

    const csv = state.mode === "statements"
      ? Ext.buildStatementCsv(rows, preset)
      : Ext.buildCsv(rows, preset);
    const prefix = state.mode === "statements" ? "statements-" : "invoices-";
    downloadBlob(prefix + preset + "-" + day + ".csv", csv, "text/csv;charset=utf-8");
    showToast("Excel CSV downloaded");
  }

  function isShortcut(event) {
    return (event.ctrlKey || event.metaKey) && !event.altKey
      && !event.defaultPrevented && !event.isComposing && !event.repeat;
  }

  function setMode(mode) {
    state.mode = mode === "statements" ? "statements" : "invoices";
    updateModeCopy();
    renderTable();
  }

  function bindEvents() {
    byId("langToggleBtn").addEventListener("click", () => {
      state.lang = state.lang === "en" ? "es" : "en";
      applyI18n();
    });

    byId("modeInvoicesBtn").addEventListener("click", () => setMode("invoices"));
    byId("modeStatementsBtn").addEventListener("click", () => setMode("statements"));

    byId("openingBalanceInput").addEventListener("change", (e) => {
      const v = parseFloat(e.target.value);
      state.openingBalance = Number.isFinite(v) ? v : null;
      renderReconciliation();
    });
    byId("closingBalanceInput").addEventListener("change", (e) => {
      const v = parseFloat(e.target.value);
      state.closingBalance = Number.isFinite(v) ? v : null;
      renderReconciliation();
    });
    if (byId("accountTypeSelect")) {
      byId("accountTypeSelect").addEventListener("change", (e) => {
        state.statementAccountType = e.target.value === "creditcard" ? "creditcard" : "checking";
      });
    }
    if (byId("dateOrderSelect")) {
      byId("dateOrderSelect").addEventListener("change", (e) => {
        state.statementDateOrder = e.target.value || "auto";
      });
    }
    if (byId("intuBidInput")) {
      byId("intuBidInput").addEventListener("change", (e) => {
        const clean = String(e.target.value || "").replace(/[^0-9]/g, "");
        state.statementIntuBid = clean || "3000";
        e.target.value = state.statementIntuBid;
      });
    }
    if (byId("flipSignsBtn")) {
      byId("flipSignsBtn").addEventListener("click", () => {
        if (state.statementRows.length === 0) return;
        Ext.flipStatementSigns(state.statementRows);
        renderTable();
        showToast(tr("flippedSignsToast") + state.statementRows.length + " rows");
      });
    }

    byId("loadSampleBtn").addEventListener("click", () => {
      if (state.mode === "statements") {
        const count = appendStatementText(Ext.SAMPLE_STATEMENT.text, Ext.SAMPLE_STATEMENT.name);
        renderTable();
        showToast(
          state.lang === "es"
            ? count + " movimientos de extracto Bancolombia cargados"
            : count + " Bancolombia statement rows extracted"
        );
        return;
      }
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
      if (state.mode === "statements") {
        state.statementRows = [];
        state.openingBalance = null;
        state.closingBalance = null;
        state.statementAccountType = "checking";
        state.ol222Audit = null;
        if (byId("accountTypeSelect")) byId("accountTypeSelect").value = "checking";
      } else {
        state.rows = [];
      }
      renderTable();
    });

    byId("exportPresetSelect").addEventListener("change", updateExportBtnLabel);
    byId("downloadCsvBtn").addEventListener("click", () => {
      exportCsv(byId("exportPresetSelect").value);
    });
    document.addEventListener("keydown", (event) => {
      const rows = activeRows();
      if (!isShortcut(event) || !event.shiftKey || event.key.toLowerCase() !== "e" || rows.length === 0) return;
      event.preventDefault();
      const activeCell = document.activeElement;
      if (activeCell && activeCell.matches("#resultsTbody .cell-input")) {
        activeCell.dispatchEvent(new Event("change"));
      }
      exportCsv("standard");
    });

    byId("downloadJsonBtn").addEventListener("click", () => {
      const rows = activeRows();
      if (rows.length === 0) return;
      const gateCheck = Gate.canExportRows(state.mode, rows.length, "standard");
      if (!gateCheck.ok) {
        showToast(tr("exportCapToast"));
        byId("proModal").classList.remove("is-hidden");
        return;
      }
      const day = new Date().toISOString().slice(0, 10);
      const prefix = state.mode === "statements" ? "statements-" : "invoices-";
      downloadBlob(
        prefix + day + ".json",
        JSON.stringify(rows, null, 2),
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
    getStatementRows: () => state.statementRows,
    getReconciliation: () =>
      Ext.computeStatementReconciliation(state.statementRows, state.openingBalance, state.closingBalance),
    setMode,
    processFiles
  };

  document.addEventListener("DOMContentLoaded", () => {
    try {
      const p = new URLSearchParams(global.location.search || "");
      if (p.get("lang") === "es") state.lang = "es";
      if (p.get("mode") === "statements") state.mode = "statements";
    } catch (_err) {
      // Default EN / invoices
    }
    bindEvents();
    applyI18n();
  });
})(globalThis);
