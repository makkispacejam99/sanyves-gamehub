// Bloqueo de orientación y aviso para girar
window.SYG = window.SYG || {};

(function () {
  const MOBILE_QUERY = "(hover: none) and (pointer: coarse)";
  const MESSAGES = {
    landscape: "Este juego se juega mejor en horizontal.",
    portrait: "Este juego se juega mejor en vertical.",
  };

  let active = null;
  let prompt = null;
  let retryHandler = null;
  let requesting = false;
  let orientationMedia = null;
  let orientationTarget = null;
  let blocked = false;

  function isMobile() {
    return window.matchMedia(MOBILE_QUERY).matches;
  }

  function isPortrait() {
    return window.matchMedia("(orientation: portrait)").matches;
  }

  function createPrompt(mode) {
    const el = document.createElement("div");
    el.className = "rotate-prompt is-visible";
    el.dataset.mode = mode;
    el.setAttribute("role", "status");
    el.innerHTML = `
      <div class="rotate-prompt-card">
        <svg class="rotate-prompt-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
          <rect x="20" y="8" width="24" height="48" rx="6" />
          <path d="M28 48h8" />
          <path d="M42 20a20 20 0 0 1 9 15" />
          <path d="m51 29 1 7 7-1" />
        </svg>
        <strong>Gira tu dispositivo</strong>
        <p>${MESSAGES[mode]}</p>
      </div>
    `;
    document.body.append(el);
    return el;
  }

  function showPrompt(mode) {
    if (!prompt) prompt = createPrompt(mode);
  }

  function hidePrompt() {
    if (!prompt) return;
    prompt.remove();
    prompt = null;
  }

  function sync() {
    if (!active) return;

    const wrong =
      active.mode === "landscape" ? isPortrait() : !isPortrait();

    if (wrong) {
      showPrompt(active.mode);
      if (!blocked) {
        blocked = true;
        if (active.onBlocked) active.onBlocked();
      }
      return;
    }

    hidePrompt();
    blocked = false;
  }

  async function requestLock() {
    if (!active || requesting) return;
    requesting = true;

    try {
      if (!window.screen || !window.screen.orientation) return;

      try {
        if (typeof window.screen.orientation.lock === "function") {
          await window.screen.orientation.lock(active.mode);
        }
      } catch (error) {}
    } finally {
      requesting = false;
    }
  }

  function lock(mode, onBlocked) {
    if (active || !isMobile()) return;

    active = {
      mode: mode === "portrait" ? "portrait" : "landscape",
      onBlocked: typeof onBlocked === "function" ? onBlocked : null,
    };
    blocked = false;

    orientationMedia = window.matchMedia("(orientation: portrait)");
    orientationMedia.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    document.addEventListener("visibilitychange", sync);

    if (window.screen && window.screen.orientation) {
      orientationTarget = window.screen.orientation;
      if (typeof orientationTarget.addEventListener === "function") {
        orientationTarget.addEventListener("change", sync);
      }
    }

    sync();

    retryHandler = () => {
      retryHandler = null;
      requestLock();
    };

    document.addEventListener("pointerdown", retryHandler, { once: true });
    requestLock();
  }

  function unlock() {
    if (!active) return;

    active = null;
    blocked = false;

    if (retryHandler) {
      document.removeEventListener("pointerdown", retryHandler);
      retryHandler = null;
    }

    if (orientationMedia) {
      orientationMedia.removeEventListener("change", sync);
      orientationMedia = null;
    }

    if (orientationTarget) {
      if (typeof orientationTarget.removeEventListener === "function") {
        orientationTarget.removeEventListener("change", sync);
      }
      orientationTarget = null;
    }

    window.removeEventListener("resize", sync);
    window.removeEventListener("orientationchange", sync);
    document.removeEventListener("visibilitychange", sync);
    hidePrompt();

    try {
      if (window.screen && window.screen.orientation) {
        window.screen.orientation.unlock();
      }
    } catch (error) {}
  }

  SYG.Orientation = { isMobile, lock, unlock };
})();
