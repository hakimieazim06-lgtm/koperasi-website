/* ==========================================================================
   KYG Website Interactions
   - Bilingual switcher (BM default / EN) with localStorage persistence
   - Sticky header scroll state
   - Scroll-spy active navigation highlighting (IntersectionObserver)
   - Accessible mobile navigation drawer
   - Subtle scroll-reveal animations respecting prefers-reduced-motion
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "kyg_lang";
  const DEFAULT_LANG = "ms";
  const dict = window.KYG_TRANSLATIONS || {};

  /* Helper: read nested value like "pillars.items.0.title" */
  function getByPath(obj, path) {
    return path.split(".").reduce(function (acc, key) {
      return acc && acc[key] !== undefined ? acc[key] : undefined;
    }, obj);
  }

  /* Apply selected language across DOM */
  function applyLanguage(lang) {
    const safeLang = dict[lang] ? lang : DEFAULT_LANG;
    const t = dict[safeLang];

    document.documentElement.lang = safeLang;

    if (t.meta) {
      document.title = t.meta.title;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute("content", t.meta.description);
      }
    }

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const value = getByPath(t, el.dataset.i18n);
      if (typeof value === "string") {
        el.textContent = value;
      }
    });

    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      const value = getByPath(t, el.dataset.i18nAlt);
      if (typeof value === "string") {
        el.setAttribute("alt", value);
      }
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      const value = getByPath(t, el.dataset.i18nAria);
      if (typeof value === "string") {
        el.setAttribute("aria-label", value);
      }
    });

    document.querySelectorAll("[data-lang]").forEach(function (btn) {
      const active = btn.dataset.lang === safeLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    updateMenuAriaLabel(safeLang);

    try {
      localStorage.setItem(STORAGE_KEY, safeLang);
    } catch (_) {
      /* Ignore storage restrictions */
    }
  }

  /* Header & Mobile Drawer */
  const header = document.getElementById("site-header");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("nav-mobile");

  function updateMenuAriaLabel(lang) {
    if (!menuToggle || !dict[lang]) return;
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    const key = isOpen ? "nav.menuClose" : "nav.menuOpen";
    const label = getByPath(dict[lang], key);
    if (label) menuToggle.setAttribute("aria-label", label);
  }

  function setMenuOpen(open) {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    mobileNav.setAttribute("aria-hidden", String(!open));
    mobileNav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    updateMenuAriaLabel(document.documentElement.lang || DEFAULT_LANG);
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", function () {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!isOpen);
    });

    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenuOpen(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && mobileNav.classList.contains("is-open")) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1024 && mobileNav.classList.contains("is-open")) {
        setMenuOpen(false);
      }
    });
  }

  /* Language Switcher Listeners */
  document.querySelectorAll("[data-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyLanguage(btn.dataset.lang);
    });
  });

  /* Sticky Header Border/Shadow on Scroll */
  function updateHeaderState() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }

  window.addEventListener("scroll", updateHeaderState, { passive: true });
  updateHeaderState();

  /* Active Navigation Scroll-Spy */
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav-desktop .nav-link, .nav-mobile__link");

  if ("IntersectionObserver" in window && sections.length && navLinks.length) {
    const spyObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          navLinks.forEach(function (link) {
            const match = link.getAttribute("href") === "#" + id;
            link.classList.toggle("is-active", match);
            if (match) {
              link.setAttribute("aria-current", "true");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      {
        rootMargin: "-25% 0px -60% 0px",
        threshold: 0,
      }
    );

    sections.forEach(function (sec) {
      spyObserver.observe(sec);
    });
  }

  /* Subtle Scroll-Reveal Animations */
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealItems = document.querySelectorAll(".reveal:not(.is-visible)");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    revealItems.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* Initialize Language */
  let savedLang = DEFAULT_LANG;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && dict[stored]) savedLang = stored;
  } catch (_) {
    savedLang = DEFAULT_LANG;
  }

  applyLanguage(savedLang);
})();
