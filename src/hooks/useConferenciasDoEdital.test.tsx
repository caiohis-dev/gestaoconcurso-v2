/**
 * O dado das dez conferências — e a guarda contra "vazio enquanto carrega".
 *
 * 🔴 Duas consultas DEPENDEM dos cargos do edital (títulos, distribuição; até 2026-12-18 também
 * a matriz da prova, que saiu). Um render entre a chegada dos cargos e a delas diria "1 cargo,
 * 0 títulos" — e o portão avaliaria o quadro como vazio. A asserção é sobre TODOS os renders.
 *
 * ⚠️ Falsificado em 2026-11-16, com a mesma nuance de `useQuadrosDoEdital.test.tsx`: tirar
 * as cargas das TRÊS dependentes (🔵 hoje duas: a matriz saiu em 2026-12-18) derruba o caso; tirar SÓ a de `useEditalCargos` (a guarda
 * delas) deixa verde. No mock tudo responde no mesmo tique, e enquanto os cargos não chegam
 * as outras oito consultas ainda estão carregando e cobrem o intervalo. A proteção é
 * sobreposta, não ausente — mas na rede real os cargos podem ser os últimos, e então a carga
 * de `useEditalCargos` é a única guarda. Não a tire.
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

import { useDadosDasConferencias } from "@/hooks/useConferenciasDoEdital";
import type { DadosDasConferencias } from "@/lib/edital-conferencias";

const resumo = (d: DadosDasConferencias | undefined) =>
  d && {
    cargos: d.cargosDoEdital.length,
    provas: d.provas.provas.length,
    titulos: d.titulos.itens.length,
    distribuicao: d.distribuicao.length,
  };

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("edital_cargos", { data: [{ id: "ec1", cargo_id: "c1" }], error: null });
  // 🔵 Até 2026-12-18 aqui ia `provas_disciplinas` (a matriz por cargo, dependente). As provas
  // novas são lidas por edital; a contagem delas entra no resumo como controle.
  setTableResult("edital_provas", { data: [{ id: "p1", ordem: 0 }, { id: "p2", ordem: 1 }], error: null });
  setTableResult("titulos_itens", {
    data: [{ id: "t1", edital_cargo_id: "ec1", nivel: "DOUTORADO", descricao: "D", pontos_minimo: 4, pontos_maximo: 4 }],
    error: null,
  });
  setTableResult("edital_cargo_unidades", {
    data: [{ id: "v1", edital_cargo_id: "ec1", unidade_lotacao_id: "u1", vagas_ampla_concorrencia: 1, vagas_pcd: 0, vagas_negros: 0 }],
    error: null,
  });
});

describe("useDadosDasConferencias", () => {
  it("🔴 nenhum render devolve dado parcial: ou `undefined`, ou o final", async () => {
    const FINAL = { cargos: 1, provas: 2, titulos: 1, distribuicao: 1 };
    const vistos: unknown[] = [];
    const hook = renderHookWithProviders(() => {
      const r = useDadosDasConferencias("edital-1");
      vistos.push(resumo(r));
      return r;
    });
    await waitFor(() => expect(resumo(hook.result.current)).toEqual(FINAL));
    expect(vistos[0]).toBeUndefined();
    for (const v of vistos) if (v !== undefined) expect(v).toEqual(FINAL);
  });

  it("controle positivo: edital sem cargo chega a um dado VAZIO de verdade, não `undefined` para sempre", async () => {
    setTableResult("edital_cargos", { data: [], error: null });
    const hook = renderHookWithProviders(() => useDadosDasConferencias("edital-1"));
    await waitFor(() => expect(resumo(hook.result.current)).toEqual({ cargos: 0, provas: 2, titulos: 0, distribuicao: 0 }));
  });

  it("🔴 1.6: enquanto as provas não chegam, NÃO há dado — o portão não confere a prova com `provas` vazio", async () => {
    // A consulta das provas falha (o mesmo que não ter chegado); as outras dez respondem.
    setTableResult("edital_provas", { data: null, error: erroPostgrest("XX000", "falhou") });
    const hook = renderHookWithProviders(() => useDadosDasConferencias("edital-1"));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("edital_provas"));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("titulos_itens"));
    await new Promise((r) => setTimeout(r, 50));
    expect(hook.result.current).toBeUndefined();
  });
});
