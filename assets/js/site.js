/* Shared behaviour for every page: mobile menu, language switch, footer year.
   No dependencies. Safe to load with defer. */
(function () {
  "use strict";

  // Mobile menu
  var toggle = document.querySelector("[data-menu-toggle]");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 64rem)").addEventListener("change", function (mq) {
      if (mq.matches) setOpen(false);
    });
  }

  // Language switch: remember the choice and keep the URL hash (the builder stores the build there)
  document.addEventListener("click", function (e) {
    var link = e.target.closest ? e.target.closest("a[data-lang]") : null;
    if (!link) return;
    try { localStorage.setItem("lang", link.getAttribute("data-lang")); } catch (err) { /* storage may be blocked */ }
    if (location.hash && link.getAttribute("href").indexOf("#") === -1) {
      e.preventDefault();
      location.href = link.getAttribute("href") + location.hash;
    }
  });

  // Footer year
  var year = String(new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = year; });
})();
