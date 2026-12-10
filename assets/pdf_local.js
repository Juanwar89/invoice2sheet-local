(function (global) {
  "use strict";

  // Zero-dependency 100% browser-local PDF text extractor.
  // Supports uncompressed content streams and FlateDecode (zlib) streams via native DecompressionStream.

  function bytesToLatin1(bytes) {
    let out = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return out;
  }

  function decodePdfLiteralString(raw) {
    let out = "";
    for (let i = 0; i < raw.length; i += 1) {
      const ch = raw[i];
      if (ch === "\\" && i + 1 < raw.length) {
        const nxt = raw[i + 1];
        if (nxt === "n") { out += "\n"; i += 1; continue; }
        if (nxt === "r") { out += "\r"; i += 1; continue; }
        if (nxt === "t") { out += "\t"; i += 1; continue; }
        if (nxt === "(" || nxt === ")" || nxt === "\\") { out += nxt; i += 1; continue; }
        if (nxt >= "0" && nxt <= "7") {
          let oct = nxt;
          if (i + 2 < raw.length && raw[i + 2] >= "0" && raw[i + 2] <= "7") {
            oct += raw[i + 2];
            if (i + 3 < raw.length && raw[i + 3] >= "0" && raw[i + 3] <= "7") {
              oct += raw[i + 3];
            }
          }
          out += String.fromCharCode(parseInt(oct, 8));
          i += oct.length;
          continue;
        }
        if (nxt === "\n" || nxt === "\r") { i += 1; continue; }
      }
      out += ch;
    }
    return out;
  }

  function decodePdfHexString(hex) {
    const clean = hex.replace(/[^0-9a-fA-F]/g, "");
    if (!clean) return "";
    const padded = clean.length % 2 === 1 ? clean + "0" : clean;
    const bytes = [];
    for (let i = 0; i < padded.length; i += 2) {
      bytes.push(parseInt(padded.slice(i, i + 2), 16));
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
      let s = "";
      for (let i = 2; i + 1 < bytes.length; i += 2) {
        s += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
      }
      return s;
    }
    return bytes.map((b) => String.fromCharCode(b)).join("");
  }

  function extractTextFromPdfContentStream(streamStr) {
    const lines = [];
    let currentLine = "";

    const pushLine = () => {
      const trimmed = currentLine.replace(/\s+/g, " ").trim();
      if (trimmed) lines.push(trimmed);
      currentLine = "";
    };

    // Match BT ... ET text blocks
    const btRe = /BT([\s\S]*?)ET/g;
    let blockMatch;
    while ((blockMatch = btRe.exec(streamStr)) !== null) {
      const block = blockMatch[1];
      let i = 0;
      const n = block.length;
      let pendingTokens = [];

      while (i < n) {
        const ch = block[i];
        if (ch === "(") {
          let depth = 1;
          let j = i + 1;
          while (j < n && depth > 0) {
            if (block[j] === "\\") { j += 2; continue; }
            if (block[j] === "(") depth += 1;
            else if (block[j] === ")") depth -= 1;
            j += 1;
          }
          const strVal = decodePdfLiteralString(block.slice(i + 1, j - 1));
          pendingTokens.push({ type: "str", val: strVal });
          i = j;
          continue;
        }
        if (ch === "<" && block[i + 1] !== "<") {
          const end = block.indexOf(">", i + 1);
          if (end !== -1) {
            pendingTokens.push({ type: "str", val: decodePdfHexString(block.slice(i + 1, end)) });
            i = end + 1;
            continue;
          }
        }
        if (ch === "[") {
          // TJ array
          let j = i + 1;
          let arrText = "";
          while (j < n && block[j] !== "]") {
            if (block[j] === "(") {
              let depth = 1;
              let k = j + 1;
              while (k < n && depth > 0) {
                if (block[k] === "\\") { k += 2; continue; }
                if (block[k] === "(") depth += 1;
                else if (block[k] === ")") depth -= 1;
                k += 1;
              }
              arrText += decodePdfLiteralString(block.slice(j + 1, k - 1));
              j = k;
              continue;
            }
            if (block[j] === "<" && block[j + 1] !== "<") {
              const end = block.indexOf(">", j + 1);
              if (end !== -1) {
                arrText += decodePdfHexString(block.slice(j + 1, end));
                j = end + 1;
                continue;
              }
            }
            // Kerning numbers < -120 usually denote a word space
            const numMatch = block.slice(j).match(/^-?\d+(?:\.\d+)?/);
            if (numMatch) {
              const num = parseFloat(numMatch[0]);
              if (num <= -120 && arrText && !arrText.endsWith(" ")) {
                arrText += " ";
              }
              j += numMatch[0].length;
              continue;
            }
            j += 1;
          }
          pendingTokens.push({ type: "arr", val: arrText });
          i = j + 1;
          continue;
        }
        if (/[A-Za-z*'"]/.test(ch)) {
          let j = i;
          while (j < n && /[A-Za-z0-9*'"]/.test(block[j])) j += 1;
          const op = block.slice(i, j);
          if (op === "Tj" || op === "TJ" || op === "'" || op === '"') {
            if (op === "'" || op === '"') pushLine();
            const textPart = pendingTokens.map((t) => t.val).join("");
            if (textPart) {
              currentLine += (currentLine && !currentLine.endsWith(" ") ? " " : "") + textPart;
            }
            pendingTokens = [];
          } else if (op === "T*" || op === "Td" || op === "TD" || op === "Tm") {
            pushLine();
            pendingTokens = [];
          } else {
            pendingTokens = [];
          }
          i = j;
          continue;
        }
        i += 1;
      }
      pushLine();
    }

    return lines.join("\n");
  }

  async function tryInflateBytes(rawBytes) {
    if (typeof global.DecompressionStream !== "function") {
      return null;
    }
    const formats = ["deflate", "deflate-raw"];
    for (let f = 0; f < formats.length; f += 1) {
      try {
        const ds = new global.DecompressionStream(formats[f]);
        const writer = ds.writable.getWriter();
        writer.write(rawBytes);
        writer.close();
        const resp = new Response(ds.readable);
        const buf = await resp.arrayBuffer();
        if (buf && buf.byteLength > 0) {
          return new Uint8Array(buf);
        }
      } catch (_err) {
        // Try next compression format
      }
    }
    return null;
  }

  async function extractTextFromPdfArrayBuffer(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const latin = bytesToLatin1(bytes);
    const extractedParts = [];

    // Locate stream ... endstream blocks
    const streamRe = /stream\r?\n/g;
    let m;
    while ((m = streamRe.exec(latin)) !== null) {
      const startIdx = m.index + m[0].length;
      const endIdx = latin.indexOf("endstream", startIdx);
      if (endIdx === -1) break;

      let sliceEnd = endIdx;
      while (sliceEnd > startIdx && (bytes[sliceEnd - 1] === 10 || bytes[sliceEnd - 1] === 13)) {
        sliceEnd -= 1;
      }

      const headerContext = latin.slice(Math.max(0, m.index - 280), m.index);
      const isFlate = /\/FlateDecode\b/.test(headerContext);
      const isImage = /\/Subtype\s*\/Image\b/.test(headerContext);
      if (isImage) {
        streamRe.lastIndex = endIdx + 9;
        continue;
      }

      const rawSlice = bytes.subarray(startIdx, sliceEnd);
      let decodedStr = "";
      if (isFlate) {
        const inflated = await tryInflateBytes(rawSlice);
        if (inflated) {
          decodedStr = bytesToLatin1(inflated);
        }
      } else {
        decodedStr = latin.slice(startIdx, sliceEnd);
      }

      if (decodedStr && decodedStr.includes("BT") && decodedStr.includes("ET")) {
        const txt = extractTextFromPdfContentStream(decodedStr);
        if (txt.trim()) extractedParts.push(txt.trim());
      }

      streamRe.lastIndex = endIdx + 9;
    }

    // Fallback: direct BT...ET in plain text PDF without stream markers
    if (extractedParts.length === 0 && latin.includes("BT") && latin.includes("ET")) {
      const direct = extractTextFromPdfContentStream(latin);
      if (direct.trim()) extractedParts.push(direct.trim());
    }

    return extractedParts.join("\n").trim();
  }

  global.Invoice2SheetPDF = {
    extractTextFromPdfArrayBuffer,
    extractTextFromPdfContentStream
  };
})(globalThis);
