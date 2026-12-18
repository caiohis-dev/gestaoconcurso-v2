-- ═══════════════════════════════════════════════════════════════════════════════════
-- Associar os cargos do catálogo aos conselhos de classe — 2026-12-17
-- ═══════════════════════════════════════════════════════════════════════════════════
--
-- São DUAS consultas, para rodar SEPARADAS no SQL Editor do Supabase (ele mostra só o
-- resultado da última instrução):
--
--   PARTE 1 — PRÉVIA. Só lê. Mostra, para cada cargo, o que será feito e por quê.
--   PARTE 2 — APLICA. Um único UPDATE, atômico: ou grava tudo, ou nada.
--
-- Rode a 1, confira a coluna `situacao`, e só então a 2. O mapa (VALUES) é o MESMO nas
-- duas — se mudar um, mude o outro.
--
-- 🔴 O QUE ESTE SCRIPT RESPEITA, e por quê:
--
--   1. SÓ PREENCHE cargo NÃO DECLARADO (`conselho_classe_obrigatorio IS NULL`). Cargo já
--      declarado com outro valor é listado como CONFLITO e NÃO é tocado: não há trigger
--      do lado do cargo, e trocar COREN por outro deixaria órfão um documento de
--      investidura de edital que exige o COREN (o IN001 só confere o lado do documento).
--      Preencher um nulo, ao contrário, só ACRESCENTA conselho permitido — não invalida
--      nada que já exista.
--   2. A sigla tem de existir em `conselhos_classe`: a FK
--      `cargos_conselho_classe_sigla_fkey` garante, e a PARTE 1 já acusa antes
--      (`SIGLA FORA DO CADASTRO`). 'NENHUM' é a declaração "não exige conselho".
--   3. Cargo com INSCRITOS pode ser atualizado: o CG001 só tranca o NOME desde
--      2026-09-16 (migration 20260916184254).
--   4. Cargo que casa com DOIS conselhos (AMBÍGUO) ou com nenhum (SEM CORRESPONDÊNCIA)
--      fica como está — decisão de pessoa, no diálogo do cargo.
--
-- A comparação ignora maiúsculas, acentos e espaços repetidos, e é por TRECHO do nome
-- ("odontolog" pega os seis Odontólogos). ⚠️ Por isso confira a prévia: um "PROFESSOR DE
-- EDUCAÇÃO FÍSICA" casaria com CREF, e a exigência de CREF para docente é decisão sua.
--
-- Profissões SEM conselho (viram 'NENHUM'): Arteterapeuta, Psicopedagogo, Sanitarista
-- (Lei 14.725/2023 — registro no Ministério da Saúde, sem conselho) e Sociólogo.
--
-- ⚠️ Produção NÃO tem backup automático (o manual mais recente é de 2026-09-16). O UPDATE
-- devolve (RETURNING) cada linha gravada: guarde essa saída — ela é o que permite
-- desfazer (voltar as mesmas linhas para NULL).

