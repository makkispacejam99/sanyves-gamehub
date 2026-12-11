// Controles de A la Cesta
window.SYG = window.SYG || {};

(function () {
  function createControls(game) {
    let hoverBasket = null;
    let hoverTimer = 0;

    function bindEvents() {
      const signal = game.controller.signal;
      game.root.addEventListener("click", onClick, { signal });
      document.addEventListener("pointermove", onPointerMove, { signal });
      document.addEventListener("pointerup", onPointerUp, { signal });
      document.addEventListener("pointercancel", onPointerCancel, { signal });
      window.addEventListener("keydown", onKeyDown, { signal });
    }

    function onClick(event) {
      const action = event.target.closest("[data-action]");
      if (action) {
        game.handleAction(action.dataset.action);
        return;
      }

      const difficulty = event.target.closest("[data-difficulty]");
      if (difficulty) {
        game.setDifficulty(difficulty.dataset.difficulty);
        return;
      }

      const basket = event.target.closest(".basket");
      if (basket) onBasketClick(basket);
    }

    function onFoodDown(event, item) {
      const state = game.state;
      if (!state.running || state.paused || item.caught || state.drag) return;
      event.preventDefault();

      selectItem(item);
      state.drag = {
        item,
        startX: event.clientX,
        startY: event.clientY,
        moved: false,
        pointerId: event.pointerId,
      };
      item.dragX = item.x;
      item.dragY = item.y;
    }

    function onPointerMove(event) {
      const state = game.state;
      const drag = state && state.drag;
      if (!drag || event.pointerId !== drag.pointerId) return;

      const distance = Math.hypot(
        event.clientX - drag.startX,
        event.clientY - drag.startY
      );

      if (!drag.moved && distance > 8) {
        drag.moved = true;
        drag.item.dragging = true;
        drag.item.el.style.opacity = "";
        drag.item.el.classList.add("is-dragging");
      }

      if (!drag.moved) return;

      const rect = game.els.board.getBoundingClientRect();
      const size = state.foodSize;
      const x = SYG.Utils.clamp(
        event.clientX - rect.left - size / 2,
        -size * 0.4,
        rect.width - size * 0.6
      );
      const y = SYG.Utils.clamp(
        event.clientY - rect.top - size / 2,
        -size * 0.4,
        rect.height - size * 0.6
      );

      drag.item.dragX = x;
      drag.item.dragY = y;
      drag.item.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      setBasketOver(findBasketAt(event.clientX, event.clientY));
    }

    function onPointerUp(event) {
      const state = game.state;
      const drag = state && state.drag;
      if (!drag || event.pointerId !== drag.pointerId) return;

      state.drag = null;
      setBasketOver(null);
      const item = drag.item;
      item.el.classList.remove("is-dragging");

      if (!drag.moved) {
        item.dragging = false;
        return;
      }

      const basket = findBasketAt(event.clientX, event.clientY);

      if (basket) {
        state.lastDropAt = performance.now();
        game.rules.attemptPlace(item, basket);
        item.dragging = false;
        if (!item.caught) snapBack(item);
        return;
      }

      item.dragging = false;
      snapBack(item);
      game.message.show("Suelta la comida dentro de una cesta.", "info", 1200);
    }

    function onPointerCancel() {
      const state = game.state;
      const drag = state && state.drag;
      if (!drag) return;
      state.drag = null;
      setBasketOver(null);
      drag.item.dragging = false;
      drag.item.el.classList.remove("is-dragging");
      snapBack(drag.item);
    }

    function findBasketAt(clientX, clientY) {
      const elements = document.elementsFromPoint(clientX, clientY);
      for (const element of elements) {
        const basket = element.closest ? element.closest(".basket") : null;
        if (basket) return basket;
      }
      return null;
    }

    function setBasketOver(basket) {
      game.els.baskets
        .querySelectorAll(".basket.is-over")
        .forEach((entry) => {
          if (entry !== basket) entry.classList.remove("is-over");
        });
      if (basket) basket.classList.add("is-over");
      if (basket === hoverBasket) return;
      hoverBasket = basket;
      game.timers.cancel(hoverTimer);
      hoverTimer = 0;
      if (basket) {
        hoverTimer = game.timers.schedule(() => showBasketHint(basket), 1200);
      }
    }

    function showBasketHint(basket) {
      const state = game.state;
      const drag = state && state.drag;
      if (!drag || !drag.moved || hoverBasket !== basket) return;

      game.message.show(game.rules.clueFor(drag.item), "info", 2400);
    }

    function snapBack(item) {
      item.el.style.transition = "transform .3s cubic-bezier(.3,1.6,.5,1)";
      item.el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0)`;
      game.timers.schedule(() => {
        item.el.style.transition = "";
      }, 320);
    }

    function onBasketClick(basket) {
      const state = game.state;
      if (!state.running || state.paused) return;
      if (performance.now() - state.lastDropAt < 250) return;

      const item = state.items.find((entry) => entry.id === state.selectedId);
      if (!item) {
        game.message.show("Primero toca una comida de la cinta.", "info", 1400);
        return;
      }

      game.rules.attemptPlace(item, basket);
    }

    function selectItem(item) {
      const state = game.state;
      if (state.selectedId === item.id) {
        game.updateHint();
        return;
      }

      clearSelection();
      state.selectedId = item.id;
      state.selectedAt = performance.now();
      item.el.classList.add("is-selected");
      game.updateHint();
      SYG.Audio.sfx("hover");
    }

    function clearSelection() {
      const state = game.state;
      if (!state) return;
      state.selectedId = null;
      state.selectedAt = 0;
      if (game.els) {
        game.els.foodLayer
          .querySelectorAll(".belt-food.is-selected")
          .forEach((el) => el.classList.remove("is-selected"));
      }
      game.updateHint();
    }

    function onKeyDown(event) {
      const state = game.state;
      if (!state || !state.running) return;

      if (event.key === "Escape") {
        if (state.paused) game.resumeGame();
        else clearSelection();
        return;
      }

      if (event.key === "p" || event.key === "P") {
        game.togglePause();
        return;
      }

      if (state.paused) return;

      const index = ["1", "2", "3"].indexOf(event.key);
      if (index === -1) return;

      event.preventDefault();
      const item = state.items.find((entry) => entry.id === state.selectedId);
      const baskets = game.els.baskets.querySelectorAll(".basket");

      if (!item) {
        game.message.show("Primero toca una comida.", "info", 1200);
        return;
      }

      game.rules.attemptPlace(item, baskets[index]);
    }

    return {
      bindEvents,
      onFoodDown,
      selectItem,
      clearSelection,
      setBasketOver,
    };
  }

  SYG.CruceControls = createControls;
})();
