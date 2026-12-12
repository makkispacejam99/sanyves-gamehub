// Rutas y arranque del Game Hub
window.SYG = window.SYG || {};

(function () {
  const ROUTES = {
    inicio: "hub",
    cruce: "cruce",
    lluvia: "lluvia",
  };

  let currentGame = null;

  function parseRoute() {
    const raw = window.location.hash.replace(/^#\/?/, "").trim();
    return ROUTES[raw] || "hub";
  }

  function navigate() {
    const route = parseRoute();
    const hub = document.getElementById("view-hub");
    const game = document.getElementById("view-game");
    const gameRoot = document.getElementById("game-root");
    if (!hub || !game || !gameRoot) return;

    SYG.UI.closeModal();
    SYG.Audio.setContext(route);
    document.body.dataset.view = route === "hub" ? "hub" : "game";

    const cameFromGame = currentGame !== null;

    if (currentGame) {
      currentGame.unmount();
      currentGame = null;
    }

    if (route === "hub") {
      hub.hidden = false;
      game.hidden = true;
      document.title = "Espacio de Juegos - San YVES";
      SYG.Hub.onShow();

      const gamesSection = document.getElementById("juegos");
      if (cameFromGame && gamesSection) {
        gamesSection.scrollIntoView({ block: "start", behavior: "instant" });
      } else {
        window.scrollTo(0, 0);
      }
      return;
    }

    hub.hidden = true;
    game.hidden = false;

    if (route === "cruce") {
      currentGame = SYG.Cruce;
      document.title = "A la Cesta - San YVES";
    } else {
      currentGame = SYG.Lluvia;
      document.title = "Lluvia de Comida - San YVES";
    }

    currentGame.mount(gameRoot);
    window.scrollTo(0, 0);
  }

  function blockGameMenu(event) {
    if (document.body.dataset.view === "game") event.preventDefault();
  }

  function init() {
    SYG.UI.init();
    SYG.PWA.init();
    document.addEventListener("contextmenu", blockGameMenu);
    SYG.Audio.init();
    SYG.Audio.attachHover();
    SYG.Hub.init();

    if (!window.location.hash) {
      window.history.replaceState(null, "", "#/inicio");
    }

    window.addEventListener("hashchange", navigate);
    navigate();

    SYG.Utils.onIdle(() => SYG.Foods.preload());

    if (SYG.Api.configured) {
      window.setTimeout(() => SYG.Scores.syncPending().catch(() => {}), 1200);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
