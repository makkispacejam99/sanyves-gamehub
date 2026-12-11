// Pantalla de resultados de los minijuegos

window.SYG = window.SYG || {};

(function () {
  function statRow(label, value) {
    const row = document.createElement("div");
    row.className = "result-stat";
    const name = document.createElement("span");
    name.textContent = label;
    const val = document.createElement("strong");
    val.textContent = value;
    row.append(name, val);
    return row;
  }

  function show({
    game,
    gameName,
    score,
    stats = [],
    difficulty = "",
    difficultyLabel = "",
    onReplay,
    onExit,
    onIntro,
  }) {
    const content = document.createElement("div");
    content.className = "result";

    const confetti = document.createElement("div");
    confetti.className = "result-confetti";
    confetti.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 14; i += 1) {
      const dot = document.createElement("span");
      dot.style.setProperty("--x", `${SYG.Utils.rand(2, 98)}%`);
      dot.style.setProperty("--delay", `${SYG.Utils.rand(0, 0.5)}s`);
      dot.style.setProperty("--color", ["#ff828d", "#8635cf", "#add5d5", "#f9d8d3"][i % 4]);
      confetti.append(dot);
    }
    content.append(confetti);

    const badge = document.createElement("span");
    badge.className = "eyebrow";
    badge.textContent = "Partida terminada";
    content.append(badge);

    const scoreBox = document.createElement("div");
    scoreBox.className = "result-score";
    const scoreValue = document.createElement("strong");
    scoreValue.textContent = SYG.Utils.formatScore(score);
    const scoreUnit = document.createElement("span");
    scoreUnit.textContent = "puntos";
    scoreBox.append(scoreValue, scoreUnit);
    content.append(scoreBox);

    if (difficultyLabel) {
      const diff = document.createElement("span");
      diff.className = "pill pill--neutral result-difficulty";
      diff.textContent = `Dificultad: ${difficultyLabel}`;
      content.append(diff);
    }

    if (stats.length) {
      const grid = document.createElement("div");
      grid.className = "result-stats";
      stats.forEach((stat) => grid.append(statRow(stat.label, stat.value)));
      content.append(grid);
    }

    const form = document.createElement("form");
    form.className = "result-form";
    form.noValidate = true;

    const field = document.createElement("div");
    field.className = "field";
    const label = document.createElement("label");
    label.htmlFor = "player-name";
    label.textContent = "Tu nombre para la tabla";
    const input = document.createElement("input");
    input.id = "player-name";
    input.name = "player";
    input.maxLength = 16;
    input.autocomplete = "nickname";
    input.placeholder = "Ej. Sofía";
    input.value = SYG.Storage.get("playerName", "");
    field.append(label, input);

    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.className = "btn btn--primary btn--block";
    saveButton.textContent = "Guardar puntaje";

    const status = document.createElement("p");
    status.className = "result-status";
    status.setAttribute("aria-live", "polite");

    form.append(field, saveButton, status);

    let saved = false;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (saved) return;

      const name = input.value.trim();
      if (!name) {
        status.textContent = "Escribe tu nombre para guardar.";
        status.className = "result-status is-error";
        input.focus();
        return;
      }

      saveButton.disabled = true;
      input.disabled = true;
      saveButton.textContent = "Guardando…";
      status.textContent = "";
      status.className = "result-status";

      const result = await SYG.Scores.save({
        player: name,
        game,
        score,
        difficulty,
      });

      if (!result.ok) {
        saveButton.disabled = false;
        input.disabled = false;
        saveButton.textContent = "Guardar puntaje";
        status.textContent = "No se pudo guardar. Intenta de nuevo.";
        status.className = "result-status is-error";
        return;
      }

      saved = true;
      form.classList.add("is-saved");
      saveButton.textContent = "Guardado ✓";
      status.textContent = !result.synced
        ? "Guardado en este dispositivo. Se sincronizará al recuperar conexión."
        : result.kept === false
        ? "Puntaje enviado. No entró al top 50 de este juego."
        : "¡Listo! Tu puntaje quedó guardado en el ranking.";
      status.className = "result-status is-success";
      SYG.Audio.sfx("success");
    });

    content.append(form);

    const actions = document.createElement("div");
    actions.className = "result-actions";

    const replay = document.createElement("button");
    replay.type = "button";
    replay.className = "btn btn--primary";
    replay.textContent = "Jugar otra vez";
    replay.addEventListener("click", () => {
      modal.close();
      if (onReplay) onReplay();
    });

    const change = document.createElement("button");
    change.type = "button";
    change.className = "btn btn--ghost";
    change.textContent = "Cambiar dificultad";
    change.addEventListener("click", () => {
      modal.close();
      if (onIntro) onIntro();
    });

    const exit = document.createElement("button");
    exit.type = "button";
    exit.className = "btn btn--ghost";
    exit.textContent = "Volver al inicio";
    exit.addEventListener("click", () => {
      modal.close();
      if (onExit) onExit();
    });

    actions.append(replay);
    if (onIntro) actions.append(change);
    actions.append(exit);
    content.append(actions);

    const focusTarget = window.matchMedia("(pointer: fine)").matches
      ? "input"
      : "button";

    const modal = SYG.UI.openModal({
      title: "¡Buen trabajo!",
      subtitle: gameName,
      content,
      dismissible: false,
      className: "modal-card--result",
      focus: focusTarget,
    });
  }

  SYG.Result = { show };
})();
