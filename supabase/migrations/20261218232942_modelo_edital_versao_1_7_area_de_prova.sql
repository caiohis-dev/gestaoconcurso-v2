-- ─────────────────────────────────────────────────────────────────────────────────────
-- Edital modelo, versão 1.7 — "disciplina" vira "área de prova" (2026-12-18)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- Etapa 6 de 7 da Prova Objetiva nova (decisão T do usuário). Desde 20261218232939 a ementa do
-- Anexo I e o critério de desempate apontam para a ÁREA de prova; o modelo ainda dizia
-- "disciplina" em dois artigos, apontando para algo que o sistema não tem mais:
--   - anexos: "…como anexo deste Edital, por cargo e por área de prova.";
--   - desempate_e_resultado: o {{redigir:}} da ordem de desempate diz "por área de prova".
-- A contagem de artigos não muda (6 e 19).
--
-- ⚠️ Gerada de src/lib/edital-modelo (sqlDaTrocaDoCapitulo). edital-modelo.test.ts confere que
-- todo texto do TS está numa migration modelo_edital_*.
--
-- 🔴 GUARDA POR IMPRESSÃO DIGITAL, um capítulo por vez: só troca o capítulo que ainda for o da
-- 1.6 — anexos 1b5eef369682ef8a925dd97f62b78a51, desempate_e_resultado
-- 8ca3da8050cf09175ccba8cf3d33060a, medidos no TS da 1.6 E no banco local (batiam).
-- 🔵 Duas trocas: modelo_versao só vira '1.7' se as DUAS aconteceram (v_trocados = 2). Com uma
-- só, a versão afirmaria um texto que o banco tem pela metade — e o NOTICE nomeia a que ficou.
--
-- ⚠️ Só o MODELO muda. Editais que já absorveram versões anteriores seguem com o texto antigo.

DO $$
DECLARE
  v_modelo    UUID;
  v_impressao TEXT;
  v_trocados  INTEGER := 0;
