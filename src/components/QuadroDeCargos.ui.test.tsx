/**
 * O editor do Quadro I — os dois campos que só ganharam tela em 2026-12-16 (E10).
 *
 * O que se guarda: habilitação e carga horária são ESCRITAS por esta tela. Até então as colunas
 * existiam, o Quadro I gerado imprimia a habilitação, e nenhuma tela a escrevia — saía "—" em
 * todo edital real. Quem achou foi a montagem do 002 (E3), e tarde: os dados tinham entrado por
 * SQL, que não passa por aqui.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { builderQueChamou, buildersDaTabela, erroPostgrest, resetSupabaseMock, setRpcResult, setTableResult, supabaseMock } from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));

import { QuadroDeCargos } from "@/components/QuadroDeCargos";
import { divergenciaDoCadastro } from "@/lib/cargo-no-edital";

const LINHA = {
  id: "ec-1", cargo_id: "c-1", cargo_nome: "Docente I – Matemática",
  cargo_escolaridade_minima: null, cargo_conselho_classe_obrigatorio: null,
  codigo_inscricao: "MT 22", habilitacao: null,
  carga_horaria_valor: null, carga_horaria_unidade: null, regime_plantao_permitido: null,
  vencimento_base: 1807.29, taxa_inscricao: null, vagas_total: 17, vagas_ampla_concorrencia: 12,
  vagas_pcd: 2, vagas_negros: 3, cadastro_reserva: null,
};

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("cargos", { data: [{ id: "c-1", nome: "Docente I – Matemática", ativo: true }], error: null });
  setTableResult("cargo_apelidos", { data: [], error: null });
  setTableResult("edital_cargos", { data: [LINHA], error: null });
  setTableResult("regras_pcd", { data: null, error: null });
  setTableResult("regras_cotas_raciais", { data: null, error: null });
});

const gravou = () => buildersDaTabela("edital_cargos").some((b) => b.upsert.mock.calls.length > 0);
// Cada gravação é um builder novo: o último upsert pode não estar no primeiro que gravou.
const ultimaLinhaGravada = () => {
  expect(builderQueChamou("edital_cargos", "upsert")).toBeTruthy();
  const chamadas = buildersDaTabela("edital_cargos").flatMap((b) => b.upsert.mock.calls);
  return chamadas[chamadas.length - 1][0];
};

describe("QuadroDeCargos — habilitação e carga horária (E10)", () => {
  it("🔴 a habilitação digitada é GRAVADA, aparada", async () => {
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    const campo = await screen.findByLabelText("Habilitação de Docente I – Matemática");
    await userEvent.type(campo, "  Licenciatura Plena em Matemática ");
    await userEvent.tab();
    await waitFor(() => expect(gravou()).toBe(true));
    expect(ultimaLinhaGravada()).toMatchObject({
      cargo_id: "c-1", edital_id: "ed-1", habilitacao: "Licenciatura Plena em Matemática",
    });
  });

  it("🔴 a carga horária grava o NÚMERO e a UNIDADE", async () => {
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await userEvent.type(await screen.findByLabelText("Carga horária de Docente I – Matemática"), "18");
    await userEvent.tab();
    await waitFor(() => expect(gravou()).toBe(true));
    expect(ultimaLinhaGravada()).toMatchObject({ carga_horaria_valor: 18 });

    await userEvent.click(screen.getByLabelText("Unidade da carga horária de Docente I – Matemática"));
    await userEvent.click(await screen.findByRole("option", { name: "horas-aula por semana" }));
    await waitFor(() => expect(ultimaLinhaGravada()).toMatchObject({ carga_horaria_unidade: "HORAS_AULA_SEMANAIS" }));
  });

  it("🔴 cada gravação manda SÓ a coluna mexida — a linha lida antes não regrava o resto", async () => {
    // O mock devolve sempre a linha com carga NULL, como uma releitura que ainda não chegou.
    // Mandando `...linha`, escolher a unidade regravaria carga_horaria_valor = null por cima
    // do 18 recém-digitado — a perda provada no navegador em 2026-12-16.
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await userEvent.type(await screen.findByLabelText("Carga horária de Docente I – Matemática"), "18");
    await userEvent.tab();
    await waitFor(() => expect(gravou()).toBe(true));
    expect(ultimaLinhaGravada()).toEqual({ cargo_id: "c-1", carga_horaria_valor: 18, edital_id: "ed-1", created_by: "user-teste-1" });

    await userEvent.click(screen.getByLabelText("Unidade da carga horária de Docente I – Matemática"));
    await userEvent.click(await screen.findByRole("option", { name: "horas-aula por semana" }));
    await waitFor(() => expect(ultimaLinhaGravada()).toMatchObject({ carga_horaria_unidade: "HORAS_AULA_SEMANAIS" }));
    expect(ultimaLinhaGravada()).not.toHaveProperty("carga_horaria_valor");
    expect(ultimaLinhaGravada()).not.toHaveProperty("vagas_total");
  });

  it("controle: apagar a habilitação grava NULL, não string vazia", async () => {
    setTableResult("edital_cargos", { data: [{ ...LINHA, habilitacao: "Licenciatura" }], error: null });
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    const campo = await screen.findByLabelText("Habilitação de Docente I – Matemática");
    await userEvent.clear(campo);
    await userEvent.tab();
    await waitFor(() => expect(gravou()).toBe(true));
    expect(ultimaLinhaGravada()).toMatchObject({ habilitacao: null });
  });
});

/**
 * 🔴 O edital guarda a PRÓPRIA cópia do cargo (decisão do usuário, 2026-12-18): o que esta
 * tela mostra é `edital_cargos.cargo_nome`, não `cargos.nome`. Renomear o cargo no módulo
 * Cargos não pode mudar um edital; só "Puxar do cadastro", aqui dentro, atualiza a cópia.
 */
