// Datos y plantilla de A la Cesta
window.SYG = window.SYG || {};

(function () {
  const DIFFICULTIES = {
    easy: {
      id: "easy",
      label: "Fácil",
      lives: 5,
      start: 0.041,
      growth: 0.0003,
      cap: 0.102,
      spawnStart: 3.4,
      spawnMin: 1.9,
      spawnRamp: 0.0035,
      maxFoods: 3,
    },
    normal: {
      id: "normal",
      label: "Normal",
      lives: 3,
      start: 0.049,
      growth: 0.00042,
      cap: 0.122,
      spawnStart: 3,
      spawnMin: 1.6,
      spawnRamp: 0.0045,
      maxFoods: 4,
    },
    hard: {
      id: "hard",
      label: "Desafío",
      lives: 2,
      start: 0.059,
      growth: 0.00055,
      cap: 0.148,
      spawnStart: 2.6,
      spawnMin: 1.4,
      spawnRamp: 0.0055,
      maxFoods: 4,
    },
  };

  const CLUES = {
  daily: [
    "Pista: es el combustible de todos los dias en tu cuerpo.",
    "Pista: de esos alimentos que siempre tienen pase libre.",
    "Pista: tu barriga lo recibe feliz a cualquier hora.",
  ],
  moderate: [
    "Pista: suma puntos, pero sin llenar todo el plato.",
    "Pista: está genial si sabes cuándo ponerle pausa.",
    "Pista: un poquito cae de maravilla, mucho ya cansa.",
  ],
  occasional: [
    "Pista: es un invitado lejano en tu menú.",
    "Pista: vale la pena guardarlo para una ocasión especial.",
    "Pista: sabe mejor cuando no se vuelve costumbre.",
  ],
};

  const BRIEFING_STEPS = [
    { title: "Arrastra o toma una comida"},
    {
      title: "Ponla en su cesta"},
    {
      title: "No la dejes escapar"}
  ];

  const TEMPLATE = `
    <div class="game-shell">
      <div class="game-topbar">
        <button class="btn btn--ghost btn--icon" data-action="back" aria-label="Volver al inicio"><img class="ui-icon" src="assets/food/ui/Home.png" alt="" aria-hidden="true" /></button>
        <div class="game-title">
          <h1>A la Cesta</h1>
        </div>
        <div class="game-actions">
          <button class="btn btn--ghost btn--icon" data-action="pause" aria-label="Pausar" hidden><img class="ui-icon" data-pause-icon src="assets/food/ui/Pause.png" alt="" aria-hidden="true" /></button>
          <button class="btn btn--ghost btn--icon" data-sound-toggle aria-label="Silenciar sonido"><img class="ui-icon" data-sound-icon src="assets/food/ui/Sound_on.png" alt="" aria-hidden="true" /></button>
        </div>
      </div>

      <div class="game-hud">
        <div class="hud-card">
          <span class="hud-label">Puntos</span>
          <strong class="hud-value hud-value--score" data-hud="score">0</strong>
        </div>
        <div class="hud-card">
          <span class="hud-label">Combo</span>
          <strong class="hud-value" data-hud="combo">x1.0</strong>
        </div>

        <div class="hud-card">
          <span class="hud-label">Vidas</span>
          <div class="lives" data-hud="lives"></div>
        </div>
      </div>

      <div class="cruce-board" data-board>
        <div class="cruce-belt" data-belt aria-hidden="true"></div>
        <div class="food-layer" data-food-layer></div>

        <div class="cruce-baskets" data-baskets>
          <button class="basket basket--daily" data-cat="daily" aria-label="Diario, todos los días. Cesta verde">
            <img class="basket-img" src="assets/food/ui/Cesta.png" alt="" aria-hidden="true" draggable="false" />
            <span class="basket-label">Diario</span>
            <span class="basket-sub">Todos los días</span>
          </button>
          <button class="basket basket--moderate" data-cat="moderate" aria-label="Moderado, con medida. Cesta amarilla">
            <img class="basket-img" src="assets/food/ui/Cesta.png" alt="" aria-hidden="true" draggable="false" />
            <span class="basket-label">Moderado</span>
            <span class="basket-sub">Con medida</span>
          </button>
          <button class="basket basket--occasional" data-cat="occasional" aria-label="Ocasional, de vez en cuando. Cesta roja">
            <img class="basket-img" src="assets/food/ui/Cesta.png" alt="" aria-hidden="true" draggable="false" />
            <span class="basket-label">Ocasional</span>
            <span class="basket-sub">De vez en cuando</span>
          </button>
        </div>

        <div class="game-message" data-message aria-live="polite"></div>

        <div class="game-overlay" data-intro>
          <div class="overlay-card">
            <span class="eyebrow">Clasifiquemos</span>
            <h2>¿Estás Listo?</h2>
            <p>Toma una comida y colócala en la cesta correcta. La velocidad ira aumentando progresivamente.</p>

            <div class="difficulty-picker" role="group" aria-label="Elige la dificultad">
              <button class="difficulty-btn" data-difficulty="easy" type="button">
                <strong>Fácil</strong><small>5 vidas</small>
              </button>
              <button class="difficulty-btn is-active" data-difficulty="normal" type="button">
                <strong>Normal</strong><small>3 vidas</small>
              </button>
              <button class="difficulty-btn" data-difficulty="hard" type="button">
                <strong>Desafío</strong><small>2 vidas</small>
              </button>
            </div>

            <button class="btn btn--primary btn--lg" data-action="start" type="button"><img class="ui-icon" src="assets/food/ui/Play.png" alt="" aria-hidden="true" />¡Comenzar!</button>
            <p class="intro-best" data-best></p>
          </div>
        </div>

        <div class="game-overlay game-overlay--soft" data-pause hidden>
          <div class="overlay-card">
            <h2>Pausa</h2>
            <p>Respira, el juego te espera.</p>
            <div class="overlay-actions">
              <button class="btn btn--primary" data-action="resume" type="button"><img class="ui-icon" src="assets/food/ui/Play.png" alt="" aria-hidden="true" />Continuar</button>
              <button class="btn btn--ghost" data-action="restart" type="button">Reiniciar</button>
              <button class="btn btn--ghost" data-action="quit" type="button">Salir</button>
            </div>
          </div>
        </div>

        <div class="countdown" data-countdown hidden><span>3</span></div>
      </div>

      <div class="game-hint" data-hint></div>
    </div>
  `;

  function createState() {
    return {
      difficultyId: "normal",
      difficulty: DIFFICULTIES.normal,
      running: false,
      paused: false,
      elapsed: 0,
      score: 0,
      combo: 0,
      lives: DIFFICULTIES.normal.lives,
      maxLives: DIFFICULTIES.normal.lives,
      speed: DIFFICULTIES.normal.start,
      spawnTimer: 0,
      items: [],
      selectedId: null,
      selectedAt: 0,
      lastTime: 0,
      raf: 0,
      stats: { correct: 0, wrong: 0, missed: 0, bestCombo: 0 },
      boardWidth: 0,
      beltTop: 0,
      beltHeight: 0,
      beltLeft: 0,
      beltRight: 0,
      foodSize: 86,
      lastLane: -1,
      laneCooldowns: [0, 0, 0],
      lastFoodIds: [],
      drag: null,
      lastDropAt: 0,
      lastGoldenAt: 0,
      nextRushAt: 28,
      rushUntil: 0,
      rushWarned: false
    };
  }

  SYG.CruceConfig = {
    DIFFICULTIES,
    CLUES,
    BRIEFING_STEPS,
    TEMPLATE,
    createState,
  };
})();
