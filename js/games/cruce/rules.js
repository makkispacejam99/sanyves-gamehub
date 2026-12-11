// Reglas y puntaje de A la Cesta
window.SYG = window.SYG || {};

(function () {
  function createRules(game) {
    function multiplierFor(combo) {
      return 1 + Math.min(combo, 20) * 0.1;
    }

    function progress() {
      const state = game.state;
      const difficulty = state.difficulty;
      return SYG.Utils.clamp(
        (state.speed - difficulty.start) /
          Math.max(0.0001, difficulty.cap - difficulty.start),
        0,
        1
      );
    }

    function clueFor(item) {
      const list = SYG.CruceConfig.CLUES[item.food.cat] || [];
      if (!list.length) return "";
      item.clueIndex =
        item.clueIndex === undefined
          ? Math.floor(Math.random() * list.length)
          : (item.clueIndex + 1) % list.length;
      return list[item.clueIndex];
    }

    function scoreFor(multiplier) {
      const state = game.state;
      const base = 20 + Math.round(progress() * 15);
      const quick =
        state.selectedAt && performance.now() - state.selectedAt < 1800 ? 10 : 0;
      return Math.round((base + quick) * multiplier);
    }

    function attemptPlace(item, basket) {
      const state = game.state;
      if (!state.running || state.paused || !item || item.caught) return;

      if (item.food.cat === basket.dataset.cat) {
        onCorrect(item, basket);
      } else {
        onWrong(item, basket);
      }
    }

    function onCorrect(item, basket) {
      const state = game.state;
      const els = game.els;
      const category = SYG.Foods.CATEGORIES[item.food.cat];
      const multiplier = multiplierFor(state.combo);
      const rushBonus = state.elapsed < state.rushUntil ? 1.5 : 1;
      const points = Math.round(
        scoreFor(multiplier) * (item.golden ? 2 : 1) * rushBonus
      );
      const point = game.board.basketPoint(basket);

      state.score += points;
      state.combo += 1;
      state.stats.correct += 1;
      state.stats.bestCombo = Math.max(state.stats.bestCombo, state.combo);

      SYG.Audio.sfx("success", Math.min(1.5, 1 + state.combo * 0.03));
      game.board.basketFeedback(basket, true);
      game.board.basketSplash(basket, category.color);

      SYG.UI.floatText(
        els.board,
        point.x,
        point.y - 6,
        `+${points}`,
        item.golden ? "yellow" : "score"
      );
      SYG.UI.burst(els.board, point.x, point.y + 8, {
        color: `var(--${category.color})`,
        count: 12,
      });

      game.message.show(
        item.golden
          ? `¡Comida dorada! +${points}`
          : `${SYG.UI.praise()} +${points}`,
        item.golden ? "combo" : "success"
      );
      game.board.removeItem(item, basket);

      if (state.combo > 0 && state.combo % 5 === 0) {
        game.message.show(
          `${SYG.UI.praise()} Combo x${multiplierFor(state.combo).toFixed(1)}`,
          "combo",
          1600
        );
      }

      updateHud();
    }

    function onWrong(item, basket) {
      const state = game.state;
      const els = game.els;
      const category = SYG.Foods.CATEGORIES[item.food.cat];
      const point = game.board.basketPoint(basket);

      state.combo = 0;
      state.stats.wrong += 1;
      item.wrongTries += 1;
      item.holdUntil = state.elapsed + 1.2;

      SYG.Audio.sfx("alert");
      game.board.basketFeedback(basket, false);
      SYG.UI.floatText(els.board, point.x, point.y - 6, "✕", "error");
      SYG.UI.burst(els.board, point.x, point.y + 8, {
        color: "var(--red)",
        count: 6,
        distance: 45,
      });

      item.el.classList.add("is-wrong");
      game.timers.schedule(
        () => item.el.classList.remove("is-wrong"),
        1200
      );

      game.message.show(`${SYG.UI.oops()}.`, "error");

      if (item.wrongTries >= 2) {
        game.timers.schedule(
          () => game.message.show(clueFor(item), "info", 2600),
          850
        );
      }

      updateHud();
    }

    function missFood(item) {
      const state = game.state;
      const els = game.els;
      if (!state.running) return;

      state.stats.missed += 1;
      state.lives = Math.max(0, state.lives - 1);
      state.score = Math.max(0, state.score - 20);

      SYG.Audio.sfx("alert");
      SYG.GameKit.flash(els.board, "is-shake", 460, game.timers);
      els.board.classList.add("is-hurt");
      game.timers.schedule(
        () => els.board.classList.remove("is-hurt"),
        460
      );

      const missY = item.y + state.foodSize / 2;
      SYG.UI.floatText(els.board, state.beltLeft + 46, missY, "-20 💔", "error");
      SYG.UI.burst(els.board, state.beltLeft + 8, missY, {
        color: "var(--red)",
        count: 8,
        distance: 50,
      });
      if (navigator.vibrate) navigator.vibrate(90);

      game.message.show("Uy, se escapó · -20", "error");
      game.board.removeItem(item);
      updateHud();

      const heart = els.lives.children[state.lives];
      if (heart) heart.classList.add("is-breaking");

      if (state.lives > 0) {
        SYG.UI.toast(
          state.lives === 1
            ? "¡Cuidado! Te queda 1 vida ♥"
            : `Perdiste una vida · te quedan ${state.lives} ♥`,
          "error",
          1800
        );
      }

      if (state.lives <= 0) game.endGame();
    }

    function updateHud() {
      const state = game.state;
      const els = game.els;
      if (!state) return;

      const scoreText = SYG.Utils.formatScore(state.score);
      const comboText = `x${multiplierFor(state.combo).toFixed(1)}`;

      if (els.score.textContent !== scoreText) {
        els.score.textContent = scoreText;
        SYG.UI.bump(els.score);
      }
      if (els.combo.textContent !== comboText) {
        els.combo.textContent = comboText;
        SYG.UI.bump(els.combo);
      }

      els.lives.innerHTML = "";
      for (let i = 0; i < state.maxLives; i += 1) {
        const heart = document.createElement("span");
        heart.textContent = "♥";
        if (i >= state.lives) heart.classList.add("is-lost");
        els.lives.append(heart);
      }
    }

    return {
      attemptPlace,
      clueFor,
      missFood,
      updateHud,
      multiplierFor,
    };
  }

  SYG.CruceRules = createRules;
})();
