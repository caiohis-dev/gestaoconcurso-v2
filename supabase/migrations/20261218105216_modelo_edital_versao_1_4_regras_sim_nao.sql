-- ─────────────────────────────────────────────────────────────────────────────────────
-- Edital modelo, versão 1.4 — as respostas Sim/Não decidem o texto (2026-12-18)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- Até a 1.3, 15 das 16 chaves das telas do edital não mudavam nada no documento: o texto era
-- literal. Aqui os 6 capítulos que essas chaves governam são TROCADOS pelo texto do TS, com os
-- artigos marcados por depende_da_regra (coluna de 20261218104759). Onde a frase muda com a
-- resposta, há dois artigos alternativos (x / !x) e só um sai. Regra sem resposta deixa os
-- dois no documento, e o portão acusa (decisão do usuário).
--
-- ⚠️ Gerada de src/lib/edital-modelo (sqlDaTrocaDoCapitulo). edital-modelo.test.ts confere que
-- todo texto do TS e toda marca soComRegra estão numa migration modelo_edital_*.
--
-- 🔴 GUARDA POR IMPRESSÃO DIGITAL: um capítulo só é trocado se ainda for, coluna por coluna, o
-- da 1.3 (md5 medido no TS da 1.3 E no banco local, e os seis batiam). Capítulo editado pela tela
-- NÃO é trocado, e o NOTICE o nomeia. Reaplicar é no-op.
--
-- ⚠️ Só o MODELO muda. Editais que já absorveram a 1.0–1.3 são documentos próprios e não
-- recebem as marcas: neles as respostas seguem sem efeito no texto. modelo_versao diz quais são.

DO $$
DECLARE
  v_modelo    UUID;
  v_impressao TEXT;
