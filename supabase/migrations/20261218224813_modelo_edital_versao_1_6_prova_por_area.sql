-- ─────────────────────────────────────────────────────────────────────────────────────
-- Edital modelo, versão 1.6 — o capítulo "Da Prova Objetiva" da Prova Objetiva nova (2026-12-18)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- Etapa 5 de 7 da Prova Objetiva nova (áreas, provas e arrasto; tabelas de 20261218215319).
-- O que muda no capítulo prova_objetiva:
--   - o 1º artigo e a legenda do Quadro II falam de PROVAS e ÁREAS, não de disciplinas por cargo;
--   - a aprovação ganha duas variantes por "Pode zerar uma área?" (regra Sim/Não
--     prova_permite_zerar_area, da regra geral do concurso): Não → "sem zerar em qualquer uma das
--     áreas"; Sim → sem a ressalva. Sem resposta, as duas ficam e o portão acusa (como na 1.4);
--   - os três tempos (duração, permanência, caderno) deixam de ser {{redigir:}} e viram
--     {{campo:prova_duracao}}, {{campo:prova_permanencia_minima}} e {{campo:prova_tempo_caderno}}
--     — possível porque a regra da prova passou a ser UMA POR EDITAL (decisão B).
-- O capítulo vai de 42 para 43 artigos (a variante nova entra no meio, e a ordem dos seguintes
-- muda — por isso troca, e não UPDATE).
--
-- ⚠️ Gerada de src/lib/edital-modelo (sqlDaTrocaDoCapitulo). edital-modelo.test.ts confere que
-- todo texto do TS está numa migration modelo_edital_*.
--
-- 🔴 GUARDA POR IMPRESSÃO DIGITAL: o capítulo só é trocado se ainda for, coluna por coluna, o
-- da 1.5 — md5 abaabb164708113cf2f880cd937c5ccb, medido no TS da 1.5 E no banco local (batiam).
-- Capítulo editado pela tela NÃO é trocado, e o NOTICE o nomeia. Reaplicar é no-op.
-- 🔵 Diferente da 1.5: modelo_versao só vira '1.6' DENTRO do ramo que troca. A 1.5 subia a versão
-- mesmo sem trocar o capítulo, e a versão passava a afirmar um texto que o banco não tinha.
--
-- ⚠️ Só o MODELO muda. Editais que já absorveram versões anteriores seguem com o texto antigo
-- (decisão do usuário: não tratar editais existentes). modelo_versao diz quais são.

DO $$
DECLARE
  v_modelo    UUID;
  v_impressao TEXT;
