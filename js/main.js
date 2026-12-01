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
      const inner = zoom.tagName === "IMG" ? zoom : $("img", zoom) || (zoom.closest(".product-media, .pj-media") && $("img", zoom.closest(".product-media, .pj-media")));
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
      let shown = 0;
      items.forEach((item) => {
        const ok = value === "all" || item.getAttribute("data-category") === value;
        item.classList.toggle("hide", !ok);
        item.classList.remove("pr-filtered-in");
        if (ok) {
          shown++;
          void item.offsetWidth;
          item.classList.add("pr-filtered-in");
        }
      });
      const countEl = $("[data-filter-count]", group);
      if (countEl) {
        const noun = countEl.getAttribute("data-filter-noun") || "system";
        countEl.textContent = `Showing ${shown} ${noun}${shown === 1 ? "" : "s"}`;
      }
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
      $$(".tab-btn", wrap).forEach((b) => {
        b.classList.toggle("active", b === tab);
        if (b.hasAttribute("aria-selected")) b.setAttribute("aria-selected", b === tab ? "true" : "false");
      });
      $$(".tab-pane", wrap).forEach((p) => p.classList.toggle("active", p.getAttribute("data-panel") === name));
      return;
    }
    const swatch = e.target.closest(".swatch");
    if (swatch) {
      const row = swatch.closest(".swatch-row");
      $$(".swatch", row).forEach((s) => s.classList.remove("active"));
      swatch.classList.add("active");
      const name = swatch.getAttribute("data-name") || "";
      const target = row.getAttribute("data-target");
      if (target && $(target)) $(target).textContent = name;
      const prefix = row.getAttribute("data-label");
      const labelEl = $("#swatchLabel");
      if (labelEl) labelEl.textContent = (prefix ? prefix + " " : "") + name;
      const matSec = swatch.closest("[data-pr-material]");
      if (matSec) {
        const wall = swatch.getAttribute("data-wall");
        const accent = swatch.getAttribute("data-accent");
        const cladding = swatch.getAttribute("data-cladding");
        const rail = swatch.getAttribute("data-rail");
        const temp = swatch.getAttribute("data-temp");
        if (wall) matSec.style.setProperty("--cabin-wall", wall);
        if (accent) matSec.style.setProperty("--cabin-accent", accent);
        const cEl = $("[data-mat-cladding]", matSec);
        const rEl = $("[data-mat-rail]", matSec);
        const tEl = $("[data-mat-temp]", matSec);
        if (cEl && cladding) cEl.textContent = cladding;
        if (rEl && rail) rEl.textContent = rail;
        if (tEl && temp) tEl.textContent = temp;
      }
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
    const leads = { passenger: "12–16 wks", panoramic: "20–28 wks", freight: "14–20 wks", escalator: "14–18 wks" };
    const names = { passenger: "PM Gearless", panoramic: "Glass MRL", freight: "Heavy Hydra", escalator: "EN 115-1 Truss" };
    const base = (rates[type] || 14500) * floors;
    const total = Math.round(base * (amc ? 1.12 : 1));
    const out = $("[data-calc-total]", calc);
    const label = $("[data-calc-floors]", calc);
    const equip = $("[data-calc-equip]", calc);
    const lead = $("[data-calc-lead]", calc);
    const care = $("[data-calc-care]", calc);
    if (out) out.textContent = "$" + total.toLocaleString("en-US");
    if (label) label.textContent = floors + " stops";
    if (equip) equip.textContent = names[type] || "PM Gearless";
    if (lead) lead.textContent = leads[type] || "12–16 wks";
    if (care) care.textContent = amc ? "5-Yr Assured" : "Standard 1-Yr";
    $$("[data-calc-pill]", calc).forEach((p) => p.classList.toggle("active", p.getAttribute("data-calc-pill") === type));
  }
  $$("[data-calc] input, [data-calc] select").forEach((el) => el.addEventListener("input", updateCalc));
  $$("[data-calc-pill]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const calc = btn.closest("[data-calc]");
      const sel = calc && $('[name="lift_type"]', calc);
      if (!sel) return;
      sel.value = btn.getAttribute("data-calc-pill");
      updateCalc();
    });
  });
  updateCalc();

  const pcBilling = $("[data-pc-billing]");
  if (pcBilling) {
    $$("[data-pc-bill]", pcBilling).forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-pc-bill");
        $$("[data-pc-bill]", pcBilling).forEach((b) => b.classList.toggle("active", b === btn));
        $$("[data-price-annual]", pcBilling).forEach((el) => {
          const val = mode === "multi" ? el.getAttribute("data-price-multi") : el.getAttribute("data-price-annual");
          if (val) el.textContent = val;
        });
        $$("[data-price-note-annual]", pcBilling).forEach((el) => {
          const note = mode === "multi" ? el.getAttribute("data-price-note-multi") : el.getAttribute("data-price-note-annual");
          if (note) el.textContent = note;
        });
      });
    });
  }

  const pcPackages = $("[data-pc-packages]");
  if (pcPackages) {
    $$("[data-pc-pkg]", pcPackages).forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-pc-pkg");
        $$("[data-pc-pkg]", pcPackages).forEach((b) => b.classList.toggle("active", b === btn));
        $$("tbody tr[data-pkg]", pcPackages).forEach((tr) => tr.classList.toggle("is-highlighted", tr.getAttribute("data-pkg") === key));
      });
    });
    $$("tbody tr[data-pkg]", pcPackages).forEach((tr) => {
      tr.addEventListener("click", () => {
        const key = tr.getAttribute("data-pkg");
        $$("[data-pc-pkg]", pcPackages).forEach((b) => b.classList.toggle("active", b.getAttribute("data-pc-pkg") === key));
        $$("tbody tr[data-pkg]", pcPackages).forEach((row) => row.classList.toggle("is-highlighted", row === tr));
      });
    });
  }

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

  const stdDiagram = $("[data-std-diagram]");
  if (stdDiagram) {
    const stdSpecs = {
      optics: { v1: "±0.8 mm", l1: "Leveling", v2: "43 dB", l2: "Acoustic" },
      regen:  { v1: "94%",     l1: "Regen",    v2: "-40%",  l2: "Grid Draw" },
      safety: { v1: "12 ms",   l1: "Brake",    v2: "Dual",  l2: "Redundancy" }
    };
    const stdVal1 = $("[data-std-val1]", stdDiagram);
    const stdLbl1 = $("[data-std-lbl1]", stdDiagram);
    const stdVal2 = $("[data-std-val2]", stdDiagram);
    const stdLbl2 = $("[data-std-lbl2]", stdDiagram);
    $$("[data-std-tab]", stdDiagram).forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-std-tab");
        const cfg = stdSpecs[key];
        if (!cfg) return;
        stdDiagram.setAttribute("data-std-focus", key);
        $$("[data-std-tab]", stdDiagram).forEach((b) => b.classList.toggle("active", b === btn));
        if (stdVal1) stdVal1.textContent = cfg.v1;
        if (stdLbl1) stdLbl1.textContent = cfg.l1;
        if (stdVal2) stdVal2.textContent = cfg.v2;
        if (stdLbl2) stdLbl2.textContent = cfg.l2;
      });
    });
  }

  const escSection = $("[data-esc-section]");
  if (escSection) {
    const escModes = {
      eco:     { dur: "2.5s",  speed: "0.20 m/s", flow: "4,200 /hr", power: "1.8 kW", badge: "Eco Standby · EN 115-1" },
      nominal: { dur: "1.35s", speed: "0.50 m/s", flow: "6,750 /hr", power: "4.9 kW", badge: "Nominal · EN 115-1" },
      express: { dur: "0.78s", speed: "0.75 m/s", flow: "9,000 /hr", power: "7.4 kW", badge: "Peak Express · EN 115-1" }
    };
    const speedEl = $("[data-esc-speed]", escSection);
    const flowEl  = $("[data-esc-flow]", escSection);
    const pwrEl   = $("[data-esc-power]", escSection);
    const bdgEl   = $("[data-esc-state-badge]", escSection);
    $$("[data-esc-mode]", escSection).forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-esc-mode");
        const cfg = escModes[key];
        if (!cfg) return;
        escSection.style.setProperty("--esc-dur", cfg.dur);
        $$("[data-esc-mode]", escSection).forEach((b) => b.classList.toggle("active", b === btn));
        if (speedEl) speedEl.textContent = cfg.speed;
        if (flowEl)  flowEl.textContent  = cfg.flow;
        if (pwrEl)   pwrEl.textContent   = cfg.power;
        if (bdgEl)   bdgEl.textContent   = cfg.badge;
      });
    });
  }

  const sysKey = new URLSearchParams(location.search).get("system");
  if (sysKey && navPath === "product-details.html") {
    const systems = {
      passenger: {
        eyebrow: "Series 100 · Mobility collection",
        h1: "Ascend <span class=\"gold\">Passenger Lift.</span>",
        desc: "Whisper-quiet permanent-magnet traction and modular architectural cabin finishes engineered for daily commercial and residential traffic.",
        splitTitle: "Quiet everyday ride.<br><span class=\"gold\">Balanced floor wait times.</span>",
        splitDesc: "Low-inertia frequency drives deliver smooth acceleration, millimeter landing precision and up to 40% lower standby draw.",
        img: "images/elevator-interior.jpg",
        alt: "Ascend passenger elevator interior",
        site: "Meridian Plaza, Munich",
        bar: "88%",
        metrics: [["1,000", "Kg capacity"], ["2.5", "m/s speed"], ["24", "Month warranty"]]
      },
      panoramic: {
        eyebrow: "Series 200 · Signature collection",
        h1: "Panorama <span class=\"gold\">Glass Lift.</span>",
        desc: "A lift that gives back to the architecture. Full-height low-iron glass, a machine roomless drive and a cabin detailed like fine furniture.",
        splitTitle: "Full-height glazing.<br><span class=\"gold\">Whisper-quiet drive.</span>",
        splitDesc: "Bespoke observation cabins fabricated to complement curved and linear facades, paired with gearless permanent-magnet traction.",
        img: "images/glass-elevator-tower-top.jpg",
        alt: "Top of a glass elevator tower",
        site: "The Atrium, Dubai",
        bar: "92%",
        metrics: [["1,600", "Kg capacity"], ["4.0", "m/s speed"], ["36", "Month warranty"]]
      },
      freight: {
        eyebrow: "Series 300 · Heavy duty series",
        h1: "Forge <span class=\"gold\">Freight Lift.</span>",
        desc: "Reinforced steel deck construction, buffered guide rails and wide bi-parting gates built to handle continuous palletized logistics.",
        splitTitle: "Built for extreme payload.<br><span class=\"gold\">Zero structural flex.</span>",
        splitDesc: "Dual-ram hydraulic and heavy geared traction configurations calibrated for warehouses, cold rooms and loading bays.",
        img: "images/freight-elevator.jpg",
        alt: "Heavy duty freight elevator platform",
        site: "Harbor Hub, Rotterdam",
        bar: "96%",
        metrics: [["5,000", "Kg capacity"], ["1.0", "m/s speed"], ["36", "Month warranty"]]
      },
      escalator: {
        eyebrow: "Series 400 · Transit people flow",
        h1: "Flowline <span class=\"gold\">Escalator.</span>",
        desc: "Heavy-duty public and commercial escalators with adaptive VFD standby modes, anti-slip steps and laser comb-plate diagnostics.",
        splitTitle: "Continuous flow.<br><span class=\"gold\">EN 115-1 safety truss.</span>",
        splitDesc: "High-rigidity galvanized steel trusses and radar occupancy sensors cut idle power draw by over 35% in transit exchanges.",
        img: "images/escalators-metro.jpg",
        alt: "Transit escalators in a metro station",
        site: "Northline Exchange, London",
        bar: "95%",
        metrics: [["1,000", "mm step width"], ["0.75", "m/s max speed"], ["9,000", "Passengers / hr"]]
      },
      hospital: {
        eyebrow: "Series 500 · Healthcare precision",
        h1: "CareLine <span class=\"gold\">Medical Lift.</span>",
        desc: "Deep stretcher-compliant cabins with zero-jerk acceleration curves, antimicrobial stainless walls and hospital UPS priority homing.",
        splitTitle: "Vibration-free ride.<br><span class=\"gold\">Priority emergency mode.</span>",
        splitDesc: "Optical door curtains, automated UV cabin purge cycles and ±0.5 mm self-leveling protect rolling gurneys and surgical equipment.",
        img: "images/elevator-hospital.jpg",
        alt: "Hospital medical elevator cabin",
        site: "St. Jude Medical Wing, Zurich",
        bar: "94%",
        metrics: [["2,500", "Kg capacity"], ["2.0", "m/s speed"], ["36", "Month warranty"]]
      },
      highspeed: {
        eyebrow: "Series 600 · Express skyline",
        h1: "Skyline <span class=\"gold\">High-Speed.</span>",
        desc: "Aerodynamically shrouded express cabins and intelligent destination dispatch engineered for 40+ storey landmark towers.",
        splitTitle: "Express vertical reach.<br><span class=\"gold\">Acoustic pressure control.</span>",
        splitDesc: "Active roller guide dampening and AI group clustering slash lobby wait times during peak morning and evening peaks.",
        img: "images/elevator-destination-control.jpg",
        alt: "High-speed elevator destination control panel",
        site: "Aurora Tower, Singapore",
        bar: "98%",
        metrics: [["2,000", "Kg capacity"], ["8.0", "m/s express"], ["48", "Month warranty"]]
      },
      home: {
        eyebrow: "Series 110 · Residential compact",
        h1: "Home Lift <span class=\"gold\">Compact.</span>",
        desc: "Whisper-quiet minimal-pit home elevation requiring zero overhead headroom extension for private villas and penthouses.",
        splitTitle: "Compact residential fit.<br><span class=\"gold\">Effortless installation.</span>",
        splitDesc: "Single-phase power input, whisper acoustic mounting and bespoke timber or champagne metalwork finishes tailored for homes.",
        img: "images/elevator-accessible.jpg",
        alt: "Residential compact lift cabin",
        site: "Maison Verre, Paris",
        bar: "86%",
        metrics: [["400", "Kg capacity"], ["0.4", "m/s speed"], ["24", "Month warranty"]]
      },
      atelier: {
        eyebrow: "Series 220 · Bespoke studio",
        h1: "Atelier <span class=\"gold\">Custom Lift.</span>",
        desc: "Collaborative architectural cabin commissions uniting hand-finished stone, PVD bronze metals and acoustic lighting.",
        splitTitle: "One-of-a-kind cabins.<br><span class=\"gold\">Co-authored with architects.</span>",
        splitDesc: "Custom portal reveals, carved stone flooring and destination touch panels detailed individually for signature hospitality.",
        img: "images/elevator-destination-control.jpg",
        alt: "Bespoke destination-control interior",
        site: "Kensington Atelier, London",
        bar: "95%",
        metrics: [["1,000", "Kg capacity"], ["2.5", "m/s speed"], ["36", "Month warranty"]]
      },
      service: {
        eyebrow: "Series 330 · Hospitality service",
        h1: "Forge <span class=\"gold\">Service Lift.</span>",
        desc: "Deep back-of-house logistics lift keeping carts, linen and culinary equipment moving quietly behind hospitality operations.",
        splitTitle: "Built for back-of-house.<br><span class=\"gold\">Clean steel utility.</span>",
        splitDesc: "Stainless bumper rails, wipe-clean ceilings and heavy duty guide rollers engineered for nonstop commercial schedules.",
        img: "images/freight-elevator-alt.jpg",
        alt: "Commercial building service elevator",
        site: "Grand Terminal Hotel, Vienna",
        bar: "91%",
        metrics: [["1,600", "Kg capacity"], ["1.6", "m/s speed"], ["24", "Month warranty"]]
      },
      walkway: {
        eyebrow: "Series 450 · Horizontal transit",
        h1: "Pathway <span class=\"gold\">Moving Walk.</span>",
        desc: "Long-span horizontal and low-incline autowalks with smooth induction start and luggage-safe aluminum pallets.",
        splitTitle: "Concourse throughput.<br><span class=\"gold\">Low-friction guidance.</span>",
        splitDesc: "Automatic radar sleep throttling and heavy-duty comb safety switches engineered for airports and rail hubs.",
        img: "images/escalator-transit.jpg",
        alt: "Station transit moving walkway",
        site: "Central Concourse, Zurich",
        bar: "93%",
        metrics: [["1,000", "mm pallet width"], ["0.6", "m/s flow"], ["24", "Month warranty"]]
      }
    };
    const data = systems[sysKey];
    if (data) {
      const heroEyebrow = $(".hero-page .eyebrow");
      const heroTitle = $(".hero-page h1");
      const heroDesc = $(".hero-page p");
      const splitH2 = $("[data-pdp-title]") || $(".hero-split .split-copy h2");
      const splitP = $("[data-pdp-desc]") || $(".hero-split .split-copy .lead");
      const splitImg = $("[data-pdp-img]") || $(".hero-split-media > img");
      const splitSite = $("[data-pdp-site]") || $(".hero-split-media .float-card strong");
      const splitBar = $("[data-pdp-bar]") || $(".hero-split-media .float-card .bar i");
      const metaItems = $$("[data-pdp-metrics] > div, .hero-split .hero-meta > div");
      if (heroEyebrow) heroEyebrow.textContent = data.eyebrow;
      if (heroTitle) heroTitle.innerHTML = data.h1;
      if (heroDesc) heroDesc.textContent = data.desc;
      if (splitH2) splitH2.innerHTML = data.splitTitle;
      if (splitP) splitP.textContent = data.splitDesc;
      if (splitImg) { splitImg.setAttribute("src", data.img); splitImg.setAttribute("alt", data.alt); }
      if (splitSite) splitSite.textContent = data.site;
      if (splitBar) splitBar.style.width = data.bar;
      metaItems.forEach((box, idx) => {
        if (!data.metrics[idx]) return;
        const st = $("strong", box);
        const sp = $("span", box);
        if (st) st.textContent = data.metrics[idx][0];
        if (sp) sp.textContent = data.metrics[idx][1];
      });
    }
  }

  const srvKey = new URLSearchParams(location.search).get("service");
  if (srvKey && navPath === "service-details.html") {
    const servicesMap = {
      installation: {
        eyebrow: "Service detail · Turnkey Installation",
        h1: "Precision turnkey<br><span class=\"gold\">commissioning.</span>",
        desc: "End-to-end delivery from laser shaft survey and structural rigging through EN 81-20 load verification and signed statutory handover.",
        tagSmall: "Service 01",
        tagTitle: "Turnkey Installation & Sign-Off",
        splitEyebrow: "Engineered delivery",
        splitH2: "Laser aligned.<br><span class=\"gold\">Zero-snag handover.</span>",
        splitDesc: "Our dedicated construction engineers manage hoisting, rail plumbing, drive calibration and compliance witness testing.",
        hudKicker: "Turnkey Commissioning",
        hudPill: "EN 81-20",
        bar: "96%",
        metrics: [["±0.8 mm", "Rail plumb"], ["12 wks", "Phased install"], ["100%", "Signed tests"]],
        img: "images/elevator-installation.jpg",
        alt: "Technician performing elevator shaft installation"
      },
      maintenance: {
        eyebrow: "Service detail · Preventive AMC",
        h1: "Preventive maintenance<br>that <span class=\"gold\">actually prevents.</span>",
        desc: "A structured inspection programme supported by remote diagnostics, documented in a digital report you can actually use.",
        tagSmall: "Service 02",
        tagTitle: "Preventive Maintenance & AMC",
        splitEyebrow: "Lifecycle assurance",
        splitH2: "Scheduled visits.<br><span class=\"gold\">Full compliance logs.</span>",
        splitDesc: "Planned mechanical calibration, telemetry trend review and certified safety inspections designed to keep every shaft online.",
        hudKicker: "Lifecycle Coverage",
        hudPill: "Certified",
        bar: "94%",
        metrics: [["99.7%", "Fleet uptime"], ["4x", "Annual visits"], ["Same-day", "Digital audit"]],
        img: "images/elevator-maintenance-1.jpg",
        alt: "Precision elevator car-top inspection and suspension ropes"
      },
      repair: {
        eyebrow: "Service detail · Repair & Diagnostics",
        h1: "Rapid diagnosis.<br><span class=\"gold\">Fixed the first time.</span>",
        desc: "Oscilloscope fault isolation and swift replacement by senior field engineers carrying calibrated OEM drive and door assemblies.",
        tagSmall: "Service 03",
        tagTitle: "Repair & Troubleshooting",
        splitEyebrow: "98.4% first-visit resolution",
        splitH2: "Targeted fault trace.<br><span class=\"gold\">Stocked dispatch vans.</span>",
        splitDesc: "Before arriving on site, engineers pull drive fault memory and telemetry logs so worn boards, relays or encoders are replaced promptly.",
        hudKicker: "Rapid Recovery",
        hudPill: "2 hr Dispatch",
        bar: "98%",
        metrics: [["98.4%", "First-visit fix"], ["2 hrs", "Metro arrival"], ["OEM", "Stocked vans"]],
        img: "images/elevator-controller.jpg",
        alt: "Elevator microprocessor controller cabinet and drive relays"
      },
      modernization: {
        eyebrow: "Service detail · Shaft Modernization",
        h1: "Modern drives inside<br><span class=\"gold\">existing shafts.</span>",
        desc: "Upgrade aging relays to regenerative PM drives, destination controls and bespoke finishes with minimal disruption to tenants.",
        tagSmall: "Service 04",
        tagTitle: "Drive & Cabin Modernization",
        splitEyebrow: "Up to 40% lower energy",
        splitH2: "Phased bank refits.<br><span class=\"gold\">Zero structural cut.</span>",
        splitDesc: "Re-use sound structural guides and counterweights while installing modern safety gear, optical curtains and whisper traction cores.",
        hudKicker: "Modernization Retrofit",
        hudPill: "-40% Draw",
        bar: "92%",
        metrics: [["-40%", "Grid draw"], ["+70%", "Reliability"], ["0", "Shaft demolition"]],
        img: "images/elevator-modernization.jpg",
        alt: "Modernized glass elevator hoistway and control drive"
      },
      consultancy: {
        eyebrow: "Service detail · Vertical Consultancy",
        h1: "Traffic studies &amp;<br><span class=\"gold\">safety audits.</span>",
        desc: "Independent peak-hour people-flow modeling, tender specification writing and impartial statutory condition assessments.",
        tagSmall: "Service 05",
        tagTitle: "Consultancy & Fleet Audits",
        splitEyebrow: "ISO 9001 engineering",
        splitH2: "Data-led planning.<br><span class=\"gold\">Unbiased verification.</span>",
        splitDesc: "Validate architect core layouts, forecast handling capacity and establish capital replacement roadmaps backed by field measurements.",
        hudKicker: "Advisory Studio",
        hudPill: "ISO 9001",
        bar: "95%",
        metrics: [["16 sec", "Wait target"], ["30-yr", "Capex horizon"], ["100%", "Vendor neutral"]],
        img: "images/elevator-destination-control.jpg",
        alt: "Destination control elevator lobby interface"
      },
      emergency: {
        eyebrow: "Service detail · 24/7 Emergency Support",
        h1: "Human response in<br><span class=\"gold\">under 20 seconds.</span>",
        desc: "Continuous response centres staffed by trained coordinators linking directly to cabin intercoms while routing the nearest unit.",
        tagSmall: "Service 06",
        tagTitle: "24/7 Entrapment & Emergency Desk",
        splitEyebrow: "Round-the-clock SLA",
        splitH2: "Immediate dispatch.<br><span class=\"gold\">Live intercom link.</span>",
        splitDesc: "Priority GPS routing reaches metropolitan sites rapidly while updating building security and trapped passengers throughout release.",
        hudKicker: "Emergency Command",
        hudPill: "24/7 Live",
        bar: "99%",
        metrics: [["<= 20s", "Line answer"], ["45 min", "Metro arrival"], ["365", "Days active"]],
        img: "images/escalator-shinjuku.jpg",
        alt: "Night operation transit escalator illuminated station"
      }
    };
    const srv = servicesMap[srvKey];
    if (srv) {
      const heroEyebrow = $(".hero-page .eyebrow");
      const heroTitle = $(".hero-page h1");
      const heroDesc = $(".hero-page p");
      const tagSmall = $("[data-sd-tag-small]") || $(".hero-split .corner-tag small");
      const tagTitle = $("[data-sd-tag-title]") || $(".hero-split .corner-tag strong");
      const splitEyebrow = $("[data-sd-eyebrow]") || $(".hero-split .split-copy .eyebrow");
      const splitH2 = $("[data-sd-h2]") || $(".hero-split .split-copy h2");
      const splitDesc = $("[data-sd-desc]") || $(".hero-split .split-copy .lead");
      const splitImg = $("[data-sd-img]") || $(".hero-split .split-media > img");
      const hudKicker = $("[data-sd-hud-kicker]");
      const hudPill = $("[data-sd-hud-pill]");
      const barEl = $("[data-sd-bar]");
      const kpiItems = $$("[data-sd-metrics] > div");
      if (heroEyebrow) heroEyebrow.textContent = srv.eyebrow;
      if (heroTitle) heroTitle.innerHTML = srv.h1;
      if (heroDesc) heroDesc.textContent = srv.desc;
      if (tagSmall) tagSmall.textContent = srv.tagSmall;
      if (tagTitle) tagTitle.textContent = srv.tagTitle;
      if (splitEyebrow) splitEyebrow.textContent = srv.splitEyebrow;
      if (splitH2) splitH2.innerHTML = srv.splitH2;
      if (splitDesc) splitDesc.textContent = srv.splitDesc;
      if (hudKicker) hudKicker.textContent = srv.hudKicker;
      if (hudPill) hudPill.textContent = srv.hudPill;
      if (barEl) barEl.style.width = srv.bar;
      if (splitImg) { splitImg.setAttribute("src", srv.img); splitImg.setAttribute("alt", srv.alt); }
      kpiItems.forEach((box, idx) => {
        if (!srv.metrics[idx]) return;
        const st = $("strong", box);
        const sp = $("span", box);
        if (st) st.textContent = srv.metrics[idx][0];
        if (sp) sp.textContent = srv.metrics[idx][1];
      });
    }
  }

  $$(".acc-item.open > .acc-body").forEach((b) => {
    b.style.maxHeight = b.scrollHeight + "px";
  });

  const dspSection = $("[data-dsp-section]");
  if (dspSection) {
    const dspModes = {
      peak:     { speed: "1",    wait: "16 sec", db: "42 dB", regen: "+38%", cars: "4 / 4 Sync",     g: "0.03 m/s² Lateral Jerk",   badge: "Morning Peak · AI Clustered" },
      balanced: { speed: "0.78", wait: "11 sec", db: "40 dB", regen: "+42%", cars: "3 / 4 Adaptive", g: "0.02 m/s² Ultra-Smooth",  badge: "Midday Flow · Eco Balance" },
      evening:  { speed: "1.28", wait: "14 sec", db: "44 dB", regen: "+36%", cars: "4 / 4 Express",  g: "0.04 m/s² Down-Peak Lock", badge: "Evening Express · High Rate" }
    };
    const wEl = $("[data-dsp-wait]", dspSection);
    const dEl = $("[data-dsp-db]", dspSection);
    const rEl = $("[data-dsp-regen]", dspSection);
    const cEl = $("[data-dsp-cars]", dspSection);
    const gEl = $("[data-dsp-g]", dspSection);
    const bEl = $("[data-dsp-badge]", dspSection);
    $$("[data-dsp-mode]", dspSection).forEach((btn) => {
      btn.addEventListener("click", () => {
        const cfg = dspModes[btn.getAttribute("data-dsp-mode")];
        if (!cfg) return;
        dspSection.style.setProperty("--dsp-speed", cfg.speed);
        $$("[data-dsp-mode]", dspSection).forEach((b) => b.classList.toggle("active", b === btn));
        if (wEl) wEl.textContent = cfg.wait;
        if (dEl) dEl.textContent = cfg.db;
        if (rEl) rEl.textContent = cfg.regen;
        if (cEl) cEl.textContent = cfg.cars;
        if (gEl) gEl.textContent = cfg.g;
        if (bEl) bEl.textContent = cfg.badge;
      });
    });
  }

  const pathSteps = $$("[data-path-step]");
  if (pathSteps.length) {
    pathSteps.forEach((card) => {
      card.addEventListener("click", () => {
        const wasActive = card.classList.contains("is-active");
        pathSteps.forEach((c) => c.classList.remove("is-active"));
        if (!wasActive) card.classList.add("is-active");
      });
    });
  }

  const abJourney = $("[data-ab-journey]");
  if (abJourney) {
    const abEras = {
      "1988": { idx: "Milestone 01 / 06", tag: "Foundation",            title: "The first workshop",       desc: "LiftCare was established with a precision machine shop dedicated to quiet hydraulic lifts for architectural residences and boutique galleries.", metric: "6 Founder Engineers" },
      "1997": { idx: "Milestone 02 / 06", tag: "Skyline Expansion",     title: "Into high-rise traction",  desc: "Our first permanent-magnet gearless traction core went live inside a 24-storey commercial tower, establishing our high-rise division.",    metric: "24-Storey Milestone" },
      "2006": { idx: "Milestone 03 / 06", tag: "Lifecycle Division",    title: "24/7 Service network",     desc: "Launched round-the-clock regional field response teams and structured Annual Maintenance Contracts across four hubs.",                    metric: "4 Regional Hubs" },
      "2015": { idx: "Milestone 04 / 06", tag: "Architectural Signature",title: "Scenic glass collection",  desc: "Partnered with international architects to unveil frameless low-iron structural glass cabins engineered as focal points in civic spaces.",   metric: "360° Structural Glass" },
      "2022": { idx: "Milestone 05 / 06", tag: "Connected Fleet",       title: "IoT predictive care",      desc: "Deployed real-time thermal, acoustic and door-cycle diagnostics across installed shafts to prevent unscheduled downtime weeks ahead.",     metric: "99.7% Fleet Uptime" },
      "2026": { idx: "Milestone 06 / 06", tag: "Net-Zero Drives",       title: "Regenerative standard",    desc: "Regenerative power-recovery drives became standard hardware across every new commercial, transit and hospitality installation.",           metric: "94% Drive Efficiency" }
    };
    const spotIdx = $("[data-j-spot-index]", abJourney);
    const spotTag = $("[data-j-spot-tag]", abJourney);
    const spotYr = $("[data-j-spot-year]", abJourney);
    const spotTitle = $("[data-j-spot-title]", abJourney);
    const spotDesc = $("[data-j-spot-desc]", abJourney);
    const spotMetric = $("[data-j-spot-metric]", abJourney);
    const selectEra = (yr) => {
      const cfg = abEras[yr];
      if (!cfg) return;
      $$("[data-j-year]", abJourney).forEach((b) => b.classList.toggle("active", b.getAttribute("data-j-year") === yr));
      $$("[data-j-card]", abJourney).forEach((c) => c.classList.toggle("active", c.getAttribute("data-j-card") === yr));
      if (spotIdx) spotIdx.textContent = cfg.idx;
      if (spotTag) spotTag.textContent = cfg.tag;
      if (spotYr) spotYr.textContent = yr;
      if (spotTitle) spotTitle.textContent = cfg.title;
      if (spotDesc) spotDesc.textContent = cfg.desc;
      if (spotMetric) spotMetric.textContent = cfg.metric;
    };
    $$("[data-j-year]", abJourney).forEach((b) => b.addEventListener("click", () => selectEra(b.getAttribute("data-j-year"))));
    $$("[data-j-card]", abJourney).forEach((c) => {
      c.addEventListener("click", () => selectEra(c.getAttribute("data-j-card")));
      c.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectEra(c.getAttribute("data-j-card")); }
      });
    });
  }

  $$(".ab-team-media img, .pj-test-avatar img").forEach((img) => {
    if (img.complete && img.naturalWidth === 0) img.style.display = "none";
    img.addEventListener("error", () => { img.style.display = "none"; });
  });

  const prCompare = $("[data-pr-compare]");
  if (prCompare) {
    $$("[data-cmp-col]", prCompare).forEach((btn) => {
      btn.addEventListener("click", () => {
        const col = btn.getAttribute("data-cmp-col");
        $$("[data-cmp-col]", prCompare).forEach((b) => b.classList.toggle("active", b === btn));
        $$("[data-col]", prCompare).forEach((cell) => {
          cell.classList.toggle("featured-col", cell.getAttribute("data-col") === col);
        });
      });
    });
  }

  const prCfg = $("[data-pr-cfg]");
  if (prCfg) {
    let rise = "mid";
    let app = "passenger";
    const cfgMap = {
      low_passenger:  { spin: "7s",   badge: "Low-Rise · Whisper MRL",   drive: "Compact MRL Traction", speed: "1.0 - 1.6 m/s", pit: "1,150 mm / 3,400 mm", save: "-34% Grid Draw" },
      low_glass:      { spin: "6.5s", badge: "Low-Rise · Scenic MRL",    drive: "Frameless Glass MRL",  speed: "1.0 - 1.75 m/s",pit: "1,250 mm / 3,550 mm", save: "-36% Grid Draw" },
      low_freight:    { spin: "8s",   badge: "Low-Rise · Heavy Hydra",   drive: "Dual-Ram Hydraulic",   speed: "0.63 - 1.0 m/s",pit: "1,500 mm / 3,800 mm", save: "-26% Standby" },
      mid_passenger:  { spin: "4.6s", badge: "Mid-Rise · Gearless",      drive: "PM Gearless Regen",    speed: "2.5 - 4.0 m/s", pit: "1,550 mm / 3,900 mm", save: "-40% Grid Draw" },
      mid_glass:      { spin: "4.4s", badge: "Mid-Rise · Signature Glass",drive: "Panoramic PM Regen",  speed: "2.5 - 4.0 m/s", pit: "1,650 mm / 4,100 mm", save: "-41% Grid Draw" },
      mid_freight:    { spin: "6s",   badge: "Mid-Rise · Geared Drive",  drive: "High-Torque Geared",   speed: "1.0 - 1.6 m/s", pit: "1,850 mm / 4,200 mm", save: "-32% Regen Load" },
      high_passenger: { spin: "2.6s", badge: "High-Rise · Express Bank", drive: "Dual-Winding Express", speed: "6.0 - 8.0 m/s", pit: "2,400 mm / 5,200 mm", save: "-44% Grid Draw" },
      high_glass:     { spin: "2.8s", badge: "High-Rise · Sky Atrium",   drive: "Shrouded Scenic Regen",speed: "5.0 - 7.0 m/s", pit: "2,500 mm / 5,300 mm", save: "-43% Grid Draw" },
      high_freight:   { spin: "3.8s", badge: "High-Rise · Tower Service",drive: "Heavy Traction Core",  speed: "2.5 - 3.5 m/s", pit: "2,200 mm / 4,600 mm", save: "-38% Grid Draw" }
    };
    const stageEl = $(".pr-cfg-stage", prCfg);
    const badgeEl = $("[data-cfg-badge]", prCfg);
    const driveEl = $("[data-cfg-drive]", prCfg);
    const speedEl = $("[data-cfg-speed]", prCfg);
    const pitEl   = $("[data-cfg-pit]", prCfg);
    const saveEl  = $("[data-cfg-save]", prCfg);
    const renderCfg = () => {
      const cfg = cfgMap[`${rise}_${app}`] || cfgMap.mid_passenger;
      if (stageEl) stageEl.style.setProperty("--cfg-spin", cfg.spin);
      if (badgeEl) badgeEl.textContent = cfg.badge;
      if (driveEl) driveEl.textContent = cfg.drive;
      if (speedEl) speedEl.textContent = cfg.speed;
      if (pitEl)   pitEl.textContent   = cfg.pit;
      if (saveEl)  saveEl.textContent  = cfg.save;
    };
    $$("[data-cfg-rise]", prCfg).forEach((b) => {
      b.addEventListener("click", () => {
        rise = b.getAttribute("data-cfg-rise");
        $$("[data-cfg-rise]", prCfg).forEach((x) => x.classList.toggle("active", x === b));
        renderCfg();
      });
    });
    $$("[data-cfg-app]", prCfg).forEach((b) => {
      b.addEventListener("click", () => {
        app = b.getAttribute("data-cfg-app");
        $$("[data-cfg-app]", prCfg).forEach((x) => x.classList.toggle("active", x === b));
        renderCfg();
      });
    });
  }

  const srvTelemetry = $("[data-srv-telemetry]");
  if (srvTelemetry) {
    const subMap = {
      doors: {
        badge: "Live · Door Operator Loop",
        status: "0.34 A Torque · Smooth",
        mtbf: "142,810",
        mtbfLbl: "Cycles Since Service",
        fix: "99.4%",
        fixLbl: "Curtain Optics Health",
        lat: "18 ms",
        latLbl: "Landing Re-Open Speed"
      },
      traction: {
        badge: "Live · Hoist Sheave Sensors",
        status: "±1.2% Rope Balance",
        mtbf: "0.02 mm/s",
        mtbfLbl: "Bearing Vibration RMS",
        fix: "99.8%",
        fixLbl: "Belted Strand Integrity",
        lat: "42 °C",
        latLbl: "PM Stator Thermal Headroom"
      },
      brake: {
        badge: "Live · Dual Safety Brake",
        status: "Armed · 12 ms Release",
        mtbf: "0.42 mm",
        mtbfLbl: "Dual Air-Gap Clearance",
        fix: "99.9%",
        fixLbl: "Coil Redundancy Score",
        lat: "94%",
        latLbl: "Regen Bus Recovery"
      }
    };
    const stage = $(".srv-iot-stage", srvTelemetry);
    const bdgEl = $("[data-srv-badge]", srvTelemetry);
    const stsEl = $("[data-srv-status]", srvTelemetry);
    const mEl   = $("[data-srv-mtbf]", srvTelemetry);
    const mlEl  = $("[data-srv-mtbf-lbl]", srvTelemetry);
    const fEl   = $("[data-srv-fix]", srvTelemetry);
    const flEl  = $("[data-srv-fix-lbl]", srvTelemetry);
    const lEl   = $("[data-srv-lat]", srvTelemetry);
    const llEl  = $("[data-srv-lat-lbl]", srvTelemetry);
    $$("[data-srv-sub]", srvTelemetry).forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-srv-sub");
        const cfg = subMap[key];
        if (!cfg) return;
        $$("[data-srv-sub]", srvTelemetry).forEach((b) => b.classList.toggle("active", b === btn));
        if (stage) stage.setAttribute("data-srv-focus", key);
        if (bdgEl) bdgEl.textContent = cfg.badge;
        if (stsEl) stsEl.textContent = cfg.status;
        if (mEl)   mEl.textContent   = cfg.mtbf;
        if (mlEl)  mlEl.textContent  = cfg.mtbfLbl;
        if (fEl)   fEl.textContent   = cfg.fix;
        if (flEl)  flEl.textContent  = cfg.fixLbl;
        if (lEl)   lEl.textContent   = cfg.lat;
        if (llEl)  llEl.textContent  = cfg.latLbl;
      });
    });
  }

  const srvSteps = $$("[data-srv-step]");
  if (srvSteps.length) {
    srvSteps.forEach((card) => {
      card.addEventListener("click", () => {
        const wasActive = card.classList.contains("is-active");
        srvSteps.forEach((c) => c.classList.remove("is-active"));
        if (!wasActive) card.classList.add("is-active");
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          card.click();
        }
      });
    });
  }

  const sdStages = $$("[data-sd-stage]");
  if (sdStages.length) {
    sdStages.forEach((card) => {
      card.addEventListener("click", () => {
        const wasActive = card.classList.contains("is-active");
        sdStages.forEach((c) => c.classList.remove("is-active"));
        if (!wasActive) card.classList.add("is-active");
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          card.click();
        }
      });
    });
  }

  const sdCare = $("[data-sd-care]");
  if (sdCare) {
    const careViews = {
      telemetry: {
        badge: "Live · Fleet Telemetry View",
        pill: "248 Shafts Synced",
        ring: "99.7%",
        arc: "5",
        kicker: "Portfolio Availability",
        title: "Nominal Real-Time Operation",
        sub: "Continuous 50 Hz drive & door optics polling",
        m: [["Systems monitored", "248"], ["Open advisories", "12"], ["Critical faults", "0"], ["Next inspection", "In 6 days"]]
      },
      archive: {
        badge: "Live · Inspection Archive",
        pill: "41 Reports / Mo",
        ring: "100%",
        arc: "0",
        kicker: "Audit Documentation",
        title: "Photo-Verified Field Logs",
        sub: "Technician condition records uploaded same day",
        m: [["Annual visits logged", "1,420"], ["Photo attachments", "4,890"], ["First-visit resolve", "98.4%"], ["Avg sign-off delay", "0 hrs"]]
      },
      compliance: {
        badge: "Live · Regulatory Passport",
        pill: "EN 81-20 Ready",
        ring: "100%",
        arc: "2",
        kicker: "Statutory Readiness",
        title: "Zero Overdue Certificates",
        sub: "Automated renewal tracking & witness test logs",
        m: [["Active certificates", "248 / 248"], ["Audit compliance", "100%"], ["Load test intervals", "Scheduled"], ["OEM standard", "ISO 9001"]]
      }
    };
    const stageEl = $(".sd-care-stage", sdCare);
    const bdg = $("[data-care-badge]", sdCare);
    const pil = $("[data-care-pill]", sdCare);
    const rVal = $("[data-care-ring-val]", sdCare);
    const hk = $("[data-care-hero-kicker]", sdCare);
    const ht = $("[data-care-hero-title]", sdCare);
    const hs = $("[data-care-hero-sub]", sdCare);
    const mCells = $$(".sd-care-metric", sdCare);
    $$("[data-care-view]", sdCare).forEach((btn) => {
      btn.addEventListener("click", () => {
        const cfg = careViews[btn.getAttribute("data-care-view")];
        if (!cfg) return;
        $$("[data-care-view]", sdCare).forEach((b) => b.classList.toggle("active", b === btn));
        if (stageEl) stageEl.style.setProperty("--arc-offset", cfg.arc);
        if (bdg) bdg.textContent = cfg.badge;
        if (pil) pil.textContent = cfg.pill;
        if (rVal) rVal.textContent = cfg.ring;
        if (hk) hk.textContent = cfg.kicker;
        if (ht) ht.textContent = cfg.title;
        if (hs) hs.textContent = cfg.sub;
        cfg.m.forEach(([lbl, val], idx) => {
          if (!mCells[idx]) return;
          const sm = $("small", mCells[idx]);
          const st = $("strong", mCells[idx]);
          if (sm) sm.textContent = lbl;
          if (st) st.textContent = val;
        });
      });
    });
  }

  const pjCase = $("[data-pj-case-wrap]");
  if (pjCase) {
    const phases = {
      geometry: {
        title: "Full-height low-iron glass core.",
        desc: "Engineered custom steel mullion spider brackets with zero external conduit visibility across a 38-storey open atrium courtyard.",
        pill: "Phase 01 · Shaft Geometry",
        bar: "88%",
        kpis: [["38", "Atrium storeys"], ["±0.8 mm", "Rail tolerance"], ["6 Cars", "Scenic glazing"]]
      },
      traction: {
        title: "4.0 m/s gearless AI dispatch.",
        desc: "Synchronized six-car permanent-magnet MRL bank installed in two live phased waves without halting adjacent occupied floors.",
        pill: "Phase 02 · Express Control",
        bar: "94%",
        kpis: [["4.0 m/s", "Express speed"], ["16 sec", "Peak wait time"], ["18 mos", "Live delivery"]]
      },
      impact: {
        title: "40% net energy recovered daily.",
        desc: "Regenerative drives return braking energy into the tower AC grid while reducing HVAC heat loads inside hoistways.",
        pill: "Phase 03 · Grid Recovery",
        bar: "98%",
        kpis: [["-40%", "Energy draw"], ["99.8%", "Measured uptime"], ["42 dB", "Whisper cabin"]]
      }
    };
    const h3 = $("[data-pj-case-title]", pjCase);
    const desc = $("[data-pj-case-desc]", pjCase);
    const pill = $("[data-pj-case-pill]", pjCase);
    const bar = $("[data-pj-case-bar]", pjCase);
    const kpiEls = $$("[data-pj-case-kpis] > div", pjCase);
    $$("[data-pj-phase]", pjCase).forEach((btn) => {
      btn.addEventListener("click", () => {
        const cfg = phases[btn.getAttribute("data-pj-phase")];
        if (!cfg) return;
        $$("[data-pj-phase]", pjCase).forEach((b) => b.classList.toggle("active", b === btn));
        if (h3) h3.textContent = cfg.title;
        if (desc) desc.textContent = cfg.desc;
        if (pill) pill.textContent = cfg.pill;
        if (bar) bar.style.width = cfg.bar;
        cfg.kpis.forEach(([v, l], idx) => {
          if (!kpiEls[idx]) return;
          const st = $("strong", kpiEls[idx]);
          const sp = $("span", kpiEls[idx]);
          if (st) st.textContent = v;
          if (sp) sp.textContent = l;
        });
      });
    });
  }

  const blRef = $("[data-bl-ref]");
  if (blRef) {
    const specs = {
      en81: {
        badge: "EN 81-20 & EN 81-50 · Passenger Lifts",
        title: "Full shaft clearance, barrier strength & UCM braking.",
        desc: "Europe's core lift safety standard governs pit refuge volumes, car door mechanical strength, dual-circuit safety gear, and unintended car movement (UCM) prevention.",
        kpis: [["15 kW", "Door impact rating"], ["1.0 s", "UCM brake trigger"], ["5,000 N", "Car apron rigidity"]],
        rules: [
          "Refuge spaces of 0.5 × 0.7 × 1.0 m enforced in pit and headroom zones",
          "Dual independent brake calipers verified for unintended car travel away from landing",
          "Laminated safety glass required for panoramic cars and landing glazed panels"
        ],
        scope: "Applicable to: <strong>Residential, Commercial &amp; Scenic Passenger Lifts</strong>",
        href: "service-details.html?service=modernization",
        cta: "Explore compliance upgrades"
      },
      en115: {
        badge: "EN 115-1 · Escalators & Moving Walks",
        title: "Step-chain monitoring, comb impact & skirt brush geometry.",
        desc: "Transit and retail escalators run continuously under dynamic crowd loads. EN 115-1 mandates redundant speed supervision, skirt deflectors, and auxiliary stopping distance.",
        kpis: [["0.50 m/s", "Nominal transit speed"], ["900–1000 mm", "Pallet / step widths"], ["1.2 s", "Max auxiliary brake stop"]],
        rules: [
          "Missing step / pallet optical sensors halt drive before landing entry",
          "Compliant skirt deflector brushes prevent footwear entrapment along side panels",
          "Automatic handrail speed synchronization triggers within ±15% slip deviation"
        ],
        scope: "Applicable to: <strong>Airports, Metro Stations &amp; Retail Atriums</strong>",
        href: "service-details.html?service=escalator",
        cta: "View escalator engineering"
      },
      iso25745: {
        badge: "ISO 25745-2 · Energy Classification",
        title: "Class A efficiency through regenerative drives & standby sleep.",
        desc: "Evaluates running energy per cycle alongside idle controller, shaft lighting, and cabin standby draw so facility teams can verify Net-Zero green building credits.",
        kpis: [["Class A", "Highest rating tier"], ["-42%", "Regenerative recovery"], ["< 50 W", "Deep-idle draw"]],
        rules: [
          "Permanent-magnet gearless machines eliminate gearbox oil drag and heat dissipation",
          "Auto-dimming LED cabin fixtures and fan shutdown after 5 minutes idle",
          "Harmonic-filtered 4-quadrant drives feed clean regenerative power to building grid"
        ],
        scope: "Applicable to: <strong>LEED, BREEAM &amp; IGBC Net-Zero Buildings</strong>",
        href: "products.html",
        cta: "Compare Class A systems"
      }
    };
    const badge = $("[data-bl-ref-badge]", blRef);
    const title = $("[data-bl-ref-title]", blRef);
    const desc = $("[data-bl-ref-desc]", blRef);
    const kpiEls = $$("[data-bl-ref-kpis] > div", blRef);
    const ruleEls = $$("[data-bl-ref-rules] li span", blRef);
    const scope = $("[data-bl-ref-scope]", blRef);
    const cta = $("[data-bl-ref-link]", blRef);
    $$("[data-bl-ref-tab]", blRef).forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-bl-ref-tab");
        const cfg = specs[key];
        if (!cfg) return;
        $$("[data-bl-ref-tab]", blRef).forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        if (badge) badge.textContent = cfg.badge;
        if (title) title.textContent = cfg.title;
        if (desc) desc.textContent = cfg.desc;
        if (scope) scope.innerHTML = cfg.scope;
        if (cta) {
          cta.href = cfg.href;
          const lbl = $(".btn-label", cta);
          if (lbl) lbl.textContent = cfg.cta;
          else cta.textContent = cfg.cta;
        }
        cfg.kpis.forEach(([v, l], idx) => {
          if (!kpiEls[idx]) return;
          const st = $("strong", kpiEls[idx]);
          const sp = $("span", kpiEls[idx]);
          if (st) st.textContent = v;
          if (sp) sp.textContent = l;
        });
        cfg.rules.forEach((txt, idx) => {
          if (ruleEls[idx]) ruleEls[idx].textContent = txt;
        });
      });
    });
  }

  startSlider();
})();
