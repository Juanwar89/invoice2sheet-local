(function (global) {
  "use strict";

  // Freemium / Pro Subscription foundation ready for Polar.sh checkout & license key validation.
  // Free tier is 100% functional locally; Pro unlocks unlimited batch size & accounting ERP presets.

  const LICENSE_STORAGE_KEY = "i2s_pro_license_v1";

  const PRO_CONFIG = {
    freeMaxBatchFiles: 5,
    monthlyPriceUsd: 9,
    polarCheckoutUrl: "", // Plug in Polar.sh checkout URL once validated
    supportUrl: "https://ko-fi.com/juanwar89",
    customHireUrl: "https://juanwar89.github.io/"
  };

  function getSavedLicense() {
    try {
      const raw = global.localStorage.getItem(LICENSE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.key ? parsed : null;
    } catch (_err) {
      return null;
    }
  }

  function isProUnlocked() {
    const lic = getSavedLicense();
    return Boolean(lic && /^I2S-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(lic.key));
  }

  function activateLocalLicenseKey(rawKey) {
    const clean = String(rawKey || "").trim().toUpperCase();
    if (!/^I2S-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(clean)) {
      return { ok: false, error: "invalid_format" };
    }
    try {
      global.localStorage.setItem(
        LICENSE_STORAGE_KEY,
        JSON.stringify({ key: clean, activatedAt: new Date().toISOString() })
      );
    } catch (_err) {
      // Ignore storage error
    }
    return { ok: true, key: clean };
  }

  function clearLicense() {
    try {
      global.localStorage.removeItem(LICENSE_STORAGE_KEY);
    } catch (_err) {
      // Ignore
    }
  }

  global.Invoice2SheetGate = {
    PRO_CONFIG,
    getSavedLicense,
    isProUnlocked,
    activateLocalLicenseKey,
    clearLicense
  };
})(globalThis);
