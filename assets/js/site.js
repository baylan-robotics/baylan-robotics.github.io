/* Shared behaviour for every page: header menus, mobile navigation, platform dialogs (home page),
   language choice, footer year. Header logic comes from the T-Lyn homepage preview. No dependencies. */
(function () {
  "use strict";

  var nav = document.querySelector(".site-nav");
  var hamburger = document.querySelector(".hamburger");
  var toggles = Array.prototype.slice.call(document.querySelectorAll("[data-menu]"));
  var menuFor = function (button) { return document.getElementById(button.getAttribute("data-menu")); };

  function closeMenus(except) {
    toggles.forEach(function (toggle) {
      if (toggle === except) return;
      toggle.setAttribute("aria-expanded", "false");
      menuFor(toggle).hidden = true;
    });
  }
  function setNav(open) {
    if (!nav || !hamburger) return;
    hamburger.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    closeMenus();
  }
  if (hamburger) hamburger.addEventListener("click", function () { setNav(!nav.classList.contains("is-open")); });
  toggles.forEach(function (toggle) {
    toggle.addEventListener("click", function () {
      var menu = menuFor(toggle);
      var open = menu.hidden;
      if (nav && !nav.contains(toggle)) setNav(false);
      closeMenus(toggle);
      menu.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    });
  });
  window.matchMedia("(min-width: 991px)").addEventListener("change", function () { setNav(false); });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
    var active = toggles.filter(function (t) { return !menuFor(t).hidden; })[0];
    if (active) { closeMenus(); active.focus(); }
    else if (nav && nav.classList.contains("is-open")) { setNav(false); hamburger.focus(); }
  });
  document.addEventListener("focusin", function (e) {
    if (!e.target.closest(".site-top")) setNav(false);
    else if (!e.target.closest(".drop")) closeMenus();
    else closeMenus(e.target.closest(".drop").querySelector("[data-menu]"));
  });

  // Clicks: close menus, open a platform dialog when the page has one (the home page), else follow the link.
  document.addEventListener("click", function (e) {
    var target = e.target;
    var opener = target.closest("[data-open]");
    var dialog = document.querySelector("dialog[open]");
    if (dialog && (target === dialog || target.closest("[data-close],a,[data-open]"))) dialog.close();
    if (!target.closest(".site-top") || target.closest("a")) setNav(false);
    if (!target.closest(".drop")) closeMenus();
    if (opener) {
      var panel = document.getElementById(opener.getAttribute("data-open"));
      if (!panel || !panel.showModal) return;
      e.preventDefault();
      panel.showModal();
      panel.scrollTop = 0;
      panel.querySelector("[data-close]").focus({ preventScroll: true });
    }
  });

  // Language links: remember the choice and keep the URL hash (the builder stores the build there).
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
