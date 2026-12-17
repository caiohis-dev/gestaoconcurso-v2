-- ─────────────────────────────────────────────────────────────────────────────────────
-- Edital modelo, versão 1.3 — o texto da prova objetiva acompanha o Quadro II novo (M13, 2026-12-17)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- O Quadro II gerado passou a trazer TOTAL DE QUESTÕES e MÍNIMO PARA APROVAÇÃO por cargo e perdeu a
-- coluna de PESO (decisões do usuário: formato longo, sem peso, mínimo arredondado para cima). Três
-- artigos do capítulo falavam do quadro antigo:
--   · "composta pelas disciplinas, pelo número de questões e pelo peso por questão indicados no
--     quadro" → prometia uma coluna que saiu. Vira "valendo 1 (um) ponto cada uma", a frase dos
--     três editais publicados (002, 003, 004).
--   · a legenda do quadro, que anunciava "peso por questão".
--   · "atingir a pontuação mínima indicada para o seu cargo" → nenhum quadro a indicava. Vira "o
--     mínimo de questões indicado para o seu cargo no quadro deste capítulo".
--
-- ⚠️ O texto vem de src/lib/edital-modelo/prova-objetiva.ts (o TS é o autor; edital-modelo.test.ts
-- confere que todo texto dele existe numa migration `modelo_edital_*`). As migrations anteriores
-- NÃO se editam — esta é a correção como migration NOVA.
--
-- 🔴 GUARDA POR CONTEÚDO, como a 1.1: cada UPDATE só troca o artigo se o texto ainda for
-- EXATAMENTE o da versão anterior. Um artigo editado pela tela NÃO é sobrescrito e sai um NOTICE.
-- Reaplicar é no-op (o texto já é o novo).
--
-- ⚠️ Só o MODELO muda. Editais que já absorveram uma versão anterior são documentos próprios e
-- continuam com o texto antigo — `modelo_versao` diz quais são. Num deles, o artigo segue
-- prometendo "peso por questão" num quadro que não o imprime mais: revisar à mão.

DO $$
DECLARE
  v_modelo UUID;
  v_n      INTEGER;
BEGIN
  SELECT id INTO v_modelo FROM public.editais WHERE eh_modelo;
  IF v_modelo IS NULL THEN RETURN; END IF;

  UPDATE public.edital_itens
     SET texto = 'A prova objetiva de cada cargo é composta pelas disciplinas e pelo número de questões indicados no quadro deste capítulo, valendo 1 (um) ponto cada uma.'
   WHERE edital_id = v_modelo AND capitulo_chave = 'prova_objetiva'
     AND texto = 'A prova objetiva de cada cargo é composta pelas disciplinas, pelo número de questões e pelo peso por questão indicados no quadro deste capítulo.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 AND NOT EXISTS (SELECT 1 FROM public.edital_itens
                              WHERE edital_id = v_modelo AND capitulo_chave = 'prova_objetiva'
                                AND texto = 'A prova objetiva de cada cargo é composta pelas disciplinas e pelo número de questões indicados no quadro deste capítulo, valendo 1 (um) ponto cada uma.') THEN
    RAISE NOTICE 'Modelo 1.3: um artigo de prova_objetiva foi editado pela tela e NAO foi sobrescrito — revise-o a mao: %', 'A prova objetiva de cada cargo é composta pelas disciplinas,';
  END IF;
  UPDATE public.edital_itens
     SET texto = 'Número de questões por disciplina, total de questões e mínimo para aprovação, por cargo. O conteúdo programático sobre o qual as questões se baseiam segue como anexo deste Edital.'
   WHERE edital_id = v_modelo AND capitulo_chave = 'prova_objetiva'
     AND texto = 'Número de questões por disciplina e peso por questão, por cargo. O conteúdo programático sobre o qual as questões se baseiam segue como anexo deste Edital.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 AND NOT EXISTS (SELECT 1 FROM public.edital_itens
                              WHERE edital_id = v_modelo AND capitulo_chave = 'prova_objetiva'
                                AND texto = 'Número de questões por disciplina, total de questões e mínimo para aprovação, por cargo. O conteúdo programático sobre o qual as questões se baseiam segue como anexo deste Edital.') THEN
    RAISE NOTICE 'Modelo 1.3: um artigo de prova_objetiva foi editado pela tela e NAO foi sobrescrito — revise-o a mao: %', 'Número de questões por disciplina e peso por questão, por ca';
  END IF;
  UPDATE public.edital_itens
     SET texto = 'Será considerado aprovado o candidato que atingir o mínimo de questões indicado para o seu cargo no quadro deste capítulo, **sem zerar em qualquer uma das áreas**.'
   WHERE edital_id = v_modelo AND capitulo_chave = 'prova_objetiva'
     AND texto = 'Será considerado aprovado o candidato que atingir a pontuação mínima indicada para o seu cargo, **sem zerar em qualquer uma das áreas**.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 AND NOT EXISTS (SELECT 1 FROM public.edital_itens
                              WHERE edital_id = v_modelo AND capitulo_chave = 'prova_objetiva'
                                AND texto = 'Será considerado aprovado o candidato que atingir o mínimo de questões indicado para o seu cargo no quadro deste capítulo, **sem zerar em qualquer uma das áreas**.') THEN
    RAISE NOTICE 'Modelo 1.3: um artigo de prova_objetiva foi editado pela tela e NAO foi sobrescrito — revise-o a mao: %', 'Será considerado aprovado o candidato que atingir a pontuaçã';
  END IF;
END $$;

UPDATE public.editais SET modelo_versao = '1.3' WHERE eh_modelo;
