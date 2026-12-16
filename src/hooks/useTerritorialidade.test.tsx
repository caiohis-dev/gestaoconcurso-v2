/**
 * A importação do Anexo I de uma unidade (`importarAbrangencia`).
 *
 * O que estes casos guardam: a importação é UMA chamada à RPC
 * `importar_abrangencia_da_unidade`, que apaga e reinsere numa transação. Até 2026-12-16
 * eram dois passos PostgREST (DELETE, depois INSERT), e um INSERT recusado deixava a
 * unidade sem nenhuma rua. Quem prova que a transação desfaz é a bateria SQL
 * (`docs/bateria-edital-abrangencia-importar.sql`) — este mock não tem transação. Aqui
 * se prova o lado do cliente: que ele NÃO volta a fazer os dois passos, que o número
 * mostrado é o do banco e que a recusa chega traduzida, dizendo que nada mudou.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import {
  supabaseMock,
  setTableResult,
  setRpcResult,
  resetSupabaseMock,
  erroPostgrest,
  buildersDaTabela,
} from "@/test/supabase-mock";
import { renderHookWithProviders } from "@/test/utils";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});

const { toastMock } = vi.hoisted(() => ({ toastMock: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: toastMock }),
}));

import { useTerritorialidade, mensagemErroDaImportacao } from "@/hooks/useTerritorialidade";

const EDITAL = "edital-004";
const UNIDADE = "ubsf-belmonte";
const LINHAS = [
  { bairro: "BELMONTE", logradouro: "RUA A" },
  { bairro: "BELMONTE", logradouro: "RUA B" },
  { bairro: null, logradouro: "ALAMEDAS 1 A 7" },
];

async function montar() {
  setTableResult("territorialidade_abrangencia", { data: [], error: null });
  const hook = renderHookWithProviders(() => useTerritorialidade(EDITAL, []));
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  return hook;
}

/** Algum builder da tabela chamou `metodo`? (a leitura em fatias usa `select`, nunca estes) */
function tabelaChamou(metodo: "delete" | "insert" | "upsert") {
  return buildersDaTabela("territorialidade_abrangencia").some(
    (b) => (b[metodo] as unknown as { mock: { calls: unknown[] } }).mock.calls.length > 0,
  );
}

beforeEach(() => {
  resetSupabaseMock();
  toastMock.mockClear();
});

describe("importarAbrangencia — uma RPC, numa transação", () => {
  it("⭐ chama a RPC com o edital, a unidade e as linhas CRUAS, e não apaga nem insere pela tabela", async () => {
    setRpcResult("importar_abrangencia_da_unidade", { data: 3, error: null });
    const hook = await montar();

    act(() => hook.result.current.importarAbrangencia({ unidadeId: UNIDADE, linhas: LINHAS }));
    await waitFor(() => expect(toastMock).toHaveBeenCalled());

    expect(supabaseMock.rpc).toHaveBeenCalledWith("importar_abrangencia_da_unidade", {
      p_edital_id: EDITAL,
      p_unidade_lotacao_id: UNIDADE,
      // `ordem` NÃO vai: é a posição no array, calculada no banco. Bairro nulo vai nulo.
      p_linhas: LINHAS,
    });
    // 🔴 O defeito da E4 era exatamente este par, em duas requisições.
    expect(tabelaChamou("delete")).toBe(false);
    expect(tabelaChamou("insert")).toBe(false);
  });

  it("o número no toast é o que o BANCO devolveu, não o tamanho da colagem", async () => {
    // 3 enviadas, 2 inseridas: se o hook contasse a própria lista, diria 3.
    setRpcResult("importar_abrangencia_da_unidade", { data: 2, error: null });
    const hook = await montar();

    act(() => hook.result.current.importarAbrangencia({ unidadeId: UNIDADE, linhas: LINHAS }));
    await waitFor(() => expect(toastMock).toHaveBeenCalled());

    expect(toastMock).toHaveBeenCalledWith({ title: "2 logradouro(s) importado(s)" });
  });

  it("🔴 recusa do banco: toast traduzido que diz que a lista anterior continua", async () => {
    setRpcResult("importar_abrangencia_da_unidade", {
      data: null,
      error: erroPostgrest("23514", 'new row violates check constraint "chk_abrangencia_logradouro"'),
    });
    const hook = await montar();

    act(() => hook.result.current.importarAbrangencia({ unidadeId: UNIDADE, linhas: LINHAS }));
    await waitFor(() => expect(toastMock).toHaveBeenCalled());

    const chamada = toastMock.mock.calls[0][0];
    expect(chamada.variant).toBe("destructive");
    expect(chamada.title).toBe("Erro ao importar");
    expect(chamada.description).toContain("Há logradouro em branco na lista");
    expect(chamada.description).toContain("Nada foi alterado: a lista anterior desta unidade continua.");
    expect(chamada.description).not.toContain("chk_abrangencia_logradouro");
  });
});

describe("mensagemErroDaImportacao", () => {
  it.each([
    ["42501", "Só administrador pode importar a abrangência."],
    ["23514", "Há logradouro em branco na lista — corrija a colagem e importe de novo."],
    ["23502", "Há logradouro em branco na lista — corrija a colagem e importe de novo."],
    ["23503", "A unidade ou o edital não existe mais — recarregue a página."],
  ])("traduz %s pelo CÓDIGO, não pela mensagem", (code, esperado) => {
    expect(mensagemErroDaImportacao({ code, message: "texto cru do banco" })).toBe(esperado);
  });

  it("código desconhecido passa a mensagem do banco adiante, sem engolir", () => {
    expect(mensagemErroDaImportacao({ code: "TA999", message: "TA001: a lista tem de ser um array" }))
      .toBe("TA001: a lista tem de ser um array");
  });
});
