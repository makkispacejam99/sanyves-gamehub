// Puntajes locales y sincronización con la nube

window.SYG = window.SYG || {};

(function () {
  const KEY = "scores";
  const MAX_LOCAL = 200;

  function normalizeRemote(row) {
    return {
      id: row.id,
      player: row.player_name,
      game: row.game,
      score: Number(row.score) || 0,
      difficulty: row.difficulty,
      createdAt: row.created_at,
      source: "online",
    };
  }

  function normalizeLocal(row) {
    return {
      id: row.id,
      player: row.player,
      game: row.game,
      score: Number(row.score) || 0,
      difficulty: row.difficulty,
      createdAt: row.createdAt,
      pending: Boolean(row.pending),
      source: "local",
    };
  }

  function getLocal() {
    return SYG.Storage.get(KEY, []);
  }

  function setLocal(list) {
    SYG.Storage.set(KEY, list.slice(0, MAX_LOCAL));
  }

  function markSynced(id) {
    const list = getLocal().map((row) =>
      row.id === id ? { ...row, pending: false } : row
    );
    setLocal(list);
  }

  async function save({ player, game, score, difficulty }) {
    const clean = String(player || "")
      .replace(/\s+/g, " ")
      .replace(/[<>]/g, "")
      .trim()
      .slice(0, 16);

    if (!clean) {
      return { ok: false, reason: "name" };
    }

    const entry = {
      id: SYG.Utils.uid(),
      player: clean,
      game,
      score: Math.max(0, Math.round(Number(score) || 0)),
      difficulty,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    const list = getLocal();
    list.unshift(entry);
    setLocal(list);
    SYG.Storage.set("playerName", clean);
    updateBest(entry);

    const result = await SYG.Api.insertScore({
      player_name: entry.player,
      game: entry.game,
      score: entry.score,
      difficulty: entry.difficulty,
    });

    if (result.ok) {
      markSynced(entry.id);
      return { ok: true, synced: true, kept: result.kept !== false, entry };
    }

    return { ok: true, synced: false, entry };
  }

  async function syncPending() {
    if (!SYG.Api.configured) return;
    const pending = getLocal().filter((row) => row.pending).slice(0, 8);
    if (!pending.length) return;

    for (const row of pending) {
      const result = await SYG.Api.insertScore({
        player_name: row.player,
        game: row.game,
        score: row.score,
        difficulty: row.difficulty,
      });
      if (result.ok) markSynced(row.id);
    }
  }

  function topPerGame(rows, perGame) {
    const seen = {};
    return rows.filter((row) => {
      seen[row.game] = (seen[row.game] || 0) + 1;
      return seen[row.game] <= perGame;
    });
  }

  async function list({ game = null } = {}) {
    const cfg = window.SYG_CONFIG || {};
    const limit = cfg.LEADERBOARD_LIMIT || 50;
    const perGame = cfg.LEADERBOARD_PER_GAME || 5;

    if (SYG.Api.configured) {
      const remote = await SYG.Api.fetchScores({ game, limit: game ? limit : perGame });
      if (remote.ok) {
        return {
          source: "online",
          rows: remote.data.map(normalizeRemote),
        };
      }
    }

    const sorted = getLocal()
      .filter((row) => !game || row.game === game)
      .sort((a, b) => b.score - a.score || new Date(a.createdAt) - new Date(b.createdAt));
    const rows = (game ? sorted : topPerGame(sorted, perGame))
      .slice(0, limit)
      .map(normalizeLocal);

    return { source: "local", rows };
  }

  function updateBest(entry) {
    const key = `best:${entry.game}`;
    const best = Number(SYG.Storage.get(key, 0)) || 0;
    if (entry.score > best) SYG.Storage.set(key, entry.score);
  }

  function best(game) {
    return Number(SYG.Storage.get(`best:${game}`, 0)) || 0;
  }

  SYG.Scores = { save, list, syncPending, best };
})();
