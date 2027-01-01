-- P6 da versão 4: fechar as leituras abertas a qualquer conta logada.
--
-- 38 policies de SELECT tinham USING (true) para `authenticated`. Uma conta comum lia
-- editais em rascunho, provas, salas e vínculos de coordenador. Com o cadastro aberto do
-- sistema de inscrições (mesmo banco, mesma chave pública), seriam milhares de
-- desconhecidos chamando a API direto.
--
-- Plano: my_rules/analises/inscricoes-online/p06-fechar-leituras-abertas.md
-- Prova: docs/bateria-leituras-fechadas.sql

-- 1. Quem é gestão -----------------------------------------------------------------
-- Sem parâmetro de propósito: responde só sobre quem chama. Construída sobre `has_role`,
-- que é onde mora a hierarquia do superadmin. `financeiro` e `colaborador` ficam fora:
-- nenhuma tela deles lê estas tabelas (`bancos`, abaixo, é a exceção).
CREATE FUNCTION public.tem_gestao()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.has_role(auth.uid(), 'admin'::app_role)
      OR public.has_role(auth.uid(), 'coordenador'::app_role)
$$;

COMMENT ON FUNCTION public.tem_gestao() IS
  'Verdadeira quando quem chama é superadmin, admin ou coordenador. Usada nas policies de leitura.';

REVOKE ALL ON FUNCTION public.tem_gestao() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tem_gestao() TO authenticated, service_role;

-- 2. As 38 policies ----------------------------------------------------------------
-- O nome muda junto: "Authenticated users can view" passaria a mentir.
-- `(SELECT ...)` faz o banco avaliar a função uma vez por consulta, não por linha.
DO $$
DECLARE
  v_tabelas text[] := ARRAY[
    'cargo_apelidos', 'cargo_atribuicoes', 'cargos', 'conselhos_classe',
    'conteudo_programatico', 'coordenadores_prova', 'criterios_desempate',
    'cronograma_etapas', 'documentos_investidura', 'editais', 'edital_areas_prova',
    'edital_canais_atendimento', 'edital_capitulos', 'edital_cargo_atribuicoes',
    'edital_cargo_unidades', 'edital_cargos', 'edital_itens', 'edital_prova_areas',
    'edital_prova_cargos', 'edital_provas', 'edital_regra_prova_objetiva',
    'funcoes_colaboradores', 'inscricao_config', 'prova_unidade_edit_locks',
    'prova_unidades', 'provas', 'regras_cotas_raciais', 'regras_isencao',
    'regras_lactantes', 'regras_pcd', 'regras_vista_prova', 'sala_prova',
    'territorialidade_abrangencia', 'titulos_config', 'titulos_itens',
    'unidades_lotacao', 'unidades_prova'
  ];
  v_tabela text;
  v_policy text;
BEGIN
  FOREACH v_tabela IN ARRAY v_tabelas LOOP
    -- STRICT: se a policy esperada não existir, ou houver duas, a migration inteira cai.
    SELECT policyname INTO STRICT v_policy
      FROM pg_policies
     WHERE schemaname = 'public' AND tablename = v_tabela
       AND cmd = 'SELECT' AND qual = 'true';

    EXECUTE format('DROP POLICY %I ON public.%I', v_policy, v_tabela);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((SELECT public.tem_gestao()))',
      'Gestao le ' || v_tabela, v_tabela);
  END LOOP;
END $$;

-- `bancos` também é lida pelo colaborador, na lista de bancos de /perfil-colaborador.
DROP POLICY "Bancos são visíveis publicamente" ON public.bancos;
CREATE POLICY "Gestao e colaborador leem bancos" ON public.bancos
  FOR SELECT TO authenticated
  USING (
    (SELECT public.tem_gestao())
    OR (SELECT public.has_role(auth.uid(), 'colaborador'::app_role))
  );

-- 3. Funções que respondiam sobre OUTRA pessoa --------------------------------------
-- As duas em uso são chamadas pelas policies e pelo front sempre com o id de quem chama.
-- Passam a recusar outro id, salvo para admin. `auth.uid()` nulo é o próprio banco ou a
-- service_role: `anon` não tem EXECUTE nelas.
CREATE OR REPLACE FUNCTION public.is_coordenador_prova(p_user_id uuid, p_prova_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.coordenadores_prova
    WHERE user_id = p_user_id
      AND prova_id = p_prova_id
  )
  AND (auth.uid() IS NULL
       OR p_user_id = auth.uid()
       OR public.has_role(auth.uid(), 'admin'::app_role))
$$;

CREATE OR REPLACE FUNCTION public.get_coordenador_prova_unidade_ids(p_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT DISTINCT colp.prova_unidade_id
  FROM public.coordenadores_prova cp
  JOIN public.colaboradores_prova colp ON cp.colaborador_prova_id = colp.id
  WHERE cp.user_id = p_user_id
    AND (auth.uid() IS NULL
         OR p_user_id = auth.uid()
         OR public.has_role(auth.uid(), 'admin'::app_role))
$$;

-- Sem uso no front, nas Edge Functions nem nas policies: ninguém de fora as chama mais.
-- As duas `recusa_*` seguem valendo nos gatilhos, que rodam com o dono da função.
REVOKE EXECUTE ON FUNCTION public.get_coordenador_colaboradores(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_coordenador_prova_ids(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.hash_password(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recusa_alocacao_se_finalizada(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recusa_sala_se_finalizada(uuid, uuid) FROM PUBLIC, anon, authenticated;