BEGIN
  SELECT id INTO v_modelo FROM public.editais WHERE eh_modelo;
  IF v_modelo IS NULL THEN RETURN; END IF;

  -- disposicoes_gerais
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'disposicoes_gerais';
  IF v_impressao IS DISTINCT FROM 'e1cdbbb20611107c8c9c077ac6504577' THEN
    RAISE NOTICE 'Modelo 1.4: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'disposicoes_gerais';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'disposicoes_gerais';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'disposicoes_gerais', 0, 0, 'item', 'O candidato poderá impugnar os termos deste Edital perante a **{{campo:entidade_executora}}** no prazo de **5 (cinco) dias úteis**, contados da data de sua publicação.', 'prazo_de_impugnacao', NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 1, 1, 'item', 'A impugnação deverá ser fundamentada e acompanhada de cópia do documento de identidade do impugnante, protocolada pelo e-mail **{{campo:email_impugnacao}}**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 2, 1, 'item', 'Não serão aceitas impugnações intempestivas, fora do prazo do subitem {{item:prazo_de_impugnacao}}, ou que não apresentem fundamentação lógica e jurídica.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 3, 1, 'item', 'A decisão sobre a impugnação será divulgada oficialmente até a véspera do início das inscrições, no endereço eletrônico **{{campo:site_oficial}}**, não cabendo recurso administrativo contra tal decisão.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 4, 1, 'item', 'Os itens deste Edital poderão sofrer eventuais retificações, atualizações ou acréscimos enquanto não consumada a providência ou o evento que lhes disser respeito.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 5, 0, 'item', 'O **{{campo:natureza_juridica}}** terá validade de **{{campo:prazo_validade_anos}}** ano(s), a contar da data da homologação do resultado.', 'validade_do_certame', NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 6, 1, 'item', 'O prazo de validade poderá ser prorrogado por igual período, a critério do **{{campo:orgao_demandante}}**.', NULL, NULL, NULL, 'prorrogavel'),
      (v_modelo, 'disposicoes_gerais', 7, 1, 'item', 'O prazo de validade não será prorrogado.', NULL, NULL, NULL, '!prorrogavel'),
      (v_modelo, 'disposicoes_gerais', 8, 0, 'item', 'O **{{campo:natureza_juridica}}** contará com um **cadastro de reserva** de candidatos, que poderão ser convocados de acordo com as necessidades do **{{campo:orgao_demandante}}**, dentro da validade deste certame.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 9, 0, 'item', 'As vagas que surgirem durante o prazo previsto no subitem {{item:validade_do_certame}} serão preenchidas pelos candidatos aprovados, obedecendo-se rigorosamente à ordem de classificação.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 10, 0, 'item', 'A aprovação no **{{campo:natureza_juridica}}** não significa contratação imediata do candidato, que só será efetivada segundo os critérios de conveniência e oportunidade do **{{campo:orgao_demandante}}**, dentro do prazo de validade da homologação.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 11, 0, 'item', 'Serão considerados estáveis após 3 (três) anos de efetivo exercício no cargo os servidores nomeados em virtude de aprovação no **{{campo:natureza_juridica}}**, nos termos do artigo 41 da Constituição Federal.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 12, 0, 'item', 'Será excluído do **{{campo:natureza_juridica}}** o candidato que fizer declaração falsa ou inexata na Ficha de Inscrição.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 13, 0, 'item', 'É de exclusiva responsabilidade do candidato a atualização de seus dados pessoais junto ao **{{campo:orgao_demandante}}**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 14, 0, 'item', 'O candidato que necessitar alterar os dados constantes de sua ficha de inscrição, como endereço e telefone, no período de validade do **{{campo:natureza_juridica}}**, deverá entregar, no **{{campo:local_atendimento_candidato}}**, nos dias úteis e em horário de funcionamento, requerimento especificando as alterações.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 15, 0, 'item', 'Não será fornecido ao candidato qualquer documento comprobatório de classificação ou aprovação neste **{{campo:natureza_juridica}}**, valendo para esse fim a homologação divulgada no **{{campo:orgao_oficial_publicacao}}**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 16, 0, 'item', 'A inscrição no **{{campo:natureza_juridica}}** implicará a plena aceitação das condições estabelecidas no presente Edital, sobre o qual nenhum candidato poderá alegar desconhecimento.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 17, 0, 'item', 'É também de inteira responsabilidade do candidato acompanhar, no endereço eletrônico **{{campo:site_oficial}}**, a publicação de todos os atos, comunicados e termos aditivos referentes a este **{{campo:natureza_juridica}}**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'disposicoes_gerais', 18, 0, 'item', 'Os casos omissos serão resolvidos pela Comissão do certame.', NULL, NULL, NULL, NULL);
  END IF;

  -- isencao_taxa
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'isencao_taxa';
  IF v_impressao IS DISTINCT FROM 'df2a890f7978d24d66e23e19f7c11615' THEN
    RAISE NOTICE 'Modelo 1.4: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'isencao_taxa';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'isencao_taxa';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'isencao_taxa', 0, 0, 'item', 'O candidato poderá requerer a Isenção da Taxa de Inscrição, desde que atenda a um dos requisitos abaixo:', 'requisitos_de_isencao', NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 1, 2, 'item', 'estar inscrito no Cadastro Único para Programas Sociais do Governo Federal (CadÚnico) e ser membro de família de baixa renda, nos termos do art. 11 da Lei nº 8.112/90 e dos Decretos Federais nº 6.593/2008 e nº 11.016/2022;', NULL, NULL, NULL, 'isencao_cadunico'),
      (v_modelo, 'isencao_taxa', 2, 2, 'item', 'nos termos da Lei Municipal nº 5.989/2022, ser doador regular de sangue ou estar cadastrado no Registro Brasileiro de Doadores de Medula Óssea (REDOME);', NULL, NULL, NULL, 'isencao_doador'),
      (v_modelo, 'isencao_taxa', 3, 2, 'item', 'nos termos da Lei Municipal nº 6.359/2024, ter prestado serviço eleitoral.', NULL, NULL, NULL, 'isencao_eleitoral'),
      (v_modelo, 'isencao_taxa', 4, 0, 'item', 'O candidato interessado em obter a isenção deverá imprimir o Formulário do Requerimento de Isenção, disponível em **{{campo:site_oficial}}**, preenchê-lo corretamente com seus dados pessoais e anexar fotocópias do Documento de Identidade e do CPF, mais a documentação própria do requisito de que trata o subitem {{item:requisitos_de_isencao}}, conforme os subitens seguintes.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 5, 1, 'item', 'Quem optar pelo CadÚnico deverá anexar o Comprovante de Cadastro Único contendo a chave de validação eletrônica, emitido oficialmente em **https://cadunico.dataprev.gov.br**, e informar o Número de Identificação Social (NIS).', NULL, NULL, NULL, 'isencao_cadunico'),
      (v_modelo, 'isencao_taxa', 6, 1, 'item', 'O comprovante do CadÚnico deverá, obrigatoriamente, apresentar data da última atualização cadastral igual ou inferior a 24 (vinte e quatro) meses da data de publicação deste Edital.', NULL, NULL, NULL, 'isencao_cadunico'),
      (v_modelo, 'isencao_taxa', 7, 1, 'item', 'Quem optar pelo REDOME deverá anexar cópia da carteira de doador emitida oficialmente pelo REDOME, por seu sítio eletrônico ou aplicativo oficial, contendo obrigatoriamente o código de autenticidade ou QR Code verificável e emitida no ano vigente de publicação deste Edital, para comprovação da manutenção do cadastro ativo.', NULL, NULL, NULL, 'isencao_doador,isencao_redome_ano_vigente'),
      (v_modelo, 'isencao_taxa', 8, 1, 'item', 'Quem optar pelo REDOME deverá anexar cópia da carteira de doador emitida oficialmente pelo REDOME, por seu sítio eletrônico ou aplicativo oficial, contendo obrigatoriamente o código de autenticidade ou QR Code verificável, para comprovação do cadastro.', NULL, NULL, NULL, 'isencao_doador,!isencao_redome_ano_vigente'),
      (v_modelo, 'isencao_taxa', 9, 1, 'item', 'Quem optar pela doação regular de sangue deverá anexar cópia do comprovante com, no mínimo, **{{campo:minimo_doacoes_sangue}}** doações no período de 12 (doze) meses, expedido por órgão oficial ou entidade credenciada pela União, Estado ou Município.', NULL, NULL, NULL, 'isencao_doador'),
      (v_modelo, 'isencao_taxa', 10, 1, 'item', 'Quem optar pelo serviço eleitoral deverá anexar declaração expedida pela Justiça Eleitoral, com o nome completo do candidato, o número de sua inscrição eleitoral, as datas dos eventos eleitorais de que participou e a função desempenhada.', NULL, NULL, NULL, 'isencao_eleitoral'),
      (v_modelo, 'isencao_taxa', 11, 0, 'item', 'O Formulário de Isenção, com a fotocópia de todos os documentos exigidos, deverá ser entregue pelo próprio candidato ou por terceiro, em envelope tamanho ofício, lacrado, contendo na parte de fora os seguintes dados:', 'entrega_do_envelope', NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 12, 2, 'item', '**{{campo:natureza_juridica}}** para a **{{campo:orgao_demandante}}**;', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 13, 2, 'item', 'Referência: **ISENÇÃO DE TAXA**;', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 14, 2, 'item', 'nome completo;', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 15, 2, 'item', 'cargo para o qual o candidato está concorrendo.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 16, 0, 'prosa', 'O envelope deverá ser entregue na **{{campo:executora_endereco}}**, em {{campo:cronograma_entrega_isencao}}, {{redigir:o horário de atendimento para a entrega — ex.: de 9h às 16h}}.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 17, 0, 'item', 'O limite de entrega, conforme o subitem {{item:entrega_do_envelope}}, é de **{{campo:limite_envelopes}}** envelope(s) por candidato.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 18, 0, 'item', 'O candidato que desejar a isenção, após cumprir o disposto no subitem {{item:requisitos_de_isencao}} e seguintes, deverá aguardar o resultado da análise de sua documentação para efetivar sua inscrição.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 19, 0, 'item', 'Cada pedido de Isenção será analisado e julgado com vistas ao deferimento ou indeferimento, conforme a documentação apresentada.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 20, 0, 'item', 'A documentação apresentada é válida para apenas um cargo. O candidato que pretender solicitar isenção para mais de um cargo deverá realizar procedimentos independentes para cada pedido, com a entrega de envelopes distintos e documentação completa em cada um deles.', NULL, NULL, NULL, 'isencao_documentacao_um_cargo'),
      (v_modelo, 'isencao_taxa', 21, 0, 'item', 'O resultado da análise da documentação será divulgado em {{campo:cronograma_resultado_isencao}}, no endereço eletrônico **{{campo:site_oficial}}**, {{redigir:o horário a partir do qual o resultado fica disponível}}.', 'resultado_da_isencao', NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 22, 0, 'item', 'Os candidatos com isenção concedida na listagem divulgada conforme o subitem {{item:resultado_da_isencao}} terão, ao lado do seu nome, um código de isenção a ser digitado na Ficha de Inscrição Eletrônica no ato de seu preenchimento; automaticamente aparecerá **CONFIRMADA SUA INSCRIÇÃO**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 23, 0, 'item', 'A não apresentação de qualquer documento estabelecido para comprovar a condição de que tratam os subitens {{item:requisitos_de_isencao}} a {{item:entrega_do_envelope}}, ou a apresentação de documentos fora dos padrões e prazos estabelecidos, implicará o indeferimento do pedido de Isenção.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 24, 0, 'item', 'O candidato que tiver o pedido de Isenção indeferido deverá, para efetivar sua inscrição, acessar o endereço eletrônico **{{campo:site_oficial}}** e proceder conforme o capítulo {{cap:inscricao_e_pagamento}}.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 25, 0, 'item', 'Comprovada a ocorrência de fraude nas declarações e documentos apresentados pelo candidato interessado na Isenção, este será automaticamente eliminado do **{{campo:natureza_juridica}}**, em qualquer uma de suas fases, sem prejuízo das medidas cíveis e criminais eventualmente cabíveis.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 26, 0, 'item', 'Não caberá recurso da decisão pelo indeferimento da solicitação de Isenção.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 27, 0, 'item', 'Não será aceita a entrega condicional ou a complementação de documentos após a data descrita no subitem {{item:entrega_do_envelope}}.', NULL, NULL, NULL, NULL),
      (v_modelo, 'isencao_taxa', 28, 0, 'item', 'Não serão aceitos documentos postados eletronicamente, via Correios ou por e-mail.', NULL, NULL, NULL, NULL);
  END IF;

  -- vagas_pcd
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'vagas_pcd';
  IF v_impressao IS DISTINCT FROM '38df1a3a8612cf25fd64194547ac27a3' THEN
    RAISE NOTICE 'Modelo 1.4: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'vagas_pcd';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'vagas_pcd';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'vagas_pcd', 0, 0, 'item', 'Em cumprimento às **{{campo:leis_pcd}}**, fica reservado aos candidatos com deficiência o percentual de **{{campo:percentual_pcd}}** do total de vagas por cargo.', 'reserva_pcd', NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 1, 0, 'item', 'O candidato que for concorrer às vagas para candidato com deficiência deverá marcar na ficha de inscrição sua opção como concorrente a essas vagas.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 2, 0, 'item', 'O candidato com deficiência deverá tomar conhecimento da síntese das atribuições do cargo, explícitas no capítulo {{cap:atribuicoes_dos_cargos}}, antes de realizar sua Inscrição. Julgando-se em condições, poderá concorrer, sob sua inteira responsabilidade, às vagas que lhe são reservadas.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 3, 0, 'item', 'Os laudos médicos apresentados para concorrer às vagas reservadas observarão as regras de validade dos subitens seguintes.', 'laudo_medico_pcd', NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 4, 1, 'item', 'Em estrito cumprimento à legislação do Estado do Rio de Janeiro (Lei nº 9.425/2021 e Lei nº 10.186/2023) e à legislação municipal, os laudos médicos que atestem deficiências físicas, sensoriais, mentais ou intelectuais de caráter **IRREVERSÍVEL** (permanentes), bem como o Transtorno do Espectro Autista (TEA) e a Síndrome de Down, serão aceitos por prazo **INDETERMINADO**, não sendo recusados sob alegação de desatualização ou decurso de tempo.', NULL, NULL, NULL, 'pcd_laudo_indeterminado'),
      (v_modelo, 'vagas_pcd', 5, 1, 'item', 'Para as deficiências de caráter **REVERSÍVEL** (temporárias), somente serão considerados válidos os laudos médicos emitidos nos últimos **{{campo:validade_laudo_temporario_meses}}** meses anteriores ao último dia do período de inscrições.', NULL, NULL, NULL, 'pcd_laudo_indeterminado'),
      (v_modelo, 'vagas_pcd', 6, 1, 'item', 'Somente serão considerados válidos os laudos médicos emitidos nos últimos **{{campo:validade_laudo_temporario_meses}}** meses anteriores ao último dia do período de inscrições, qualquer que seja o caráter da deficiência.', NULL, NULL, NULL, '!pcd_laudo_indeterminado'),
      (v_modelo, 'vagas_pcd', 7, 1, 'item', 'Junto ao laudo médico, o candidato que deseja concorrer às vagas reservadas deverá entregar, obrigatoriamente, cópia de seu documento oficial de identidade e do CPF.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 8, 0, 'item', 'No caso de candidato que pretenda concorrer às vagas reservadas em razão de deficiência auditiva, o laudo solicitado no subitem {{item:laudo_medico_pcd}} deverá ser acompanhado do respectivo exame de audiometria.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 9, 1, 'item', 'O exame de audiometria observará as mesmas regras de validade temporal previstas nos subitens do {{item:laudo_medico_pcd}}, sendo aceito por prazo indeterminado se atestar perda auditiva bilateral de caráter estritamente irreversível e permanente.', NULL, NULL, NULL, 'pcd_laudo_indeterminado'),
      (v_modelo, 'vagas_pcd', 10, 1, 'item', 'O exame de audiometria observará as mesmas regras de validade temporal previstas nos subitens do {{item:laudo_medico_pcd}}.', NULL, NULL, NULL, '!pcd_laudo_indeterminado'),
      (v_modelo, 'vagas_pcd', 11, 0, 'item', 'No caso de candidato que pretenda concorrer às vagas reservadas em razão de deficiência visual, o laudo solicitado no subitem {{item:laudo_medico_pcd}} deverá ser acompanhado de exame de acuidade visual em ambos os olhos, patologia e campo visual.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 12, 1, 'item', 'O exame visual observará as mesmas regras de validade temporal previstas nos subitens do {{item:laudo_medico_pcd}}, sendo dispensada a atualidade caso comprove condição de cegueira ou baixa visão de caráter estritamente irreversível e permanente.', NULL, NULL, NULL, 'pcd_laudo_indeterminado'),
      (v_modelo, 'vagas_pcd', 13, 1, 'item', 'O exame visual observará as mesmas regras de validade temporal previstas nos subitens do {{item:laudo_medico_pcd}}.', NULL, NULL, NULL, '!pcd_laudo_indeterminado'),
      (v_modelo, 'vagas_pcd', 14, 0, 'item', 'De acordo com as **{{campo:leis_pcd}}**, o médico designado pelo órgão municipal de saúde examinará o laudo médico apresentado, conforme o subitem {{item:laudo_medico_pcd}} e seguintes, a fim de atestar, sob pena de responsabilidade, a aptidão do candidato.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 15, 0, 'item', 'Para retirar seu atestado, o candidato com deficiência deverá comparecer a **{{campo:local_pericia}}** em um dos seguintes dias: {{campo:cronograma_retirada_atestado_pcd}}, para avaliação médica, {{redigir:o horário de atendimento da perícia}}, portando o laudo médico estabelecido.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 16, 0, 'item', 'Para efeito de cumprimento às **{{campo:leis_pcd}}**, o candidato com deficiência deverá entregar à **{{campo:entidade_executora}}**, em envelope lacrado, os documentos e informações listados a seguir, sendo obrigatória a inclusão do comprovante de inscrição e do atestado original expedido pelo órgão municipal de saúde:', 'documentos_pcd', NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 17, 2, 'item', 'atestado médico do órgão municipal de saúde (documento original obrigatório);', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 18, 2, 'item', 'comprovante de inscrição (obrigatório);', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 19, 2, 'item', 'fotocópia do documento oficial de identificação com foto e do CPF (obrigatório);', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 20, 2, 'item', 'comprovante de ser arrimo de família, quando for o caso (para efeito de desempate);', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 21, 2, 'item', 'número de dependentes menores de 21 anos que vivem às suas expensas (para efeito de desempate);', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 22, 2, 'item', 'comprovação de que não possui qualquer fonte de renda (para efeito de desempate).', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 23, 0, 'item', 'Toda a documentação inserida no envelope lacrado, conforme o subitem {{item:documentos_pcd}}, deverá obrigatoriamente ser rubricada ou assinada pelo próprio candidato em **todas as suas folhas**, devendo a assinatura ser idêntica àquela constante no documento oficial de identificação com foto enviado.', 'rubrica_das_folhas', NULL, NULL, 'pcd_rubrica_todas_folhas'),
      (v_modelo, 'vagas_pcd', 24, 1, 'item', 'A ausência de assinatura ou rubrica do candidato em qualquer um dos documentos exigidos para a comprovação da deficiência (laudo, exames ou cópias de documentos pessoais) resultará na **invalidação imediata de toda a documentação apresentada** e no consequente indeferimento da inscrição para as vagas reservadas, não sendo admitida a regularização posterior ou a juntada de assinaturas após o encerramento do prazo de entrega.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 25, 0, 'item', 'O candidato que não apresentar a documentação referida nas últimas alíneas do subitem {{item:documentos_pcd}} não se beneficiará das prerrogativas das **{{campo:leis_pcd}}** para o caso de critérios de desempate no resultado final.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 26, 0, 'item', 'Toda a documentação que acompanha o atestado médico deverá ser entregue em envelope lacrado, diretamente pelo candidato ou por terceiro, contendo na parte de fora do envelope os seguintes dados:', 'entrega_pcd', NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 27, 2, 'item', '**{{campo:natureza_juridica}}** para a **{{campo:orgao_demandante}}**;', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 28, 2, 'item', 'Referência: **CANDIDATO COM DEFICIÊNCIA**;', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 29, 2, 'item', 'nome completo e número de inscrição do candidato;', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 30, 2, 'item', 'cargo para o qual o candidato está concorrendo.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 31, 0, 'prosa', 'O envelope deverá ser entregue na **{{campo:executora_endereco}}**, em {{campo:cronograma_entrega_atestado_pcd}}, {{redigir:o horário de atendimento para a entrega}}.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 32, 0, 'item', 'O limite de entrega, conforme o subitem {{item:entrega_pcd}}, é de **{{campo:limite_envelopes}}** envelope(s) por candidato.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 33, 0, 'item', 'O candidato que não entregar o atestado médico na data prevista não concorrerá às vagas reservadas, passando a participar do certame como candidato à Ampla Concorrência.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 34, 0, 'item', 'O candidato com deficiência que precisar de atendimento especial no dia da prova deverá observar o capítulo {{cap:condicoes_especiais_prova}}.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 35, 0, 'item', 'O candidato com deficiência que fizer sua Inscrição e não atender às exigências tratadas no subitem {{item:laudo_medico_pcd}} e seguintes participará do **{{campo:natureza_juridica}}** como candidato de Ampla Concorrência e não poderá alegar, posteriormente, sua condição para reivindicar a prerrogativa legal.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 36, 0, 'item', 'Na falta do atestado médico, o candidato perderá o direito de concorrer às vagas destinadas, neste Edital, aos candidatos com deficiência.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 37, 0, 'item', 'O atestado médico mencionado no subitem {{item:documentos_pcd}} terá validade somente para este **{{campo:natureza_juridica}}** e não será devolvido, ficando a sua guarda sob a responsabilidade da **{{campo:entidade_executora}}**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 38, 0, 'item', 'O candidato com deficiência participará deste **{{campo:natureza_juridica}}** em igualdade de condições com os demais candidatos, no que se refere ao processo de avaliação através de provas previsto neste Edital.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 39, 0, 'item', 'Os candidatos com deficiência, se classificados, além de figurarem na lista geral de classificação, terão seus nomes publicados em relação à parte.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 40, 0, 'item', 'No caso de o candidato com deficiência ter conseguido se classificar para as vagas oferecidas na Ampla Concorrência, seu nome constará apenas da listagem geral, não sendo necessária a divulgação em lista separada.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 41, 0, 'item', 'As vagas para os candidatos com deficiência que não forem providas por falta de candidato serão preenchidas pelos demais candidatos, observada a rigorosa ordem de classificação.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 42, 0, 'item', 'É de inteira responsabilidade do candidato acompanhar a publicação dos atos relativos a este certame, bem como de eventuais retificações do Edital que, se houver, serão divulgadas no endereço eletrônico **{{campo:site_oficial}}**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 43, 0, 'item', 'O candidato com deficiência que entregar seus documentos, mas não marcar na ficha de inscrição que está concorrendo às vagas reservadas, concorrerá apenas às vagas da Ampla Concorrência.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 44, 0, 'item', 'O candidato com deficiência que não entregar seus documentos, mas marcar na ficha de inscrição que está concorrendo às vagas reservadas, concorrerá apenas às vagas da Ampla Concorrência.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 45, 0, 'item', 'Não será aceita a entrega condicional ou a complementação de documentos após a data descrita no subitem {{item:entrega_pcd}}.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_pcd', 46, 0, 'item', 'Não serão aceitos documentos postados eletronicamente, via Correios ou por e-mail.', NULL, NULL, NULL, NULL);
  END IF;

  -- vagas_cotas_raciais
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'vagas_cotas_raciais';
  IF v_impressao IS DISTINCT FROM 'e1de3a2dac4a50ff05718e6c95fd116e' THEN
    RAISE NOTICE 'Modelo 1.4: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'vagas_cotas_raciais';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'vagas_cotas_raciais';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'vagas_cotas_raciais', 0, 0, 'item', 'Em cumprimento à **{{campo:lei_cotas_raciais}}**, fica reservado aos candidatos que queiram concorrer às cotas para negros o percentual de **{{campo:percentual_cotas_raciais}}** do total de vagas por cargo.', 'reserva_cotas', NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 1, 0, 'item', 'O candidato que desejar concorrer às vagas reservadas às pessoas negras deverá informar, na Ficha de Inscrição Eletrônica, sua condição de pessoa negra e retirar o formulário de autodeclaração no endereço eletrônico **{{campo:site_oficial}}**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 2, 0, 'item', 'O pleiteante às vagas reservadas aos negros deverá entregar, em envelope lacrado, os seguintes documentos:', 'documentos_cotas', NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 3, 2, 'item', 'a autodeclaração (original) de sua condição, **assinada e datada**;', NULL, NULL, NULL, 'cotas_autodeclaracao_datada'),
      (v_modelo, 'vagas_cotas_raciais', 4, 2, 'item', 'a autodeclaração (original) de sua condição;', NULL, NULL, NULL, '!cotas_autodeclaracao_datada'),
      (v_modelo, 'vagas_cotas_raciais', 5, 2, 'item', 'comprovante de inscrição, realizado após o preenchimento da Ficha de Inscrição Eletrônica neste certame.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 6, 0, 'item', 'O candidato que não colocar os documentos do subitem {{item:documentos_cotas}} dentro do envelope não concorrerá às vagas de cotistas, passando a concorrer com a Ampla Concorrência.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 7, 0, 'item', 'O candidato que só assinar e não datar sua autodeclaração participará do certame na Ampla Concorrência.', NULL, NULL, NULL, 'cotas_autodeclaracao_datada'),
      (v_modelo, 'vagas_cotas_raciais', 8, 0, 'item', 'O candidato que não anexar seu comprovante de inscrição, conforme o subitem {{item:documentos_cotas}}, participará do certame na Ampla Concorrência.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 9, 0, 'item', 'O candidato que se autodeclarar negro ou pardo, nos termos da **{{campo:lei_cotas_raciais}}**, deverá entregar os documentos supracitados, pessoalmente ou por terceiro, em envelope lacrado, contendo na parte de fora do envelope os seguintes dados:', 'entrega_cotas', NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 10, 2, 'item', '**{{campo:natureza_juridica}}** para a **{{campo:orgao_demandante}}**;', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 11, 2, 'item', 'Referência: **COTA PARA NEGROS**;', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 12, 2, 'item', 'nome completo e número de inscrição do candidato;', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 13, 2, 'item', 'cargo para o qual o candidato está concorrendo.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 14, 1, 'item', 'O envelope deverá ser entregue pessoalmente ou por terceiro na **{{campo:executora_endereco}}**, em {{campo:cronograma_entrega_autodeclaracao}}, {{redigir:o horário de atendimento para a entrega}}.', 'endereco_entrega_cotas', NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 15, 0, 'item', 'O limite de entrega, conforme os subitens {{item:entrega_cotas}} e {{item:endereco_entrega_cotas}}, é de **{{campo:limite_envelopes}}** envelope(s) por candidato.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 16, 0, 'item', 'O candidato cotista que não cumprir o estabelecido no subitem {{item:reserva_cotas}} e seguintes participará do **{{campo:natureza_juridica}}** como candidato de Ampla Concorrência, não podendo alegar, posteriormente, o direito às vagas destinadas aos cotistas.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 17, 0, 'item', 'O candidato negro que declarar sua condição no ato da inscrição, mas não entregar os documentos citados no subitem {{item:documentos_cotas}}, ou ainda que o fizer fora do prazo estabelecido, concorrerá exclusivamente às vagas de Ampla Concorrência, estando impedido de pleitear as vagas destinadas aos negros.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 18, 0, 'item', 'O candidato negro que entregar seus documentos, mas não marcar na ficha de inscrição que está concorrendo à cota para negros, concorrerá apenas às vagas da Ampla Concorrência.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 19, 0, 'item', 'O candidato negro que não entregar seus documentos, mas marcar na ficha de inscrição que está concorrendo à cota para negros, concorrerá apenas às vagas da Ampla Concorrência.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 20, 0, 'item', 'O candidato que não tiver reconhecida sua condição de negro, devido ao não cumprimento das exigências deste Edital, concorrerá exclusivamente às vagas de Ampla Concorrência, estando impedido de pleitear as vagas destinadas aos negros.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 21, 0, 'item', 'Não serão aceitas inscrições ou entrega de documentos fora do prazo estabelecido neste Edital, sob qualquer alegação.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 22, 0, 'item', 'Os candidatos cotistas, se classificados, além de figurarem na lista geral de classificação, terão seus nomes publicados em relação à parte.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 23, 0, 'item', 'No caso de o candidato cotista ter conseguido se classificar para as vagas oferecidas na Ampla Concorrência, seu nome constará apenas da listagem geral, não sendo necessária a divulgação em lista separada.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 24, 0, 'item', 'As vagas para os candidatos cotistas que não forem providas por falta de candidato serão preenchidas pelos demais candidatos, observada a rigorosa ordem de classificação.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 25, 0, 'item', 'Não será aceita a entrega condicional ou a complementação de documentos após a data descrita no subitem {{item:endereco_entrega_cotas}}.', NULL, NULL, NULL, NULL),
      (v_modelo, 'vagas_cotas_raciais', 26, 0, 'item', 'Não serão aceitos documentos postados eletronicamente, via Correios ou por e-mail.', NULL, NULL, NULL, NULL);
  END IF;

  -- condicoes_especiais_prova
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'condicoes_especiais_prova';
  IF v_impressao IS DISTINCT FROM 'e7d4c8a1d7e52c59b7d6571aa73c8203' THEN
    RAISE NOTICE 'Modelo 1.4: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'condicoes_especiais_prova';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'condicoes_especiais_prova';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'condicoes_especiais_prova', 0, 0, 'item', 'O candidato que necessitar de condições especiais — gestante, lactante ou qualquer das situações descritas nos subitens deste capítulo — deverá informar sua condição na Ficha de Inscrição Eletrônica, no campo **Necessidade de Atendimento Especial**, opção **Outra**, indicando se necessitará de atendimento diferenciado.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 1, 0, 'item', 'Somente serão apreciadas as solicitações que especifiquem a condição requerida, apontem as circunstâncias que a justifiquem e estejam acompanhadas do respectivo documento médico comprobatório que ateste a real necessidade do atendimento especializado.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 2, 0, 'item', 'O laudo médico exigido para o atendimento especial tratado neste capítulo tem finalidade **estritamente operacional** para o dia de aplicação da prova e **não se confunde** com o laudo exigido para concorrer às vagas reservadas a pessoas com deficiência, tratado no {{cap:vagas_pcd}}.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 3, 0, 'item', 'O candidato com deficiência que desejar concorrer às vagas reservadas do {{cap:vagas_pcd}} e também necessitar de adaptações para o dia da prova deverá, obrigatoriamente, apresentar **dois laudos médicos distintos**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 4, 1, 'item', '**Da diferença de critérios de avaliação:** a análise da documentação do {{cap:vagas_pcd}} obedece aos critérios das leis que regulamentam o enquadramento legal como pessoa com deficiência; a avaliação deste capítulo tem caráter **estritamente logístico e de acessibilidade**, sendo aceitos laudos de médicos particulares ou assistentes que atestem a dificuldade ou limitação do candidato, permanente ou temporária, e justifiquem a adaptação necessária para o dia da prova.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 5, 1, 'item', '**Da entrega separada da documentação:** a entrega ocorre de forma **separada e independente**, devendo o candidato acondicionar os documentos em envelopes lacrados distintos e identificados por fora, sendo:', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 6, 2, 'item', '**Envelope 1 — vagas reservadas:** a documentação exigida no subitem {{item:documentos_pcd}} e seguintes, para a análise do direito à reserva;', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 7, 2, 'item', '**Envelope 2 — atendimento especial:** a documentação exigida neste capítulo, para a montagem da estrutura de acessibilidade no dia da prova.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 8, 1, 'item', 'A entrega de apenas um dos envelopes não supre a ausência do outro. O candidato que entregar somente o envelope das vagas reservadas e omitir o do atendimento especial realizará a prova em sala comum, sem direito a adaptação.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 9, 0, 'item', 'A **{{campo:entidade_executora}}** reserva-se o direito de não atender à necessidade que não tenha sido solicitada na Ficha de Inscrição Eletrônica e comprovada por documento na data prevista.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 10, 0, 'item', 'A solicitação de condição especial deverá ser feita previamente, ficando o atendimento sujeito à análise da legalidade e da razoabilidade do pedido.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 11, 0, 'item', 'O candidato com deficiência visual que necessitar de prova ampliada ou de auxílio de ledor deverá anexar laudo médico que comprove a condição e justifique a necessidade.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 12, 0, 'item', 'Na prova ampliada a fonte é Arial, tamanho 20, em papel A3. **Não é possível ampliar o cartão-resposta**; se necessário, o candidato deverá solicitar o auxílio de ledor ou marcador.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 13, 0, 'item', 'O candidato com deficiência auditiva que necessitar de intérprete de Libras para as orientações gerais de prova deverá anexar laudo médico que comprove a condição e justifique a necessidade.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 14, 0, 'item', 'O candidato com deficiência auditiva que faça uso de prótese ou aparelho auditivo deverá anexar laudo de médico especialista que ateste a necessidade de uso contínuo, a fim de autorizar a permanência com o aparelho durante a realização da prova.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 15, 1, 'item', 'Sem essa comprovação, o candidato deverá retirar o aparelho auditivo antes do início da prova e guardá-lo em envelope de segurança, sob pena de eliminação do certame.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 16, 0, 'item', 'O candidato que necessitar de tempo adicional para a realização da prova poderá solicitar acréscimo de, no máximo, 60 (sessenta) minutos, anexando laudo especializado que comprove a condição e justifique a necessidade.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 17, 0, 'item', 'Fica assegurado à candidata lactante o direito de amamentar seu filho durante a realização da prova, desde que o lactente tenha nascido a partir de **{{campo:data_corte_lactante}}**, observado o limite de **{{campo:idade_maxima_lactente}}** meses de idade na data de realização da prova.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 18, 0, 'item', 'A candidata deverá solicitar a condição especial durante o período de inscrição, ao preencher a Ficha de Inscrição Eletrônica, no campo **Necessidade de Atendimento Especial**, opção **Outra**, indicando a condição de lactante.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 19, 0, 'item', 'O acompanhante e o lactente deverão ingressar no local de prova no mesmo horário estabelecido para os candidatos.', NULL, NULL, NULL, 'lactante_acompanhante'),
      (v_modelo, 'condicoes_especiais_prova', 20, 0, 'item', 'No dia da prova, a candidata lactante deverá levar a fotocópia da certidão de nascimento do lactente, cujo nascimento deverá ter ocorrido a partir de **{{campo:data_corte_lactante}}**.', NULL, NULL, NULL, '!lactante_acompanhante'),
      (v_modelo, 'condicoes_especiais_prova', 21, 0, 'item', 'No dia da prova, a candidata lactante deverá levar a fotocópia da certidão de nascimento do lactente, cujo nascimento deverá ter ocorrido a partir de **{{campo:data_corte_lactante}}**, e um acompanhante com maioridade legal, que ficará em sala reservada e será responsável pela guarda da criança. O acompanhante permanecerá no local designado pela coordenação e se submeterá a todas as normas deste Edital, inclusive quanto ao uso de equipamento eletrônico e de celular.', NULL, NULL, NULL, 'lactante_acompanhante'),
      (v_modelo, 'condicoes_especiais_prova', 22, 0, 'item', 'Para garantir a isonomia e a organização do certame, haverá **um único período programado** durante a prova para a amamentação, a ser definido pela coordenação do local. O tempo de amamentação não será compensado no horário de término da prova.', NULL, NULL, NULL, '!lactante_compensacao'),
      (v_modelo, 'condicoes_especiais_prova', 23, 0, 'item', 'Para garantir a isonomia e a organização do certame, haverá **um único período programado** de até **{{campo:tempo_compensacao_lactante}}** minutos durante a prova para a amamentação, a ser definido pela coordenação do local. Esse tempo será integralmente compensado, estendendo-se o horário de término da prova dessas candidatas em **{{campo:tempo_compensacao_lactante}}** minutos além do previsto para os demais.', NULL, NULL, NULL, 'lactante_compensacao'),
      (v_modelo, 'condicoes_especiais_prova', 24, 0, 'item', 'Na sala reservada para a amamentação ficarão somente a candidata lactante, a criança e um fiscal, sendo vedada a permanência de babás ou de quaisquer outras pessoas com grau de parentesco ou de amizade com a candidata.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 25, 0, 'item', 'A candidata lactante que não levar acompanhante para a guarda da criança não fará a prova.', NULL, NULL, NULL, 'lactante_acompanhante'),
      (v_modelo, 'condicoes_especiais_prova', 26, 0, 'item', 'Em nenhuma hipótese a criança poderá permanecer dentro da sala de aplicação da prova ou sozinha em outro ambiente.', NULL, NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 27, 0, 'item', 'Toda a documentação comprobatória de necessidade especial no dia da prova deverá ser entregue em envelope lacrado na **{{campo:executora_endereco}}**, em {{campo:cronograma_entrega_atestado_especial}}, {{redigir:o horário de atendimento para a entrega — ex.: de 9h às 16h}}.', 'entrega_documentacao_especial', NULL, NULL, NULL),
      (v_modelo, 'condicoes_especiais_prova', 28, 0, 'item', 'Caso a necessidade de condição especial surja após o prazo do subitem {{item:entrega_documentacao_especial}}, o candidato poderá encaminhar a solicitação, com o laudo médico que comprove a necessidade, até **72 horas antes** do horário marcado para o início da prova, no mesmo endereço indicado naquele subitem.', NULL, NULL, NULL, NULL);
  END IF;

  -- prova_de_titulos
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'prova_de_titulos';
  IF v_impressao IS DISTINCT FROM '11ad0181bb86846888008a36cb811782' THEN
    RAISE NOTICE 'Modelo 1.4: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'prova_de_titulos';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'prova_de_titulos';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'prova_de_titulos', 0, 0, 'item', 'A avaliação de títulos tem caráter **apenas classificatório**.', NULL, NULL, NULL, 'titulos_apenas_classificatorio'),
      (v_modelo, 'prova_de_titulos', 1, 0, 'item', 'A avaliação de títulos tem caráter **classificatório e eliminatório**, {{redigir:a regra de eliminação — ex.: a pontuação mínima exigida nos títulos}}.', NULL, NULL, NULL, '!titulos_apenas_classificatorio'),
      (v_modelo, 'prova_de_titulos', 2, 0, 'item', 'A pontuação por títulos só ocorrerá para os candidatos aos cargos com títulos parametrizados neste Edital que tenham atingido a pontuação mínima exigida para aprovação na prova objetiva, sem zerar em qualquer uma das áreas.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 3, 0, 'item', 'Os candidatos deverão entregar seus títulos para avaliação em {{campo:cronograma_entrega_titulos}}, na **{{campo:executora_endereco}}**, {{redigir:o horário de atendimento para a entrega — ex.: de 9h às 16h}}.', 'entrega_dos_titulos', NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 4, 0, 'quadro', 'Títulos aferíveis, pontuação por título e pontuação máxima, por cargo. Serão considerados para avaliação apenas os títulos deste quadro.', 'quadro_de_titulos', 'titulos', NULL, NULL),
      (v_modelo, 'prova_de_titulos', 5, 0, 'item', 'Para receber a pontuação relativa aos títulos de pós-graduação relacionados no quadro serão aceitos somente os certificados ou declarações acompanhados, obrigatoriamente, do histórico escolar e nos quais conste a carga horária do curso.', NULL, NULL, NULL, 'titulos_historico_escolar'),
      (v_modelo, 'prova_de_titulos', 6, 0, 'item', 'Para receber a pontuação relativa aos títulos de pós-graduação relacionados no quadro serão aceitos somente os certificados ou declarações nos quais conste a carga horária do curso.', NULL, NULL, NULL, '!titulos_historico_escolar'),
      (v_modelo, 'prova_de_titulos', 7, 0, 'item', 'Na impossibilidade de entrega do diploma ou do certificado, o candidato poderá apresentar declaração expedida por instituição de ensino que demonstre, de forma inequívoca, a conclusão do curso de pós-graduação, lato ou stricto sensu, e a obtenção do título. A declaração deverá estar acompanhada do histórico escolar do curso a que se refere, com a respectiva carga horária.', NULL, NULL, NULL, 'titulos_historico_escolar'),
      (v_modelo, 'prova_de_titulos', 8, 0, 'item', 'Na impossibilidade de entrega do diploma ou do certificado, o candidato poderá apresentar declaração expedida por instituição de ensino que demonstre, de forma inequívoca, a conclusão do curso de pós-graduação, lato ou stricto sensu, e a obtenção do título, e na qual conste a carga horária do curso.', NULL, NULL, NULL, '!titulos_historico_escolar'),
      (v_modelo, 'prova_de_titulos', 9, 0, 'item', 'Para receber a pontuação relativa aos títulos, o certificado deverá informar que o curso foi realizado de acordo com as normas do Conselho Nacional de Educação ou do Ministério da Educação.', 'normas_do_curso', NULL, NULL, 'titulos_reconhecimento_mec'),
      (v_modelo, 'prova_de_titulos', 10, 0, 'item', 'Caso o certificado não informe o exigido no subitem {{item:normas_do_curso}}, deverá ser anexada declaração da instituição atestando que o curso atende àquelas normas.', 'declaracao_da_instituicao', NULL, NULL, 'titulos_reconhecimento_mec'),
      (v_modelo, 'prova_de_titulos', 11, 0, 'item', 'Não receberá pontuação o candidato que apresentar certificado sem a comprovação do subitem {{item:normas_do_curso}} e sem a declaração referida no subitem {{item:declaracao_da_instituicao}}.', NULL, NULL, NULL, 'titulos_reconhecimento_mec'),
      (v_modelo, 'prova_de_titulos', 12, 0, 'item', 'Os diplomas expedidos por instituição estrangeira deverão ser revalidados por instituição de ensino superior no Brasil.', NULL, NULL, NULL, 'titulos_revalidacao_diploma'),
      (v_modelo, 'prova_de_titulos', 13, 0, 'item', 'Todo documento expedido em língua estrangeira somente será considerado para fins de avaliação e pontuação quando traduzido para a língua portuguesa por tradutor juramentado.', NULL, NULL, NULL, 'titulos_traducao_juramentada'),
      (v_modelo, 'prova_de_titulos', 14, 0, 'item', 'Outros comprovantes de conclusão de curso ou disciplina — tais como comprovantes de pagamento de taxa para obtenção de documentação, cópias de requerimentos e atas de apresentação e defesa de dissertação ou tese — ou documentos que não estejam em consonância com as disposições deste Edital não serão considerados para efeito de pontuação.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 15, 0, 'item', 'Não serão analisados nem pontuados os títulos, declarações e documentos ilegíveis, com digitalização truncada, com sinais de rasura, não identificados como sendo do próprio candidato, sem carimbo, sem assinatura do emitente, em papel não timbrado, não datados ou indevidamente preenchidos.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 16, 0, 'item', 'Não serão considerados outros títulos além dos mencionados no subitem {{item:quadro_de_titulos}}.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 17, 0, 'item', 'Os documentos obtidos por meio digital apenas serão pontuados se atenderem a uma das seguintes condições:', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 18, 2, 'item', 'conter assinatura digital ou eletrônica e a identificação do assinante com o devido código de autenticação;', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 19, 2, 'item', 'conter código de verificação de autenticidade e assinatura, devidamente identificada, do responsável por sua emissão;', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 20, 2, 'item', 'conter QR Code;', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 21, 2, 'item', 'conter certificado digital assinado com certificado ICP-Brasil.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 22, 0, 'item', 'Não serão aceitos títulos encaminhados via fax, por e-mail ou pelos Correios.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 23, 0, 'item', 'Todos os cursos previstos para pontuação na avaliação de títulos deverão estar concluídos até 30 (trinta) dias antes do último dia de inscrição.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 24, 0, 'item', 'Após a análise dos títulos, os pontos referentes a essa avaliação serão divulgados em {{campo:cronograma_resultado_titulos}}, no endereço eletrônico **{{campo:site_oficial}}**.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 25, 0, 'item', 'O candidato que se julgar prejudicado na aferição dos títulos terá **um dia útil**, em {{campo:cronograma_recurso_titulos}}, a contar da divulgação do resultado dessa avaliação, para requerer a revisão de sua pontuação, por requerimento de próprio punho, com a argumentação devida, sem anexar qualquer outro documento além do comprovante de inscrição.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 26, 0, 'item', 'O requerimento deverá ser entregue pelo candidato ou por terceiro na **{{campo:executora_endereco}}**, {{redigir:o horário de atendimento para a entrega — ex.: de 9h às 16h}}.', 'entrega_do_recurso_titulos', NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 27, 0, 'item', 'O limite de entrega, conforme o subitem {{item:entrega_do_recurso_titulos}}, é de **{{campo:limite_envelopes}}** envelope(s) por candidato.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 28, 0, 'item', 'Julgados procedentes os recursos apresentados, será processado o novo resultado que, somado aos pontos da prova objetiva, determinará o resultado final do certame.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 29, 0, 'item', 'Ao final dessas duas etapas, os candidatos serão classificados e listados em ordem decrescente de pontos, de acordo com as vagas a que concorrem.', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_de_titulos', 30, 0, 'item', 'Não serão pontuados os títulos utilizados para comprovação da habilitação exigida para o cargo.', NULL, NULL, NULL, NULL);
  END IF;

  UPDATE public.editais SET modelo_versao = '1.4' WHERE eh_modelo;
END $$;
