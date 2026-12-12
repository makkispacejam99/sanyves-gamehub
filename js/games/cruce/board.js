// Tablero, cinta y comidas de A la Cesta
window.SYG = window.SYG || {};

(function () {
  function createBoard(game) {
    function measure() {
      const state = game.state;
      const els = game.els;
      if (!els || !state) return;

      const boardRect = els.board.getBoundingClientRect();
      const beltRect = els.belt.getBoundingClientRect();
      if (!boardRect.width || !beltRect.height) return;

      const size = Math.round(
        SYG.Utils.clamp(
          Math.min(boardRect.width * 0.17, beltRect.height / 3 - 6),
          38,
          96
        )
      );

      const oldLeft = state.beltLeft;
      const oldRight = state.beltRight;

      state.boardWidth = boardRect.width;
      state.beltTop = beltRect.top - boardRect.top;
      state.beltHeight = beltRect.height;
      state.beltLeft = beltRect.left - boardRect.left;
      state.beltRight = beltRect.right - boardRect.left;
      state.foodSize = size;

      const oldSpan = oldRight - oldLeft;
      const newSpan = state.beltRight - state.beltLeft;
      if (oldSpan > 0 && newSpan > 0 && oldSpan !== newSpan) {
        state.items.forEach((item) => {
          const ratio = (item.x - oldLeft) / oldSpan;
          item.x = state.beltLeft + ratio * newSpan;
        });
      }

      const laneHeight = state.beltHeight / 3;

      state.items.forEach((item) => {
        item.el.style.width = `${size}px`;
        item.el.style.height = `${size}px`;
        item.y =
          state.beltTop +
          item.lane * laneHeight +
          Math.max(0, (laneHeight - size) / 2);
        if (!item.dragging) {
          item.el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0)`;
        }
      });
    }

    function pickFood() {
      const state = game.state;
      const roll = Math.random();
      const cat =
        roll < 0.4 ? "daily" : roll < 0.7 ? "moderate" : "occasional";
      const pool = SYG.Foods.byCategory(cat);
      const fresh = pool.filter(
        (food) => !state.lastFoodIds.includes(food.id)
      );
      const food = SYG.Utils.pick(fresh.length ? fresh : pool);

      state.lastFoodIds.push(food.id);
      if (state.lastFoodIds.length > 5) state.lastFoodIds.shift();
      return food;
    }

    function spawnFood() {
      const state = game.state;
      const els = game.els;
      const laneHeight = state.beltHeight / 3;
      const minX = state.beltLeft + 8;
      const maxX = state.beltRight - state.foodSize - 8;
      if (maxX <= minX) return false;

      const beltSpan = state.beltRight - state.beltLeft;
      const rushing = state.elapsed < state.rushUntil;
      const minGap = Math.max(
        state.foodSize * 1.25,
        beltSpan * (rushing ? 0.11 : 0.15)
      );
      if (
        state.items.some(
          (entry) =>
            !entry.caught && !entry.dragging && entry.x > maxX - minGap
        )
      ) {
        return false;
      }

      const free = [0, 1, 2].filter(
        (lane) => state.laneCooldowns[lane] <= 0
      );
      if (!free.length) return false;

      const options =
        free.length > 1 ? free.filter((lane) => lane !== state.lastLane) : free;
      const lane = SYG.Utils.pick(options);

      state.lastLane = lane;
      state.laneCooldowns[lane] =
        (beltSpan * (rushing ? 0.14 : 0.22)) /
        Math.max(1, state.speed * state.boardWidth);

      const food = pickFood();
      const golden =
        state.elapsed > 12 &&
        state.elapsed - state.lastGoldenAt > 20 &&
        !state.items.some((entry) => entry.golden) &&
        Math.random() < 0.22;
      if (golden) state.lastGoldenAt = state.elapsed;
      const x = maxX;
      const y =
        state.beltTop +
        lane * laneHeight +
        Math.max(0, (laneHeight - state.foodSize) / 2);

      const el = document.createElement("div");
      el.className = golden ? "belt-food is-golden" : "belt-food";
      el.style.width = `${state.foodSize}px`;
      el.style.height = `${state.foodSize}px`;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      el.innerHTML = `<div class="food-art"><img src="${SYG.Foods.src(
        food
      )}" alt="" decoding="async" draggable="false"></div>`;

      const item = {
        id: SYG.Utils.uid(),
        food,
        x,
        y,
        lane,
        el,
        wrongTries: 0,
        holdUntil: 0,
        dragging: false,
        dragX: x,
        dragY: y,
        caught: false,
        ready: false,
        broken: false,
        spawnedAt: state.elapsed,
      };

      el.addEventListener(
        "pointerdown",
        (event) => game.controls.onFoodDown(event, item),
        { signal: game.controller.signal }
      );

      els.foodLayer.append(el);
      state.items.push(item);
      SYG.GameKit.guardImage(item, { schedule: game.timers.schedule });
      return true;
    }

    function renderPositions() {
      const state = game.state;
      if (!state) return;

      state.items.forEach((item) => {
        if (item.dragging || item.caught) return;
        item.el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0)`;

        const left = item.x - state.beltLeft;
        const fade = SYG.Utils.clamp(left / state.foodSize, 0, 1);
        item.el.style.opacity = fade < 1 ? String(0.3 + fade * 0.7) : "";
        item.el.classList.toggle("is-danger", left < state.foodSize * 1.8);
      });
    }

    function discardItem(item) {
      game.state.items = game.state.items.filter((entry) => entry !== item);
      item.caught = true;
      item.el.remove();
    }

    function removeItem(item, basket = null) {
      const state = game.state;
      state.items = state.items.filter((entry) => entry !== item);
      item.caught = true;

      if (state.selectedId === item.id) game.clearSelection();

      if (basket) {
        const point = basketPoint(basket);
        const targetX = point.x - state.foodSize / 2;
        const targetY = point.y - state.foodSize / 2;

        item.el.style.opacity = "";
        item.el.style.transition = "transform .22s cubic-bezier(.2,.8,.3,1)";
        item.el.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scale(.9)`;

        game.timers.schedule(() => {
          item.el.style.transition =
            "transform .32s cubic-bezier(.5,0,.9,.5), opacity .32s ease";
          item.el.style.transform = `translate3d(${targetX}px, ${
            targetY + state.foodSize * 0.6
          }px, 0) scale(.4)`;
          item.el.style.opacity = "0";
        }, 220);
        game.timers.schedule(() => item.el.remove(), 580);
        return;
      }

      const x = item.dragging ? item.dragX : item.x;
      const y = item.dragging ? item.dragY : item.y;

      item.el.style.transition = "transform .22s ease, opacity .22s ease";
      item.el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(.35) rotate(14deg)`;
      item.el.style.opacity = "0";
      game.timers.schedule(() => item.el.remove(), 250);
    }

    function basketPoint(basket) {
      const boardRect = game.els.board.getBoundingClientRect();
      const rect = basket.getBoundingClientRect();
      return {
        x: rect.left - boardRect.left + rect.width / 2,
        y: rect.top - boardRect.top + rect.height * 0.34,
      };
    }

    function basketSplash(basket, color) {
      const point = basketPoint(basket);
      const ring = document.createElement("span");
      ring.className = "basket-splash";
      ring.style.left = `${point.x}px`;
      ring.style.top = `${point.y}px`;
      ring.style.setProperty("--splash-color", `var(--${color})`);
      game.els.board.append(ring);
      game.timers.schedule(() => ring.remove(), 520);
    }

    function basketFeedback(basket, ok) {
      const cls = ok ? "is-correct" : "is-wrong";
      SYG.GameKit.flash(basket, cls, 450, game.timers);

      const badge = document.createElement("span");
      badge.className = `basket-badge basket-badge--${ok ? "ok" : "no"}`;
      badge.textContent = ok ? "✓" : "✕";
      basket.append(badge);
      game.timers.schedule(() => badge.remove(), 850);

      if (!ok && navigator.vibrate) navigator.vibrate(60);
    }

    return {
      measure,
      spawnFood,
      renderPositions,
      discardItem,
      removeItem,
      basketPoint,
      basketSplash,
      basketFeedback,
    };
  }

  SYG.CruceBoard = createBoard;
})();