-- ───────────────────────────────────────────────────────────────────────────────────
-- PARTE 1 — PRÉVIA (só leitura)
-- ───────────────────────────────────────────────────────────────────────────────────
WITH mapa(trecho, sigla) AS (
  VALUES
    ('advogad',               'OAB'),
    ('arquitet',              'CAU'),
    ('arteterap',             'NENHUM'),
    ('assistente social',     'CRESS'),
    ('bibliotec',             'CRB'),      -- Biblioteconomia / Bibliotecário
    ('biolog',                'CRBio'),
    ('biomedic',              'CRBM'),
    ('engenheir',             'CREA'),     -- Civil, Clínico, de Segurança do Trabalho
    ('farmaceut',             'CRF'),
    ('fisioterap',            'CREFITO'),
    ('terapeuta ocupacional', 'CREFITO'),
    ('fonoaudiolog',          'CRFa'),
    ('veterinari',            'CRMV'),
    ('nutricionist',          'CRN'),
    ('odontolog',             'CRO'),      -- os seis Odontólogos
    ('educacao fisica',       'CREF'),
    ('psicolog',              'CRP'),      -- NÃO casa "psicopedagogo"
    ('psicopedagog',          'NENHUM'),
    ('sanitarist',            'NENHUM'),
    ('sociolog',              'NENHUM')
),
cargo AS (
  SELECT c.id, c.nome, c.conselho_classe_obrigatorio AS atual,
         -- sem extensão unaccent: translate cobre os acentos do português
         regexp_replace(lower(translate(c.nome,
           'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç',
           'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc')), '\s+', ' ', 'g') AS chave
    FROM public.cargos c
),
casamento AS (
  SELECT cg.id, cg.nome, cg.atual,
         array_agg(DISTINCT m.sigla) FILTER (WHERE m.sigla IS NOT NULL) AS siglas
    FROM cargo cg
    LEFT JOIN mapa m ON cg.chave LIKE '%' || m.trecho || '%'
   GROUP BY cg.id, cg.nome, cg.atual
)
SELECT k.nome,
       k.atual                                   AS declarado_hoje,
       array_to_string(k.siglas, ', ')           AS proposto,
       (SELECT count(*) FROM public.candidatos x WHERE x.cargo_id = k.id) AS inscritos,
       CASE
         WHEN k.siglas IS NULL                           THEN 'SEM CORRESPONDÊNCIA — fica como está'
         WHEN cardinality(k.siglas) > 1                  THEN 'AMBÍGUO — fica como está'
         WHEN k.siglas[1] <> 'NENHUM'
              AND NOT EXISTS (SELECT 1 FROM public.conselhos_classe cc WHERE cc.sigla = k.siglas[1])
                                                         THEN '🔴 SIGLA FORA DO CADASTRO — a parte 2 falharia'
         WHEN k.atual = k.siglas[1]                      THEN 'JÁ DECLARADO IGUAL — nada a fazer'
         WHEN k.atual IS NOT NULL                        THEN 'CONFLITO — já declarado diferente; NÃO será tocado'
         ELSE                                                 'VAI PREENCHER'
       END AS situacao
  FROM casamento k
 ORDER BY (k.siglas IS NULL), k.nome;


-- ───────────────────────────────────────────────────────────────────────────────────
-- PARTE 2 — APLICA (um UPDATE só; rode depois de conferir a prévia)
-- ───────────────────────────────────────────────────────────────────────────────────
WITH mapa(trecho, sigla) AS (
  VALUES
    ('advogad',               'OAB'),
    ('arquitet',              'CAU'),
    ('arteterap',             'NENHUM'),
    ('assistente social',     'CRESS'),
    ('bibliotec',             'CRB'),
    ('biolog',                'CRBio'),
    ('biomedic',              'CRBM'),
    ('engenheir',             'CREA'),
    ('farmaceut',             'CRF'),
    ('fisioterap',            'CREFITO'),
    ('terapeuta ocupacional', 'CREFITO'),
    ('fonoaudiolog',          'CRFa'),
    ('veterinari',            'CRMV'),
    ('nutricionist',          'CRN'),
    ('odontolog',             'CRO'),
    ('educacao fisica',       'CREF'),
    ('psicolog',              'CRP'),
    ('psicopedagog',          'NENHUM'),
    ('sanitarist',            'NENHUM'),
    ('sociolog',              'NENHUM')
),
cargo AS (
  SELECT c.id,
         regexp_replace(lower(translate(c.nome,
           'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç',
           'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc')), '\s+', ' ', 'g') AS chave
    FROM public.cargos c
   WHERE c.conselho_classe_obrigatorio IS NULL          -- 🔴 regra 1: só o não declarado
),
alvo AS (
  SELECT cg.id, min(m.sigla) AS sigla
    FROM cargo cg
    JOIN mapa m ON cg.chave LIKE '%' || m.trecho || '%'
   GROUP BY cg.id
  HAVING count(DISTINCT m.sigla) = 1                     -- regra 4: ambíguo fica de fora
)
UPDATE public.cargos c
   SET conselho_classe_obrigatorio = a.sigla
  FROM alvo a
 WHERE c.id = a.id
   AND c.conselho_classe_obrigatorio IS NULL             -- de novo, contra corrida com a tela
RETURNING c.id, c.nome, c.conselho_classe_obrigatorio AS gravado;
