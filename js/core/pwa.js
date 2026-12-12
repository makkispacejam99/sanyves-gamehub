// Instalación de la app (PWA)

window.SYG = window.SYG || {};

(function () {
  function allowed() {
    const secure = window.isSecureContext;
    return secure && "serviceWorker" in navigator;
  }

  function register() {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  function init() {
    if (!allowed()) return;
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register);
  }

  SYG.PWA = { init };
})();
