/* ==========================================================================
   ЛОГИКА САЙТА
   --------------------------------------------------------------------------
   Контакты и ссылки берутся из assets/js/config.js.
   Здесь — только поведение: меню, ссылки, анимации, диалог.
   ========================================================================== */

(function () {
  "use strict";

  var SITE = window.SITE || {};
  var $ = function (selector, context) {
    return (context || document).querySelector(selector);
  };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };
  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     Ссылки и сообщения
     ------------------------------------------------------------------------ */

  function getMessage(key) {
    var messages = SITE.messages || {};
    return messages[key] || messages.default || "Здравствуйте! Хочу сайт и автоматизацию заявок";
  }

  function withText(url, text) {
    if (!url) return "#";
    try {
      var parsed = new URL(url, window.location.href);
      if (text) parsed.searchParams.set("text", text);
      return parsed.toString();
    } catch (error) {
      return url;
    }
  }

  function externalize(link) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }

  function applySiteData() {
    $$("[data-site]").forEach(function (element) {
      var key = element.getAttribute("data-site");
      if (key && SITE[key] !== undefined && SITE[key] !== "") {
        element.textContent = SITE[key];
      }
    });

    $$("[data-link]").forEach(function (link) {
      var type = link.getAttribute("data-link");

      if (type === "telegram") {
        var config = SITE.telegram;
        if (!config || !config.url) return;
        var customText = link.getAttribute("data-message-text");
        var text = customText === null ? getMessage(link.getAttribute("data-message")) : customText;
        link.href = withText(config.url, text);
        externalize(link);
      }

      if (type === "github") {
        if (!SITE.github) {
          link.hidden = true;
        } else {
          link.href = SITE.github;
          link.hidden = false;
          externalize(link);
        }
      }
    });

    $$("[data-link-label]").forEach(function (element) {
      var type = element.getAttribute("data-link-label");
      if (type && SITE[type] && SITE[type].label) {
        element.textContent = SITE[type].label;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Шапка, мобильное меню, активный раздел
     ------------------------------------------------------------------------ */

  function initNavigation() {
    var header = $(".site-header");
    var nav = $("#nav");
    var toggle = $(".nav-toggle");
    var toTop = $(".to-top");

    function closeNav() {
      if (!nav || !toggle) return;
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Открыть меню");
      document.body.classList.remove("nav-open");
    }

    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var isOpen = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
        document.body.classList.toggle("nav-open", isOpen);
      });

      $$("a", nav).forEach(function (link) {
        link.addEventListener("click", closeNav);
      });

      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeNav();
      });

      document.addEventListener("click", function (event) {
        if (!nav.classList.contains("is-open")) return;
        if (nav.contains(event.target) || toggle.contains(event.target)) return;
        closeNav();
      });

      window.addEventListener("resize", function () {
        if (window.innerWidth >= 1080) closeNav();
      }, { passive: true });
    }

    var lastScroll = -1;
    function onScroll() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (header) header.classList.toggle("is-scrolled", y > 8);
      if (toTop) toTop.classList.toggle("is-visible", y > 700);

      if (y !== lastScroll) {
        lastScroll = y;
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* Подсветка текущего раздела в меню */
    if ("IntersectionObserver" in window && nav) {
      var navLinks = $$('a[href^="#"]', nav).filter(function (link) {
        return !link.classList.contains("nav-cta");
      });

      var sections = navLinks.map(function (link) {
        return document.querySelector(link.getAttribute("href"));
      }).filter(Boolean);

      var visibleSections = {};

      var sectionObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          visibleSections[entry.target.id] = entry.isIntersecting;
        });

        var activeId = null;
        sections.forEach(function (section) {
          if (visibleSections[section.id]) activeId = section.id;
        });

        navLinks.forEach(function (link) {
          var isActive = Boolean(activeId) && link.getAttribute("href") === "#" + activeId;
          link.classList.toggle("is-active", isActive);
          if (isActive) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

      sections.forEach(function (section) {
        sectionObserver.observe(section);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Появление блоков при скролле
     ------------------------------------------------------------------------ */

  function initReveal() {
    var elements = $$(".reveal");

    if (!elements.length) return;

    if (!("IntersectionObserver" in window) || prefersReduced) {
      elements.forEach(function (element) {
        element.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });

    elements.forEach(function (element) {
      observer.observe(element);
    });
  }

  /* ------------------------------------------------------------------------
     Прогресс чтения и мобильная панель связи
     ------------------------------------------------------------------------ */

  function initScrollProgress() {
    var bar = $(".scroll-progress");
    if (!bar) return;

    var ticking = false;

    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var y = window.pageYOffset || doc.scrollTop;
      var progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      bar.style.transform = "scaleX(" + progress + ")";
      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  function initMobileCta() {
    var bar = $("#mobile-cta");
    if (!bar) return;

    var contact = $("#contact");
    var contactVisible = false;
    var ticking = false;

    function update() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      bar.classList.toggle("is-visible", y > 520 && !contactVisible);
      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    /* В блоке контактов кнопка уже есть — панель там не нужна. */
    if (contact && "IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        contactVisible = entries[0].isIntersecting;
        onScroll();
      }, { threshold: 0.05 }).observe(contact);
    }

    update();
  }

  /* ------------------------------------------------------------------------
     Политика конфиденциальности
     ------------------------------------------------------------------------ */

  function initPrivacyDialog() {
    var dialog = $("#privacy-dialog");
    if (!dialog) return;

    function openDialog() {
      document.body.classList.add("dialog-open");
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    }

    function closeDialog() {
      if (typeof dialog.close === "function" && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
        document.body.classList.remove("dialog-open");
      }
    }

    $$("[data-open-privacy]").forEach(function (trigger) {
      trigger.addEventListener("click", function (event) {
        event.preventDefault();
        openDialog();
      });
    });

    $$("[data-close-privacy]").forEach(function (trigger) {
      trigger.addEventListener("click", closeDialog);
    });

    dialog.addEventListener("close", function () {
      document.body.classList.remove("dialog-open");
    });

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeDialog();
    });
  }

  /* ------------------------------------------------------------------------
     Запуск
     ------------------------------------------------------------------------ */

  function init() {
    applySiteData();

    $$("[data-year]").forEach(function (element) {
      element.textContent = String(new Date().getFullYear());
    });

    initNavigation();
    initReveal();
    initScrollProgress();
    initMobileCta();
    initPrivacyDialog();
  }

  try {
    init();
  } catch (error) {
    /* Если что-то сломалось — показываем контент без анимаций */
    document.documentElement.classList.remove("js");
    console.error("Ошибка инициализации сайта:", error);
  }
})();
