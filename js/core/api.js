// Conexión con la API de puntajes
window.SYG = window.SYG || {};

(function () {
  const cfg = window.SYG_CONFIG || {};
  const base = String(cfg.API_URL || "").replace(/\/+$/, "");
  const configured = Boolean(base);
  const TIMEOUT = 8000;

  async function request(path, options = {}) {
    if (!configured) {
      return { ok: false, reason: "not-configured", data: null };
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT);

    try {
      const response = await fetch(base + path, {
        method: options.method || "GET",
        headers: options.body ? { "Content-Type": "application/json" } : undefined,
        body: options.body,
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        return {
          ok: false,
          reason: (payload && payload.reason) || `http-${response.status}`,
          data: null,
        };
      }

      return { ok: true, data: payload };
    } catch (error) {
      return {
        ok: false,
        reason: error.name === "AbortError" ? "timeout" : "network",
        data: null,
      };
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function fetchScores({ game = null, limit = 50 } = {}) {
    const query = new URLSearchParams();
    if (game) query.set("game", game);
    query.set("limit", String(limit));

    const result = await request(`/scores?${query}`);
    if (!result.ok) {
      return { ok: false, reason: result.reason, data: [] };
    }

    const rows = result.data && Array.isArray(result.data.data) ? result.data.data : [];
    return { ok: true, data: rows };
  }

  async function insertScore(row) {
    const result = await request("/scores", {
      method: "POST",
      body: JSON.stringify(row),
    });
    if (!result.ok) return { ok: false, reason: result.reason };
    return { ok: true, kept: !(result.data && result.data.kept === false) };
  }

  SYG.Api = { configured, fetchScores, insertScore };
})();
