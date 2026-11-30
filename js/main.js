(function () {
  "use strict";

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const prefs = {
    get(key, fallback) {
      try { return localStorage.getItem("liftcare_" + key) || fallback; } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem("liftcare_" + key, value); } catch (e) { /* storage unavailable */ }
    }
  };

  function icon(name) {
    const paths = {
      check: '<path d="M20 6 9 17l-5-5"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      close: '<path d="M18 6 6 18M6 6l12 12"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
      alert: '<path d="M12 9v4M12 17h.01M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || paths.info) + '</svg>';
  }

  function toast(message, type, title) {
    const wrap = $(".toast-wrap") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "toast-wrap" }));
    const el = document.createElement("div");
    el.className = "toast" + (type === "error" ? " error" : "");
    el.innerHTML = '<div class="toast-icon">' + icon(type === "error" ? "alert" : "check") + '</div><div><strong>' + (title || (type === "error" ? "Please check" : "Success")) + '</strong><p>' + message + '</p></div>';
    wrap.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 4200);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const btn = $("#themeToggle");
    if (btn) {
      btn.classList.toggle("active", theme === "dark");
      const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    }
  }

  function applyDir(dir) {
    document.documentElement.setAttribute("dir", dir);
    document.documentElement.setAttribute("lang", dir === "rtl" ? "ar" : "en");
    const btn = $("#dirToggle");
    if (btn) {
      btn.classList.toggle("active", dir === "rtl");
      btn.setAttribute("aria-label", dir === "rtl" ? "Switch to LTR" : "Switch to RTL");
      const label = btn.querySelector("span");
      if (label) label.textContent = dir === "rtl" ? "LTR" : "RTL";
      else btn.textContent = dir === "rtl" ? "LTR" : "RTL";
    }
  }

  const pageMap = {
    "index.html": { name: "Home", floor: "01" },
    "home-2.html": { name: "Home 2", floor: "02" },
    "about.html": { name: "About", floor: "03" },
    "products.html": { name: "Products", floor: "04" },
    "product-details.html": { name: "Product Details", floor: "04" },
    "services.html": { name: "Services", floor: "05" },
    "service-details.html": { name: "Service Details", floor: "05" },
    "projects.html": { name: "Projects", floor: "06" },
    "pricing.html": { name: "Pricing", floor: "07" },
    "blog.html": { name: "Blog", floor: "08" },
    "blog-details.html": { name: "Blog Details", floor: "08" },
    "contact.html": { name: "Contact", floor: "09" },
    "login.html": { name: "Login", floor: "10" },
    "signup.html": { name: "Signup", floor: "11" },
    "maintenance.html": { name: "System Status", floor: "12" },
    "privacy.html": { name: "Privacy Policy", floor: "14" },
    "terms.html": { name: "Terms & Conditions", floor: "15" },
    "sitemap.html": { name: "Sitemap", floor: "16" },
    "404.html": { name: "Not Found", floor: "00" }
  };

  let navTimer = null;
  let floorTimer = null;
  let safetyTimer = null;

  function ensureTransitionLayer() {
    let curtain = $(".page-transition");
    if (!curtain) {
      curtain = document.createElement("div");
      curtain.className = "page-transition";
      document.body.appendChild(curtain);
    }
    if (!curtain.dataset.hydrated) {
      curtain.setAttribute("aria-hidden", "true");
      curtain.dataset.hydrated = "1";
      curtain.innerHTML =
        '<div class="lt-crest"></div>' +
        '<div class="lt-grid"></div>' +
        '<div class="lt-rails"><span></span><span></span></div>' +
        '<div class="lt-seam"></div>' +
        '<div class="lt-cabin">' +
          '<div class="lt-badge">' +
            '<div class="lt-mini-shaft"><span class="lt-mini-cable"></span><span class="lt-mini-car"></span></div>' +
            '<div class="lt-arrows" aria-hidden="true">' +
              '<svg viewBox="0 0 16 10" fill="none"><path d="M2 8 8 2l6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
              '<svg viewBox="0 0 16 10" fill="none"><path d="M2 8 8 2l6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
              '<svg viewBox="0 0 16 10" fill="none"><path d="M2 8 8 2l6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
            '</div>' +
          '</div>' +
          '<div class="lt-info">' +
            '<div class="lt-status"><span class="lt-dot"></span><span>Ascending</span></div>' +
            '<strong class="lt-dest">LiftCare</strong>' +
          '</div>' +
          '<div class="lt-floor-wrap">' +
            '<small>FL</small>' +
            '<span class="lt-floor">01</span>' +
          '</div>' +
          '<div class="lt-track"><span class="lt-bar"></span></div>' +
        '</div>';
    }
    return curtain;
  }

  function resetTransition(immediate) {
    clearTimeout(navTimer);
    clearInterval(floorTimer);
    clearTimeout(safetyTimer);
    navTimer = null;
    floorTimer = null;
    safetyTimer = null;
    const curtain = $(".page-transition");
    if (!curtain) return;
    if (immediate) {
      curtain.style.transition = "none";
      curtain.classList.remove("active");
      void curtain.offsetHeight;
      curtain.style.transition = "";
    } else {
      curtain.classList.remove("active");
    }
    const bar = $(".lt-bar", curtain);
    if (bar) {
      bar.style.animation = "none";
      void bar.offsetHeight;
      bar.style.animation = "";
    }
  }

  ensureTransitionLayer();

  window.addEventListener("pageshow", (e) => {
    resetTransition(true);
    if (e.persisted) {
      document.body.classList.remove("no-scroll");
      const mobile = $(".mobile-nav");
      const menu = $(".menu-toggle");
      if (mobile) mobile.classList.remove("open");
      if (menu) { menu.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }
    }
  });

  window.addEventListener("pagehide", (e) => {
    clearTimeout(navTimer);
    clearInterval(floorTimer);
    clearTimeout(safetyTimer);
    if (e.persisted) resetTransition(true);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !navTimer) {
      const curtain = $(".page-transition");
      if (curtain && curtain.classList.contains("active")) resetTransition(true);
    }
  });

  applyTheme(prefs.get("theme", "light"));
  applyDir(prefs.get("dir", "ltr"));

  document.addEventListener("click", (e) => {
    const themeBtn = e.target.closest("#themeToggle");
    if (themeBtn) {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next); prefs.set("theme", next); return;
    }
    const dirBtn = e.target.closest("#dirToggle");
    if (dirBtn) {
      const next = document.documentElement.getAttribute("dir") === "rtl" ? "ltr" : "rtl";
      applyDir(next); prefs.set("dir", next); return;
    }
    const profileBtn = e.target.closest(".profile-toggle");
    const profileWrap = $(".nav-profile");
    if (profileBtn && profileWrap) {
      const isOpen = profileWrap.classList.toggle("open");
      profileBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      return;
    }
    if (profileWrap && profileWrap.classList.contains("open") && (!e.target.closest(".nav-profile") || e.target.closest(".profile-menu a"))) {
      profileWrap.classList.remove("open");
      const toggle = $(".profile-toggle", profileWrap);
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }
    const menu = $(".menu-toggle");
    const mobile = $(".mobile-nav");
    if (menu && mobile) {
      if (e.target.closest(".menu-toggle")) {
        menu.classList.toggle("open");
        mobile.classList.toggle("open");
        document.body.classList.toggle("no-scroll", mobile.classList.contains("open"));
        menu.setAttribute("aria-expanded", mobile.classList.contains("open") ? "true" : "false");
        return;
      }
      if (mobile.classList.contains("open") && e.target.closest(".mobile-nav a")) {
        menu.classList.remove("open"); mobile.classList.remove("open"); document.body.classList.remove("no-scroll");
      }
    }
    const box = $(".lightbox");
    if (box && (e.target.closest(".lightbox-close") || e.target === box)) {
      box.classList.remove("open");
      document.body.classList.remove("no-scroll");
      return;
    }
    const zoom = e.target.closest("[data-zoom]");
    if (zoom && box) {
      e.preventDefault();
      const inner = zoom.tagName === "IMG" ? zoom : $("img", zoom) || (zoom.closest(".product-media") && $("img", zoom.closest(".product-media")));
      const src = zoom.getAttribute("data-zoom") || (inner && inner.src) || "";
      if (src) {
        $("img", box).src = src;
        $("img", box).alt = zoom.getAttribute("data-caption") || (inner && inner.alt) || "";
        $(".lightbox-cap", box).textContent = zoom.getAttribute("data-caption") || (inner && inner.alt) || "";
        box.classList.add("open");
        document.body.classList.add("no-scroll");
      }
      return;
    }
    if (e.target.closest(".back-to-top")) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const filter = e.target.closest("[data-filter]");
    if (filter) {
      e.preventDefault();
      const group = filter.closest("[data-filter-group]") || document;
      $$("[data-filter]", group).forEach((b) => b.classList.remove("active"));
      filter.classList.add("active");
      const value = filter.getAttribute("data-filter");
      const items = $$("[data-category]", group);
      items.forEach((item) => {
        const ok = value === "all" || item.getAttribute("data-category") === value;
        item.classList.toggle("hide", !ok);
      });
      return;
    }
    const acc = e.target.closest(".acc-head");
    if (acc) {
      const item = acc.closest(".acc-item");
      const body = $(".acc-body", item);
      const wasOpen = item.classList.contains("open");
      $$(".acc-item.open", acc.closest(".accordion")).forEach((other) => {
        other.classList.remove("open");
        $(".acc-body", other).style.maxHeight = null;
      });
      if (!wasOpen) {
        item.classList.add("open");
        body.style.maxHeight = body.scrollHeight + "px";
      }
      return;
    }
    const tab = e.target.closest(".tab-btn");
    if (tab) {
      const wrap = tab.closest("[data-tabs]");
      const name = tab.getAttribute("data-tab");
      $$(".tab-btn", wrap).forEach((b) => b.classList.toggle("active", b === tab));
      $$(".tab-pane", wrap).forEach((p) => p.classList.toggle("active", p.getAttribute("data-panel") === name));
      return;
    }
    const swatch = e.target.closest(".swatch");
    if (swatch) {
      const row = swatch.closest(".swatch-row");
      $$(".swatch", row).forEach((s) => s.classList.remove("active"));
      swatch.classList.add("active");
      const target = row.getAttribute("data-target");
      const label = row.getAttribute("data-label") || $("#swatchLabel");
      if (target && $(target)) $(target).textContent = swatch.getAttribute("data-name") || "";
      if (label) label.textContent = swatch.getAttribute("data-name") || "";
      return;
    }
    const searchBtn = e.target.closest("#searchSubmit");
    if (searchBtn) {
      const q = ($("#siteSearch") || {}).value || "";
      toast(q.trim() ? 'Searching for "' + q.trim() + '" — try the quick links below.' : "Enter a keyword to search the site.", q.trim() ? "" : "error", "Search");
      return;
    }
    if (e.target.closest("[data-observe]")) {
      toast("Your plan selection has been saved for this session.", "", "Plan selected");
      return;
    }
    const link = e.target.closest('a[href$=".html"]');
    if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && link.target !== "_blank" && !link.hasAttribute("download")) {
      const url = link.getAttribute("href");
      if (!url || url === location.pathname.split("/").pop()) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault();
      if (navTimer) return;
      const curtain = ensureTransitionLayer();
      resetTransition(true);
      const file = url.split("/").pop().split("?")[0].split("#")[0];
      const meta = pageMap[file] || { name: (link.textContent || "").trim() || "LiftCare", floor: "01" };
      const destEl = $(".lt-dest", curtain);
      const floorEl = $(".lt-floor", curtain);
      if (destEl) destEl.textContent = meta.name;
      if (floorEl) {
        const curFile = location.pathname.split("/").pop() || "index.html";
        const startNum = parseInt((pageMap[curFile] || {}).floor || "01", 10);
        const endNum = parseInt(meta.floor, 10);
        const steps = 6;
        let step = 0;
        floorEl.textContent = String(startNum).padStart(2, "0");
        clearInterval(floorTimer);
        floorTimer = setInterval(() => {
          step++;
          const cur = Math.round(startNum + ((endNum - startNum) * step) / steps);
          floorEl.textContent = String(cur).padStart(2, "0");
          if (step >= steps) clearInterval(floorTimer);
        }, 72);
      }
      void curtain.offsetHeight;
      curtain.classList.add("active");
      navTimer = setTimeout(() => {
        navTimer = null;
        location.href = url;
      }, 620);
      safetyTimer = setTimeout(() => resetTransition(false), 3500);
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("swatch")) {
      e.preventDefault();
      e.target.click();
      return;
    }
    if (e.key === "Escape") {
      const box = $(".lightbox");
      if (box && box.classList.contains("open")) { box.classList.remove("open"); document.body.classList.remove("no-scroll"); }
      const mobile = $(".mobile-nav");
      if (mobile && mobile.classList.contains("open")) { mobile.classList.remove("open"); document.body.classList.remove("no-scroll"); $(".menu-toggle").classList.remove("open"); }
      const profile = $(".nav-profile");
      if (profile && profile.classList.contains("open")) {
        profile.classList.remove("open");
        const toggle = $(".profile-toggle", profile);
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      }
    }
    if (!e.target.closest("input, select, textarea")) {
      if (e.key === "ArrowRight" && $(".hero-slide")) nextSlide(1);
      if (e.key === "ArrowLeft" && $(".hero-slide")) nextSlide(-1);
    }
  });

  let slideIndex = 0;
  let slideTimer;
  function setActiveSlide(nextIdx) {
    const slides = $$(".hero-slide");
    const dots = $$(".hero-dot");
    if (!slides.length) return;
    slideIndex = ((nextIdx % slides.length) + slides.length) % slides.length;
    slides.forEach((s, idx) => {
      const isActive = idx === slideIndex;
      s.classList.toggle("active", isActive);
      s.setAttribute("aria-hidden", isActive ? "false" : "true");
    });
    dots.forEach((d, idx) => d.classList.toggle("active", idx === slideIndex));
  }
  function nextSlide(step) {
    setActiveSlide(slideIndex + step);
  }
  function startSlider() {
    if (!$$(".hero-slide").length) return;
    clearInterval(slideTimer);
    slideTimer = setInterval(() => nextSlide(1), 6500);
  }
  document.addEventListener("click", (e) => {
    const next = e.target.closest(".hero-next");
    const prev = e.target.closest(".hero-prev");
    const dot = e.target.closest(".hero-dot");
    if (next || prev) { nextSlide(next ? 1 : -1); startSlider(); }
    if (dot) {
      setActiveSlide($$(".hero-dot").indexOf(dot));
      startSlider();
    }
  });
  const heroEl = $(".hero");
  if (heroEl) {
    setActiveSlide(0);
    heroEl.addEventListener("mouseenter", () => clearInterval(slideTimer));
    heroEl.addEventListener("mouseleave", startSlider);
    heroEl.addEventListener("focusin", () => clearInterval(slideTimer));
    heroEl.addEventListener("focusout", (e) => {
      if (!heroEl.contains(e.relatedTarget)) startSlider();
    });

    // Slide 1: Interactive Smart Lift Twin Simulator
    const twinCab = $(".twin-cab", heroEl);
    const twinBtns = $$(".twin-fl-btn", heroEl);
    const twinFlNum = $("[data-twin-floor]", heroEl);
    const twinState = $("[data-twin-state]", heroEl);
    const twinOffsets = { G: "6%", "12": "28%", "24": "52%", "40": "73%" };
    let twinIdx = 2;
    let twinAuto = null;
    function moveTwin(fl, manual) {
      if (!twinCab) return;
      const order = ["G", "12", "24", "40"];
      const prevFloor = parseInt(twinFlNum ? twinFlNum.textContent.replace(/\D/g, "") || "0" : "0", 10);
      const nextFloor = fl === "G" ? 0 : parseInt(fl, 10);
      twinCab.style.setProperty("--cab-y", twinOffsets[fl] || "52%");
      twinBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-floor") === fl));
      if (twinFlNum) twinFlNum.textContent = fl === "G" ? "0G" : fl;
      if (twinState) {
        if (nextFloor > prevFloor) twinState.textContent = "Ascending · 4.0 m/s";
        else if (nextFloor < prevFloor) twinState.textContent = "Descending · 4.0 m/s";
        else twinState.textContent = "Whisper Drive · 44 dB";
      }
      twinIdx = Math.max(0, order.indexOf(fl));
      if (manual) {
        clearInterval(twinAuto);
        twinAuto = setInterval(() => {
          twinIdx = (twinIdx + 1) % order.length;
          moveTwin(order[twinIdx], false);
        }, 3200);
      }
    }
    if (twinCab && twinBtns.length) {
      moveTwin("24", false);
      twinBtns.forEach((b) => b.addEventListener("click", () => moveTwin(b.getAttribute("data-floor"), true)));
      twinAuto = setInterval(() => {
        const order = ["G", "12", "24", "40"];
        twinIdx = (twinIdx + 1) % order.length;
        moveTwin(order[twinIdx], false);
      }, 3200);
    }

    // Slide 3: Interactive Modernization Mode Switcher
    const careCard = $(".hero-card--care", heroEl);
    const careTabs = $$(".care-tab", heroEl);
    const careData = {
      gen4: {
        legacy: false,
        ringOffset: "6",
        uptime: "99.7%",
        uptimeLabel: "Fleet Uptime",
        uptimeSub: "+70% reliability gain",
        dispatch: "< 15 min",
        dispatchSub: "24/7 rapid response",
        kpis: [["-40%", "Energy Cost"], ["12 Wks", "Phased Install"], ["10 Yrs", "Drive Warranty"]],
        chips: ["Door Optics Active", "Redundant Braking", "Drive Regen Sync", "IoT Fault Alerts"]
      },
      legacy: {
        legacy: true,
        ringOffset: "28",
        uptime: "86.4%",
        uptimeLabel: "Legacy Uptime",
        uptimeSub: "High mechanical wear",
        dispatch: "~ 90 min",
        dispatchSub: "Reactive call-outs",
        kpis: [["+40%", "Power Draw"], ["Manual", "Audit Logs"], ["Expired", "OEM Parts"]],
        chips: ["Relay Contactor", "Fixed AC Drive", "No Remote Logs", "Unplanned Stops"]
      }
    };
    careTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const mode = tab.getAttribute("data-care-mode");
        const d = careData[mode];
        if (!d || !careCard) return;
        careTabs.forEach((t) => t.classList.toggle("active", t === tab));
        careCard.classList.toggle("is-legacy", d.legacy);
        careCard.style.setProperty("--ring-offset", d.ringOffset);
        const setTxt = (sel, val) => { const el = $(sel, careCard); if (el) el.textContent = val; };
        setTxt("[data-care-uptime]", d.uptime);
        setTxt("[data-care-uptime-label]", d.uptimeLabel);
        setTxt("[data-care-uptime-sub]", d.uptimeSub);
        setTxt("[data-care-dispatch]", d.dispatch);
        setTxt("[data-care-dispatch-sub]", d.dispatchSub);
        const kpiEls = $$(".care-kpi", careCard);
        d.kpis.forEach(([v, l], idx) => {
          if (!kpiEls[idx]) return;
          $("strong", kpiEls[idx]).textContent = v;
          $("span", kpiEls[idx]).textContent = l;
        });
        const chipEls = $$(".care-chip span", careCard);
        d.chips.forEach((label, idx) => {
          if (chipEls[idx]) chipEls[idx].textContent = label;
        });
      });
    });
  }

  const revealer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("in"); revealer.unobserve(entry.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -50px 0px" });
  $$(".reveal").forEach((el) => revealer.observe(el));

  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseFloat(el.getAttribute("data-count")) || 0;
      const suffix = el.getAttribute("data-suffix") || "";
      const prefix = el.getAttribute("data-prefix") || "";
      const decimals = (el.getAttribute("data-count") || "").split(".")[1] ? 1 : 0;
      const duration = 1600;
      const start = performance.now();
      function tick(now) {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      statObserver.unobserve(el);
    });
  }, { threshold: 0.5 });
  $$("[data-count]").forEach((el) => statObserver.observe(el));

  function onScroll() {
    const y = window.scrollY || window.pageYOffset;
    const navbar = $(".navbar");
    if (navbar) navbar.classList.toggle("scrolled", y > 24);
    const top = $(".back-to-top");
    if (top) top.classList.toggle("show", y > 500);
    const progress = $(".page-progress");
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function validateForm(form) {
    const fields = $$("[required]", form);
    let valid = true;
    let firstBad = null;
    fields.forEach((field) => {
      const wrap = field.closest(".field") || field.parentElement;
      const err = $(".err-msg", wrap);
      const value = (field.value || "").trim();
      let msg = "";
      if (!value) msg = "This field is required.";
      else if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) msg = "Enter a valid email address.";
      else if (field.type === "tel" && value.replace(/[^0-9]/g, "").length < 7) msg = "Enter a valid phone number.";
      else if (field.minLength && value.length < field.minLength) msg = "Use at least " + field.minLength + " characters.";
      else if (field.name === "terms" && !field.checked) msg = "Please accept the terms to continue.";
      field.classList.toggle("is-error", !!msg);
      if (err) err.classList.toggle("show", !!msg);
      if (msg) { valid = false; if (!firstBad) firstBad = field; }
    });
    const pass = $('[name="password"]', form);
    const confirm = $('[name="confirm_password"]', form);
    if (pass && confirm && confirm.value && pass.value !== confirm.value) {
      valid = false;
      confirm.classList.add("is-error");
      const err = $(".err-msg", confirm.closest(".field"));
      if (err) { err.textContent = "Passwords do not match."; err.classList.add("show"); }
      if (!firstBad) firstBad = confirm;
    }
    if (firstBad) firstBad.focus();
    return valid;
  }

  $$("form[data-validate]").forEach((form) => {
    $$("input, select, textarea", form).forEach((f) => {
      f.addEventListener("input", () => {
        if (f.classList.contains("is-error")) {
          f.classList.remove("is-error");
          const err = $(".err-msg", f.closest(".field"));
          if (err) err.classList.remove("show");
        }
      });
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateForm(form)) { toast("Please complete the highlighted fields.", "error", "Form incomplete"); return; }
      const btn = $('button[type="submit"]', form);
      if (btn) {
        const original = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Sending...';
        setTimeout(() => {
          btn.disabled = false;
          btn.innerHTML = original;
          form.reset();
          toast(form.getAttribute("data-success") || "Thank you. Our team will be in touch shortly.", "", "Request received");
        }, 1100);
      }
    });
  });

  function updateCalc() {
    const calc = $("[data-calc]");
    if (!calc) return;
    const floors = parseInt($('[name="floors"]', calc).value, 10) || 5;
    const type = $('[name="lift_type"]', calc).value;
    const amc = $('[name="amc"]', calc).checked;
    const rates = { passenger: 14500, panoramic: 23000, freight: 19000, escalator: 27500 };
    const base = (rates[type] || 14500) * floors;
    const total = Math.round(base * (amc ? 1.12 : 1));
    const out = $("[data-calc-total]", calc);
    const label = $("[data-calc-floors]", calc);
    if (out) out.textContent = "$" + total.toLocaleString("en-US");
    if (label) label.textContent = floors;
  }
  $$("[data-calc] input, [data-calc] select").forEach((el) => el.addEventListener("input", updateCalc));
  updateCalc();

  const navPath = location.pathname.split("/").pop() || "index.html";
  $$(".nav-link, .mobile-nav a, .profile-menu a").forEach((a) => {
    if (a.getAttribute("href") === navPath) a.classList.add("active");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const wrap = $(".nav-profile");
    if (wrap && wrap.classList.contains("open")) {
      wrap.classList.remove("open");
      const toggle = $(".profile-toggle", wrap);
      if (toggle) { toggle.setAttribute("aria-expanded", "false"); toggle.focus(); }
    }
  });

  $$("[data-password-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.getAttribute("data-password-toggle"));
      if (!input) return;
      const reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      btn.setAttribute("aria-pressed", reveal ? "true" : "false");
      btn.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
    });
  });

  startSlider();
})();