BEGIN
  SELECT id INTO v_modelo FROM public.editais WHERE eh_modelo;
  IF v_modelo IS NULL THEN RETURN; END IF;

  -- prova_objetiva
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'prova_objetiva';
  IF v_impressao IS DISTINCT FROM 'abaabb164708113cf2f880cd937c5ccb' THEN
    RAISE NOTICE 'Modelo 1.6: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'prova_objetiva';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'prova_objetiva';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, gerado_de, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'prova_objetiva', 0, 0, 'item', 'A prova objetiva de cada cargo é a indicada no quadro deste capítulo, com as áreas e o número de questões de cada uma, valendo 1 (um) ponto cada questão.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 1, 0, 'quadro', 'Provas objetivas: cargos, número de questões por área, total de questões e mínimo para aprovação. O conteúdo programático sobre o qual as questões se baseiam segue como anexo deste Edital.', NULL, 'disciplinas', NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 2, 0, 'item', 'A prova objetiva está prevista para {{campo:cronograma_prova_objetiva}}, em local e horário a serem informados no comprovante de local de prova.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 3, 0, 'item', 'Será considerado aprovado o candidato que atingir o mínimo de questões indicado para a prova do seu cargo no quadro deste capítulo, **sem zerar em qualquer uma das áreas**.', NULL, NULL, NULL, NULL, '!prova_permite_zerar_area'),
      (v_modelo, 'prova_objetiva', 4, 0, 'item', 'Será considerado aprovado o candidato que atingir o mínimo de questões indicado para a prova do seu cargo no quadro deste capítulo.', NULL, NULL, NULL, NULL, 'prova_permite_zerar_area'),
      (v_modelo, 'prova_objetiva', 5, 0, 'item', 'Nenhum candidato prestará o exame fora do local e do horário indicados, sob nenhuma hipótese.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 6, 0, 'item', 'É de responsabilidade exclusiva do candidato a identificação correta do local indicado para a realização de sua prova e o comparecimento no horário estabelecido.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 7, 0, 'item', 'Os locais de prova serão publicados no endereço eletrônico **{{campo:site_oficial}}**, para todos os candidatos, em {{campo:cronograma_comprovante_local_prova}}, {{redigir:o horário a partir do qual a publicação fica disponível}}.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 8, 0, 'item', 'A folha de respostas é o **único documento válido para a correção da prova** e deverá ser preenchida com o devido cuidado, pois não haverá substituição.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 9, 0, 'item', 'O candidato deverá chegar ao local da prova com **uma hora de antecedência** do horário previsto para o início, munido do documento original de identificação com foto, do comprovante de local de prova e de caneta esferográfica azul ou preta, de corpo transparente.', 'documentos_no_dia', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 10, 0, 'item', 'É de responsabilidade exclusiva do candidato o comparecimento no local correto indicado para a realização de sua prova, no horário estabelecido no comprovante de local de prova.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 11, 0, 'item', 'Nenhum candidato entrará no prédio onde a prova será realizada após o horário estabelecido para o fechamento dos portões, sob qualquer alegação.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 12, 0, 'item', 'Somente será admitido no local de prova o candidato munido do original de documento oficial de identidade, sendo aceitos passaporte, carteira de motorista com foto, carteira de trabalho e carteira oficial de órgão de classe.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 13, 0, 'item', 'O documento oficial deverá estar em perfeitas condições, de forma a permitir a identificação do candidato pela foto e pela assinatura.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 14, 0, 'item', 'No caso de perda ou roubo do documento de identificação, o candidato deverá apresentar certidão que ateste o registro da ocorrência em órgão policial, expedida há no máximo 30 (trinta) dias da data da prova objetiva, e ainda ser submetido à identificação especial, consistente na coleta de impressão digital.', 'perda_do_documento', NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 15, 0, 'item', '**Não serão aceitos** como documento de identidade: protocolos de solicitação de documentos, certidão de nascimento, título eleitoral, carteira de estudante, carteira de agremiação desportiva, fotocópia de documento de identidade, ainda que autenticada, e documento ilegível ou não identificável.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 16, 0, 'item', '**Documentos digitais não serão aceitos**, porque a autenticação depende de consulta a sistemas governamentais pela internet, o que pode comprometer a agilidade e a segurança do certame — seja por indisponibilidade de acesso, seja pelo tempo demandado diante do volume de candidatos —, além de haver momentos em que o candidato está impedido de utilizar o telefone celular.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 17, 0, 'item', 'O candidato que não atender a um dos subitens {{item:documentos_no_dia}} a {{item:perda_do_documento}} não fará a prova.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 18, 0, 'item', 'Será eliminado do **{{campo:natureza_juridica}}** o candidato que:', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 19, 2, 'item', 'for surpreendido em comunicação verbal, escrita ou por qualquer outro meio com outro candidato ou com pessoa estranha ao certame;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 20, 2, 'item', 'utilizar-se de qualquer modalidade de consulta, tal como legislação, livros, impressos ou anotações;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 21, 2, 'item', 'utilizar-se de sinais, marcações ou de quaisquer outras formas que quebrem o sigilo da prova ou que possibilitem sua identificação;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 22, 2, 'item', 'utilizar-se de qualquer meio de comunicação externa;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 23, 2, 'item', 'deixar de entregar a folha de respostas;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 24, 2, 'item', 'ausentar-se do local de prova sem permissão;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 25, 2, 'item', 'praticar ato de incorreção com qualquer fiscal ou auxiliar incumbido da aplicação da prova;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 26, 2, 'item', 'ausentar-se do local de prova sem o acompanhamento do fiscal, após ter assinado a lista de presença;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 27, 2, 'item', 'deixar de assinar a lista de presença ou a folha de respostas;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 28, 2, 'item', 'entrar no local de aplicação da prova portando aparelho eletrônico, boné, óculos escuros, relógio ou quaisquer outros meios que sugiram possibilidade de comunicação, bem como equipamentos que possam causar danos a terceiros;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 29, 2, 'item', 'recusar-se a desligar o telefone celular antes de colocá-lo no envelope de segurança;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 30, 2, 'item', 'recusar-se a colocar qualquer outro objeto no local determinado pelo fiscal;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 31, 2, 'item', 'sair da sala portando qualquer objeto, ainda que em caráter de emergência e acompanhado pelo fiscal;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 32, 2, 'item', 'tirar fotos ou fazer gravações no recinto de aplicação da prova;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 33, 2, 'item', 'copiar o gabarito;', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 34, 2, 'item', 'recusar-se a entregar a folha de respostas no horário em que o fiscal anunciar o término da prova.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 35, 0, 'item', 'Os três últimos candidatos de cada sala só poderão sair juntos.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 36, 0, 'item', 'O tempo máximo de duração da prova objetiva é de {{campo:prova_duracao}}.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 37, 0, 'item', 'O candidato só poderá deixar a sala depois de {{campo:prova_permanencia_minima}} do início da prova, entregando ao fiscal a folha de respostas e o caderno de questões.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 38, 0, 'item', 'O candidato só poderá levar o caderno de questões depois de {{campo:prova_tempo_caderno}} do início da prova, mediante a entrega da folha de respostas ao fiscal.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 39, 0, 'item', 'Após o término da prova, o candidato deverá retirar-se imediatamente do local de aplicação, sendo proibida a permanência no prédio.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 40, 0, 'item', 'Não haverá funcionamento de guarda-volumes, e a **{{campo:entidade_executora}}** não se responsabilizará por danos ou extravio de documentos ou objetos dos candidatos.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 41, 0, 'item', 'A **{{campo:entidade_executora}}** não se responsabiliza por pertences esquecidos, perdidos, extraviados ou danificados.', NULL, NULL, NULL, NULL, NULL),
      (v_modelo, 'prova_objetiva', 42, 0, 'item', 'Não haverá, sob qualquer pretexto, segunda chamada de prova nem justificativa de falta, sendo o candidato faltoso eliminado do **{{campo:natureza_juridica}}**.', NULL, NULL, NULL, NULL, NULL);
    -- Aprendido na 1.5: a versão só sobe SE a troca aconteceu.
    UPDATE public.editais SET modelo_versao = '1.6' WHERE eh_modelo;
  END IF;
END $$;
