# Publicar el Game Hub

El hub funciona sin configurar nada (modo local). Esta guía conecta el ranking
compartido y publica el sitio en GitHub Pages. Todo es gratuito y no pide
tarjeta.

La API vive en un Worker de Cloudflare y guarda los puntajes en D1 (SQLite).
El Worker conserva solo los **50 mejores puntajes de cada juego**: al entrar uno
nuevo, el que queda en la posición 51 se borra automáticamente. La tabla muestra
los **5 mejores de cada juego** en el filtro **Todos**, y hasta 50 al filtrar uno.

---

## 1. Crear la base de datos

1. Entra a <https://dash.cloudflare.com> y crea una cuenta gratuita.
2. Abre <https://dash.cloudflare.com/?to=/:account/workers/d1> (también está en **Storage & Databases → D1 SQL Database**).
3. Selecciona **Create database** y usa el nombre `sanyves-scores`. Crea la base.
4. Abre la pestaña **Console** (o **Query**) de esa base.
5. Copia todo el contenido de `worker/schema.sql`, pégalo y ejecuta (**Execute**).
   El script se puede correr dos veces sin error: usa `create ... if not exists`.

Deben quedar dos tablas: `scores` y `rate_limits`.

## 2. Crear el Worker

1. Abre <https://dash.cloudflare.com/?to=/:account/workers-and-pages> → **Create** → **Worker**.
2. Nombre: `sanyves-api`. Crea y despliega.
3. Abre **Edit code**, borra el ejemplo y pega todo `worker/index.js`. Despliega (**Deploy**).
4. Abre la pestaña **Bindings** → **Add binding** → **D1 database**.
   - Variable name: `DB`
   - Database: `sanyves-scores`
   - Guarda y vuelve a desplegar. El Worker no funciona sin este paso.
5. En **Settings → Variables and Secrets**, agrega:
   - Nombre: `ALLOWED_ORIGINS`
   - Valor: `https://TUUSUARIO.github.io`

   Es el origen de GitHub Pages, sin la ruta del repositorio. Si usarás un
   dominio propio, agrega también `https://tudominio.com` separado por coma.
6. Copia la URL del Worker, con esta forma:

```
https://sanyves-api.TU-SUBDOMINIO.workers.dev
```

Ese subdominio lo elige Cloudflare la primera vez que publicas un Worker. Está
en la página del Worker, arriba, y también en **Settings → Domains & Routes**.
Prueba que responde abriendo `URL/scores` en el navegador: debe devolver
`{"ok":true,"data":[]}`.

Sin `ALLOWED_ORIGINS`, la API acepta cualquier origen (útil solo para probar).
Con el valor puesto, solo responde a tu GitHub Pages y a `localhost`.

## 3. Conectar el hub

Abre `js/config.js` y pega la URL:

```js
window.SYG_CONFIG = {
  API_URL: "https://sanyves-api.TU-SUBDOMINIO.workers.dev",
  LEADERBOARD_LIMIT: 50,
};
```

No hay claves ni secretos en el cliente: la URL es pública y el Worker valida
todo lo que recibe.

## 4. Publicar en GitHub Pages

1. Sube el proyecto a GitHub.
2. En el repositorio: **Settings → Pages**.
3. En **Source** elige **Deploy from a branch**.
4. Rama `main` y carpeta `/ (root)`. Guarda.
5. Espera 1–2 minutos (la primera vez tarda más) y abre:

```
https://TUUSUARIO.github.io/NOMBRE-DEL-REPO/
```

El archivo `.nojekyll` ya está incluido para que Pages no procese el sitio.

## 5. Comprobar que todo funciona

1. Abre el sitio publicado (o el servidor local con `pwsh tools/serve.ps1`).
2. Juega y guarda un puntaje con un nombre.
3. En la tabla, la etiqueta debe decir **En línea**.
4. En la consola de D1 puedes verificar el límite:

```sql
select game, count(*) as total from scores group by game;
```

Cada juego debe mostrar como máximo `50`. Si guardas un puntaje bajo cuando ya
hay 50, se inserta y se borra en la misma operación, así que no se acumula.

Si la etiqueta sigue en **Local**:

- Revisa que `API_URL` esté bien escrita y sin `/` al final.
- Revisa que `ALLOWED_ORIGINS` coincida exactamente con el origen del sitio.
- Abre **Workers → sanyves-api → Logs** para ver el error.
- En local, `http://localhost:PUERTO` siempre está permitido.

## 6. Límites y mantenimiento

- Plan gratuito de Workers: 100.000 peticiones al día.
- D1 gratuito: 100.000 escrituras y 5 millones de lecturas al día.
- El Worker limita a 1 envío cada 2 segundos por IP y valida nombre, juego,
  puntaje y dificultad.
- También se limita la lectura a 50 filas por juego (5 por juego en **Todos**)
  y el cuerpo del envío a 2 KB.
- Para cambiar cuántos puestos muestra el filtro **Todos**, ajusta
  `TOP_PER_GAME` en `worker/index.js` y `LEADERBOARD_PER_GAME` en
  `js/config.js`. Para cambiar el tope guardado, ajusta `MAX_LIMIT` en `worker/index.js` y
  `LEADERBOARD_LIMIT` en `js/config.js`.
- Para exportar los datos: **D1 → sanyves-scores → Export** descarga el `.sqlite`.
- Para actualizar la API, edita el código del Worker y vuelve a desplegar. No
  hace falta tocar el sitio.

## 7. Música por minijuego

El hub no tiene música de fondo. Cada juego usa su propia pista y el botón 🔊
sigue disponible para silenciar todo. Para cambiar la música:

1. Copia los MP3 a `assets/audio/`, por ejemplo `bg_cruce.mp3` y `bg_lluvia.mp3`.
2. Edita `MUSIC` al inicio de `js/core/audio.js`:

```js
const MUSIC = {
  hub: "",
  cruce: "assets/audio/bg_cruce.mp3",
  lluvia: "assets/audio/bg_lluvia.mp3",
};
```

De fábrica, `cruce` y `lluvia` usan `bg_music1.mp3`. Si dejas una ruta vacía
(`""`), ese contexto queda en silencio. El volumen se ajusta con
`MUSIC_VOLUME` en el mismo archivo.
