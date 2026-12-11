// Helpers compartidos

window.SYG = window.SYG || {};

(function () {
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function formatScore(value) {
    return Number(value || 0).toLocaleString("es");
  }

  function formatDate(value) {
    try {
      return new Intl.DateTimeFormat("es", {
        day: "2-digit",
        month: "short",
      }).format(new Date(value));
    } catch (error) {
      return "—";
    }
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function withTimeout(promise, ms) {
    let timer = 0;
    const timeout = new Promise((_, reject) => {
      timer = window.setTimeout(() => reject(new Error("timeout")), ms);
    });
    return Promise.race([promise, timeout]).finally(() => {
      window.clearTimeout(timer);
    });
  }

  function onIdle(callback) {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(callback, { timeout: 2500 });
      return;
    }
    window.setTimeout(callback, 1200);
  }

  SYG.Utils = {
    clamp,
    lerp,
    rand,
    pick,
    formatScore,
    formatDate,
    uid,
    withTimeout,
    onIdle,
  };
})();
