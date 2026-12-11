// Datos y plantilla de Lluvia de Comida
window.SYG = window.SYG || {};

(function () {
  const DIFFICULTIES = {
    easy: {
      id: "easy",
      label: "Fácil",
      time: 70,
      fallStart: 0.08,
      fallEnd: 0.22,
      spawnStart: 1.6,
      spawnMin: 1.05,
      junkChance: 0.2,
    },
    normal: {
      id: "normal",
      label: "Normal",
      time: 60,
      fallStart: 0.1,
      fallEnd: 0.27,
      spawnStart: 1.45,
      spawnMin: 0.95,
      junkChance: 0.28,
    },
    hard: {
      id: "hard",
      label: "Desafío",
      time: 50,
      fallStart: 0.12,
      fallEnd: 0.32,
      spawnStart: 1.3,
      spawnMin: 0.85,
      junkChance: 0.36,
    },
  };

  const POWER_LABELS = {
    time: {
      img: "assets/food/ui/Reloj.png",
      name: "+ Tiempo",
      className: "time",
    },
    double: {
      img: "assets/food/ui/x2.png",
      name: "Puntos x2",
      className: "double",
    },
    magnet: {
      img: "assets/food/ui/Iman.png",
      name: "Imán",
      className: "magnet",
    },
  };

  const BRIEFING_STEPS = [
    {
      title: "Mueve el cesto"
    },
    {
      title: "Atrapa la comida saludable"
    },
    {
      title: "Evita la comida chatarra"
    },
  ];

  const TEMPLATE = `
    <div class="game-shell">
      <div class="game-topbar">
        <button class="btn btn--ghost btn--icon" data-action="back" aria-label="Volver al inicio"><img class="ui-icon" src="assets/food/ui/Home.png" alt="" aria-hidden="true" /></button>
        <div class="game-title">
          <h1>Lluvia de Comida</h1>
        </div>
        <div class="game-actions">
          <button class="btn btn--ghost btn--icon" data-action="pause" aria-label="Pausar" hidden><img class="ui-icon" data-pause-icon src="assets/food/ui/Pause.png" alt="" aria-hidden="true" /></button>
          <button class="btn btn--ghost btn--icon" data-sound-toggle aria-label="Silenciar sonido"><img class="ui-icon" data-sound-icon src="assets/food/ui/Sound_on.png" alt="" aria-hidden="true" /></button>
        </div>
      </div>

      <div class="game-hud">
        <div class="hud-card hud-card--timer" data-hud="timer-card">
          <span class="hud-label">Tiempo</span>
          <strong class="hud-value" data-hud="timer">1:00</strong>
        </div>

        <div class="hud-card">
          <span class="hud-label">Puntos</span>
          <strong class="hud-value hud-value--score" data-hud="score">0</strong>
        </div>
        <div class="hud-card">
          <span class="hud-label">Combo</span>
          <strong class="hud-value" data-hud="combo">x1.0</strong>
        </div>
        <div class="hud-card hud-card--buff" data-buff="double" hidden>
          <div class="buff-ring">
            <img class="buff-ring-icon" src="assets/food/ui/x2.png" alt="" aria-hidden="true" />
          </div>
          <div class="buff-meta">
            <span class="hud-label">x2</span>
            <strong class="hud-value" data-buff-time>5 s</strong>
          </div>
        </div>
        <div class="hud-card hud-card--buff" data-buff="magnet" hidden>
          <div class="buff-ring">
            <img class="buff-ring-icon" src="assets/food/ui/Iman.png" alt="" aria-hidden="true" />
          </div>
          <div class="buff-meta">
            <span class="hud-label">Imán</span>
            <strong class="hud-value" data-buff-time>5 s</strong>
          </div>
        </div>
      </div>

      <div class="lluvia-board" data-board>
        <div class="lluvia-sun" aria-hidden="true"></div>
        <div class="cloud" style="--top: 12%; --left: 8%; --scale: 1; --delay: 0s" aria-hidden="true"></div>
        <div class="cloud" style="--top: 28%; --left: 62%; --scale: 0.8; --delay: 1.2s" aria-hidden="true"></div>
        <div class="cloud" style="--top: 6%; --left: 44%; --scale: 0.6; --delay: 2.1s" aria-hidden="true"></div>
        <div class="lluvia-ground" aria-hidden="true"></div>

        <div class="falling-layer" data-falling></div>

        <div class="catch-basket" data-basket aria-hidden="true">
          <img class="catch-basket-img" src="assets/food/ui/Cesta.png" alt="" draggable="false" />
        </div>

        <div class="game-message" data-message aria-live="polite"></div>

        <div class="game-overlay" data-intro>
          <div class="overlay-card">
            <span class="eyebrow">Clasifiquemos</span>
            <h2>¿Estás Listo?</h2>
            <p>Mueve el cesto, atrapa la comida saludable y evita la comida chatarra.</p>

            <div class="intro-powers">
              <span class="intro-powers-label">Potenciadores</span>
              <span class="power-pill power-pill--time"><img src="assets/food/ui/Reloj.png" alt="" aria-hidden="true" />+5 s</span>
              <span class="power-pill power-pill--double"><img src="assets/food/ui/x2.png" alt="" aria-hidden="true" />x2</span>
              <span class="power-pill power-pill--magnet"><img src="assets/food/ui/Iman.png" alt="" aria-hidden="true" />imán</span>
            </div>

            <div class="difficulty-picker" role="group" aria-label="Elige la dificultad">
              <button class="difficulty-btn" data-difficulty="easy" type="button">
                <strong>Fácil</strong><small>Ritmo suave</small>
              </button>
              <button class="difficulty-btn is-active" data-difficulty="normal" type="button">
                <strong>Normal</strong><small>Ritmo medio</small>
              </button>
              <button class="difficulty-btn" data-difficulty="hard" type="button">
                <strong>Desafío</strong><small>Ritmo rápido</small>
              </button>
            </div>

            <button class="btn btn--primary btn--lg" data-action="start" type="button"><img class="ui-icon" src="assets/food/ui/Play.png" alt="" aria-hidden="true" />¡Comenzar!</button>
            <p class="intro-best" data-best></p>
          </div>
        </div>

        <div class="game-overlay game-overlay--soft" data-pause hidden>
          <div class="overlay-card">
            <h2>Pausa</h2>
            <p>La lluvia espera por ti.</p>
            <div class="overlay-actions">
              <button class="btn btn--primary" data-action="resume" type="button"><img class="ui-icon" src="assets/food/ui/Play.png" alt="" aria-hidden="true" />Continuar</button>
              <button class="btn btn--ghost" data-action="restart" type="button">Reiniciar</button>
              <button class="btn btn--ghost" data-action="quit" type="button">Salir</button>
            </div>
          </div>
        </div>

        <div class="countdown" data-countdown hidden><span>3</span></div>
      </div>

      <div class="lluvia-controls">
        <button class="control-btn" data-dir="left" type="button" aria-label="Mover cesto a la izquierda">◀</button>
        <div class="control-hint">Utiliza los botones o <br> las flechas de tu teclado</div>
        <button class="control-btn" data-dir="right" type="button" aria-label="Mover cesto a la derecha">▶</button>
      </div>

      <div class="game-hint" data-hint>
        <span class="lluvia-last">Último: <strong data-last>—</strong></span>
      </div>
    </div>
  `;

  function createState() {
    return {
      difficultyId: "normal",
      difficulty: DIFFICULTIES.normal,
      running: false,
      paused: false,
      elapsed: 0,
      duration: DIFFICULTIES.normal.time,
      timeLeft: DIFFICULTIES.normal.time,
      score: 0,
      combo: 0,
      stats: { caught: 0, junk: 0, missed: 0, bestCombo: 0, powers: 0 },
      items: [],
      spawnTimer: 0.4,
      powerTimer: 3.5,
      lastPower: null,
      lowWarned: false,
      fallSpeed: 0,
      doubleUntil: 0,
      magnetUntil: 0,
      lastTick: 0,
      boardWidth: 0,
      boardHeight: 0,
      basketX: 0,
      basketTargetX: 0,
      basketWidth: 104,
      basketHeight: 76,
      basketTop: 0,
      itemSize: 64,
      powerSize: 64,
      keys: { left: false, right: false },
      pointerActive: false,
      pointerId: null,
      lastTime: 0,
      raf: 0,
      lastFoodIds: [],
    };
  }

  SYG.LluviaConfig = {
    DIFFICULTIES,
    POWER_LABELS,
    BRIEFING_STEPS,
    TEMPLATE,
    createState,
  };
})();
