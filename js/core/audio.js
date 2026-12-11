// Audio global y música por contexto
window.SYG = window.SYG || {};

(function () {
  const MUSIC = {
    hub: "",
    cruce: "assets/audio/bg_music1.mp3",
    lluvia: "assets/audio/bg_music1.mp3",
  };

  const SFX = {
    hover: "assets/audio/sfx_hover.ogg",
    success: "assets/audio/sfx_success.mp3",
    alert: "assets/audio/sfx_alert.ogg",
    clock1: "assets/audio/sfx_clock1.mp3",
    clock2: "assets/audio/sfx_clock2.mp3",
    gameover: "assets/audio/sfx_gameover.mp3",
  };

  const VOLUME = {
    hover: 0.16,
    success: 0.5,
    alert: 0.45,
    clock1: 0.35,
    clock2: 0.35,
    gameover: 0.5,
  };

  const MUSIC_VOLUME = 0.16;
  const ICON_ON = "assets/food/ui/Sound_on.png";
  const ICON_OFF = "assets/food/ui/Sound_off.png";

  let music = null;
  let currentTrack = "";
  let context = "hub";
  let unlocked = false;
  let muted = Boolean(SYG.Storage.get("muted", false));
  let lastHover = 0;
  const cache = {};

  function trackFor(name) {
    return MUSIC[name] || MUSIC.hub || "";
  }

  function playMusic() {
    const src = trackFor(context);
    if (!src || muted) return;

    if (!music) {
      music = new Audio();
      music.loop = true;
      music.preload = "none";
      music.volume = MUSIC_VOLUME;
    }

    if (currentTrack !== src) {
      currentTrack = src;
      music.src = src;
    } else if (!music.paused) {
      return;
    }

    const attempt = music.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {});
    }
  }

  function stopMusic() {
    if (music) music.pause();
  }

  function setContext(name) {
    const next = MUSIC[name] !== undefined ? name : "hub";
    if (next === context) return;
    context = next;
    stopMusic();
    if (unlocked) playMusic();
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    playMusic();
    document.removeEventListener("pointerdown", unlock);
    document.removeEventListener("keydown", unlock);
  }

  function refreshButtons() {
    document.querySelectorAll("[data-sound-toggle]").forEach((button) => {
      button.setAttribute("aria-label", muted ? "Activar sonido" : "Silenciar sonido");
      button.setAttribute("aria-pressed", String(muted));
      const icon = button.querySelector("[data-sound-icon]");
      if (icon) icon.src = muted ? ICON_OFF : ICON_ON;
    });
  }

  function setMuted(value) {
    muted = Boolean(value);
    SYG.Storage.set("muted", muted);
    if (muted) stopMusic();
    else if (unlocked) playMusic();
    refreshButtons();
  }

  function toggle() {
    setMuted(!muted);
  }

  function init() {
    refreshButtons();
  }

  function playSfx(name, rate = 1) {
    if (muted || !SFX[name]) return;
    try {
      if (!cache[name]) {
        cache[name] = new Audio(SFX[name]);
        cache[name].preload = "auto";
      }
      const sound = cache[name].cloneNode();
      sound.volume = VOLUME[name] ?? 0.4;
      if (rate !== 1) {
        sound.preservesPitch = false;
        sound.mozPreservesPitch = false;
        sound.webkitPreservesPitch = false;
        sound.playbackRate = rate;
      }
      const attempt = sound.play();
      if (attempt && typeof attempt.catch === "function") {
        attempt.catch(() => {});
      }
    } catch (error) {}
  }

  function attachHover() {
    if (!window.matchMedia("(hover: hover)").matches) return;
    document.addEventListener("pointerover", (event) => {
      const target = event.target.closest("button, a, .game-card");
      if (!target) return;
      if (event.relatedTarget && target.contains(event.relatedTarget)) return;
      const now = performance.now();
      if (now - lastHover < 90) return;
      lastHover = now;
      playSfx("hover");
    });
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-sound-toggle]")) toggle();
  });
  document.addEventListener("pointerdown", unlock, { passive: true });
  document.addEventListener("keydown", unlock);

  SYG.Audio = {
    sfx: playSfx,
    setContext,
    attachHover,
    init,
    refreshButtons,
  };
})();
