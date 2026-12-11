// API de puntajes: ranking top 5 por juego (top 50 al filtrar un juego)
const GAMES = ["cruce", "lluvia"];
const DIFFICULTIES = ["easy", "normal", "hard"];
const MAX_LIMIT = 50;
const TOP_PER_GAME = 5;
const MAX_SCORE = 1000000;
const RATE_MS = 2000;

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || "*")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function originAllowed(env, origin) {
  if (!origin) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  const list = allowedOrigins(env);
  return list.includes("*") || list.includes(origin);
}

function corsHeaders(env, origin) {
  const list = allowedOrigins(env);
  const value = list.includes("*") ? "*" : origin || list[0] || "";
  return {
    "Access-Control-Allow-Origin": value,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

function cleanName(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 16);
}

async function listScores(env, url, headers) {
  const game = url.searchParams.get("game");
  if (game && !GAMES.includes(game)) {
    return json({ ok: false, reason: "game" }, 400, headers);
  }

  const order = "order by score desc, created_at asc, id asc";
  const columns = "id, player_name, game, score, difficulty, created_at";

  let statement;
  if (game) {
    const raw = Number(url.searchParams.get("limit"));
    const limit = Math.min(
      MAX_LIMIT,
      Math.max(1, Number.isFinite(raw) && raw > 0 ? Math.round(raw) : MAX_LIMIT)
    );
    statement = env.DB.prepare(
      `select ${columns} from scores where game = ? ${order} limit ?`
    ).bind(game, limit);
  } else {
    // Sin filtro: los 5 mejores de cada juego, ordenados por puntaje
    statement = env.DB.prepare(
      `select ${columns} from (
         select ${columns},
           row_number() over (
             partition by game ${order}
           ) as place
         from scores
       ) where place <= ? ${order}`
    ).bind(TOP_PER_GAME);
  }

  const result = await statement.all();
  return json({ ok: true, data: result.results || [] }, 200, headers);
}

async function addScore(env, request, headers) {
  const raw = await request.text();
  if (raw.length > 2048) {
    return json({ ok: false, reason: "size" }, 413, headers);
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch (error) {
    return json({ ok: false, reason: "json" }, 400, headers);
  }

  const player = cleanName(body && body.player_name);
  const game = String((body && body.game) || "");
  const difficulty = String((body && body.difficulty) || "normal");
  const score = Math.round(Number(body && body.score));

  if (!player) return json({ ok: false, reason: "name" }, 400, headers);
  if (!GAMES.includes(game)) return json({ ok: false, reason: "game" }, 400, headers);
  if (!DIFFICULTIES.includes(difficulty)) return json({ ok: false, reason: "difficulty" }, 400, headers);
  if (!Number.isFinite(score) || score < 0 || score > MAX_SCORE) {
    return json({ ok: false, reason: "score" }, 400, headers);
  }

  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const now = Date.now();

  const gate = await env.DB.prepare(
    `insert into rate_limits (ip, last_at) values (?, ?)
     on conflict(ip) do update set last_at = excluded.last_at
     where excluded.last_at - rate_limits.last_at >= ?`
  )
    .bind(ip, now, RATE_MS)
    .run();

  if (!gate.meta.changes) {
    return json({ ok: false, reason: "rate" }, 429, headers);
  }

  const results = await env.DB.batch([
    env.DB.prepare(
      `insert into scores (player_name, game, score, difficulty, created_at)
       values (?, ?, ?, ?, ?)`
    ).bind(player, game, score, difficulty, new Date(now).toISOString()),
    env.DB.prepare(
      `delete from scores where game = ? and id not in (
         select id from scores where game = ?
         order by score desc, created_at asc, id asc
         limit ?
       )`
    ).bind(game, game, MAX_LIMIT),
    env.DB.prepare("delete from rate_limits where last_at < ?").bind(now - 86400000),
  ]);

  const inserted = results[0] && results[0].meta ? results[0].meta.last_row_id : 0;
  const kept = inserted
    ? Boolean(await env.DB.prepare("select id from scores where id = ?").bind(inserted).first())
    : false;

  return json({ ok: true, kept }, 200, headers);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowed = originAllowed(env, origin);

    if (request.method === "OPTIONS") {
      return allowed
        ? new Response(null, { status: 204, headers: corsHeaders(env, origin) })
        : new Response(null, { status: 403 });
    }

    if (!allowed) {
      return json({ ok: false, reason: "origin" }, 403);
    }

    const headers = corsHeaders(env, origin);

    if (!env.DB) {
      return json({ ok: false, reason: "db" }, 500, headers);
    }

    try {
      if (url.pathname === "/scores" && request.method === "GET") {
        return await listScores(env, url, headers);
      }
      if (url.pathname === "/scores" && request.method === "POST") {
        return await addScore(env, request, headers);
      }
      return json({ ok: false, reason: "not-found" }, 404, headers);
    } catch (error) {
      return json({ ok: false, reason: "server" }, 500, headers);
    }
  },
};
