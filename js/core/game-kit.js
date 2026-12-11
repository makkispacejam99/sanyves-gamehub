// Piezas comunes de los minijuegos
window.SYG = window.SYG || {};

(function () {
  function createTimers() {
    const ids = new Set();

    function schedule(callback, ms) {
      const id = window.setTimeout(() => {
        ids.delete(id);
        callback();
      }, ms);
      ids.add(id);
      return id;
    }

    function cancel(id) {
      if (!id) return;
      window.clearTimeout(id);
      ids.delete(id);
    }

    function clear() {
      ids.forEach((id) => window.clearTimeout(id));
      ids.clear();
    }

    return { schedule, cancel, clear };
  }

  function selectDifficulty(root, difficulties, id) {
    const difficulty = difficulties[id] || difficulties.normal;
    root.querySelectorAll("[data-difficulty]").forEach((button) => {
      button.classList.toggle(
        "is-active",
        button.dataset.difficulty === difficulty.id
      );
    });
    return difficulty;
  }

  function createMessage(els, timers) {
    let active = 0;

    function show(text, type = "info", duration = 1900) {
      if (!els) return;
      if (active) timers.cancel(active);
      els.message.textContent = text;
      els.message.className = `game-message is-visible game-message--${type}`;
      active = timers.schedule(() => {
        if (!els) return;
        els.message.classList.remove("is-visible");
        active = 0;
      }, duration);
    }

    function hide() {
      if (!els) return;
      if (active) timers.cancel(active);
      active = 0;
      els.message.classList.remove("is-visible");
    }

    return { show, hide };
  }

  function confirmExit({ getState, pause, resume, goHome }) {
    const state = getState();
    if (!state.running) {
      goHome();
      return Promise.resolve();
    }

    const wasPaused = state.paused;
    if (!wasPaused) pause();

    return SYG.UI.confirm({
      title: "¿Salir de la partida?",
      message: "El puntaje de esta ronda no se guardará.",
      confirmText: "Salir",
      cancelText: "Seguir jugando",
      danger: true,
    }).then((confirmed) => {
      if (!getState()) return;
      if (confirmed) {
        goHome();
        return;
      }
      if (!wasPaused) resume();
    });
  }

  function bindVisibilityPause(getState, pause) {
    document.addEventListener("visibilitychange", () => {
      const state = getState();
      if (document.hidden && state && state.running && !state.paused) pause();
    });
  }

  function observeResize(element, measure, signal) {
    if (!("ResizeObserver" in window)) {
      window.addEventListener("resize", measure, { signal });
      return null;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return observer;
  }

  function guardImage(item, { schedule, timeout = 3000 } = {}) {
    const img = item.el.querySelector("img");
    const finish = (broken) => {
      item.ready = true;
      item.broken = broken;
      item.el.style.visibility = "";
    };

    if (!img) {
      finish(false);
      return;
    }

    if (img.complete) {
      finish(img.naturalWidth === 0);
      return;
    }

    item.el.style.visibility = "hidden";
    img.addEventListener("load", () => finish(img.naturalWidth === 0), {
      once: true,
    });
    img.addEventListener("error", () => finish(true), { once: true });

    if (schedule && timeout) {
      schedule(() => {
        if (!item.ready) finish(true);
      }, timeout);
    }
  }

  function updateBest(el, game) {
    if (!el) return;
    const best = SYG.Scores.best(game);
    el.textContent = best
      ? `Tu mejor puntaje local: ${SYG.Utils.formatScore(best)}`
      : "Aún no hay puntaje guardado. ¡Sé el primero!";
  }

  function flash(element, className, ms, timers) {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    timers.schedule(() => element.classList.remove(className), ms);
  }

  SYG.GameKit = {
    createTimers,
    selectDifficulty,
    createMessage,
    confirmExit,
    bindVisibilityPause,
    observeResize,
    guardImage,
    updateBest,
    flash,
  };
})();
