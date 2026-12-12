// Tablero, cesta y comidas de Lluvia de Comida
window.SYG = window.SYG || {};

(function () {
  function createBoard(game) {
    const { POWER_LABELS } = SYG.LluviaConfig;

    function measure() {
      const state = game.state;
      const els = game.els;
      if (!els || !state) return;

      const boardRect = els.board.getBoundingClientRect();
      const basketRect = els.basket.getBoundingClientRect();
      if (!boardRect.width || !boardRect.height) return;

      const prevWidth = state.boardWidth;
      const prevHeight = state.boardHeight;

      state.boardWidth = boardRect.width;
      state.boardHeight = boardRect.height;

      if (prevWidth > 0 && prevHeight > 0) {
        const kx = boardRect.width / prevWidth;
        const ky = boardRect.height / prevHeight;
        state.basketX *= kx;
        state.basketTargetX *= kx;
        state.items.forEach((item) => {
          item.x *= kx;
          item.y *= ky;
        });
      }

      state.basketWidth = basketRect.width;

      state.basketHeight = basketRect.height;
      state.basketTop = basketRect.top - boardRect.top;
      state.itemSize = Math.round(
        SYG.Utils.clamp(boardRect.width * 0.14, 56, 80)
      );
      state.powerSize = state.itemSize + 6;

      if (!state.basketX) {
        state.basketX = boardRect.width / 2;
        state.basketTargetX = state.basketX;
      }

      state.basketX = SYG.Utils.clamp(
        state.basketX,
        state.basketWidth / 2,
        boardRect.width - state.basketWidth / 2
      );
      state.basketTargetX = SYG.Utils.clamp(
        state.basketTargetX,
        state.basketWidth / 2,
        boardRect.width - state.basketWidth / 2
      );

      state.items.forEach((item) => {
        item.size = item.kind === "power" ? state.powerSize : state.itemSize;
        item.el.style.width = `${item.size}px`;
        item.el.style.height = `${item.size}px`;
        item.x = SYG.Utils.clamp(item.x, 0, state.boardWidth - item.size);
      });

      positionBasket();
    }

    function positionBasket() {
      const state = game.state;
      const left = state.basketX - state.basketWidth / 2;
      game.els.basket.style.transform = `translateX(${left}px)`;
      game.els.basket.style.setProperty("--basket-x", `${left}px`);
    }

    function updateMovement(dt) {
      const state = game.state;

      if (state.keys.left) {
        state.basketTargetX -= state.boardWidth * 0.95 * dt;
      }
      if (state.keys.right) {
        state.basketTargetX += state.boardWidth * 0.95 * dt;
      }

      state.basketTargetX = SYG.Utils.clamp(
        state.basketTargetX,
        state.basketWidth / 2,
        state.boardWidth - state.basketWidth / 2
      );

      const next = SYG.Utils.lerp(
        state.basketX,
        state.basketTargetX,
        Math.min(1, dt * 16)
      );
      if (Math.abs(next - state.basketX) < 0.05) return;
      state.basketX = next;
      positionBasket();
    }

    function updateSpawning(dt, progress) {
      const state = game.state;

      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnFood();
        const interval = SYG.Utils.lerp(
          state.difficulty.spawnStart,
          state.difficulty.spawnMin,
          progress
        );
        state.spawnTimer = interval * SYG.Utils.rand(0.85, 1.15);
      }

      state.powerTimer -= dt;
      if (state.powerTimer <= 0) {
        spawnPower();
        state.powerTimer = SYG.Utils.rand(5, 8);
      }
    }

    function pickSpawnX(size) {
      const state = game.state;
      const min = 10;
      const max = Math.max(min + 2, state.boardWidth - size - 10);
      const gap = state.basketWidth * 1.2;
      let best = SYG.Utils.rand(min, max);
      let bestDistance = -1;

      for (let i = 0; i < 14; i += 1) {
        const x = SYG.Utils.rand(min, max);
        const center = x + size / 2;
        let nearest = Infinity;

        state.items.forEach((item) => {
          if (item.y > state.boardHeight * 0.4) return;
          nearest = Math.min(
            nearest,
            Math.abs(item.x + item.size / 2 - center)
          );
        });

        if (nearest >= gap) return x;
        if (nearest > bestDistance) {
          bestDistance = nearest;
          best = x;
        }
      }
      return best;
    }

    function pickFood() {
      const state = game.state;
      const cat =
        Math.random() < state.difficulty.junkChance ? "occasional" : "daily";

      const pool = SYG.Foods.byCategory(cat);
      const fresh = pool.filter(
        (food) => !state.lastFoodIds.includes(food.id)
      );
      const food = SYG.Utils.pick(fresh.length ? fresh : pool);

      state.lastFoodIds.push(food.id);
      if (state.lastFoodIds.length > 6) state.lastFoodIds.shift();
      return food;
    }

    function spawnFood() {
      const state = game.state;
      const food = pickFood();
      const size = state.itemSize;
      const x = pickSpawnX(size);
      const y = -size - 10;

      const el = document.createElement("div");
      el.className = "falling-item";
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      el.innerHTML = `<div class="falling-art" style="--rot: ${SYG.Utils.rand(
        -12,
        12
      ).toFixed(1)}deg"><img src="${SYG.Foods.src(
        food
      )}" alt="" decoding="async" draggable="false"></div>`;

      const item = {
        id: SYG.Utils.uid(),
        kind: "food",
        food,
        x,
        y,
        size,
        speedFactor: SYG.Utils.rand(0.92, 1.08),
        el,
        caught: false,
        ready: false,
        broken: false,
      };

      SYG.GameKit.guardImage(item, { schedule: game.timers.schedule });
      game.els.falling.append(el);
      state.items.push(item);
    }

    function spawnPower() {
      const state = game.state;
      const types = ["time", "double", "magnet"].filter(
        (type) => type !== state.lastPower
      );
      const type = SYG.Utils.pick(types);
      state.lastPower = type;
      const meta = POWER_LABELS[type];
      const size = state.powerSize;
      const x = pickSpawnX(size);
      const y = -size - 10;

      const el = document.createElement("div");
      el.className = "falling-item falling-item--power";
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      el.innerHTML = `<div class="power-badge power-badge--${meta.className}"><img src="${meta.img}" alt="" decoding="async" draggable="false"></div>`;

      const item = {
        id: SYG.Utils.uid(),
        kind: "power",
        power: type,
        x,
        y,
        size,
        speedFactor: 0.85,
        el,
        caught: false,
        ready: true,
        broken: false,
      };

      game.els.falling.append(el);
      state.items.push(item);
    }

    function checkCatch(item) {
      const state = game.state;
      const itemCenter = item.x + item.size / 2;
      const mouthTop = state.basketTop;
      const mouthBottom = state.basketTop + state.basketHeight * 0.55;
      const itemBottom = item.y + item.size * 0.72;

      return (
        itemBottom >= mouthTop &&
        item.y < mouthBottom &&
        Math.abs(itemCenter - state.basketX) <
          state.basketWidth / 2 + item.size * 0.12
      );
    }

    function positionItem(item) {
      item.el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0)`;
    }

    function removeItem(item, animate = true) {
      game.state.items = game.state.items.filter((entry) => entry !== item);
      item.caught = true;

      if (!animate) {
        item.el.remove();
        return;
      }

      item.el.style.transition = "transform .22s ease, opacity .22s ease";
      item.el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0) scale(.4)`;
      item.el.style.opacity = "0";
      game.timers.schedule(() => item.el.remove(), 240);
    }

    function discardItem(item) {
      game.state.items = game.state.items.filter((entry) => entry !== item);
      item.el.remove();
    }

    return {
      measure,
      positionBasket,
      updateMovement,
      updateSpawning,
      checkCatch,
      positionItem,
      removeItem,
      discardItem,
    };
  }

  SYG.LluviaBoard = createBoard;
})();
