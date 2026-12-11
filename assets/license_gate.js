(function (global) {
  "use strict";

  // Freemium / Pro Subscription foundation with deterministic Base-36 checksum validation.
  // Free tier is 100% functional locally; Pro unlocks unlimited batch size & accounting ERP presets.

  const LICENSE_STORAGE_KEY = "i2s_pro_license_v1";
  const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const SALT = "I2S-2026-V1";

  const PRO_CONFIG = {
    freeMaxBatchFiles: 5,
    monthlyPriceUsd: 9,
    polarCheckoutUrl: "https://ko-fi.com/s/c49de87fb8",
    supportUrl: "https://ko-fi.com/s/c49de87fb8",
    customHireUrl: "https://juanwar89.github.io/"
  };

  function verifyChecksumKey(clean) {
    const m = /^I2S-PRO-([A-Z0-9]{4})-([A-Z0-9]{2})([A-Z0-9]{2})$/.exec(clean);
    if (!m) return false;
    const body = m[1] + m[2];
    const check = m[3];
    const src = SALT + ":" + body;
    let h = 5381;
    for (let i = 0; i < src.length; i += 1) {
      h = (Math.imul(h, 33) ^ src.charCodeAt(i)) >>> 0;
    }
    const c0 = ALPHABET[h % 36];
    const c1 = ALPHABET[Math.floor(h / 36) % 36];
    return check === (c0 + c1);
  }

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
    return Boolean(lic && verifyChecksumKey(String(lic.key || "").trim().toUpperCase()));
  }

  function activateLocalLicenseKey(rawKey) {
    const clean = String(rawKey || "").trim().toUpperCase();
    if (!verifyChecksumKey(clean)) {
      return { ok: false, error: "invalid_checksum" };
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
