// Avisos, textos flotantes y modales

window.SYG = window.SYG || {};

(function () {
  const toastStack = () => document.getElementById("toast-stack");
  const PRAISE = [
    "¡Genial!",
    "¡Bien!",
    "¡Lo hiciste bien!",
    "¡Súper!",
    "¡Increíble!",
    "¡Imparable!",
  ];
  const OOPS = [
    "Uy, no va ahí",
    "Casi, prueba otra cesta",
    "Ups, esa no era",
    "Tranqui, tú puedes",
  ];
  let lastPraise = "";
  let lastOops = "";
  let activeClose = null;

  function pickMessage(pool, previous) {
    const options = pool.filter((text) => text !== previous);
    const source = options.length ? options : pool;
    return source[Math.floor(Math.random() * source.length)];
  }

  function praise() {
    lastPraise = pickMessage(PRAISE, lastPraise);
    return lastPraise;
  }

  function oops() {
    lastOops = pickMessage(OOPS, lastOops);
    return lastOops;
  }

  function toast(message, type = "info", duration = 2600) {
    const stack = toastStack();
    if (!stack) return;

    const item = document.createElement("div");
    item.className = `toast toast--${type}`;
    item.setAttribute("role", "status");

    const icon = document.createElement("span");
    icon.className = "toast-icon";
    icon.textContent = type === "success" ? "✓" : type === "error" ? "!" : "i";

    const text = document.createElement("span");
    text.textContent = message;

    item.append(icon, text);
    stack.append(item);

    while (stack.children.length > 4) stack.firstElementChild.remove();

    window.requestAnimationFrame(() => item.classList.add("is-visible"));
    window.setTimeout(() => {
      item.classList.remove("is-visible");
      window.setTimeout(() => item.remove(), 240);
    }, duration);
  }

  function floatText(parent, x, y, text, type = "score") {
    if (!parent) return;
    const item = document.createElement("span");
    item.className = `float-text float-text--${type}`;
    item.textContent = text;
    item.style.left = `${x}px`;
    item.style.top = `${y}px`;
    parent.append(item);
    window.setTimeout(() => item.remove(), 900);
  }

  function burst(parent, x, y, { color = "var(--green)", count = 10, distance = 70 } = {}) {
    if (!parent) return;
    for (let i = 0; i < count; i += 1) {
      const dot = document.createElement("i");
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const dist = distance * (0.55 + Math.random() * 0.6);
      dot.className = "burst-dot";
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      dot.style.background = color;
      dot.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      dot.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
      parent.append(dot);
      window.setTimeout(() => dot.remove(), 650);
    }
  }

  function bump(el) {
    if (!el) return;
    el.classList.remove("is-bump");
    void el.offsetWidth;
    el.classList.add("is-bump");
  }

  function briefing(el, { title = "Cómo se juega", steps = [], from = 5, schedule, onTick, onGo, onDone } = {}) {
    const later = schedule || ((fn, ms) => window.setTimeout(fn, ms));
    const list = steps
      .map(
        (step, index) =>
          `<li><b>${index + 1}</b><div><strong>${step.title}</strong></div></li>`
      )
      .join("");

    el.hidden = false;
    el.classList.add("countdown--briefing");
    el.innerHTML = `
      <div class="briefing-card">
        <p class="briefing-eyebrow">${title}</p>
        <ol class="briefing-steps">${list}</ol>
        <div class="briefing-count">
          <strong class="briefing-num">${from}</strong>
          <small>La partida empieza en…</small>
        </div>
      </div>`;

    const stepEls = el.querySelectorAll(".briefing-steps li");
    const num = el.querySelector(".briefing-num");
    let n = from;

    const tick = () => {
      if (!el.isConnected) return;
      if (n > 0) {
        num.textContent = String(n);
        num.classList.remove("is-tick");
        void num.offsetWidth;
        num.classList.add("is-tick");
        const step = stepEls[from - n];
        if (step) step.classList.add("is-on");
        if (onTick) onTick(n);
        n -= 1;
        later(tick, 1000);
        return;
      }

      el.classList.remove("countdown--briefing");
      el.innerHTML = '<span class="is-go">¡Vamos!</span>';
      if (onGo) onGo();
      later(() => {
        el.hidden = true;
        if (onDone) onDone();
      }, 900);
    };

    tick();
  }

  function openModal({
    title,
    subtitle = "",
    content = null,
    actions = [],
    dismissible = false,
    className = "",
    focus = "button, input",
    onClose = null,
  }) {
    const root = document.getElementById("modal-root");
    if (!root) return { close() {}, card: null };

    if (activeClose) activeClose();

    const previousFocus = document.activeElement;
    root.innerHTML = "";

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";

    const card = document.createElement("div");
    card.className = `modal-card ${className}`.trim();
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");

    const titleId = `modal-title-${Date.now()}`;
    card.setAttribute("aria-labelledby", titleId);

    const heading = document.createElement("h2");
    heading.id = titleId;
    heading.className = "modal-title";
    heading.textContent = title;
    card.append(heading);

    if (subtitle) {
      const sub = document.createElement("p");
      sub.className = "modal-subtitle";
      sub.textContent = subtitle;
      card.append(sub);
    }

    const body = document.createElement("div");
    body.className = "modal-body";
    if (content instanceof Node) body.append(content);
    else if (typeof content === "string") body.innerHTML = content;
    card.append(body);

    const footer = document.createElement("div");
    footer.className = "modal-actions";
    actions.forEach((action) => {
      const button = document.createElement("button");
      button.className = `btn ${action.variant ? `btn--${action.variant}` : "btn--primary"}`;
      button.textContent = action.label;
      button.addEventListener("click", () => {
        if (typeof action.onClick === "function") action.onClick();
      });
      footer.append(button);
    });
    if (actions.length) card.append(footer);

    overlay.append(card);
    root.append(overlay);
    document.body.classList.add("modal-open");

    let closed = false;

    function close() {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKeydown);
      root.innerHTML = "";
      document.body.classList.remove("modal-open");
      if (activeClose === close) activeClose = null;
      if (previousFocus && typeof previousFocus.focus === "function") {
        previousFocus.focus();
      }
      if (typeof onClose === "function") onClose();
    }

    function onKeydown(event) {
      if (event.key === "Escape" && dismissible) {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = Array.from(
        card.querySelectorAll(
          'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.disabled && el.offsetParent !== null);

      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeydown);
    activeClose = close;

    window.requestAnimationFrame(() => {
      overlay.classList.add("is-visible");
      const target = focus ? card.querySelector(focus) : null;
      if (target) target.focus();
    });

    return { close, card, body };
  }

  function confirm({
    title,
    message,
    confirmText = "Sí",
    cancelText = "Cancelar",
    danger = false,
  }) {
    return new Promise((resolve) => {
      const content = document.createElement("p");
      content.className = "modal-text";
      content.textContent = message;

      let modal = null;

      function finish(value) {
        resolve(value);
        if (modal) modal.close();
      }

      modal = openModal({
        title,
        content,
        dismissible: true,
        className: "modal-card--small",
        actions: [
          {
            label: cancelText,
            variant: "ghost",
            onClick: () => finish(false),
          },
          {
            label: confirmText,
            variant: danger ? "red" : "primary",
            onClick: () => finish(true),
          },
        ],
        onClose: () => resolve(false),
      });
    });
  }

  function closeModal() {
    if (activeClose) activeClose();
  }

  function init() {
    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-scroll]");
      if (!trigger) return;
      const target = document.getElementById(trigger.dataset.scroll);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  SYG.UI = { toast, floatText, burst, bump, briefing, openModal, closeModal, confirm, init, praise, oops };
})();