describe("QuadroDeCargos — a cópia do cargo no edital", () => {
  it("🔴 mostra o nome que o EDITAL guarda, mesmo com o catálogo renomeado", async () => {
    setTableResult("cargos", {
      data: [{ id: "c-1", nome: "Docente I – Matemática (RENOMEADO)", ativo: true, escolaridade_minima: null, conselho_classe_obrigatorio: null }],
      error: null,
    });
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    // Os campos da linha são rotulados pelo nome da CÓPIA.
    expect(await screen.findByLabelText("Habilitação de Docente I – Matemática")).toBeInTheDocument();
    expect(screen.queryByLabelText("Habilitação de Docente I – Matemática (RENOMEADO)")).not.toBeInTheDocument();
    // E a divergência é avisada, com o botão para puxar.
    expect(screen.getByText(/O cadastro mudou depois que o cargo entrou neste edital/)).toHaveTextContent(
      'nome "Docente I – Matemática (RENOMEADO)"',
    );
  });

  it("🔴 'Puxar do cadastro' chama a RPC com a linha do edital — e não grava pela tabela", async () => {
    setTableResult("cargos", {
      data: [{ id: "c-1", nome: "Docente I – Matemática", ativo: true, escolaridade_minima: "SUPERIOR", conselho_classe_obrigatorio: null }],
      error: null,
    });
    setRpcResult("puxar_cargo_do_cadastro", { data: null, error: null });
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await userEvent.click(await screen.findByRole("button", { name: /Puxar do cadastro/ }));
    await waitFor(() =>
      expect(supabaseMock.rpc).toHaveBeenCalledWith("puxar_cargo_do_cadastro", { p_edital_cargo_id: "ec-1" }),
    );
    expect(gravou()).toBe(false);
  });

  it("controle: cadastro igual à cópia → sem aviso e sem botão", async () => {
    setTableResult("cargos", {
      data: [{ id: "c-1", nome: "Docente I – Matemática", ativo: true, escolaridade_minima: null, conselho_classe_obrigatorio: null }],
      error: null,
    });
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await screen.findByLabelText("Habilitação de Docente I – Matemática");
    expect(screen.queryByRole("button", { name: /Puxar do cadastro/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/O cadastro mudou/)).not.toBeInTheDocument();
  });
});

describe("divergenciaDoCadastro", () => {
  const copia = { cargo_nome: "Enfermeiro", cargo_escolaridade_minima: "SUPERIOR", cargo_conselho_classe_obrigatorio: "COREN" };

  it("nada mudou → null", () => {
    expect(divergenciaDoCadastro(copia, { nome: "Enfermeiro", escolaridade_minima: "SUPERIOR", conselho_classe_obrigatorio: "COREN" })).toBeNull();
  });

  it("cada campo que mudou entra, com o valor do CADASTRO", () => {
    expect(divergenciaDoCadastro(copia, { nome: "Enfermeiro II", escolaridade_minima: "MEDIO", conselho_classe_obrigatorio: "NENHUM" }))
      .toBe('nome "Enfermeiro II" · Ensino Médio · não exige conselho');
  });

  it("🔴 'não declarado' (null) é diferente de 'não exige' (NENHUM)", () => {
    expect(divergenciaDoCadastro({ ...copia, cargo_conselho_classe_obrigatorio: null },
      { nome: "Enfermeiro", escolaridade_minima: "SUPERIOR", conselho_classe_obrigatorio: "NENHUM" }))
      .toBe("não exige conselho");
  });

  it("campo ausente na leitura conta como null — não inventa divergência", () => {
    expect(divergenciaDoCadastro({ ...copia, cargo_escolaridade_minima: null, cargo_conselho_classe_obrigatorio: null },
      { nome: "Enfermeiro" } as never)).toBeNull();
  });
});

describe("QuadroDeCargos — remover pede confirmação (decisão F, 2026-12-18)", () => {
  const apagou = () => buildersDaTabela("edital_cargos").some((b) => b.delete.mock.calls.length > 0);
  const clicarNoLixo = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(await screen.findByRole("button", { name: "Remover Docente I – Matemática do quadro" }));

  it("🔴 o lixo ABRE a confirmação e não apaga; o diálogo diz quantas atribuições vão junto", async () => {
    setTableResult("edital_cargo_atribuicoes", {
      data: [
        { id: "a1", edital_cargo_id: "ec-1", texto: "x", ordem: 0 },
        { id: "a2", edital_cargo_id: "ec-1", texto: "y", ordem: 1 },
        { id: "a3", edital_cargo_id: "ec-OUTRO", texto: "z", ordem: 0 },
      ],
      error: null,
    });
    const user = userEvent.setup();
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("edital_cargo_atribuicoes"));
    await clicarNoLixo(user);
    const dialogo = await screen.findByRole("alertdialog");
    expect(dialogo).toHaveTextContent("Remover Docente I – Matemática do Quadro I?");
    await waitFor(() => expect(dialogo).toHaveTextContent("as 2 atribuições"));
    expect(dialogo).toHaveTextContent(/importa o que o cadastro tiver agora/);
    expect(apagou()).toBe(false);
  });

  it("cancelar não apaga", async () => {
    const user = userEvent.setup();
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await clicarNoLixo(user);
    await user.click(await screen.findByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(apagou()).toBe(false);
  });

  it("confirmar apaga a linha do EDITAL pelo id", async () => {
    const user = userEvent.setup();
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await clicarNoLixo(user);
    await user.click(await screen.findByRole("button", { name: "Remover" }));
    await waitFor(() => expect(apagou()).toBe(true));
    expect(builderQueChamou("edital_cargos", "delete").eq).toHaveBeenCalledWith("id", "ec-1");
  });

  it("🔴 sem saber quantas (falha ao contar), o diálogo NÃO diz 0 — diz 'todas'", async () => {
    setTableResult("edital_cargo_atribuicoes", { data: null, error: erroPostgrest("XX000", "boom") });
    const user = userEvent.setup();
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("edital_cargo_atribuicoes"));
    await clicarNoLixo(user);
    const dialogo = await screen.findByRole("alertdialog");
    expect(dialogo).toHaveTextContent("todas as atribuições");
    expect(dialogo).not.toHaveTextContent(/as 0 atribuições/);
  });

  it("🔴 P: cargo numa prova — o diálogo diz de QUAL prova ele sai (o número é a posição)", async () => {
    setTableResult("edital_provas", { data: [{ id: "p-z", ordem: 5 }, { id: "p-y", ordem: 1 }], error: null });
    setTableResult("edital_prova_cargos", { data: [{ id: "v1", prova_id: "p-z", edital_cargo_id: "ec-1" }], error: null });
    const user = userEvent.setup();
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("edital_prova_cargos"));
    await clicarNoLixo(user);
    const dialogo = await screen.findByRole("alertdialog");
    await waitFor(() => expect(dialogo).toHaveTextContent("Ele sai também da Prova 2."));
  });

  it("controle: cargo sem prova — o diálogo não fala de prova", async () => {
    setTableResult("edital_provas", { data: [], error: null });
    setTableResult("edital_prova_cargos", { data: [], error: null });
    const user = userEvent.setup();
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("edital_prova_cargos"));
    await clicarNoLixo(user);
    const dialogo = await screen.findByRole("alertdialog");
    // Enquanto carrega, o diálogo fala "se estiver numa prova"; lido, não fala de prova nenhuma.
    await waitFor(() => expect(dialogo).not.toHaveTextContent(/prova/i));
    expect(dialogo).toHaveTextContent("importa o que o cadastro tiver agora.");
  });

  it("🔴 provas sem ler (falha): o diálogo NÃO afirma que não há prova", async () => {
    setTableResult("edital_prova_cargos", { data: null, error: erroPostgrest("XX000", "boom") });
    const user = userEvent.setup();
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await clicarNoLixo(user);
    const dialogo = await screen.findByRole("alertdialog");
    await waitFor(() => expect(dialogo).toHaveTextContent("Se ele estiver numa prova objetiva, sai dela também."));
  });
});
