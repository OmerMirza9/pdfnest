/* ==========================================================================
   PDFNest — pdf-tools.js
   Shared UI + helper layer for the tool pages. Everything runs client-side.
   Exposes a small global `PN` with reusable helpers.
   ========================================================================== */
(function () {
  "use strict";

  var PN = {};

  /* -- formatting ------------------------------------------------------ */
  PN.formatBytes = function (bytes) {
    if (bytes === 0) return "0 B";
    var k = 1024, units = ["B", "KB", "MB", "GB"];
    var i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(i ? 1 : 0) + " " + units[i];
  };

  PN.sanitizeName = function (name, fallback) {
    var base = (name || fallback || "file").replace(/\.[^.]+$/, "");
    return base.replace(/[^\w\-]+/g, "_").slice(0, 60) || fallback;
  };

  /* -- download -------------------------------------------------------- */
  PN.downloadBlob = function (blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };

  PN.downloadBytes = function (bytes, filename, mime) {
    PN.downloadBlob(new Blob([bytes], { type: mime || "application/octet-stream" }), filename);
  };

  /* -- status / progress ---------------------------------------------- */
  PN.status = function (el, msg, isError) {
    if (!el) return;
    el.textContent = msg || "";
    el.classList.toggle("error", !!isError);
  };

  /* -- encrypted-PDF guard --------------------------------------------- */
  // pdf-lib opens password-protected PDFs with ignoreEncryption, but the page
  // streams stay encrypted, so any copy/edit yields corrupted, garbled output.
  // Block early and send the user to the Unlock tool instead.
  PN.encryptedGuard = function (doc, el) {
    if (!doc || !doc.isEncrypted) return false;
    if (el) {
      el.innerHTML = 'This PDF is <strong>password-protected</strong> — processing it in this state would produce a corrupted, unreadable file. Remove the password first with the <a href="unlock-pdf.html">Unlock PDF tool</a>, then try again.';
      el.classList.add("error");
    }
    return true;
  };

  PN.progress = function (wrap, bar, pct) {
    if (!wrap || !bar) return;
    if (pct == null) { wrap.classList.remove("show"); bar.style.width = "0%"; return; }
    wrap.classList.add("show");
    bar.style.width = Math.max(0, Math.min(100, pct)) + "%";
  };

  /* -- file icon tag (e.g. "PDF" / "JPG") ----------------------------- */
  function extTag(name) {
    var m = /\.([a-z0-9]+)$/i.exec(name || "");
    return (m ? m[1] : "FILE").toUpperCase().slice(0, 4);
  }

  /* -- Dropzone + file manager ----------------------------------------
     opts: { zone, input, list, accept, multiple, color, onChange }
     Returns a controller with .files (live array) and .clear()
  --------------------------------------------------------------------- */
  PN.fileManager = function (opts) {
    var zone = opts.zone, input = opts.input, list = opts.list;
    var accept = opts.accept || "";            // e.g. "application/pdf" or "image/*"
    var multiple = !!opts.multiple;
    var color = opts.color || "var(--c-merge)";
    var files = [];

    function matches(file) {
      if (!accept) return true;
      if (accept === "application/pdf") return /\.pdf$/i.test(file.name) || file.type === "application/pdf";
      if (accept === "image/*") return /^image\//.test(file.type) || /\.(jpe?g|png|gif|bmp|webp)$/i.test(file.name);
      return true;
    }

    function add(fileList) {
      var added = 0;
      Array.prototype.forEach.call(fileList, function (f) {
        if (!matches(f)) return;
        if (!multiple) files = [];
        files.push(f);
        added++;
      });
      render();
      if (added && opts.onChange) opts.onChange(files);
    }

    function removeAt(i) {
      files.splice(i, 1); render();
      if (opts.onChange) opts.onChange(files);
    }

    function move(from, to) {
      if (to < 0 || to >= files.length) return;
      var x = files.splice(from, 1)[0];
      files.splice(to, 0, x); render();
      if (opts.onChange) opts.onChange(files);
    }

    function render() {
      if (!list) return;
      list.innerHTML = "";
      files.forEach(function (f, i) {
        var li = document.createElement("li");
        li.className = "file-item";
        li.innerHTML =
          '<span class="file-item__ico" style="background:' + color + '">' + extTag(f.name) + '</span>' +
          '<span class="file-item__meta"><span class="file-item__name"></span>' +
          '<span class="file-item__size">' + PN.formatBytes(f.size) + '</span></span>' +
          (multiple ? '<span class="file-item__handle" title="Drag to reorder">⠿</span>' : '') +
          '<button class="file-item__remove" aria-label="Remove" title="Remove">×</button>';
        li.querySelector(".file-item__name").textContent = f.name;
        li.querySelector(".file-item__remove").addEventListener("click", function () { removeAt(i); });

        if (multiple) {
          li.setAttribute("draggable", "true");
          li.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", i); li.style.opacity = ".5"; });
          li.addEventListener("dragend", function () { li.style.opacity = "1"; });
          li.addEventListener("dragover", function (e) { e.preventDefault(); });
          li.addEventListener("drop", function (e) {
            e.preventDefault();
            var from = parseInt(e.dataTransfer.getData("text/plain"), 10);
            if (!isNaN(from)) move(from, i);
          });
        }
        list.appendChild(li);
      });
    }

    // events
    if (zone) {
      zone.addEventListener("click", function () { input && input.click(); });
      zone.addEventListener("dragover", function (e) { e.preventDefault(); zone.classList.add("drag"); });
      zone.addEventListener("dragleave", function () { zone.classList.remove("drag"); });
      zone.addEventListener("drop", function (e) {
        e.preventDefault(); zone.classList.remove("drag");
        if (e.dataTransfer.files && e.dataTransfer.files.length) add(e.dataTransfer.files);
      });
    }
    if (input) {
      input.addEventListener("change", function () { if (input.files.length) add(input.files); input.value = ""; });
    }

    return {
      get files() { return files; },
      clear: function () { files = []; render(); if (opts.onChange) opts.onChange(files); },
      render: render
    };
  };

  /* -- read a File into Uint8Array ------------------------------------ */
  PN.readBytes = function (file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(new Uint8Array(fr.result)); };
      fr.onerror = reject;
      fr.readAsArrayBuffer(file);
    });
  };

  /* -- parse page-range string like "1-3, 5, 8-10" -> [0-based] -------- */
  PN.parseRanges = function (str, total) {
    var out = [];
    (str || "").split(",").forEach(function (part) {
      part = part.trim(); if (!part) return;
      var m = /^(\d+)\s*-\s*(\d+)$/.exec(part);
      if (m) {
        var a = parseInt(m[1], 10), b = parseInt(m[2], 10);
        if (a > b) { var t = a; a = b; b = t; }
        for (var i = a; i <= b; i++) if (i >= 1 && i <= total) out.push(i - 1);
      } else if (/^\d+$/.test(part)) {
        var n = parseInt(part, 10);
        if (n >= 1 && n <= total) out.push(n - 1);
      }
    });
    return out;
  };

  /* -- toggle result panel -------------------------------------------- */
  PN.showResult = function (panel, html) {
    if (!panel) return;
    if (html) panel.innerHTML = html;
    panel.classList.add("show");
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  /* -- HTML -> PDF (preserves <style>, paginates, off-screen render) ---- */
  PN.renderHtmlToPdf = function (html, opts) {
    opts = opts || {};
    if (!window.html2pdf) return Promise.reject(new Error("PDF engine not loaded"));
    var width = opts.width || 760;
    // Parse as a full document so <style>/<link> in <head> are preserved.
    var parsed = new DOMParser().parseFromString(html, "text/html");
    var wrap = document.createElement("div");
    wrap.style.cssText = "position:absolute;left:-9999px;top:0;width:" + width + "px;background:#ffffff;color:#000;";
    if (parsed.head) {
      Array.prototype.forEach.call(parsed.head.querySelectorAll('style,link[rel="stylesheet"]'),
        function (n) { wrap.appendChild(n.cloneNode(true)); });
    }
    var bodyNode = (parsed.body && parsed.body.childNodes.length) ? parsed.body : parsed.documentElement;
    Array.prototype.forEach.call(bodyNode.childNodes, function (n) { wrap.appendChild(n.cloneNode(true)); });
    document.body.appendChild(wrap);

    var config = {
      margin: opts.margin != null ? opts.margin : 10,
      filename: opts.filename || "document-pdfnest.pdf",
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", scrollX: 0, scrollY: 0, windowWidth: width },
      jsPDF: { unit: "mm", format: opts.format || "a4", orientation: opts.orientation || "portrait" },
      pagebreak: { mode: ["css", "legacy"] }
    };
    function cleanup() { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
    return html2pdf().set(config).from(wrap).save().then(cleanup, function (e) { cleanup(); throw e; });
  };

  /* -- HTML -> PDF via the browser's native print engine (rock solid) ---
     Opens the print dialog with the content rendered at full fidelity.
     The user chooses "Save as PDF". Never produces a blank page.        */
  // Load HTML into a hidden same-origin iframe via a Blob URL (robust for
  // multi-MB documents, unlike document.write) and wait until layout, images
  // and fonts are ready. Resolves {win, cleanup} — cleanup removes the iframe
  // and revokes the URL.
  // ---- reading text files ------------------------------------------------------
  // Old .htm files (Word's "Save as Web Page", legacy report exports) are often
  // saved as Windows-1252 or another pre-Unicode encoding. Read as UTF-8, their
  // curly quotes, dashes and accented letters turn into "\uFFFD" marks. So: honour
  // a byte-order mark, then the charset the file declares, then UTF-8, and fall
  // back to Windows-1252 when the bytes are not valid UTF-8.
  PN.decodeTextBytes = function (buf) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf), enc = "";
    if (b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) enc = "utf-8";
    else if (b[0] === 0xFF && b[1] === 0xFE) enc = "utf-16le";
    else if (b[0] === 0xFE && b[1] === 0xFF) enc = "utf-16be";
    if (!enc) {
      var head = "", n = Math.min(b.length, 4096);
      for (var i = 0; i < n; i++) head += String.fromCharCode(b[i]);
      var m = /<meta[^>]+charset\s*=\s*["']?\s*([a-z0-9_:.\-]+)/i.exec(head);
      if (m) enc = m[1].toLowerCase();
      // a tag that could be read as plain bytes cannot be inside a UTF-16 file, whatever it says
      if (/^(utf-16|unicode|ucs-2|csunicode|iso-10646-ucs-2)/.test(enc)) enc = "";
    }
    if (enc && enc !== "utf-8" && enc !== "utf8") {
      try { return { text: new TextDecoder(enc).decode(b), encoding: enc }; } catch (e) { /* unknown label */ }
    }
    try { return { text: new TextDecoder("utf-8", { fatal: true }).decode(b), encoding: "utf-8" }; }
    catch (e) { return { text: new TextDecoder("windows-1252").decode(b), encoding: "windows-1252" }; }
  };
  PN.readTextFile = function (file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(PN.decodeTextBytes(fr.result)); };
      fr.onerror = function () { reject(fr.error || new Error("Could not read the file")); };
      fr.readAsArrayBuffer(file);
    });
  };

  PN.prepareHtmlFrame = function (html, opts) {
    opts = opts || {};
    var marginMm = (opts.margin != null ? opts.margin : 12);
    var fmt = (String(opts.format || "a4").toLowerCase() === "letter") ? "Letter" : "A4";
    var orient = opts.orientation === "landscape" ? " landscape" : "";
    var pageCss = "<style>@page{size:" + fmt + orient + ";margin:" + marginMm + "mm}" +
      "html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>";
    var isFull = /<html[\s>]/i.test(html);
    var fullDoc;
    if (isFull) {
      if (/<head[\s>]/i.test(html)) fullDoc = html.replace(/<head([^>]*)>/i, "<head$1>" + pageCss);
      else fullDoc = html.replace(/<html([^>]*)>/i, "<html$1><head>" + pageCss + "</head>");
    } else {
      fullDoc = "<!DOCTYPE html><html><head><meta charset='utf-8'>" + pageCss + "</head><body>" + html + "</body></html>";
    }
    var url = URL.createObjectURL(new Blob([fullDoc], { type: "text/html;charset=utf-8" }));
    var iframe = document.createElement("iframe");
    iframe.style.cssText = "position:fixed;left:-10000px;top:0;width:820px;height:1160px;border:0;";
    var cleaned = false;
    function cleanup() {
      if (cleaned) return; cleaned = true;
      URL.revokeObjectURL(url);
      setTimeout(function () { if (iframe.parentNode) iframe.parentNode.removeChild(iframe); }, 800);
    }
    return new Promise(function (resolve, reject) {
      var settled = false;
      var failTimer = setTimeout(function () { // hard stop: never leave the caller hanging
        if (settled) return; settled = true; cleanup();
        reject(new Error("timeout loading HTML"));
      }, 60000);
      iframe.onload = function () {
        var win = iframe.contentWindow, doc = win.document;
        // wait for images (bounded) and fonts, then one paint frame
        var imgs = Array.prototype.slice.call(doc.images || []);
        var waits = imgs.map(function (im) {
          if (im.complete) return Promise.resolve();
          return new Promise(function (r) { im.onload = im.onerror = r; setTimeout(r, 8000); });
        });
        if (doc.fonts && doc.fonts.ready) waits.push(doc.fonts.ready.catch(function () {}));
        Promise.all(waits).then(function () {
          // NOTE: requestAnimationFrame never fires in an offscreen iframe
          // (no paint frames are scheduled) — force a layout pass instead.
          void doc.body.scrollHeight;
          setTimeout(function () {
            if (settled) return; settled = true; clearTimeout(failTimer);
            resolve({ win: win, cleanup: cleanup });
          }, 120);
        });
      };
      iframe.src = url;
      document.body.appendChild(iframe);
    });
  };

  PN.printHtmlAsPdf = function (html, opts) {
    return PN.prepareHtmlFrame(html, opts).then(function (frame) {
      try {
        frame.win.focus();
        frame.win.onafterprint = frame.cleanup;
        frame.win.print();
        setTimeout(frame.cleanup, 120000);
        return true;
      } catch (e) { frame.cleanup(); return false; }
    }).catch(function () { return false; });
  };

  /* -- Direct PDF download from HTML (real text, no print dialog) ----------
     pdfmake + html-to-pdfmake are loaded on first use. The bundled font
     (Roboto) covers Latin, Greek and Cyrillic; other scripts fall back to the
     browser's print-to-PDF, which can use the system's fonts. */
  var LIBS = {
    pdfmake: "https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/pdfmake.min.js",
    vfs: "https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/vfs_fonts.min.js",
    h2p: "https://cdn.jsdelivr.net/npm/html-to-pdfmake@2.6.2/browser.js"
  };
  PN.loadScript = function (src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script"); s.src = src; s.async = true;
      s.onload = resolve; s.onerror = function () { reject(new Error("Could not load " + src)); };
      document.head.appendChild(s);
    });
  };
  var PAGE = { a4: [595.28, 841.89], letter: [612, 792] };
  var UNSUPPORTED_SCRIPT = /[֐-ࣿऀ-෿฀-࿿ᄀ-ᇿ⺀-鿿가-힯豈-﫿ﹰ-﻿]/;

  function fitNodes(node, avail) {
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) { var r = fitNodes(node[i], avail); if (r === null) { node.splice(i, 1); i--; } else node[i] = r; }
      return node;
    }
    if (!node || typeof node !== "object") return node;
    delete node.font;
    if (node.image) {
      if (!/^data:image\/(png|jpe?g);/i.test(node.image)) return { text: node.alt ? "[" + node.alt + "]" : "", italics: true, color: "#777777" };
      delete node.height; if (!node.width || node.width > avail) { delete node.width; node.fit = [avail, 700]; }
    }
    if (node.table && node.table.body) {
      var first = node.table.body[0] || [], cols = 0;
      first.forEach(function (c) { cols += (c && c.colSpan) || 1; });
      if (cols) node.table.widths = Array(cols).fill("*");
      if (cols > 6) node.fontSize = cols > 10 ? 6.5 : 8;
      node.table.body.forEach(function (row) { row.forEach(function (cell) { fitNodes(cell, avail / Math.max(cols, 1)); }); });
    }
    ["stack", "columns", "ul", "ol", "text"].forEach(function (k) { if (Array.isArray(node[k])) fitNodes(node[k], avail); });
    return node;
  }

  PN.htmlToPdfBytes = async function (html, opts) {
    opts = opts || {};
    if (!window.pdfMake) await PN.loadScript(LIBS.pdfmake);
    if (!window.pdfMake.vfs || !Object.keys(window.pdfMake.vfs).length) await PN.loadScript(LIBS.vfs);
    if (!window.htmlToPdfmake) await PN.loadScript(LIBS.h2p);
    var dom = new DOMParser().parseFromString(html, "text/html");
    var title = (opts.title || (dom.title || "")).trim();
    Array.prototype.forEach.call(dom.querySelectorAll("script,style,link,meta,title,noscript,iframe,object,embed,svg"), function (e) { e.remove(); });
    // ids must be unique for pdfmake (SheetJS repeats them per sheet); only the bundled font is available
    Array.prototype.forEach.call(dom.querySelectorAll("[id]"), function (e) { e.removeAttribute("id"); });
    var land = opts.orientation === "landscape", size = PAGE[(opts.format || "a4").toLowerCase()] || PAGE.a4;
    var m = Math.max(14, (parseFloat(opts.margin) || 0) * 2.835);
    var avail = (land ? size[1] : size[0]) - 2 * m;
    var content = fitNodes(window.htmlToPdfmake(dom.body ? dom.body.innerHTML : html, { window: window, removeExtraBlanks: true, ignoreStyles: ["font-family"] }), avail);
    var dd = {
      pageSize: (opts.format || "a4").toUpperCase(), pageOrientation: land ? "landscape" : "portrait",
      pageMargins: [m, m, m, m], content: content,
      defaultStyle: { fontSize: 10.5, lineHeight: 1.2 },
      info: { title: title || "Document", creator: "PDFNest", producer: "PDFNest" }
    };
    // pdfmake reports some failures as unhandled promise rejections rather than
    // throwing; catch those (and stalls) so the caller can fall back to print.
    return new Promise(function (resolve, reject) {
      var settled = false;
      function finish(err, val) {
        if (settled) return; settled = true; clearTimeout(timer); window.removeEventListener("unhandledrejection", onRej);
        if (err) reject(err); else resolve(val);
      }
      function onRej(ev) { ev.preventDefault(); finish(ev.reason instanceof Error ? ev.reason : new Error(String(ev.reason))); }
      var timer = setTimeout(function () { finish(new Error("PDF build timed out")); }, 45000);
      window.addEventListener("unhandledrejection", onRej);
      try { window.pdfMake.createPdf(dd).getBuffer(function (buf) { finish(null, new Uint8Array(buf)); }); } catch (e) { finish(e); }
    });
  };

  // Notice under the status line offering the print route (exact CSS / other scripts)
  PN.pdfNotice = function (html, opts, msg) {
    var anchor = opts.statusEl || document.body, el = document.getElementById("pn-pdf-notice");
    if (!el) { el = document.createElement("div"); el.id = "pn-pdf-notice"; el.className = "hint"; el.style.cssText = "text-align:center;margin-top:8px"; }
    anchor.insertAdjacentElement(anchor === document.body ? "beforeend" : "afterend", el);
    el.innerHTML = msg + ' <button type="button" class="btn btn--ghost" style="padding:4px 12px;font-size:.85rem;margin-left:6px">Print → Save as PDF instead</button>';
    el.querySelector("button").onclick = function () { PN.printHtmlAsPdf(html, opts); };
  };

  PN.savePdf = async function (html, opts) {
    opts = opts || {};
    var text = (new DOMParser().parseFromString(html, "text/html").body || {}).textContent || "";
    if (UNSUPPORTED_SCRIPT.test(text)) {
      PN.pdfNotice(html, opts, "This document uses a script the quick PDF font can’t display, so use your browser’s print dialog and choose “Save as PDF”.");
      PN.printHtmlAsPdf(html, opts);
      return { ok: false, method: "print" };
    }
    try {
      var bytes = await PN.htmlToPdfBytes(html, opts);
      PN.downloadBytes(bytes, opts.filename || "document-pdfnest.pdf", "application/pdf");
      PN.pdfNotice(html, opts, "PDF downloaded" + (opts.simplified ? " with a simplified layout." : ".") + " Need pixel-exact styling?");
      return { ok: true, method: "download", bytes: bytes };
    } catch (e) {
      console.error(e);
      PN.pdfNotice(html, opts, "The PDF couldn’t be built directly in this browser.");
      return { ok: false, method: "error" };
    }
  };


  // ---- photo orientation -------------------------------------------------------
  // Phone cameras store a portrait photo sideways and add an EXIF "Orientation"
  // flag telling viewers how to turn it. A JPEG placed in a PDF byte-for-byte
  // (which keeps full quality) loses that flag, so we read it and turn the image
  // on the page instead. Returns 1 (upright) to 8.
  PN.jpegOrientation = function (b) {
    try {
      if (!b || b[0] !== 0xFF || b[1] !== 0xD8) return 1;
      var i = 2, n = b.length;
      while (i + 4 < n) {
        if (b[i] !== 0xFF) return 1;
        while (b[i + 1] === 0xFF && i + 4 < n) i++;                     // fill bytes
        var m = b[i + 1], len = (b[i + 2] << 8) | b[i + 3];
        if (m === 0xDA || m === 0xD9) return 1;                         // picture data: no EXIF before it
        if (m === 0xE1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) {
          var t = i + 10, le = b[t] === 0x49;
          var u16 = function (o) { return le ? (b[o] | (b[o + 1] << 8)) : ((b[o] << 8) | b[o + 1]); };
          var u32 = function (o) { return (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) : ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3])) >>> 0; };
          if (u16(t + 2) !== 42) return 1;
          var ifd = t + u32(t + 4), count = u16(ifd);
          for (var k = 0; k < count; k++) {
            var e = ifd + 2 + k * 12; if (e + 12 > n) break;
            if (u16(e) === 0x0112) { var v = u16(e + 8); return v >= 1 && v <= 8 ? v : 1; }
          }
          return 1;
        }
        i += 2 + len;
      }
    } catch (err) {}
    return 1;
  };

  // Size an embedded image will be shown at, after its orientation is applied.
  PN.orientedSize = function (embedded, orientation) {
    var turned = orientation === 6 || orientation === 8;
    return { width: turned ? embedded.height : embedded.width, height: turned ? embedded.width : embedded.height };
  };

  // Draw an embedded image so it fills the box (x, y, w, h) upright. Handles the
  // three rotations cameras use (3, 6, 8); mirrored orientations are converted
  // before embedding by the caller.
  PN.drawOriented = function (page, embedded, x, y, w, h, orientation) {
    var deg = window.PDFLib.degrees;
    if (orientation === 6) page.drawImage(embedded, { x: x, y: y + h, width: h, height: w, rotate: deg(-90) });
    else if (orientation === 8) page.drawImage(embedded, { x: x + w, y: y, width: h, height: w, rotate: deg(90) });
    else if (orientation === 3) page.drawImage(embedded, { x: x + w, y: y + h, width: w, height: h, rotate: deg(180) });
    else page.drawImage(embedded, { x: x, y: y, width: w, height: h });
  };

  window.PN = PN;
})();
