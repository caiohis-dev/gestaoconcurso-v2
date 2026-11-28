-- CEP do colaborador: `bigint` → `text`, e CEP NOVO ou ALTERADO tem de ter 8 dígitos
-- (decisão do usuário, 2026-11-28).
--
-- POR QUE TEXT. Um CEP que começa com zero (01310-100, São Paulo) virava 1310100 no
-- `bigint`, calado. Medido em 28/11 no banco local (cópia de produção): NENHUM dos 788 CEPs
-- preenchidos perdeu zero — todos começam com 2. Então é prevenção, não conserto.
--
-- POR QUE TRIGGER, E NÃO CHECK. Os 25 CEPs fora de 8 dígitos que existem hoje (23 com 7,
-- 1 com 6, 1 com 9 — todos começando com 27, Sul Fluminense) são DIGITAÇÃO, e a decisão do
-- usuário é que o próprio colaborador os corrija mais à frente. Uma CHECK:
--   1. quebraria o `db reset` e o bootstrap de produção: o dump carrega DEPOIS das
--      migrations e CHECK vale mesmo com `session_replication_role = replica`;
--   2. com NOT VALID, ainda recusaria QUALQUER update nessas 25 linhas — inclusive o
--      carimbo de último acesso que o trigger de login grava (ver o vínculo no login).
-- O trigger só confere o CEP quando ele é inserido ou MUDA; linha antiga com CEP torto
-- segue editável em todos os outros campos. ⚠️ O dump não dispara triggers (replica),
-- então os 25 entram como estão — é o comportamento desejado.
--
-- A conversão é `::text` puro, sem LPAD: completar com zero transformaria `2727356`
-- (Volta Redonda, faltando um dígito) em `02727356`, um CEP de São Paulo.

ALTER TABLE public.colaboradores
  ALTER COLUMN colab_cep TYPE text USING colab_cep::text;

CREATE OR REPLACE FUNCTION public.check_colab_cep_oito_digitos()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.colab_cep IS NULL THEN
    RETURN NEW;
  END IF;
  -- O CEP antigo, mesmo torto, não trava a edição dos outros campos.
  IF TG_OP = 'UPDATE' AND NEW.colab_cep IS NOT DISTINCT FROM OLD.colab_cep THEN
    RETURN NEW;
  END IF;
  IF NEW.colab_cep !~ '^[0-9]{8}$' THEN
    RAISE EXCEPTION 'CEP inválido: informe os 8 dígitos, só números (ex.: 27255000).'
      USING ERRCODE = 'CE001';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.check_colab_cep_oito_digitos() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_colab_cep_oito_digitos() FROM anon;

DROP TRIGGER IF EXISTS check_colab_cep_oito_digitos ON public.colaboradores;

CREATE TRIGGER check_colab_cep_oito_digitos
  BEFORE INSERT OR UPDATE OF colab_cep ON public.colaboradores
  FOR EACH ROW EXECUTE FUNCTION public.check_colab_cep_oito_digitos();

COMMENT ON FUNCTION public.check_colab_cep_oito_digitos() IS
  'CE001 — CEP novo ou alterado tem de ter 8 digitos. Trigger, nao CHECK: os 25 CEPs tortos de 2026-11-28 ficam ate o colaborador corrigir. Ver migration 20261128233944.';

-- As duas RPCs do colaborador mudam de tipo no CEP. `get_meu_colaborador` muda o tipo de
-- RETORNO (CREATE OR REPLACE não deixa) e `update_meu_colaborador` muda a assinatura —
-- com CREATE OR REPLACE nasceria uma sobrecarga, e a de `bigint` ficaria viva.
-- O corpo das duas é o mesmo de antes, fora o CEP.

DROP FUNCTION public.get_meu_colaborador();

