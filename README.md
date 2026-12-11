# San YVES · Game Hub

Game Hub del **Centro de Nutrición San YVES**. Dos minijuegos educativos para
aprender a clasificar los alimentos con el semáforo nutricional, más una tabla
de puntajes compartida.

## Minijuegos

### A la Cesta
Los alimentos avanzan por una cinta que se acelera con el tiempo. Hay que
seleccionarlos y soltarlos en la cesta correcta:

- **Diario** (verde)
- **Moderado** (amarillo)
- **Ocasional** (rojo)

La cinta gana velocidad, los aciertos seguidos suben el combo y colocar rápido
da puntos extra. Si el alimento va a la cesta equivocada no se pierden puntos y
se puede volver a intentar. Si se escapa, resta puntos y una vida.

Vidas por dificultad: **Fácil 5**, **Normal 3**, **Desafío 2**.

### Lluvia de Comida
Los alimentos caen del cielo y hay que mover el cesto para atrapar los
saludables. La comida chatarra resta segundos al reloj, no puntos.

Potenciadores:

- **+tiempo**: suma 5 segundos al reloj
- **x2 puntos** durante 5 segundos
- **imán** durante 5 segundos

En móvil el cesto se mueve arrastrando el dedo sobre el área de juego.

## Estructura

```
index.html              Aplicación de una sola página
css/                    Estilos por sección y por juego
js/config.js            URL de la API y límite del ranking
js/core/                Utilidades, audio, almacenamiento, puntajes, UI
js/data/foods.js        Catálogo de alimentos y categorías
js/games/               Lógica de cada minijuego
js/hub.js               Filtros y tabla de puntajes
js/main.js              Router por hash
assets/food/            Sprites de alimentos
assets/audio/           Música y efectos de sonido
worker/                 API y tabla de puntajes (Cloudflare D1)
DEPLOY.md               Pasos para publicar la API y GitHub Pages
tools/serve.ps1         Servidor local de pruebas
```

## Cómo abrir el proyecto

Los scripts son clásicos y funcionan sin compilación. Para que el audio y
`localStorage` se comporten igual que en producción usa el servidor incluido:

```powershell
pwsh tools/serve.ps1 -Port 8080
```

El navegador se abre en `http://localhost:8080`. También puedes cambiar el
puerto o evitar que se abra solo:

```powershell
pwsh tools/serve.ps1 -Port 5500 -NoBrowser
```

Abrir `index.html` directamente sigue funcionando, pero el servidor local evita
problemas de MIME, caché y reproducción de audio.

## Conectar el ranking (opcional)

Sin configurar nada, los puntajes se guardan en el navegador y la tabla muestra
la etiqueta **Local**.

La tabla compartida usa un Worker gratuito de Cloudflare con D1. Los pasos están
en [DEPLOY.md](DEPLOY.md). Cuando tengas la URL, pégala en `js/config.js`:

```js
window.SYG_CONFIG = {
  API_URL: "https://sanyves-api.tu-subdominio.workers.dev",
  LEADERBOARD_LIMIT: 50,
  LEADERBOARD_PER_GAME: 5,
};
```

Con la API activa, el ranking conserva solo los 50 mejores puntajes de cada
juego. Si un jugador guarda sin conexión, el puntaje queda pendiente en el
dispositivo y se sincroniza al volver.

## Reemplazar alimentos y sonidos

- Los sprites viven en `assets/food/`. Cada entrada de `js/data/foods.js` tiene
  su ruta y su categoría (`daily`, `moderate`, `occasional`).
- La música y el volumen se ajustan en `MUSIC`, al inicio de
  `js/core/audio.js`. El hub queda en silencio y cada juego tiene su propia
  pista (`cruce` y `lluvia`); si dejas una ruta vacía, ese contexto no suena.
- Los efectos se reproducen desde `assets/audio/sfx_*.{ogg,mp3}`.
- Los `.wav` se conservan solo como originales de edición y no se descargan. Si
  cambias un sonido, exporta el MP3 y actualiza la ruta en `js/core/audio.js`:

```bash
ffmpeg -i bg_music1.wav -b:a 128k bg_music1.mp3
ffmpeg -i sfx_clock1.wav -b:a 96k sfx_clock1.mp3
```

## Notas

- Los puntajes se guardan con el nombre del jugador (máximo 16 caracteres).
- La tabla admite filtros por minijuego: **Todos** muestra los 5 mejores de
  cada juego y cada filtro muestra hasta 50 de ese juego.
- El botón de sonido del encabezado y de cada juego silencia la música y los
efectos;
  la preferencia se conserva entre visitas.
- No hay alimentos prohibidos: la guía habla de frecuencias, no de culpa.
