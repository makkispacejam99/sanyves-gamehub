// Almacenamiento local con respaldo en memoria

window.SYG = window.SYG || {};

(function () {
  const PREFIX = "syg:";
  const memory = new Map();

  function get(key, fallback) {
    try {
      const raw = window.localStorage.getItem(PREFIX + key);
      if (raw !== null) return JSON.parse(raw);
    } catch (error) {
    }
    return memory.has(key) ? memory.get(key) : fallback;
  }

  function set(key, value) {
    memory.set(key, value);
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  SYG.Storage = { get, set };
})();
