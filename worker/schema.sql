-- Tabla de puntajes, índice y límite de envíos
create table if not exists scores (
  id integer primary key autoincrement,
  player_name text not null
    check (length(trim(player_name)) between 1 and 16),
  game text not null
    check (game in ('cruce', 'lluvia')),
  score integer not null default 0
    check (score between 0 and 1000000),
  difficulty text not null default 'normal'
    check (difficulty in ('easy', 'normal', 'hard')),
  created_at text not null
);

create index if not exists scores_rank_idx
  on scores (game, score desc, created_at asc, id asc);

create table if not exists rate_limits (
  ip text primary key,
  last_at integer not null
);
