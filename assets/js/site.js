/* ==========================================================================
   PDFNest — site.js
   Injects shared header + footer on every page, handles mobile nav.
   Single source of truth for navigation = great for maintenance + SEO.
   ========================================================================== */
(function () {
  "use strict";

  // Absolute root paths so the injected header/footer work at any depth
  // (/, /tools/x.html, /blog/, /blog/slug/). Site is served from the domain root.
  var ROOT = "/";

  // ---------------------------------------------------------------------
  // MONETIZATION & ANALYTICS — paste your IDs here once, applies to EVERY
  // page automatically. Leave blank to disable. See SETUP-MONETIZATION.md.
  // ---------------------------------------------------------------------
  var CONFIG = {
    ADSENSE_PUB_ID: "",                 // ads are switched off (2027-01-01). To turn them on, put the full "ca-pub-" + 16 digit AdSense ID here
    GA4_ID: "",                         // from Google Analytics, e.g. "G-XXXXXXXXXX"
    GADS_ID: "AW-16669053935"           // from Google Ads, e.g. "AW-XXXXXXXXXX"
  };

  function injectThirdParty() {
    var head = document.head || document.getElementsByTagName("head")[0];
    // Google AdSense loader (enables Auto Ads + serves as site verification)
    if (CONFIG.ADSENSE_PUB_ID) {
      var ad = document.createElement("script");
      ad.async = true;
      ad.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + CONFIG.ADSENSE_PUB_ID;
      ad.crossOrigin = "anonymous";
      head.appendChild(ad);
    }
    // Google tag (gtag.js) — shared loader for Google Analytics 4 and/or Google Ads.
    // Loads the gtag.js library once, then registers each configured ID.
    if (CONFIG.GA4_ID || CONFIG.GADS_ID) {
      if (!window.gtag) {
        var gt = document.createElement("script");
        gt.async = true;
        gt.src = "https://www.googletagmanager.com/gtag/js?id=" + (CONFIG.GA4_ID || CONFIG.GADS_ID);
        head.appendChild(gt);
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag("js", new Date());
      }
      if (CONFIG.GA4_ID) window.gtag("config", CONFIG.GA4_ID);
      if (CONFIG.GADS_ID) window.gtag("config", CONFIG.GADS_ID);
    }
  }

  // Third-party tag scripts are heavy (gtag alone is about 170 KB) and keep a slow
  // phone busy, so they wait until the page has finished loading and the browser
  // is idle. The page itself (about 25 KB) is usable long before they arrive.
  function scheduleThirdParty() {
    var done = false;
    function go() { if (done) return; done = true; injectThirdParty(); }
    function whenIdle() {
      if ("requestIdleCallback" in window) window.requestIdleCallback(go, { timeout: 3000 });
      else setTimeout(go, 1000);
    }
    function afterLoad() { setTimeout(whenIdle, 3000); }
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad);
  }

  // -- Tool registry (shared everywhere) ---------------------------------
  var TOOLS = [
    { slug: "merge-pdf",     name: "Merge PDF",     color: "var(--c-merge)",    short: "Combine PDFs into one", tag: "M" },
    { slug: "split-pdf",     name: "Split PDF",     color: "var(--c-split)",    short: "Extract or split pages", tag: "S" },
    { slug: "compress-pdf",  name: "Compress PDF",  color: "var(--c-compress)", short: "Shrink PDF file size",   tag: "C" },
    { slug: "rotate-pdf",    name: "Rotate PDF",    color: "var(--c-rotate)",   short: "Rotate pages permanently", tag: "R" },
    { slug: "jpg-to-pdf",    name: "JPG to PDF",    color: "var(--c-jpg2pdf)",  short: "Images into a PDF",      tag: "J" },
    { slug: "pdf-to-jpg",    name: "PDF to JPG",    color: "var(--c-pdf2jpg)",  short: "Pages into images",      tag: "P" },
    { slug: "watermark-pdf", name: "Watermark PDF", color: "var(--c-water)",    short: "Stamp text on pages",    tag: "W" },
    { slug: "page-numbers",  name: "Page Numbers",  color: "var(--c-pages)",    short: "Add page numbers",       tag: "#" },
    { slug: "pdf-to-text",     name: "PDF to Text",     color: "var(--c-pdf2txt)",  short: "Extract text from a PDF",   tag: "TX" },
    { slug: "pdf-to-png",      name: "PDF to PNG",      color: "var(--c-pdf2png)",  short: "Pages to PNG images",       tag: "PN" },
    { slug: "remove-pdf-pages",name: "Remove Pages",    color: "var(--c-rmpages)",  short: "Delete pages from a PDF",   tag: "✕"  },
    { slug: "pdf-to-html",     name: "PDF to HTML",     color: "var(--c-pdf2html)", short: "Convert a PDF to HTML",     tag: "PH" },
    { slug: "html-to-pdf",     name: "HTML to PDF",     color: "var(--c-html2pdf)", short: "Convert HTML to a PDF",     tag: "HP" },
    { slug: "htm-to-pdf",      name: "HTM to PDF",      color: "var(--c-html2pdf)", short: "Convert a .htm file to PDF", tag: "HM" },
    { slug: "markdown-to-pdf", name: "Markdown to PDF", color: "var(--c-md2pdf)",   short: "Markdown into a PDF",       tag: "MD" },
    { slug: "html-editor",     name: "HTML Editor",     color: "var(--c-htmledit)", short: "Live HTML editor & preview",tag: "ED" },
    { slug: "protect-pdf",     name: "Protect PDF",     color: "var(--c-protect)",  short: "Add a password to a PDF",   tag: "LK" },
    { slug: "unlock-pdf",      name: "Unlock PDF",      color: "var(--c-unlock)",   short: "Remove a PDF password",     tag: "UL" },
    { slug: "pdf-to-image",    name: "PDF to Image",    color: "var(--c-pdf2jpg)",  short: "PDF pages to JPG/PNG",      tag: "IMG" },
    { slug: "image-to-pdf",    name: "Image to PDF",    color: "var(--c-jpg2pdf)",  short: "JPG/PNG/WebP to PDF",       tag: "IP" },
    { slug: "png-to-pdf",      name: "PNG to PDF",      color: "var(--c-pdf2png)",  short: "PNG images into a PDF",     tag: "NP" },
    { slug: "image-to-text",   name: "Image to Text",   color: "var(--c-pdf2txt)",  short: "OCR images & scans to text",tag: "OCR" },
    { slug: "organize-pdf",    name: "Organize PDF",    color: "var(--c-pages)",    short: "Reorder, rotate, delete pages", tag: "ORG" },
    { slug: "ocr-pdf",         name: "OCR PDF",         color: "var(--c-pdf2txt)",  short: "Make a scanned PDF searchable", tag: "OP" },
    { slug: "edit-pdf",        name: "Edit PDF",        color: "var(--c-water)",    short: "Annotate, draw, sign a PDF",   tag: "EP" },
    { slug: "translate-pdf",   name: "Translate PDF",   color: "var(--c-md2pdf)",   short: "Translate PDF text",           tag: "TR" },
    { slug: "word-to-pdf",     name: "Word to PDF",     color: "var(--c-word)",     short: "Convert DOCX to PDF",          tag: "WP" },
    { slug: "excel-to-pdf",    name: "Excel to PDF",    color: "var(--c-excel)",    short: "Convert XLSX/CSV to PDF",      tag: "XP" },
    { slug: "pdf-to-ppt",      name: "PDF to PowerPoint", color: "var(--c-ppt)",    short: "Convert PDF to PPTX slides",   tag: "PP" },
    { slug: "sign-pdf",        name: "Sign PDF",        color: "var(--c-sign)",     short: "Add your signature to a PDF",  tag: "SG" },
    { slug: "compress-image",  name: "Compress Image",  color: "var(--c-imgcomp)",  short: "Shrink JPG/PNG/WebP size",     tag: "CM" },
    { slug: "convert-image",   name: "Convert Image",   color: "var(--c-imgconv)",  short: "JPG/PNG/WebP converter",       tag: "CV" },
    { slug: "image-to-html",   name: "Image to HTML",   color: "var(--c-img2html)", short: "OCR an image into HTML",       tag: "IH" },
    { slug: "rotate-image",    name: "Rotate Image",    color: "var(--c-imgrot)",   short: "Rotate & flip JPG/PNG/WebP",   tag: "RI" },
    { slug: "resize-image",    name: "Resize Image",    color: "var(--c-imgresz)",  short: "Resize by pixels or percent",  tag: "RS" },
    { slug: "crop-image",      name: "Crop Image",      color: "var(--c-imgcrop)",  short: "Crop a photo or screenshot",   tag: "CR" },
    { slug: "zip-files",       name: "Create ZIP",      color: "var(--c-zip)",      short: "Zip files or a folder",        tag: "Z" },
    { slug: "unzip-files",     name: "Unzip",           color: "var(--c-unzip)",    short: "Open a ZIP & extract files",   tag: "UZ" },
    { slug: "crop-pdf",         name: "Crop PDF",        color: "var(--c-crop)",     short: "Trim PDF page margins",        tag: "CP" },
    { slug: "flatten-pdf",      name: "Flatten PDF",     color: "var(--c-flatten)",  short: "Lock form fields into the page",  tag: "FL" },
    { slug: "grayscale-pdf",    name: "PDF to Black & White",  color: "var(--c-gray)",     short: "Grayscale or B&W PDF",         tag: "BW" },
    { slug: "pdf-metadata",     name: "PDF Metadata",    color: "var(--c-meta)",     short: "View, edit or strip properties",  tag: "MT" }
  ];
  window.PDFNEST_TOOLS = TOOLS;
  window.PDFNEST_ROOT = ROOT;

  function toolUrl(slug) { return ROOT + "tools/" + slug + ".html"; }

  // -- Categories ----------------------------------------------------------
  // One source of truth for grouping: the header menu, the footer and the
  // homepage filter all read this. Order inside a group = most used first.
  // A tool missing from every group still appears, appended to the last one.
  var CATS = [
    { id: "organize", name: "Organize PDF", slugs: ["merge-pdf", "split-pdf", "organize-pdf", "remove-pdf-pages", "rotate-pdf", "crop-pdf", "page-numbers"] },
    { id: "edit", name: "Edit & sign", slugs: ["edit-pdf", "sign-pdf", "watermark-pdf", "flatten-pdf", "pdf-metadata", "translate-pdf"] },
    { id: "optimize", name: "Optimize & secure", slugs: ["compress-pdf", "ocr-pdf", "protect-pdf", "unlock-pdf", "grayscale-pdf"] },
    { id: "from-pdf", name: "Convert from PDF", slugs: ["pdf-to-jpg", "pdf-to-png", "pdf-to-image", "pdf-to-text", "pdf-to-ppt", "pdf-to-html"] },
    { id: "to-pdf", name: "Convert to PDF", slugs: ["jpg-to-pdf", "image-to-pdf", "png-to-pdf", "word-to-pdf", "excel-to-pdf", "html-to-pdf", "htm-to-pdf", "markdown-to-pdf"] },
    { id: "files", name: "Images & files", slugs: ["compress-image", "resize-image", "convert-image", "crop-image", "rotate-image", "image-to-text", "image-to-html", "html-editor", "zip-files", "unzip-files"] }
  ];
  var toolBySlug = {};
  TOOLS.forEach(function (t) { toolBySlug[t.slug] = t; });
  (function () {
    var placed = {};
    CATS.forEach(function (c) {
      c.tools = [];
      c.slugs.forEach(function (s) { if (toolBySlug[s] && !placed[s]) { c.tools.push(toolBySlug[s]); placed[s] = true; } });
    });
    TOOLS.forEach(function (t) { if (!placed[t.slug]) CATS[CATS.length - 1].tools.push(t); });
    CATS.forEach(function (c) { c.tools.forEach(function (t) { t.cat = c.id; }); });
  })();
  window.PDFNEST_CATS = CATS;
  function catById(id) { for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i]; return null; }
  function escHtml(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  // -- Header ------------------------------------------------------------
  // Mega menu: four columns of grouped tools instead of one 42-item list.
  var MEGA_COLS = [["organize", "optimize"], ["edit", "from-pdf"], ["to-pdf"], ["files"]];
  var dropdownItems = MEGA_COLS.map(function (col) {
    return '<div class="mega__col">' + col.map(function (id) {
      var c = catById(id);
      return '<div class="mega__group"><p class="mega__title">' + escHtml(c.name) + '</p>' + c.tools.map(function (t) {
        return '<a href="' + toolUrl(t.slug) + '"><span class="dot" style="background:' + t.color + '">' + t.tag + '</span>' + escHtml(t.name) + '</a>';
      }).join("") + '</div>';
    }).join("") + '</div>';
  }).join("") + '<a class="mega__all" href="' + ROOT + 'index.html#tools">Browse all ' + TOOLS.length + ' tools by category →</a>';

  var logo =
    '<svg class="brand__logo" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<rect x="3" y="3" width="34" height="34" rx="9" fill="#6c5ce7"/>' +
    '<path d="M13 11h9l6 6v12a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2z" fill="#fff"/>' +
    '<path d="M22 11v6h6" fill="#d8d3fb"/>' +
    '<text x="19.5" y="28" font-size="8.5" font-family="Arial" font-weight="700" fill="#6c5ce7" text-anchor="middle">PDF</text>' +
    '</svg>';

  var header =
    '<header class="site-header"><div class="container"><nav class="nav" aria-label="Main">' +
      '<a class="brand" href="' + ROOT + 'index.html">' + logo +
        '<span class="brand__name">PDF<b>Nest</b></span></a>' +
      '<button class="nav__toggle" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
      '<ul class="nav__links">' +
        '<li class="has-dropdown"><a class="dropdown__trigger" href="' + ROOT + 'index.html#tools" aria-haspopup="true" aria-expanded="false">All Tools ▾</a>' +
          '<div class="dropdown mega">' + dropdownItems + '</div></li>' +
        '<li><a href="' + toolUrl("merge-pdf") + '">Merge</a></li>' +
        '<li><a href="' + toolUrl("split-pdf") + '">Split</a></li>' +
        '<li><a href="' + toolUrl("compress-pdf") + '">Compress</a></li>' +
        '<li><a href="' + ROOT + 'blog/">Blog</a></li>' +
        '<li><a href="' + ROOT + 'about.html">About</a></li>' +
      '</ul>' +
    '</nav></div></header>';

  // -- Footer ------------------------------------------------------------
  // Footer: three short, balanced columns of the most-used tools plus a link
  // to the full categorised list, instead of one 34-item column.
  var FOOT_COLS = [
    ["PDF tools", ["merge-pdf", "split-pdf", "compress-pdf", "edit-pdf", "sign-pdf", "organize-pdf", "protect-pdf"]],
    ["Convert", ["pdf-to-jpg", "jpg-to-pdf", "word-to-pdf", "excel-to-pdf", "pdf-to-ppt", "pdf-to-text", "html-to-pdf"]],
    ["Images & files", ["compress-image", "resize-image", "convert-image", "image-to-text", "crop-image", "zip-files"]]
  ];
  function footCol(slugs) {
    return slugs.filter(function (s) { return toolBySlug[s]; }).map(function (s) {
      return '<li><a href="' + toolUrl(s) + '">' + escHtml(toolBySlug[s].name) + '</a></li>';
    }).join("");
  }

  var footer =
    '<footer class="site-footer"><div class="container">' +
      '<div class="footer-grid">' +
        '<div class="footer-about">' +
          '<a class="brand" href="' + ROOT + 'index.html">' + logo + '<span class="brand__name">PDF<b>Nest</b></span></a>' +
          '<p>Free online PDF tools that work right in your browser. Your files never leave your device — 100% private and secure.</p>' +
        '</div>' +
        FOOT_COLS.map(function (c, i) {
          return '<div><h4>' + escHtml(c[0]) + '</h4><ul>' + footCol(c[1]) +
            (i === FOOT_COLS.length - 1 ? '<li><a class="footer-all" href="' + ROOT + 'index.html#tools">All ' + TOOLS.length + ' tools →</a></li>' : '') +
            '</ul></div>';
        }).join("") +
        '<div><h4>Company</h4><ul>' +
          '<li><a href="' + ROOT + 'blog/">Blog</a></li>' +
          '<li><a href="' + ROOT + 'about.html">About</a></li>' +
          '<li><a href="' + ROOT + 'contact.html">Contact</a></li>' +
          '<li><a href="' + ROOT + 'privacy.html">Privacy Policy</a></li>' +
          '<li><a href="' + ROOT + 'terms.html">Terms of Use</a></li>' +
        '</ul></div>' +
      '</div>' +
      '<div class="footer-bottom">' +
        '<span>© ' + new Date().getFullYear() + ' PDFNest. All rights reserved.</span>' +
        '<span>Made with care • Files processed locally in your browser.</span>' +
      '</div>' +
    '</div></footer>';

  // -- Per-tool-page enrichment ------------------------------------------
  // Older tool pages shipped with only FAQ schema and no breadcrumb. This
  // brings every tool page up to the standard of the pages Google already
  // indexed: a visible breadcrumb + BreadcrumbList + SoftwareApplication
  // structured data. Generated from the TOOLS registry so each is distinct.
  function enrichToolPage() {
    var m = location.pathname.match(/\/tools\/([a-z0-9-]+)\.html$/i);
    if (!m) return;
    var slug = m[1], tool = null;
    for (var i = 0; i < TOOLS.length; i++) { if (TOOLS[i].slug === slug) { tool = TOOLS[i]; break; } }
    if (!tool) return;
    var absUrl = "https://getpdfnest.com/tools/" + slug + ".html";

    // Visible breadcrumb — only if the page doesn't already have one.
    if (!document.querySelector(".breadcrumb")) {
      var hdr = document.querySelector(".site-header");
      if (hdr && hdr.parentNode) {
        var wrap = document.createElement("div");
        wrap.className = "container";
        wrap.innerHTML = '<nav class="breadcrumb"><a href="/">Home</a><span>›</span>' + tool.name + '</nav>';
        hdr.parentNode.insertBefore(wrap, hdr.nextSibling);
      }
    }

    // Structured data — add only the types not already present on the page.
    var existing = "";
    var blocks = document.querySelectorAll('script[type="application/ld+json"]');
    for (var j = 0; j < blocks.length; j++) existing += blocks[j].textContent;
    var add = [];
    if (existing.indexOf("BreadcrumbList") === -1) {
      add.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://getpdfnest.com/" },
        { "@type": "ListItem", "position": 2, "name": tool.name, "item": absUrl }
      ]});
    }
    if (existing.indexOf("SoftwareApplication") === -1) {
      add.push({ "@context": "https://schema.org", "@type": "SoftwareApplication", "name": "PDFNest " + tool.name,
        "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any (web browser)", "url": absUrl,
        "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
        "featureList": [tool.short, "No watermark", "No upload — runs in your browser"] });
    }
    for (var k = 0; k < add.length; k++) {
      var s = document.createElement("script");
      s.type = "application/ld+json";
      s.textContent = JSON.stringify(add[k]);
      document.head.appendChild(s);
    }
  }

  // -- Motion: scroll reveals, stagger, header elevation ------------------
  // Only enabled when JS runs and the visitor allows motion; content is
  // never hidden for crawlers or reduced-motion users.
  function initMotion() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("pn-motion");

    var targets = document.querySelectorAll(
      ".tool-card, .post-card, .step, .feature, .related > a, .faq details, .cta-box, .section .center"
    );
    var counts = []; // per-parent stagger counters
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.add("in");
          io.unobserve(entries[i].target);
        }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

    try {
      Array.prototype.forEach.call(targets, function (el) {
        var parent = el.parentNode, rec = null;
        for (var i = 0; i < counts.length; i++) if (counts[i].p === parent) rec = counts[i];
        if (!rec) { rec = { p: parent, n: 0 }; counts.push(rec); }
        el.style.setProperty("--rv", Math.min(rec.n, 7) * 55 + "ms");
        rec.n++;
        el.classList.add("reveal");
        io.observe(el);
      });
    } catch (e) {
      // If anything goes wrong, never leave content hidden.
      Array.prototype.forEach.call(document.querySelectorAll(".reveal"), function (el) { el.classList.add("in"); });
    }

    // Failsafe for environments where IntersectionObserver exists but never
    // fires (odd webviews, prerenderers): in a working browser the above-fold
    // elements reveal instantly, so zero reveals after 1.5s means IO is dead —
    // show everything rather than leave the page blank.
    setTimeout(function () {
      if (!document.querySelector(".reveal.in")) {
        Array.prototype.forEach.call(document.querySelectorAll(".reveal"), function (el) { el.classList.add("in"); });
      }
    }, 1500);

    var hdr = document.querySelector(".site-header");
    if (hdr) {
      var onScroll = function () { hdr.classList.toggle("scrolled", (window.scrollY || 0) > 6); };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
  }

  // -- Inject ------------------------------------------------------------
  function inject() {
    scheduleThirdParty();
    var h = document.getElementById("site-header");
    var f = document.getElementById("site-footer");
    if (h) h.outerHTML = header; else document.body.insertAdjacentHTML("afterbegin", header);
    if (f) f.outerHTML = footer; else document.body.insertAdjacentHTML("beforeend", footer);

    var toggle = document.querySelector(".nav__toggle");
    var links = document.querySelector(".nav__links");
    if (toggle && links) {
      toggle.addEventListener("click", function () {
        var open = links.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    // On phones the tool menu is a collapsible section rather than a 42-link wall.
    var trig = document.querySelector(".dropdown__trigger"), dd = trig && trig.parentNode;
    if (trig && dd) {
      trig.addEventListener("click", function (e) {
        if (!toggle || toggle.offsetParent === null) return;   // desktop: normal link to the homepage grid
        e.preventDefault();
        var open = dd.classList.toggle("open");
        trig.setAttribute("aria-expanded", open ? "true" : "false");
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && dd.contains(document.activeElement)) { document.activeElement.blur(); }
      });
    }

    enrichToolPage();
    initToolFilter();
    initMotion();

    // Offline support: tools keep working without a connection once used
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
    }
  }

  // -- Homepage tool finder: category chips + search over the static cards --
  function initToolFilter() {
    var input = document.getElementById("toolSearch");
    if (!input) return;
    var chips = Array.prototype.slice.call(document.querySelectorAll(".tool-chips .chip"));
    var groups = Array.prototype.slice.call(document.querySelectorAll(".tool-group"));
    var empty = document.getElementById("toolEmpty"), active = "all";
    groups.forEach(function (g) {
      Array.prototype.forEach.call(g.querySelectorAll(".tool-card"), function (c) {
        c.setAttribute("data-text", (c.textContent + " " + (c.getAttribute("href") || "").replace(/[-/.]/g, " ")).toLowerCase());
      });
    });
    function apply() {
      var words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean), shown = 0;
      groups.forEach(function (g) {
        var inCat = active === "all" || g.getAttribute("data-cat") === active, n = 0;
        Array.prototype.forEach.call(g.querySelectorAll(".tool-card"), function (c) {
          var t = c.getAttribute("data-text"), ok = inCat && words.every(function (w) { return t.indexOf(w) !== -1; });
          c.hidden = !ok; if (ok) { n++; c.classList.add("in"); }
        });
        g.hidden = n === 0; shown += n;
      });
      if (empty) { empty.hidden = shown > 0; var q = empty.querySelector("q"); if (q) q.textContent = input.value.trim(); }
    }
    chips.forEach(function (ch) {
      ch.addEventListener("click", function () {
        active = ch.getAttribute("data-cat");
        chips.forEach(function (x) { var on = x === ch; x.classList.toggle("active", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        apply();
      });
    });
    input.addEventListener("input", function () {
      if (input.value.trim() && active !== "all") { active = "all"; chips.forEach(function (x) { var on = x.getAttribute("data-cat") === "all"; x.classList.toggle("active", on); x.setAttribute("aria-pressed", on ? "true" : "false"); }); }
      apply();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inject);
  } else {
    inject();
  }
})();
