// Inicio: dock, filtros y tabla de puntajes

window.SYG = window.SYG || {};

(function () {
  const DIFFICULTY_LABELS = {
    easy: "Fácil",
    normal: "Normal",
    hard: "Desafío",
  };

  const GAME_LABELS = {
    cruce: "A la Cesta",
    lluvia: "Lluvia de Comida",
  };

  let currentFilter = "all";
  let requestId = 0;
  let initialized = false;

  function initDock() {
    const items = document.querySelectorAll(".dock-item[data-scroll]");
    if (!items.length || !("IntersectionObserver" in window)) return;

    const byId = new Map();
    items.forEach((item) => byId.set(item.dataset.scroll, item));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (!visible) return;
        const active = byId.get(visible.target.id);
        items.forEach((item) => {
          const isActive = item === active;
          item.classList.toggle("is-active", isActive);
          item.setAttribute("aria-current", isActive ? "true" : "false");
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );

    byId.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  function init() {
    if (initialized) return;
    initialized = true;
    initDock();

    document.querySelectorAll("[data-game-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        currentFilter = button.dataset.gameFilter;
        document.querySelectorAll("[data-game-filter]").forEach((item) => {
          item.classList.toggle("is-active", item === button);
        });
        loadScores();
      });
    });

    const refresh = document.getElementById("score-refresh");
    if (refresh) {
      refresh.addEventListener("click", () => loadScores(true));
    }
  }

  function onShow() {
    loadScores();
    if (SYG.Api.configured) {
      SYG.Scores.syncPending().catch(() => {});
    }
  }

  async function loadScores(force = false) {
    const body = document.getElementById("score-body");
    const empty = document.getElementById("score-empty");
    const table = document.getElementById("score-table");
    const source = document.getElementById("score-source");
    const refresh = document.getElementById("score-refresh");
    if (!body || !empty || !table || !source) return;

    const id = ++requestId;
    if (refresh && force) refresh.disabled = true;

    body.innerHTML = "";
    empty.hidden = true;
    table.hidden = false;

    for (let i = 0; i < 5; i += 1) {
      const row = document.createElement("tr");
      for (let j = 0; j < 6; j += 1) {
        const cell = document.createElement("td");
        const bar = document.createElement("span");
        bar.className = "score-skeleton";
        bar.style.width = j === 1 ? "70%" : "45%";
        cell.append(bar);
        row.append(cell);
      }
      body.append(row);
    }

    let result;
    try {
      result = await SYG.Scores.list({
        game: currentFilter === "all" ? null : currentFilter,
      });
    } catch {
      result = { source: "local", rows: [] };
    }

    if (id !== requestId) return;

    if (refresh) refresh.disabled = false;
    renderRows(result.rows);

    source.textContent = result.source === "online" ? "En línea" : "Local";
    source.className = `source-badge ${
      result.source === "online" ? "is-online" : "is-local"
    }`;
    source.title =
      result.source === "online"
        ? "Puntajes compartidos con el servidor"
        : SYG.Api.configured
        ? "Sin conexión: mostrando los puntajes de este dispositivo"
        : "Modo local: configura API_URL en js/config.js para compartir la tabla";
  }

  function renderRows(rows) {
    const body = document.getElementById("score-body");
    const empty = document.getElementById("score-empty");
    const table = document.getElementById("score-table");
    if (!body || !empty || !table) return;

    body.innerHTML = "";

    if (!rows.length) {
      table.hidden = true;
      empty.hidden = false;
      return;
    }

    table.hidden = false;
    empty.hidden = true;

    rows.forEach((row, index) => {
      const tr = document.createElement("tr");

      const rankCell = document.createElement("td");
      const rank = document.createElement("span");
      rank.className = "rank-badge";
      if (index < 3) rank.classList.add(`rank-badge--${index + 1}`);
      rank.textContent = String(index + 1);
      rankCell.append(rank);

      const playerCell = document.createElement("td");
      playerCell.className = "score-player";
      playerCell.textContent = row.player;

      const gameCell = document.createElement("td");
      const gamePill = document.createElement("span");
      gamePill.className = `game-pill game-pill--${row.game}`;
      gamePill.textContent = GAME_LABELS[row.game] || row.game;
      gameCell.append(gamePill);

      const scoreCell = document.createElement("td");
      scoreCell.className = "score-value";
      scoreCell.textContent = SYG.Utils.formatScore(row.score);

      const difficultyCell = document.createElement("td");
      difficultyCell.className = "col-difficulty";
      const difficulty = document.createElement("span");
      difficulty.className = "difficulty-pill";
      difficulty.textContent =
        DIFFICULTY_LABELS[row.difficulty] || row.difficulty || "—";
      difficultyCell.append(difficulty);

      const dateCell = document.createElement("td");
      dateCell.className = "col-date score-date";
      dateCell.textContent = SYG.Utils.formatDate(row.createdAt);

      tr.append(rankCell, playerCell, gameCell, scoreCell, difficultyCell, dateCell);
      body.append(tr);
    });
  }

  SYG.Hub = { init, onShow };
})();
