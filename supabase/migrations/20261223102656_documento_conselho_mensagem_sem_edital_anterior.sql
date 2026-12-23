-- A recusa IN001 (documento de conselho que nenhum cargo do edital exige) deixa de citar um
-- edital anterior. Decisão do usuário em 2026-12-23: mensagem de tela não faz referência a
-- editais passados — diz o que está errado e o que fazer.
--
-- 🔵 Só o TEXTO muda. A regra é cópia fiel da `20260917093000`.

CREATE OR REPLACE FUNCTION public.check_documento_conselho_pertence_ao_edital()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.conselho_exigido IS NULL THEN
    RETURN NEW;
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.edital_cargos ec
      JOIN public.cargos c ON c.id = ec.cargo_id
     WHERE ec.edital_id = NEW.edital_id
       AND c.conselho_classe_obrigatorio = NEW.conselho_exigido
  ) THEN
    RAISE EXCEPTION
      'IN001: nenhum cargo deste edital exige registro no %. Retire o documento ou confira os cargos do edital.',
      NEW.conselho_exigido
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$function$;