CREATE FUNCTION public.get_meu_colaborador()
 RETURNS TABLE(id uuid, colab_matricula text, colab_nome_completo text, colab_cpf text, colab_nacionalidade text, colab_pis text, colab_rua text, colab_numero_casa integer, colab_complemento_endereco text, colab_bairro text, colab_cidade text, colab_cep text, colab_telefone bigint, colab_grau_instrucao smallint, colab_estado_civil smallint, colab_raca smallint, colab_deficiente boolean, colab_data_nascimento date, colab_email text, colab_chave_pix text, codigo_banco text, agencia text, agencia_dv text, conta text, conta_dv text, tipo_conta text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    COALESCE(c.colab_matricula, '')::TEXT,
    COALESCE(c.colab_nome_completo, '')::TEXT,
    c.colab_cpf::TEXT,
    COALESCE(c.colab_nacionalidade, '')::TEXT,
    COALESCE(c.colab_pis, '')::TEXT,
    COALESCE(c.colab_rua, '')::TEXT,
    COALESCE(c.colab_numero_casa, 0)::INTEGER,
    COALESCE(c.colab_complemento_endereco, '')::TEXT,
    COALESCE(c.colab_bairro, '')::TEXT,
    COALESCE(c.colab_cidade, '')::TEXT,
    COALESCE(c.colab_cep, '')::TEXT,
    COALESCE(c.colab_telefone, 0)::BIGINT,
    COALESCE(c.colab_grau_instrucao, 0)::SMALLINT,
    COALESCE(c.colab_estado_civil, 0)::SMALLINT,
    COALESCE(c.colab_raca, 0)::SMALLINT,
    c.colab_deficiente,
    c.colab_data_nascimento,
    COALESCE(c.colab_email, '')::TEXT,
    COALESCE(c.colab_chave_pix, '')::TEXT,
    COALESCE(c.codigo_banco, '')::TEXT,
    COALESCE(c.agencia, '')::TEXT,
    COALESCE(c.agencia_dv, '')::TEXT,
    COALESCE(c.conta, '')::TEXT,
    COALESCE(c.conta_dv, '')::TEXT,
    COALESCE(c.tipo_conta, '')::TEXT
  FROM colaboradores c
  WHERE c.user_id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.get_meu_colaborador() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_meu_colaborador() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_meu_colaborador() TO authenticated, service_role;

DROP FUNCTION public.update_meu_colaborador(
  text, text, text, date, text, text, text, integer, text, text, text, bigint, bigint,
  smallint, smallint, smallint, boolean, text, text);

CREATE FUNCTION public.update_meu_colaborador(p_nome_completo text, p_cpf text, p_nacionalidade text, p_data_nascimento date, p_matricula text, p_pis text, p_rua text, p_numero_casa integer, p_complemento text, p_bairro text, p_cidade text, p_cep text, p_telefone bigint, p_grau_instrucao smallint, p_estado_civil smallint, p_raca smallint, p_deficiente boolean, p_email text, p_chave_pix text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_cpf_clean text;
  v_cpf_atual text;
  v_nome text;
  v_id uuid := public.meu_colaborador_id();
  v_soma int;
  v_dv int;
  v_indice text;
BEGIN
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Sua conta não está vinculada a um cadastro de colaborador.'
      USING ERRCODE = 'P0001';
  END IF;

  v_nome := NULLIF(TRIM(p_nome_completo), '');
  IF v_nome IS NULL THEN
    RAISE EXCEPTION 'Nome completo é obrigatório.' USING ERRCODE = 'P0001';
  END IF;

  -- Tamanho ANTES de qualquer preenchimento: sem LPAD, que completava o curto e truncava o
  -- longo. A máscara (pontos, traço) sai; o que sobra tem de ser exatamente 11 dígitos.
  v_cpf_clean := regexp_replace(COALESCE(p_cpf, ''), '\D', '', 'g');
  IF v_cpf_clean !~ '^[0-9]{11}$' OR v_cpf_clean ~ '^(\d)\1{10}$' THEN
    RAISE EXCEPTION 'CPF inválido: informe os 11 dígitos.' USING ERRCODE = 'P0001';
  END IF;

  SELECT colab_cpf INTO v_cpf_atual FROM colaboradores WHERE id = v_id;

  IF v_cpf_clean IS DISTINCT FROM v_cpf_atual THEN
    -- 1º dígito: pesos 10..2 sobre os 9 primeiros.
    v_soma := 0;
    FOR i IN 1..9 LOOP
      v_soma := v_soma + substr(v_cpf_clean, i, 1)::int * (11 - i);
    END LOOP;
    v_dv := (v_soma * 10) % 11;
    IF v_dv = 10 THEN v_dv := 0; END IF;
    IF v_dv <> substr(v_cpf_clean, 10, 1)::int THEN
      RAISE EXCEPTION 'CPF inválido: os dígitos verificadores não conferem.' USING ERRCODE = 'P0001';
    END IF;

    -- 2º dígito: pesos 11..2 sobre os 10 primeiros.
    v_soma := 0;
    FOR i IN 1..10 LOOP
      v_soma := v_soma + substr(v_cpf_clean, i, 1)::int * (12 - i);
    END LOOP;
    v_dv := (v_soma * 10) % 11;
    IF v_dv = 10 THEN v_dv := 0; END IF;
    IF v_dv <> substr(v_cpf_clean, 11, 1)::int THEN
      RAISE EXCEPTION 'CPF inválido: os dígitos verificadores não conferem.' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF p_data_nascimento IS NULL THEN
    RAISE EXCEPTION 'Data de nascimento é obrigatória.' USING ERRCODE = 'P0001';
  END IF;

  UPDATE colaboradores
  SET
    colab_nome_completo = v_nome,
    colab_cpf = v_cpf_clean,
    colab_nacionalidade = NULLIF(p_nacionalidade, ''),
    colab_data_nascimento = p_data_nascimento,
    colab_matricula = NULLIF(p_matricula, ''),
    colab_pis = NULLIF(p_pis, ''),
    colab_rua = NULLIF(p_rua, ''),
    colab_numero_casa = NULLIF(p_numero_casa, 0),
    colab_complemento_endereco = NULLIF(p_complemento, ''),
    colab_bairro = NULLIF(p_bairro, ''),
    colab_cidade = NULLIF(p_cidade, ''),
    -- Desde 2026-11-28 o CEP é texto: a máscara sai aqui (como no CPF) e o vazio vira NULL.
    -- Quem confere os 8 dígitos é o trigger `check_colab_cep_oito_digitos` (CE001).
    colab_cep = NULLIF(regexp_replace(COALESCE(p_cep, ''), '\D', '', 'g'), ''),
    colab_telefone = NULLIF(p_telefone, 0),
    colab_grau_instrucao = NULLIF(p_grau_instrucao, 0),
    colab_estado_civil = NULLIF(p_estado_civil, 0),
    colab_raca = NULLIF(p_raca, 0),
    colab_deficiente = p_deficiente,
    colab_email = NULLIF(p_email, ''),
    colab_chave_pix = NULLIF(p_chave_pix, ''),
    updated_at = NOW()
  WHERE id = v_id;

  RETURN FOUND;

EXCEPTION
  -- O nome do índice escolhe a frase. Para o e-mail e o PIX o índice é funcional
  -- (lower(trim(...))), e CONSTRAINT_NAME traz o nome do índice do mesmo jeito.
  -- ⚠️ Os P0001 lançados acima NÃO caem aqui: o handler só pega unique_violation.
  WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_indice = CONSTRAINT_NAME;
    RAISE EXCEPTION '%', CASE v_indice
      WHEN 'colaboradores_colab_cpf_key'       THEN 'Este CPF já está cadastrado para outro colaborador.'
      WHEN 'colaboradores_colab_pis_key'       THEN 'Este PIS já está cadastrado para outro colaborador.'
      WHEN 'colaboradores_colab_email_key'     THEN 'Este e-mail já está em uso por outro colaborador.'
      WHEN 'colaboradores_colab_chave_pix_key' THEN 'Esta chave PIX já está em uso por outro colaborador.'
      ELSE 'Um dos dados informados já está cadastrado para outro colaborador.'
    END USING ERRCODE = 'P0001';
END;
$$;

REVOKE ALL ON FUNCTION public.update_meu_colaborador(
  text, text, text, date, text, text, text, integer, text, text, text, text, bigint,
  smallint, smallint, smallint, boolean, text, text)      FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_meu_colaborador(
  text, text, text, date, text, text, text, integer, text, text, text, text, bigint,
  smallint, smallint, smallint, boolean, text, text)      TO authenticated, service_role;
