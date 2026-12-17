-- ─────────────────────────────────────────────────────────────────────────────────────
-- Edital modelo, versão 1.1 — os capítulos 15 e 16 usam os campos da M5 (2026-12-16)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- 🔴 CORRIGE UM DEFEITO DO TEXTO. A versão 1.0 mandava o convocado (cap. 15) e o pedido de
-- alteração de dados (cap. 16) "ao {{campo:orgao_demandante}}", com o endereço do demandante por
-- instrução. Os três editais publicados mandam ao Departamento de Gestão de Pessoas da SMA
-- (Rua 1º de Maio, 106 – Aterrado), e o demandante é a Educação (002) ou a Saúde (003, 004):
-- gerado, o 004 mandaria o candidato à secretaria errada. Agora os dois artigos usam
-- {{campo:local_atendimento_candidato}}, e os outros dois {{redigir:}} do cap. 16 viram
-- {{campo:email_impugnacao}} e {{campo:orgao_oficial_publicacao}}.
--
-- ⚠️ O texto vem de src/lib/edital-modelo/*.ts (o TS é o autor; edital-modelo.test.ts confere
-- que todo texto dele existe numa migration `modelo_edital_*`). As migrations de nascimento
-- (20260919175506/07) NÃO se editam — esta é a correção como migration NOVA.
--
-- 🔴 GUARDA POR CONTEÚDO, não por capítulo: cada UPDATE só troca o artigo se o texto ainda
-- for EXATAMENTE o da versão 1.0. O banco é o dono do modelo desde o nascimento, e a FEVRE
-- pode tê-lo editado pela tela; um artigo editado NÃO é sobrescrito e sai um NOTICE nomeando-o.
-- Reaplicar é no-op (o texto já é o novo).
--
-- ⚠️ Só o MODELO muda. Editais que já absorveram a versão 1.0 são documentos próprios e
-- continuam com o texto antigo — `modelo_versao` diz quais são.

DO $$
DECLARE
  v_modelo UUID;
  v_n      INTEGER;
BEGIN
  SELECT id INTO v_modelo FROM public.editais WHERE eh_modelo;
  IF v_modelo IS NULL THEN RETURN; END IF;

  -- disposicoes_gerais, artigo de ordem 1
  UPDATE public.edital_itens
     SET texto = 'A impugnação deverá ser fundamentada e acompanhada de cópia do documento de identidade do impugnante, protocolada pelo e-mail **{{campo:email_impugnacao}}**.'
   WHERE edital_id = v_modelo AND capitulo_chave = 'disposicoes_gerais'
     AND texto = 'A impugnação deverá ser fundamentada e acompanhada de cópia do documento de identidade do impugnante, protocolada por {{redigir:o e-mail institucional para protocolo de impugnação — não é o e-mail da vista da folha de respostas}}.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 AND NOT EXISTS (SELECT 1 FROM public.edital_itens
                              WHERE edital_id = v_modelo AND capitulo_chave = 'disposicoes_gerais'
                                AND texto = 'A impugnação deverá ser fundamentada e acompanhada de cópia do documento de identidade do impugnante, protocolada pelo e-mail **{{campo:email_impugnacao}}**.') THEN
    RAISE NOTICE 'Modelo 1.1: o artigo de % (ordem %) foi editado pela tela e NAO foi sobrescrito — revise-o a mao.', 'disposicoes_gerais', 1;
  END IF;
  -- disposicoes_gerais, artigo de ordem 12
  UPDATE public.edital_itens
     SET texto = 'O candidato que necessitar alterar os dados constantes de sua ficha de inscrição, como endereço e telefone, no período de validade do **{{campo:natureza_juridica}}**, deverá entregar, no **{{campo:local_atendimento_candidato}}**, nos dias úteis e em horário de funcionamento, requerimento especificando as alterações.'
   WHERE edital_id = v_modelo AND capitulo_chave = 'disposicoes_gerais'
     AND texto = 'O candidato que necessitar alterar os dados constantes de sua ficha de inscrição, como endereço e telefone, no período de validade do **{{campo:natureza_juridica}}**, deverá entregar ao **{{campo:orgao_demandante}}**, {{redigir:o endereço de atendimento do órgão demandante — não é o da entidade executora}}, nos dias úteis e em horário de funcionamento, requerimento especificando as alterações.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 AND NOT EXISTS (SELECT 1 FROM public.edital_itens
                              WHERE edital_id = v_modelo AND capitulo_chave = 'disposicoes_gerais'
                                AND texto = 'O candidato que necessitar alterar os dados constantes de sua ficha de inscrição, como endereço e telefone, no período de validade do **{{campo:natureza_juridica}}**, deverá entregar, no **{{campo:local_atendimento_candidato}}**, nos dias úteis e em horário de funcionamento, requerimento especificando as alterações.') THEN
    RAISE NOTICE 'Modelo 1.1: o artigo de % (ordem %) foi editado pela tela e NAO foi sobrescrito — revise-o a mao.', 'disposicoes_gerais', 12;
  END IF;
  -- disposicoes_gerais, artigo de ordem 13
  UPDATE public.edital_itens
     SET texto = 'Não será fornecido ao candidato qualquer documento comprobatório de classificação ou aprovação neste **{{campo:natureza_juridica}}**, valendo para esse fim a homologação divulgada no **{{campo:orgao_oficial_publicacao}}**.'
   WHERE edital_id = v_modelo AND capitulo_chave = 'disposicoes_gerais'
     AND texto = 'Não será fornecido ao candidato qualquer documento comprobatório de classificação ou aprovação neste **{{campo:natureza_juridica}}**, valendo para esse fim a homologação divulgada em {{redigir:o órgão oficial de publicação do município}}.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 AND NOT EXISTS (SELECT 1 FROM public.edital_itens
                              WHERE edital_id = v_modelo AND capitulo_chave = 'disposicoes_gerais'
                                AND texto = 'Não será fornecido ao candidato qualquer documento comprobatório de classificação ou aprovação neste **{{campo:natureza_juridica}}**, valendo para esse fim a homologação divulgada no **{{campo:orgao_oficial_publicacao}}**.') THEN
    RAISE NOTICE 'Modelo 1.1: o artigo de % (ordem %) foi editado pela tela e NAO foi sobrescrito — revise-o a mao.', 'disposicoes_gerais', 13;
  END IF;
  -- investidura_e_posse, artigo de ordem 4
  UPDATE public.edital_itens
     SET texto = 'Os convocados deverão se apresentar ao **{{campo:local_atendimento_candidato}}**, nos dias úteis e em horário de funcionamento, no prazo improrrogável de **3 (três) dias úteis** a partir da data da convocação.'
   WHERE edital_id = v_modelo AND capitulo_chave = 'investidura_e_posse'
     AND texto = 'Os convocados deverão se apresentar ao **{{campo:orgao_demandante}}**, {{redigir:o endereço de atendimento do órgão demandante — não é o da entidade executora}}, nos dias úteis e em horário de funcionamento, no prazo improrrogável de **3 (três) dias úteis** a partir da data da convocação.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 AND NOT EXISTS (SELECT 1 FROM public.edital_itens
                              WHERE edital_id = v_modelo AND capitulo_chave = 'investidura_e_posse'
                                AND texto = 'Os convocados deverão se apresentar ao **{{campo:local_atendimento_candidato}}**, nos dias úteis e em horário de funcionamento, no prazo improrrogável de **3 (três) dias úteis** a partir da data da convocação.') THEN
    RAISE NOTICE 'Modelo 1.1: o artigo de % (ordem %) foi editado pela tela e NAO foi sobrescrito — revise-o a mao.', 'investidura_e_posse', 4;
  END IF;
END $$;

UPDATE public.editais SET modelo_versao = '1.1' WHERE eh_modelo;
