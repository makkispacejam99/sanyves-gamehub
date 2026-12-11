// Reglas y puntaje de Lluvia de Comida
window.SYG = window.SYG || {};

(function () {
  function createRules(game) {
    function comboMultiplier(combo = game.state.combo) {
      return Math.min(4, 1 + Math.floor(combo / 5) * 0.5);
    }

    function catchItem(item) {
      const state = game.state;
      const els = game.els;
      const size = item.size;
      const x = item.x + size / 2;
      const y = state.basketTop;

      if (item.kind === "power") {
        applyPower(item.power);
        game.board.removeItem(item);
        bounceBasket();
        return;
      }

      const food = item.food;
      const category = SYG.Foods.CATEGORIES[food.cat];

      if (food.cat === "occasional") {
        state.timeLeft = Math.max(0, state.timeLeft - 3);
        state.combo = 0;
        state.stats.junk += 1;
        state.lastTick = 0;

        SYG.Audio.sfx("alert");
        shakeBoard();
        hitBasket();
        SYG.UI.floatText(els.board, x, y - 8, "-3 s", "error");
        SYG.UI.burst(els.board, x, y, {
          color: "var(--red)",
          count: 10,
          distance: 55,
        });
        if (navigator.vibrate) navigator.vibrate(80);
        game.message.show(`${SYG.UI.oops()}. -3 s`, "error");
        updateLastCatch(food);
        updateHud();
        game.board.removeItem(item);

        if (state.timeLeft <= 0) game.endGame();
        return;
      }

      const multiplier = comboMultiplier();
      const double = state.elapsed < state.doubleUntil ? 2 : 1;
      const points = Math.round(20 * multiplier * double);

      state.score += points;
      state.combo += 1;
      state.stats.caught += 1;
      state.stats.bestCombo = Math.max(state.stats.bestCombo, state.combo);

      SYG.Audio.sfx("success", Math.min(1.5, 1 + state.combo * 0.03));
      bounceBasket();
      SYG.UI.floatText(els.board, x, y - 8, `+${points}`, "score");
      SYG.UI.burst(els.board, x, y, {
        color: `var(--${category.color})`,
        count: 9,
        distance: 55,
      });
      game.message.show(`${SYG.UI.praise()} +${points}`, "combo", 1500);
      updateLastCatch(food);
      updateHud();
      game.board.removeItem(item);

      if (state.combo > 0 && state.combo % 5 === 0) {
        game.message.show(
          `${SYG.UI.praise()} Combo x${comboMultiplier().toFixed(1)}`,
          "combo",
          1600
        );
      }
    }

    function applyPower(type) {
      const state = game.state;
      const els = game.els;
      state.stats.powers += 1;

      SYG.UI.burst(els.board, state.basketX, state.basketTop, {
        color: "var(--yellow)",
        count: 14,
        distance: 80,
      });

      if (type === "time") {
        state.timeLeft = Math.min(99, state.timeLeft + 5);
        state.lastTick = 0;
        SYG.UI.floatText(
          els.board,
          state.basketX,
          state.basketTop - 8,
          "+5 s",
          "yellow"
        );
      } else if (type === "double") {
        state.doubleUntil = Math.max(state.doubleUntil, state.elapsed) + 5;
        SYG.UI.floatText(
          els.board,
          state.basketX,
          state.basketTop - 8,
          "×2",
          "score"
        );
      } else {
        state.magnetUntil = Math.max(state.magnetUntil, state.elapsed) + 5;
        SYG.UI.floatText(
          els.board,
          state.basketX,
          state.basketTop - 8,
          "IMAN",
          "yellow"
        );
      }

      SYG.Audio.sfx("success");
      updateEffects();
    }

    function missItem(item) {
      if (item.kind === "food" && item.food.cat !== "occasional") {
        game.state.stats.missed += 1;
      }
      game.board.removeItem(item, false);
    }

    function updateHud() {
      const state = game.state;
      if (!state) return;

      const values = [
        [game.els.score, SYG.Utils.formatScore(state.score)],
        [game.els.combo, `x${comboMultiplier().toFixed(1)}`],
        [game.els.caught, String(state.stats.caught)],
      ];

      values.forEach(([el, text]) => {
        if (!el || el.textContent === text) return;
        el.textContent = text;
        SYG.UI.bump(el);
      });
    }

    function updateTimer() {
      const state = game.state;
      if (!state) return;

      const seconds = Math.max(0, Math.ceil(state.timeLeft));
      const minutes = Math.floor(seconds / 60);
      const rest = String(seconds % 60).padStart(2, "0");
      const text = `${minutes}:${rest}`;

      if (game.els.timer.textContent !== text) {
        game.els.timer.textContent = text;
      }

      const low = seconds <= 10;
      if (game.els.timerCard.classList.contains("is-low") !== low) {
        game.els.timerCard.classList.toggle("is-low", low);
      }

      if (seconds <= 6 && seconds > 0 && seconds !== state.lastTick) {
        state.lastTick = seconds;
        SYG.Audio.sfx("clock2");
      }
    }

    function updateEffects() {
      const state = game.state;
      if (!state) return;

      const doubleLeft = Math.max(0, state.doubleUntil - state.elapsed);
      const magnetLeft = Math.max(0, state.magnetUntil - state.elapsed);

      updateBuffCard(game.els.effectDouble, doubleLeft);
      updateBuffCard(game.els.effectMagnet, magnetLeft);
    }

    function updateBuffCard(card, secondsLeft) {
      if (!card) return;
      const active = secondsLeft > 0;
      if (card.hidden !== !active) card.hidden = !active;
      if (!active) return;

      const progress = Math.round(Math.min(1, secondsLeft / 5) * 100) / 100;
      if (card.style.getPropertyValue("--buff-progress") !== String(progress)) {
        card.style.setProperty("--buff-progress", String(progress));
      }
      const time = card.querySelector("[data-buff-time]");
      const text = `${Math.ceil(secondsLeft)} s`;
      if (time && time.textContent !== text) time.textContent = text;
    }

    function updateLastCatch(food) {
      game.els.last.textContent = `${food.name} · ${
        SYG.Foods.CATEGORIES[food.cat].label
      }`;
    }

    function bounceBasket() {
      SYG.GameKit.flash(game.els.basket, "is-catch", 280, game.timers);
    }

    function hitBasket() {
      SYG.GameKit.flash(game.els.basket, "is-hit", 340, game.timers);
    }

    function shakeBoard() {
      SYG.GameKit.flash(game.els.board, "is-hit", 340, game.timers);
    }

    return {
      catchItem,
      missItem,
      comboMultiplier,
      updateHud,
      updateTimer,
      updateEffects,
    };
  }

  SYG.LluviaRules = createRules;
})();
