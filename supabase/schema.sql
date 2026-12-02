-- Game-only objects. No existing application tables or auth settings are changed.
create schema if not exists lumia_private;
revoke all on schema lumia_private from public;
grant usage on schema lumia_private to anon, authenticated, service_role;

create table lumia_private.runs (
 id uuid primary key,
 token_hash text not null,
 display_name text not null check (char_length(display_name) between 2 and 12),
 element text not null check (element in ('fire','water','earth')),
 created_at timestamptz not null default now(),
 finished_at timestamptz,
 score integer check (score between 0 and 11300),
 report jsonb,
 check ((finished_at is null and score is null and report is null) or (finished_at is not null and score is not null and report is not null))
);
alter table lumia_private.runs enable row level security;
revoke all on lumia_private.runs from public, anon, authenticated;
create index lumia_runs_ranking on lumia_private.runs (score desc, finished_at, id) where finished_at is not null;

-- Capability-scoped entry points: callers never receive table access or raw tokens.
-- These private functions intentionally run with owner privileges, and validate
-- a 256-bit per-run token before accessing that run. The exposed wrappers are invokers.
create function lumia_private.register_run(p_run_id uuid,p_token text,p_name text,p_element text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r lumia_private.runs; h text;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' or p_run_id is null then raise exception 'RUN_TOKEN_INVALID'; end if;
 if p_name is null or p_name <> btrim(p_name) or char_length(p_name) not between 2 and 12 or p_name ~ '[[:cntrl:]<>]' or p_element is null or p_element not in ('fire','water','earth') then raise exception 'INVALID_ENROLLMENT'; end if;
 h := encode(sha256(convert_to(p_token,'UTF8')),'hex');
 insert into lumia_private.runs(id,token_hash,display_name,element) values(p_run_id,h,p_name,p_element) on conflict (id) do nothing;
 select * into r from lumia_private.runs where id=p_run_id;
 if r.token_hash <> h or r.display_name <> p_name or r.element <> p_element then raise exception 'RUN_TOKEN_INVALID'; end if;
 return jsonb_build_object('name',r.display_name,'registered',true);
end $$;

create function lumia_private.submit_score(p_run_id uuid,p_token text,p_report jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r lumia_private.runs; seconds integer; turns integer; rescues integer; herbs integer; side_done boolean; result integer;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'RUN_TOKEN_INVALID'; end if;
 select * into r from lumia_private.runs where id=p_run_id for update;
 if not found or r.token_hash <> encode(sha256(convert_to(p_token,'UTF8')),'hex') then raise exception 'RUN_TOKEN_INVALID'; end if;
 -- Row lock + one row per run makes retries and concurrent submissions idempotent.
 if r.finished_at is not null then return jsonb_build_object('name',r.display_name,'score',r.score,'alreadySubmitted',true); end if;
 if p_report is null or (p_report->>'stage') is distinct from '6' or jsonb_typeof(p_report->'defeated') is distinct from 'array' then raise exception 'STORY_NOT_COMPLETE'; end if;
 if jsonb_array_length(p_report->'defeated')<>4 or not (p_report->'defeated' @> '["moss","tide","ember","astral"]'::jsonb) then raise exception 'STORY_NOT_COMPLETE'; end if;
 if coalesce(p_report->>'turns','') !~ '^[0-9]{1,5}$' or coalesce(p_report->>'rescues','') !~ '^[0-9]{1,4}$' or coalesce(p_report->>'herbs','') !~ '^[0-3]$' or jsonb_typeof(p_report->'sideDone') is distinct from 'boolean' then raise exception 'INVALID_REPORT'; end if;
 turns:=(p_report->>'turns')::integer;rescues:=(p_report->>'rescues')::integer;herbs:=(p_report->>'herbs')::integer;side_done:=(p_report->>'sideDone')::boolean;
 if turns not between 1 and 10000 or rescues not between 0 and 1000 then raise exception 'INVALID_REPORT'; end if;
 seconds:=greatest(0,extract(epoch from now()-r.created_at)::integer);
 result:=greatest(0,8000 + herbs*100 + case when side_done then 600 else 0 end + greatest(0,1800-seconds) + greatest(0,600-turns*10) - rescues*100);
 update lumia_private.runs set score=result,finished_at=now(),report=jsonb_build_object('turns',turns,'rescues',rescues,'herbs',herbs,'sideDone',side_done,'seconds',seconds) where id=p_run_id;
 return jsonb_build_object('name',r.display_name,'score',result,'alreadySubmitted',false);
end $$;

create function lumia_private.leaderboard()
returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(jsonb_build_object('name',r.display_name,'element',r.element,'score',r.score,'finishedAt',r.finished_at) order by r.score desc,r.finished_at,r.id),'[]'::jsonb)
 from (select id,display_name,element,score,finished_at from lumia_private.runs where finished_at is not null order by score desc,finished_at,id limit 20) r;
$$;

create function public.lumia_register_run(p_run_id uuid,p_token text,p_name text,p_element text)
returns jsonb language sql security invoker set search_path = '' as $$ select lumia_private.register_run(p_run_id,p_token,p_name,p_element); $$;
create function public.lumia_submit_score(p_run_id uuid,p_token text,p_report jsonb)
returns jsonb language sql security invoker set search_path = '' as $$ select lumia_private.submit_score(p_run_id,p_token,p_report); $$;
create function public.lumia_leaderboard()
returns jsonb language sql stable security invoker set search_path = '' as $$ select lumia_private.leaderboard(); $$;

revoke all on function lumia_private.register_run(uuid,text,text,text),lumia_private.submit_score(uuid,text,jsonb),lumia_private.leaderboard(),public.lumia_register_run(uuid,text,text,text),public.lumia_submit_score(uuid,text,jsonb),public.lumia_leaderboard() from public,anon,authenticated;
grant execute on function lumia_private.register_run(uuid,text,text,text),lumia_private.submit_score(uuid,text,jsonb),lumia_private.leaderboard(),public.lumia_register_run(uuid,text,text,text),public.lumia_submit_score(uuid,text,jsonb),public.lumia_leaderboard() to anon,authenticated,service_role;
