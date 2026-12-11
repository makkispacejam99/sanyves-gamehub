// Montaje y ciclo de Lluvia de Comida
window.SYG = window.SYG || {};

(function () {
  const { DIFFICULTIES, BRIEFING_STEPS, TEMPLATE, createState } =
    SYG.LluviaConfig;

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
    togglePause,
    pauseGame,
    resumeGame,
    endGame,
  };

  function mount(container) {
    root = container;
    root.innerHTML = TEMPLATE;

    els = {
      board: root.querySelector("[data-board]"),
      falling: root.querySelector("[data-falling]"),
      basket: root.querySelector("[data-basket]"),
      message: root.querySelector("[data-message]"),
      intro: root.querySelector("[data-intro]"),
      pause: root.querySelector("[data-pause]"),
      countdown: root.querySelector("[data-countdown]"),
      pauseBtn: root.querySelector('[data-action="pause"]'),
      score: root.querySelector('[data-hud="score"]'),
      timer: root.querySelector('[data-hud="timer"]'),
      timerCard: root.querySelector('[data-hud="timer-card"]'),
      combo: root.querySelector('[data-hud="combo"]'),
      caught: root.querySelector('[data-hud="caught"]'),
      effectDouble: root.querySelector('[data-buff="double"]'),
      effectMagnet: root.querySelector('[data-buff="magnet"]'),
      best: root.querySelector("[data-best]"),
      last: root.querySelector("[data-last]"),
    };

    controller = new AbortController();
    state = createState();
    message = SYG.GameKit.createMessage(els, timers);
    board = SYG.LluviaBoard(game);
    rules = SYG.LluviaRules(game);
    controls = SYG.LluviaControls(game);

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

    SYG.Orientation.lock("portrait", pauseGame);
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
    rules.updateTimer();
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
    state.duration = difficulty.time;
    state.timeLeft = difficulty.time;
    SYG.GameKit.selectDifficulty(root, DIFFICULTIES, difficultyId);
  }

  function resetBoard() {
    els.falling.innerHTML = "";
    els.intro.hidden = false;
    els.pause.hidden = true;
    els.countdown.hidden = true;
    els.pauseBtn.hidden = true;
    setPauseIcon(false);
    message.hide();
    els.last.textContent = "—";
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
    rules.updateTimer();
    rules.updateEffects();
    updateBest();
  }

  function startGame() {
    if (state.running) return;

    const difficultyId = state.difficultyId;
    cancelAnimationFrame(state.raf);
    timers.clear();

    state = createState();
    applyDifficulty(difficultyId);

    els.falling.innerHTML = "";
    els.intro.hidden = true;
    els.pause.hidden = true;
    els.countdown.hidden = false;
    els.pauseBtn.hidden = false;
    message.hide();
    els.last.textContent = "—";

    measure();
    rules.updateHud();
    rules.updateTimer();
    rules.updateEffects();

    SYG.UI.briefing(els.countdown, {
      title: "Cómo se juega",
      steps: BRIEFING_STEPS,
      from: 5,
      schedule: timers.schedule,
      onTick: () => SYG.Audio.sfx("clock1"),
      onGo: () => SYG.Audio.sfx("success"),
      onDone: () => {
        if (!els) return;
        state.running = true;
        state.lastTime = performance.now();
        state.spawnTimer = 0.9;
        state.powerTimer = 3.5;
        state.raf = requestAnimationFrame(frame);
      },
    });
  }

  function frame(now) {
    if (!state || !state.running) return;

    const dt = Math.min((now - state.lastTime) / 1000, 0.05);
    state.lastTime = now;

    if (!state.paused) update(dt);

    state.raf = requestAnimationFrame(frame);
  }

  function update(dt) {
    state.elapsed += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);

    const progress = SYG.Utils.clamp(1 - state.timeLeft / state.duration, 0, 1);
    state.fallSpeed =
      SYG.Utils.lerp(
        state.difficulty.fallStart,
        state.difficulty.fallEnd,
        progress
      ) * state.boardHeight;

    board.updateMovement(dt);
    board.updateSpawning(dt, progress);

    state.items.slice().forEach((item) => {
      if (item.broken) {
        board.discardItem(item);
        return;
      }

      if (!item.ready) return;

      item.y += state.fallSpeed * item.speedFactor * dt;

      if (
        item.kind === "food" &&
        item.food.cat !== "occasional" &&
        state.elapsed < state.magnetUntil
      ) {
        const target = state.basketX - item.size / 2;
        item.x = SYG.Utils.lerp(item.x, target, Math.min(1, dt * 9));
        item.y += state.fallSpeed * 0.35 * dt;
      }

      if (board.checkCatch(item)) {
        rules.catchItem(item);
        return;
      }

      if (item.y > state.boardHeight + 30) {
        rules.missItem(item);
        return;
      }

      board.positionItem(item);
    });

    rules.updateTimer();
    rules.updateEffects();

    if (!state.lowWarned && state.timeLeft <= 10 && state.timeLeft > 0) {
      state.lowWarned = true;
      SYG.UI.toast("¡Últimos 10 segundos!", "error", 1800);
    }

    if (state.timeLeft <= 0) endGame();
  }

  function updateBest() {
    SYG.GameKit.updateBest(els.best, "lluvia");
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
    state.pointerActive = false;
    controls.clearKeys();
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
      game: "lluvia",
      gameName: "Lluvia de Comida",
      score: state.score,
      difficulty: state.difficultyId,
      difficultyLabel: state.difficulty.label,
      stats: [
        { label: "Atrapados", value: state.stats.caught },
        { label: "Ocasionales", value: state.stats.junk },
        {
          label: "Mejor combo",
          value: `x${rules.comboMultiplier(state.stats.bestCombo).toFixed(1)}`,
        },
        { label: "Potenciadores", value: state.stats.powers },
      ],
      onReplay: () => startGame(),
      onIntro: () => showIntro(),
      onExit: goHome,
    });
  }

  SYG.Lluvia = { mount, unmount };
})();