BEGIN
  SELECT id INTO v_modelo FROM public.editais WHERE eh_modelo;
  IF v_modelo IS NULL THEN RETURN; END IF;

  -- anexos
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'anexos';
  IF v_impressao IS DISTINCT FROM '1b5eef369682ef8a925dd97f62b78a51' THEN
    RAISE NOTICE 'Modelo 1.7: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'anexos';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'anexos';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, gerado_de, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'anexos', 0, 0, 'prosa', 'Integram este Edital, para todos os fins, o cronograma e o conteúdo programático apresentados a seguir.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'anexos', 1, 0, 'quadro', 'Cronograma do certame:', NULL, 'cronograma', NULL, NULL, NULL),
      (v_modelo, 'anexos', 2, 0, 'prosa', 'O conteúdo programático sobre o qual se baseiam as questões da prova objetiva segue como anexo deste Edital, por cargo e por área de prova.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'anexos', 3, 0, 'prosa', 'As áreas de abrangência das unidades, quando houver restrição territorial, seguem como anexo deste Edital, nos termos do capítulo {{cap:distribuicao_geografica}}.', NULL, NULL, NULL, 'distribuicao_geografica', NULL),
      (v_modelo, 'anexos', 4, 0, 'prosa', 'Volta Redonda, {{campo:data_publicacao}}.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'anexos', 5, 0, 'prosa', '**{{campo:signatario_nome}}**
{{campo:signatario_cargo}}', NULL, NULL, NULL, NULL, NULL);
    v_trocados := v_trocados + 1;
  END IF;

  -- desempate_e_resultado
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'desempate_e_resultado';
  IF v_impressao IS DISTINCT FROM '8ca3da8050cf09175ccba8cf3d33060a' THEN
    RAISE NOTICE 'Modelo 1.7: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'desempate_e_resultado';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'desempate_e_resultado';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, gerado_de, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'desempate_e_resultado', 0, 0, 'item', 'Havendo empate na pontuação final dos candidatos, terá preferência:', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 1, 0, 'item', 'o candidato com idade igual ou superior a 60 anos até o último dia de inscrição, por aplicação do parágrafo único do artigo 27 da Lei Federal nº 10.741/2003 — Estatuto da Pessoa Idosa;', 'criterio_idoso', NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 2, 0, 'item', 'o candidato que tiver exercido a função de jurado, nos termos do artigo 440 do Código de Processo Penal.', 'criterio_jurado', NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 3, 1, 'item', 'Para a comprovação da função a que se refere o subitem {{item:criterio_jurado}} serão aceitos certidões, declarações, atestados ou outros documentos públicos, em original ou cópia autenticada em cartório, emitidos pelos Tribunais de Justiça estaduais e pelos Tribunais Regionais Federais do país, relativos à função de jurado, nos termos do artigo 440 do Código de Processo Penal, na redação da Lei nº 11.689/2008.', 'comprovacao_jurado', NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 4, 1, 'item', 'Para a verificação do critério mencionado no subitem {{item:comprovacao_jurado}}, o candidato deverá entregar o documento comprobatório em envelope lacrado, com sua identificação e número de inscrição pelo lado de fora, pessoalmente ou por terceiro, na **{{campo:executora_endereco}}**, em {{campo:cronograma_entrega_declaracao_jurado}}, {{redigir:o horário de atendimento para a entrega — ex.: de 9h às 16h}}.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 5, 0, 'item', 'Havendo empate entre candidatos amparados pela Lei Federal nº 10.741/2003, o critério de desempate será o mesmo aplicado aos demais candidatos, observando-se o estabelecido no subitem {{item:criterio_idoso}}.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 6, 0, 'item', 'Aferidos os critérios de desempate previstos nos subitens {{item:criterio_idoso}} e {{item:criterio_jurado}}, a ordem de classificação do resultado final, para os candidatos de ampla concorrência e para os optantes pelas vagas reservadas, obedecerá aos critérios listados a seguir:', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 7, 1, 'item', '{{redigir:a ordem de desempate por área de prova deste certame, uma posição por linha, como cadastrada em `criterios_desempate` — a última posição costuma ser a maior idade}}', 'ordem_de_desempate', NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 8, 0, 'item', 'Para fins de desempate, os candidatos que seguirem empatados até o último quesito do subitem {{item:ordem_de_desempate}} serão convocados por e-mail, antes da publicação do resultado final, para a apresentação legível da certidão de nascimento, a fim de verificar o horário do nascimento.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 9, 1, 'item', 'O candidato convocado que não apresentar a certidão de nascimento, que a apresentar de forma ilegível ou que não preencher o horário do nascimento na ficha de inscrição terá considerada como hora de nascimento **23 horas 59 minutos e 59 segundos**.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 10, 1, 'item', 'O candidato convocado deverá enviar a certidão de nascimento em formato PDF, de forma legível, em resposta ao e-mail de convocação, dentro do prazo estipulado na respectiva notificação.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 11, 1, 'item', 'É de exclusiva responsabilidade do candidato o acompanhamento de sua caixa de entrada e de spam, bem como a qualidade do arquivo digitalizado enviado, não se responsabilizando a Comissão por falhas técnicas de envio, arquivos corrompidos ou mensagens não entregues.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 12, 0, 'item', 'O desempate entre candidatos concorrentes às vagas reservadas a pessoas com deficiência obedecerá a critérios específicos, em conformidade com as **{{campo:leis_pcd}}**, quais sejam:', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 13, 2, 'item', 'ser arrimo de família;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 14, 2, 'item', 'ter maior número de dependentes que vivam exclusivamente sob suas expensas, até o limite de 21 (vinte e um) anos;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 15, 2, 'item', 'não ter nenhuma fonte de renda, incluindo pensões ou aposentadorias.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 16, 0, 'item', 'Esgotados os critérios estabelecidos para as pessoas com deficiência, serão adotados os mesmos critérios para os candidatos de ampla concorrência.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 17, 0, 'item', 'O resultado final será divulgado em {{campo:cronograma_resultado_final}}, no endereço eletrônico **{{campo:site_oficial}}**.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'desempate_e_resultado', 18, 0, 'item', 'Em nenhuma hipótese serão aceitos pedidos de revisão de recurso, recurso de recurso, recurso do gabarito oficial definitivo ou recurso do resultado definitivo, em qualquer das etapas, fora do prazo previsto neste Edital.', NULL, NULL, NULL, NULL, NULL);
    v_trocados := v_trocados + 1;
  END IF;

  IF v_trocados = 2 THEN
    UPDATE public.editais SET modelo_versao = '1.7' WHERE eh_modelo;
  END IF;
END $$;
