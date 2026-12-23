/**
 * O dado dos quadros — e a guarda contra "vazio enquanto carrega".
 *
 * 🔴 Até 2026-11-16 `useLinhasPorFonte` devolvia `{ cargos: 0, … }` enquanto carregava, e o
 * linter acusava `quadro-sem-dado` em todos os quadros no primeiro frame. Com o portão da
 * exportação consultando o linter, um zero que quer dizer "carregando" decidiria se o
 * edital sai. O que se guarda aqui: NENHUM render devolve contagem que não seja a final.
 *
 * ⚠️ O caso mais traiçoeiro é a consulta DEPENDENTE: os títulos só são buscados depois que
 * os cargos do edital chegam. Se houver um render entre as duas, ele diria "1 cargo,
 * 0 títulos" — plausível e falso. Por isso a asserção é sobre TODOS os renders, não só
 * sobre o primeiro e o último. 🔵 Até 2026-12-18 o exemplo era a matriz por cargo
 * (`provas_disciplinas`, com `provaQ.isLoading`), que saiu; as provas novas são lidas por
 * edital e não dependem dos cargos.
 *
 * ⚠️ Falsificado em 2026-11-16, e o resultado tem uma nuance: tirar SÓ a carga da prova
 * (`provaQ.isLoading`) deixa a suíte verde — títulos e vagas por área também dependem dos
 * cargos e começam no mesmo render, então a carga delas cobre a da prova. Tirando as TRÊS,
 * o caso cai exatamente no render parcial: `{ cargos: 1, disciplinas: 0 }`. A proteção é
 * sobreposta, não ausente; mas se um dia sobrar uma só consulta dependente, cada flag passa
 * a ser a única guarda dela.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { setTableResult, resetSupabaseMock, supabaseMock, erroPostgrest } from "@/test/supabase-mock";
import { renderHookWithProviders } from "@/test/utils";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));

import { useLinhasPorFonte } from "@/hooks/useQuadrosDoEdital";

const FINAL = { cargos: 1, disciplinas: 2, cronograma: 1, titulos: 1, vagas_por_area: 0 };

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("edital_cargos", { data: [{ id: "ec1", cargo_id: "c1" }], error: null });
  setTableResult("cargos", { data: [{ id: "c1", nome: "ENFERMEIRO" }], error: null });
  setTableResult("cronograma_etapas", {
    data: [{ id: "e1", nome_evento: "Prova", tipo: "DATA_UNICA", datas: ["2026-09-20"], ordem: 0, chave: null, exibir_data: true }],
    error: null,
  });
  // A consulta DEPENDENTE dos cargos: sem ela o render parcial seria igual ao final.
  setTableResult("titulos_itens", {
    data: [{ id: "t1", edital_cargo_id: "ec1", nivel: "DOUTORADO", descricao: "D", pontos_minimo: 4, pontos_maximo: 4 }],
    error: null,
  });
  // 🔵 1.6: a linha do Quadro II é a PROVA (`edital_provas`), não mais a disciplina.
  setTableResult("edital_provas", { data: [{ id: "p1", ordem: 0 }, { id: "p2", ordem: 1 }], error: null });
});

describe("useLinhasPorFonte", () => {
  it("🔴 nenhum render devolve contagem parcial: ou `undefined`, ou a final", async () => {
    const vistos: unknown[] = [];
    const hook = renderHookWithProviders(() => {
      const r = useLinhasPorFonte("edital-1");
      vistos.push(r);
      return r;
    });

    await waitFor(() => expect(hook.result.current).toEqual(FINAL));
    // O primeiro render é de carga — e tem de dizer isso, não "zero linhas".
    expect(vistos[0]).toBeUndefined();
    for (const v of vistos) if (v !== undefined) expect(v).toEqual(FINAL);
  });

  it("controle positivo: edital sem quadro nenhum devolve ZEROS de verdade, não `undefined` para sempre", async () => {
    setTableResult("edital_cargos", { data: [], error: null });
    setTableResult("cronograma_etapas", { data: [], error: null });
    setTableResult("edital_provas", { data: [], error: null });
    const hook = renderHookWithProviders(() => useLinhasPorFonte("edital-1"));
    await waitFor(() =>
      expect(hook.result.current).toEqual({ cargos: 0, disciplinas: 0, cronograma: 0, titulos: 0, vagas_por_area: 0 }),
    );
  });
  it("🔴 etapa com 'Exibir data' desligado não conta como linha da tabela", async () => {
    setTableResult("cronograma_etapas", {
      data: [
        { id: "e1", nome_evento: "Prova", tipo: "DATA_UNICA", datas: ["2026-09-20"], ordem: 0, chave: null, exibir_data: true },
        { id: "e2", nome_evento: "Recurso", tipo: "DATA_UNICA", datas: ["2026-09-21"], ordem: 1, chave: null, exibir_data: false },
      ],
      error: null,
    });
    const hook = renderHookWithProviders(() => useLinhasPorFonte("edital-1"));
    await waitFor(() => expect(hook.result.current).toEqual(FINAL));
  });

  it("🔴 1.6: enquanto as provas não chegam, NÃO há contagem — nem zero provas, nem quebra", async () => {
    // A consulta das provas falha (o mesmo que não ter chegado): `dados` fica indefinido.
    setTableResult("edital_provas", { data: null, error: erroPostgrest("XX000", "falhou") });
    // O `try` pega o erro de quem lê `dados.provas` sem esperar: sem ele, o render quebrado
    // deixaria `current` no `undefined` do render anterior e o caso passaria verde.
    // (A exceção sai DEPOIS de todos os hooks rodarem, então a ordem dos hooks não muda.)
    const hook = renderHookWithProviders(() => {
      try {
        return { linhas: useLinhasPorFonte("edital-1") };
      } catch (e) {
        return { erro: String(e) };
      }
    });
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("edital_provas"));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("cronograma_etapas"));
    await new Promise((r) => setTimeout(r, 50));
    expect(hook.result.current).toEqual({ linhas: undefined });
  });
});
