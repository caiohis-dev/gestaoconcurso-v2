/**
 * O elo entre o CATÁLOGO de campos e as colunas de `editais` (2026-12-16, M5).
 *
 * O catálogo (`edital-campos.ts`) diz que `{{campo:x}}` sai de `editais.x`; quem de fato monta
 * o valor é `paresDoEdital`. Faltando o par, o campo existe, o linter não o acusa de
 * desconhecido, o Preâmbulo tem input — e o documento imprime `[?campo:x]` para sempre, com o
 * valor preenchido na tela. Nenhum teste pegava isso: medido tirando um par na M5.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { resetSupabaseMock, setTableResult, supabaseMock } from "@/test/supabase-mock";
import { renderHookWithProviders } from "@/test/utils";
import { CAMPOS_CATALOGO } from "@/lib/edital-campos";
import { CAMPOS_EDITAL, type EditalMetadados } from "@/hooks/useEdital";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});

import { paresDoEdital, useCamposDoEdital } from "@/hooks/useCamposDoEdital";

/** Os campos de TEXTO que saem de UMA coluna de `editais`, sem transformação. */
const CAMPOS_DE_COLUNA = CAMPOS_CATALOGO.filter(
  (c) => c.formato === "texto" && /^editais\.\w+$/.test(c.fonte),
);

/** Um edital com TODAS as colunas de texto preenchidas pelo próprio nome. */
function editalPreenchido(): EditalMetadados {
  const base: Record<string, unknown> = { id: "e1", nome: "Edital de teste", eh_modelo: false };
  for (const c of CAMPOS_DE_COLUNA) base[c.fonte.slice("editais.".length)] = `valor de ${c.chave}`;
  return base as unknown as EditalMetadados;
}

describe("paresDoEdital × catálogo", () => {
  it("⭐ CONTROLE: o filtro alcança os campos de coluna, inclusive os três da M5", () => {
    const chaves = CAMPOS_DE_COLUNA.map((c) => c.chave);
    expect(chaves).toEqual(
      expect.arrayContaining([
        "site_oficial",
        "executora_endereco",
        "local_atendimento_candidato",
        "email_impugnacao",
        "orgao_oficial_publicacao",
      ]),
    );
  });

  it("🔴 todo campo de coluna de `editais` sai com o valor da coluna", () => {
    const pares = new Map(paresDoEdital(editalPreenchido()));
    for (const c of CAMPOS_DE_COLUNA) {
      expect(pares.get(c.chave), `"${c.chave}" está no catálogo e não sai de paresDoEdital`).toBe(
        `valor de ${c.chave}`,
      );
    }
  });

  it("🔴 e toda coluna desses campos está no SELECT de `useEdital`", () => {
    // O irmão do caso acima: coluna fora de CAMPOS_EDITAL chega à tela como `undefined`, sem
    // erro, e o par acima fica vazio do mesmo jeito.
    const selecionadas = new Set(CAMPOS_EDITAL.split(",").map((s) => s.trim()));
    for (const c of CAMPOS_DE_COLUNA) {
      const coluna = c.fonte.slice("editais.".length);
      expect(selecionadas.has(coluna), `"${coluna}" não está no SELECT de useEdital`).toBe(true);
    }
  });
});

describe("useCamposDoEdital — os tempos da prova (modelo 1.6)", () => {
  beforeEach(() => {
    resetSupabaseMock();
    setTableResult("editais", { data: { id: "e1", nome: "Edital", eh_modelo: false }, error: null });
    setTableResult("edital_regra_prova_objetiva", {
      data: {
        duracao_minutos: 210, tempo_minimo_permanencia_minutos: 60,
        tempo_minimo_levar_caderno_minutos: 0, nota_corte_percentual: 50, permite_zerar_area: false,
      },
      error: null,
    });
  });

  it("⭐ a regra geral vira os três campos por extenso (zero também sai) e a resposta 'pode zerar'", async () => {
    const hook = renderHookWithProviders(() => useCamposDoEdital("e1"));
    await waitFor(() => expect(hook.result.current.valores).toBeDefined());
    const v = hook.result.current.valores!;
    expect(v.get("prova_duracao")).toBe("3 horas e 30 minutos");
    expect(v.get("prova_permanencia_minima")).toBe("1 hora");
    expect(v.get("prova_tempo_caderno")).toBe("0 minutos");
    expect(v.get("regra:prova_permite_zerar_area")).toBe("nao");
  });

  it("🔴 'Exibir data' desligado chega ao marcador do texto; ligado e vazio segue SEM valor", async () => {
    const base = { tipo: "DATA_UNICA", ordem: 0 };
    setTableResult("cronograma_etapas", {
      data: [
        { ...base, id: "c1", chave: "prova_objetiva", nome_evento: "Prova", datas: ["2026-09-20"], exibir_data: true },
        { ...base, id: "c2", chave: "resultado_final", nome_evento: "Final", datas: ["2026-10-20"], exibir_data: false },
        { ...base, id: "c3", chave: "recurso_titulos", nome_evento: "Recurso", datas: [], exibir_data: true },
      ],
      error: null,
    });
    const hook = renderHookWithProviders(() => useCamposDoEdital("e1"));
    await waitFor(() => expect(hook.result.current.valores).toBeDefined());
    const v = hook.result.current.valores!;
    expect(v.get("cronograma_prova_objetiva")).toBe("20/09/2026");
    expect(v.get("cronograma_resultado_final")).toBe("data a ser divulgada");
    expect(v.has("cronograma_recurso_titulos")).toBe(false);
  });

  it("🔴 enquanto a regra da prova não chega, NÃO há valores — senão 'pode zerar' piscaria sem resposta", async () => {
    // A consulta das provas fica PENDENTE para sempre. ⚠️ Erro não serve aqui: este hook segue a
    // convenção dos vizinhos (`isLoading`), que vira `false` quando a consulta FALHA — aí os
    // valores saem sem a regra e é a faixa de consulta com erro que avisa.
    // O mock entrega o resultado por `Promise.resolve`, que ADOTA uma promessa: uma que nunca
    // resolve deixa a consulta carregando, como numa rede lenta.
    setTableResult("edital_provas", new Promise(() => {}) as unknown as Parameters<typeof setTableResult>[1]);
    const hook = renderHookWithProviders(() => useCamposDoEdital("e1"));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("edital_provas"));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("editais"));
    await new Promise((r) => setTimeout(r, 50));
    expect(hook.result.current.valores).toBeUndefined();
  });
});
