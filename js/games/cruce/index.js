// Montaje y ciclo de A la Cesta
window.SYG = window.SYG || {};

(function () {
  const { DIFFICULTIES, BRIEFING_STEPS, TEMPLATE, createState } =
    SYG.CruceConfig;

  let root = null;
  let els = null;
  let state = null;
  let controller = null;
  let resizeObserver = null;
  let message = null;
  let board = null;
  let controls = null;
  let rules = null;

  const timers = SYG.GameKit.createTimers();

  const game = {
    get root() {
      return root;
    },
    get els() {
      return els;
    },
    get state() {
      return state;
    },
    get controller() {
      return controller;
    },
    get message() {
      return message;
    },
    get board() {
      return board;
    },
    get controls() {
      return controls;
    },
    get rules() {
      return rules;
    },
    timers,
    handleAction,
    setDifficulty,
    updateHint,
    togglePause,
    pauseGame,
    resumeGame,
    endGame,
    clearSelection,
  };

  function mount(container) {
    root = container;
    root.innerHTML = TEMPLATE;

    els = {
      board: root.querySelector("[data-board]"),
      belt: root.querySelector("[data-belt]"),
      foodLayer: root.querySelector("[data-food-layer]"),
      baskets: root.querySelector("[data-baskets]"),
      message: root.querySelector("[data-message]"),
      intro: root.querySelector("[data-intro]"),
      pause: root.querySelector("[data-pause]"),
      countdown: root.querySelector("[data-countdown]"),
      pauseBtn: root.querySelector('[data-action="pause"]'),
      score: root.querySelector('[data-hud="score"]'),
      combo: root.querySelector('[data-hud="combo"]'),
      lives: root.querySelector('[data-hud="lives"]'),
      hint: root.querySelector("[data-hint]"),
      best: root.querySelector("[data-best]"),
    };

    controller = new AbortController();
    state = createState();
    message = SYG.GameKit.createMessage(els, timers);
    board = SYG.CruceBoard(game);
    rules = SYG.CruceRules(game);
    controls = SYG.CruceControls(game);

    controls.bindEvents();
    bindEvents();
    SYG.Audio.refreshButtons();
    SYG.Foods.preload();
    measure();
    updateBest();
    showIntro();

    resizeObserver = SYG.GameKit.observeResize(
      els.board,
      measure,
      controller.signal
    );

    SYG.Orientation.lock("landscape", pauseGame);
  }

  function unmount() {
    if (!root) return;
    SYG.Orientation.unlock();
    state.running = false;
    cancelAnimationFrame(state.raf);
    timers.clear();
    if (resizeObserver) resizeObserver.disconnect();
    if (controller) controller.abort();
    root.innerHTML = "";
    root = null;
    els = null;
    state = null;
    controller = null;
    resizeObserver = null;
    message = null;
    board = null;
    controls = null;
    rules = null;
  }

  function bindEvents() {
    SYG.GameKit.bindVisibilityPause(() => state, pauseGame);
  }

  function measure() {
    board.measure();
  }

  function setDifficulty(id) {
    if (state.running || !DIFFICULTIES[id]) return;
    applyDifficulty(id);
    rules.updateHud();
  }

  function handleAction(action) {
    if (action === "back") requestExit();
    else if (action === "pause") togglePause();
    else if (action === "start") startGame();
    else if (action === "resume") resumeGame();
    else if (action === "restart") restartFromPause();
    else if (action === "quit") requestExit();
  }

  function applyDifficulty(difficultyId) {
    const difficulty = DIFFICULTIES[difficultyId];
    state.difficultyId = difficulty.id;
    state.difficulty = difficulty;
    state.maxLives = difficulty.lives;
    state.lives = difficulty.lives;
    state.speed = difficulty.start;
    SYG.GameKit.selectDifficulty(root, DIFFICULTIES, difficultyId);
  }

  function resetBoard() {
    els.foodLayer.innerHTML = "";
    els.intro.hidden = false;
    els.pause.hidden = true;
    els.countdown.hidden = true;
    els.pauseBtn.hidden = true;
    els.board.classList.remove("is-rush");
    setPauseIcon(false);
    message.hide();
  }

  function showIntro() {
    cancelAnimationFrame(state.raf);
    timers.clear();

    const difficultyId = state.difficultyId;
    state = createState();
    applyDifficulty(difficultyId);
    resetBoard();

    measure();
    rules.updateHud();
    updateBest();
    updateHint();
  }

  function startGame() {
    if (state.running) return;

    const difficultyId = state.difficultyId;
    cancelAnimationFrame(state.raf);
    timers.clear();

    state = createState();
    applyDifficulty(difficultyId);

    els.foodLayer.innerHTML = "";
    els.intro.hidden = true;
    els.pause.hidden = true;
    els.countdown.hidden = false;
    els.pauseBtn.hidden = false;
    els.board.classList.remove("is-rush");
    message.hide();

    measure();
    rules.updateHud();
    updateHint();

    SYG.UI.briefing(els.countdown, {
      title: "¿Cómo se juega?",
      steps: BRIEFING_STEPS,
      from: 5,
      schedule: timers.schedule,
      onTick: () => SYG.Audio.sfx("clock1"),
      onGo: () => SYG.Audio.sfx("success"),
      onDone: () => {
        if (!els) return;
        state.running = true;
        state.lastTime = performance.now();
        state.spawnTimer = 0.55;
        state.raf = requestAnimationFrame(frame);
      },
    });
  }

  function frame(now) {
    if (!state || !state.running) return;

    const dt = Math.min((now - state.lastTime) / 1000, 0.05);
    state.lastTime = now;

    if (!state.paused) update(dt);
    board.renderPositions();

    state.raf = requestAnimationFrame(frame);
  }

  function update(dt) {
    state.elapsed += dt;

    const difficulty = state.difficulty;
    state.speed = Math.min(
      difficulty.cap,
      difficulty.start + difficulty.growth * state.elapsed
    );

    state.laneCooldowns = state.laneCooldowns.map((value) =>
      Math.max(0, value - dt)
    );

    updateRush();
    const rushing = state.elapsed < state.rushUntil;

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const spawned =
        state.items.filter((entry) => !entry.dragging).length <
          difficulty.maxFoods + (rushing ? 2 : 0) && board.spawnFood();
      const interval =
        Math.max(
          difficulty.spawnMin,
          difficulty.spawnStart - state.elapsed * difficulty.spawnRamp
        ) * (rushing ? 0.45 : 1);
      state.spawnTimer = spawned
        ? interval * SYG.Utils.rand(0.85, 1.15)
        : 0.2;
    }

    state.items.slice().forEach((item) => {
      if (item.broken) {
        board.discardItem(item);
        return;
      }
      if (!item.ready || item.dragging) return;
      if (item.holdUntil && state.elapsed < item.holdUntil) return;

      item.x -= state.speed * state.boardWidth * dt;
      if (
        state.elapsed - item.spawnedAt > 0.5 &&
        item.x + state.foodSize < state.beltLeft - 2
      ) {
        rules.missFood(item);
      }
    });
  }

  function banner(text, tone = "warn", ms = 1500) {
    const el = document.createElement("div");
    el.className = `board-banner board-banner--${tone}`;
    el.innerHTML = `<span>${text}</span>`;
    els.board.append(el);
    timers.schedule(() => el.remove(), ms);
  }

  function updateRush() {
    if (!state.rushWarned && state.elapsed >= state.nextRushAt - 2) {
      state.rushWarned = true;
      banner("¡Viene una ráfaga!", "warn");
      SYG.Audio.sfx("clock2");
    }

    if (!state.rushUntil && state.elapsed >= state.nextRushAt) {
      state.rushUntil = state.elapsed + 6;
      state.nextRushAt = state.elapsed + 30;
      state.rushWarned = false;
      els.board.classList.add("is-rush");
    }

    if (state.rushUntil && state.elapsed >= state.rushUntil) {
      state.rushUntil = 0;
      els.board.classList.remove("is-rush");
      banner("¡Ráfaga superada!", "ok");
    }
  }

  function updateHint() {
    if (!state || !els) return;
    const item = state.items.find((entry) => entry.id === state.selectedId);

    if (item) {
      els.hint.innerHTML = `Seleccionaste <strong>${item.food.name}</strong>. Elige una cesta o usa <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>.`;
      return;
    }

    els.hint.innerHTML =
      "Toca una comida de la cinta y luego su cesta. También puedes arrastrarla.";
  }

  function updateBest() {
    SYG.GameKit.updateBest(els.best, "cruce");
  }

  function clearSelection() {
    if (controls) controls.clearSelection();
  }

  function togglePause() {
    if (!state.running) return;
    if (state.paused) resumeGame();
    else pauseGame();
  }

  function setPauseIcon(paused) {
    const icon = els.pauseBtn.querySelector("[data-pause-icon]");
    if (icon) {
      icon.src = paused
        ? "assets/food/ui/Play.png"
        : "assets/food/ui/Pause.png";
    }
  }

  function pauseGame() {
    if (!state.running || state.paused) return;
    state.paused = true;
    els.pause.hidden = false;
    setPauseIcon(true);
    els.pauseBtn.setAttribute("aria-label", "Continuar");
  }

  function resumeGame() {
    if (!state.running) return;
    state.paused = false;
    els.pause.hidden = true;
    setPauseIcon(false);
    els.pauseBtn.setAttribute("aria-label", "Pausar");
    state.lastTime = performance.now();
  }

  function restartFromPause() {
    cancelAnimationFrame(state.raf);
    state.running = false;
    state.paused = false;
    els.pause.hidden = true;
    startGame();
  }

  function requestExit() {
    return SYG.GameKit.confirmExit({
      getState: () => state,
      pause: pauseGame,
      resume: resumeGame,
      goHome,
    });
  }

  function goHome() {
    window.location.hash = "#/inicio";
  }

  function endGame() {
    if (!state.running) return;

    state.running = false;
    state.paused = false;
    cancelAnimationFrame(state.raf);
    timers.clear();
    els.pause.hidden = true;
    els.pauseBtn.hidden = true;
    els.countdown.hidden = true;
    SYG.Audio.sfx("gameover");

    SYG.Result.show({
      game: "cruce",
      gameName: "A la Cesta",
      score: state.score,
      difficulty: state.difficultyId,
      difficultyLabel: state.difficulty.label,
      stats: [
        { label: "Aciertos", value: state.stats.correct },
        { label: "Cestas equivocadas", value: state.stats.wrong },
        { label: "Se escaparon", value: state.stats.missed },
        {
          label: "Mejor combo",
          value: `x${rules.multiplierFor(state.stats.bestCombo).toFixed(1)}`,
        },
      ],
      onReplay: () => startGame(),
      onIntro: () => showIntro(),
      onExit: goHome,
    });
  }

  SYG.Cruce = { mount, unmount };
})();
