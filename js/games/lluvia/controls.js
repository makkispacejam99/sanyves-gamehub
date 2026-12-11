// Controles de Lluvia de Comida
window.SYG = window.SYG || {};

(function () {
  function createControls(game) {
    function bindEvents() {
      const signal = game.controller.signal;

      game.root.addEventListener("click", onClick, { signal });
      game.els.board.addEventListener("pointerdown", onBoardPointerDown, {
        signal,
      });
      document.addEventListener("pointermove", onPointerMove, { signal });
      document.addEventListener("pointerup", onPointerUp, { signal });
      document.addEventListener("pointercancel", onPointerUp, { signal });
      window.addEventListener("keydown", onKeyDown, { signal });
      window.addEventListener("keyup", onKeyUp, { signal });
      window.addEventListener("blur", clearKeys, { signal });

      bindDirectionButtons(signal);
    }

    function bindDirectionButtons(signal) {
      game.root.querySelectorAll("[data-dir]").forEach((button) => {
        const dir = button.dataset.dir;

        const press = (event) => {
          event.preventDefault();
          if (!game.state.running || game.state.paused) return;
          game.state.keys[dir] = true;
          button.classList.add("is-pressed");
        };

        const release = () => {
          game.state.keys[dir] = false;
          button.classList.remove("is-pressed");
        };

        button.addEventListener("pointerdown", press, { signal });
        button.addEventListener("pointerup", release, { signal });
        button.addEventListener("pointercancel", release, { signal });
        button.addEventListener("pointerleave", release, { signal });
      });
    }

    function onClick(event) {
      const action = event.target.closest("[data-action]");
      if (action) {
        game.handleAction(action.dataset.action);
        return;
      }

      const difficulty = event.target.closest("[data-difficulty]");
      if (difficulty) game.setDifficulty(difficulty.dataset.difficulty);
    }

    function onBoardPointerDown(event) {
      const state = game.state;
      if (!state.running || state.paused) return;
      if (event.target.closest(".game-overlay, .game-message")) return;

      const rect = game.els.board.getBoundingClientRect();
      state.pointerActive = true;
      state.pointerId = event.pointerId;
      state.basketTargetX = SYG.Utils.clamp(
        event.clientX - rect.left,
        state.basketWidth / 2,
        rect.width - state.basketWidth / 2
      );
      event.preventDefault();
    }

    function onPointerMove(event) {
      const state = game.state;
      if (!state || !state.pointerActive || event.pointerId !== state.pointerId) {
        return;
      }

      const rect = game.els.board.getBoundingClientRect();
      state.basketTargetX = SYG.Utils.clamp(
        event.clientX - rect.left,
        state.basketWidth / 2,
        rect.width - state.basketWidth / 2
      );
    }

    function onPointerUp(event) {
      const state = game.state;
      if (!state || event.pointerId !== state.pointerId) return;
      state.pointerActive = false;
      state.pointerId = null;
    }

    function onKeyDown(event) {
      const state = game.state;
      if (!state || !state.running) return;

      if (event.key === "Escape") {
        if (state.paused) game.resumeGame();
        return;
      }

      if (event.key === "p" || event.key === "P") {
        game.togglePause();
        return;
      }

      if (state.paused) return;

      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
        state.keys.left = true;
        event.preventDefault();
      }
      if (
        event.key === "ArrowRight" ||
        event.key === "d" ||
        event.key === "D"
      ) {
        state.keys.right = true;
        event.preventDefault();
      }
    }

    function onKeyUp(event) {
      const state = game.state;
      if (!state) return;

      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
        state.keys.left = false;
      }
      if (
        event.key === "ArrowRight" ||
        event.key === "d" ||
        event.key === "D"
      ) {
        state.keys.right = false;
      }
    }

    function clearKeys() {
      const state = game.state;
      if (!state) return;
      state.keys.left = false;
      state.keys.right = false;
    }

    return { bindEvents, clearKeys };
  }

  SYG.LluviaControls = createControls;
})();
