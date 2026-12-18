/**
 * 🔴 E13 (2026-12-17) — a edição de um campo NÃO regrava os outros da mesma linha.
 *
 * Os editores do edital salvam campo a campo. Até 17/12 cada um mandava a linha inteira
 * (`salvar({ ...linha, campo })`), montada com a última leitura: mudar o campo A e sair dele
 * direto para o controle B (Tab+Tab, clique num interruptor, escolha num seletor) fazia a
 * gravação de B levar o valor ANTIGO de A e desfazê-lo. Medido no navegador em 9 telas, com o
 * resultado lido do banco: perdia em todas. No desempate o estrago era outro — o seletor
 * devolvia a `ordem_prioridade` antiga no meio do "subir", e a troca de posição era recusada.
 *
 * Como o teste prova: o mock devolve SEMPRE a linha antiga, como uma releitura que ainda não
 * chegou. Com o espalhamento, a gravação de B carregaria o valor antigo de A; por isso cada
 * caso compara o corpo EXATO (`toEqual`), não um `toMatchObject`, que passaria com sobra.
 * O padrão vem do `QuadroDeCargos` (E10).
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { buildersDaTabela, resetSupabaseMock, setTableResult } from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }), toast: vi.fn() }));

import { MatrizDaProva } from "@/components/MatrizDaProva";
import { QuadroDeTitulos } from "@/components/QuadroDeTitulos";
import { PainelInscricaoEPagamento } from "@/components/PainelInscricaoEPagamento";
import { PainelIsencaoDaTaxa } from "@/components/PainelIsencaoDaTaxa";
import { ConteudoProgramatico } from "@/components/ConteudoProgramatico";
import { TerritorialidadeELotacao } from "@/components/TerritorialidadeELotacao";
import { ChecklistDeInvestidura } from "@/components/ChecklistDeInvestidura";
import { CronogramaEtapas } from "@/components/CronogramaEtapas";
import { CriteriosDeDesempate } from "@/components/CriteriosDeDesempate";
import { AcoesAfirmativas } from "@/components/AcoesAfirmativas";

const CARGO = "Docente I – Matemática";

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("cargos", { data: [{ id: "c-1", nome: CARGO, ativo: true }], error: null });
  setTableResult("cargo_apelidos", { data: [], error: null });
  setTableResult("edital_cargos", {
    data: [{
      id: "ec-1", cargo_id: "c-1", cargo_nome: CARGO, cargo_escolaridade_minima: null,
      cargo_conselho_classe_obrigatorio: null, codigo_inscricao: "MT 22", habilitacao: null, carga_horaria_valor: null,
      carga_horaria_unidade: null, regime_plantao_permitido: null, vencimento_base: 1807.29,
      taxa_inscricao: 50, vagas_total: 17, vagas_ampla_concorrencia: 12, vagas_pcd: 2, vagas_negros: 3,
      cadastro_reserva: null,
    }],
    error: null,
  });
  setTableResult("cronograma_etapas", { data: [], error: null });
  setTableResult("provas_disciplinas", { data: [], error: null });
  setTableResult("titulos_itens", { data: [], error: null });
});

/** As chamadas de `metodo` em `tabela`, de todos os builders (cada gravação é um builder novo). */
const escritas = (tabela: string, metodo: "update" | "upsert") =>
  buildersDaTabela(tabela).flatMap((b) => b[metodo].mock.calls.map((c) => c[0]));

/** Espera a N-ésima escrita e devolve-a. */
const escrita = async (tabela: string, metodo: "update" | "upsert", n: number) => {
  await waitFor(() => expect(escritas(tabela, metodo).length).toBeGreaterThanOrEqual(n));
  return escritas(tabela, metodo)[n - 1];
};

describe("E13 — cada edição manda só o que mudou", () => {
  it("Matriz: a config manda só a chave do cargo e o número mexido", async () => {
    setTableResult("provas_objetivas_config", {
      data: [{ edital_cargo_id: "ec-1", total_questoes: 40, duracao_minutos: 240,
        tempo_minimo_permanencia_minutos: 90, tempo_minimo_levar_caderno_minutos: 180, nota_corte_percentual: null }],
      error: null,
    });
    renderWithProviders(<MatrizDaProva editalId="ed-1" />);
    const total = await screen.findByLabelText("Total de questões");
    await userEvent.clear(total);
    await userEvent.type(total, "50");
    await userEvent.tab(); // grava o total e cai na duração
    await userEvent.tab(); // grava a duração — com a linha antiga, que ainda diz 40 questões
    expect(await escrita("provas_objetivas_config", "upsert", 1)).toEqual({ edital_cargo_id: "ec-1", total_questoes: 50 });
    expect(await escrita("provas_objetivas_config", "upsert", 2)).toEqual({ edital_cargo_id: "ec-1", duracao_minutos: 240 });
  });

  it("Matriz: a disciplina manda só id e o campo mexido", async () => {
    setTableResult("provas_objetivas_config", { data: [], error: null });
    setTableResult("provas_disciplinas", {
      data: [{ id: "d-1", edital_cargo_id: "ec-1", nome_disciplina: "Língua Portuguesa", quantidade_questoes: 10, ordem: 0 }],
      error: null,
    });
    renderWithProviders(<MatrizDaProva editalId="ed-1" />);
    const nome = await screen.findByDisplayValue("Língua Portuguesa");
    await userEvent.clear(nome);
    await userEvent.type(nome, "Português");
    await userEvent.tab();
    await userEvent.tab();
    expect(await escrita("provas_disciplinas", "update", 1)).toEqual({ id: "d-1", nome_disciplina: "Português" });
    expect(await escrita("provas_disciplinas", "update", 2)).toEqual({ id: "d-1", quantidade_questoes: 10 });
  });

  it("Títulos: a config e o item mandam só o campo mexido", async () => {
    setTableResult("titulos_config", {
      data: { edital_id: "ed-1", teto_maximo_pontos: 12, dias_conclusao_antes_fim_inscricoes: 30 },
      error: null,
    });
    setTableResult("titulos_itens", {
      data: [{ id: "t-1", edital_cargo_id: "ec-1", nivel: "DOUTORADO", descricao: "Doutorado", area_exigida: "Educação",
        carga_horaria_minima_horas: 360, pontos_minimo: 3, pontos_maximo: 3, ordem: 0 }],
      error: null,
    });
    renderWithProviders(<QuadroDeTitulos editalId="ed-1" />);
    const teto = await screen.findByLabelText("Teto máximo (pontos)");
    await userEvent.clear(teto);
    await userEvent.type(teto, "15");
    await userEvent.tab();
    await userEvent.tab();
    expect(await escrita("titulos_config", "upsert", 1)).toEqual({ teto_maximo_pontos: 15, edital_id: "ed-1" });
    expect(await escrita("titulos_config", "upsert", 2)).toEqual({ dias_conclusao_antes_fim_inscricoes: 30, edital_id: "ed-1" });

    const area = screen.getByLabelText("Área exigida", { exact: true });
    await userEvent.clear(area);
    await userEvent.type(area, "Matemática");
    await userEvent.tab();
    await userEvent.tab();
    expect(await escrita("titulos_itens", "update", 1)).toEqual({ id: "t-1", area_exigida: "Matemática" });
    expect(await escrita("titulos_itens", "update", 2)).toEqual({ id: "t-1", carga_horaria_minima_horas: 360 });
  });

  it("Inscrição: critério, canal, config e taxa mandam só o que mudou", async () => {
    setTableResult("regras_isencao", {
      data: [{ id: "r-1", tipo_criterio: "DOADOR_SANGUE_OU_MEDULA", lei_referencia: "Lei Municipal 5.989/2022",
        minimo_doacoes_sangue_12m: 3, redome_exige_ano_vigente: false, ordem: 0 }],
      error: null,
    });
    setTableResult("edital_canais_atendimento", {
      data: [{ id: "k-1", tipo_canal: "POSTO_PRESENCIAL", rotulo: "Entrega de envelopes", endereco: "Rua 154",
        horario_funcionamento: "9h às 16h", observacao: null, ordem: 0 }],
      error: null,
    });
    setTableResult("inscricao_config", {
      data: { edital_id: "ed-1", documentacao_isencao_vale_para_um_cargo: false, limite_envelopes_por_candidato: 2 },
      error: null,
    });
    // Os dois painéis juntos: desde 2026-12-17 a isenção e a inscrição são capítulos separados.
    renderWithProviders(
      <>
        <PainelInscricaoEPagamento editalId="ed-1" />
        <PainelIsencaoDaTaxa editalId="ed-1" />
      </>,
    );

    const lei = await screen.findByLabelText(/^Lei do critério .*sangue/i);
    await userEvent.clear(lei);
    await userEvent.type(lei, "Lei nova");
    await userEvent.tab();
    await userEvent.tab();
    expect(await escrita("regras_isencao", "update", 1)).toEqual({ id: "r-1", lei_referencia: "Lei nova" });
    expect(await escrita("regras_isencao", "update", 2)).toEqual({ id: "r-1", minimo_doacoes_sangue_12m: 3 });

    const endereco = screen.getByLabelText("Endereço do canal Entrega de envelopes");
    await userEvent.clear(endereco);
    await userEvent.type(endereco, "Rua 1º de Maio");
    await userEvent.tab();
    await userEvent.tab();
    expect(await escrita("edital_canais_atendimento", "update", 1)).toEqual({ id: "k-1", endereco: "Rua 1º de Maio" });
    expect(await escrita("edital_canais_atendimento", "update", 2)).toEqual({ id: "k-1", horario_funcionamento: "9h às 16h" });

    const limite = screen.getByLabelText("Limite de envelopes por candidato");
    await userEvent.clear(limite);
    await userEvent.type(limite, "3");
    // 🔵 Desde 2026-12-18 é Sim/Não (a coluna aceita "não respondido"), não mais uma chave.
    await userEvent.click(
      within(screen.getByRole("group", { name: "A documentação vale para um cargo apenas" })).getByRole("button", { name: "Sim" }),
    );
    expect(await escrita("inscricao_config", "upsert", 1)).toEqual({ limite_envelopes_por_candidato: 3, edital_id: "ed-1" });
    expect(await escrita("inscricao_config", "upsert", 2)).toEqual({ documentacao_isencao_vale_para_um_cargo: true, edital_id: "ed-1" });

    const taxa = screen.getByLabelText(`Taxa de inscrição de ${CARGO}`);
    await userEvent.clear(taxa);
    await userEvent.type(taxa, "80");
    await userEvent.tab();
    // A taxa grava em `edital_cargos`: a linha inteira regravaria vagas e carga horária.
    expect(await escrita("edital_cargos", "upsert", 1)).toEqual({
      cargo_id: "c-1", taxa_inscricao: 80, edital_id: "ed-1", created_by: "user-teste-1",
    });
  });

  it("Conteúdo programático: o escopo não regrava a ementa", async () => {
    setTableResult("provas_objetivas_config", { data: [], error: null });
    setTableResult("conteudo_programatico", {
      data: [{ id: "cp-1", nome_disciplina: "Língua Portuguesa", texto_ementa: "Ementa velha.",
        aplica_a_todos_os_cargos: true, cargo_id: null, ordem: 0 }],
      error: null,
    });
    renderWithProviders(<ConteudoProgramatico editalId="ed-1" />);
    const ementa = await screen.findByLabelText("Ementa de Língua Portuguesa");
    await userEvent.clear(ementa);
    await userEvent.type(ementa, "Ementa nova.");
    await userEvent.click(screen.getByLabelText("Escopo da ementa de Língua Portuguesa"));
    await userEvent.click(await screen.findByRole("option", { name: CARGO }));
    expect(await escrita("conteudo_programatico", "update", 1)).toEqual({ id: "cp-1", texto_ementa: "Ementa nova." });
    expect(await escrita("conteudo_programatico", "update", 2)).toEqual({
      id: "cp-1", cargo_id: "c-1", aplica_a_todos_os_cargos: false,
    });
  });

  it("Territorialidade: as vagas não regravam o código de inscrição", async () => {
    setTableResult("unidades_lotacao", { data: [{ id: "u-1", nome: "UBSF Teste", sigla: null, endereco: null, bairro: null }], error: null });
    setTableResult("territorialidade_abrangencia", { data: [], error: null });
    setTableResult("edital_cargo_unidades", {
      data: [{ id: "v-1", edital_cargo_id: "ec-1", unidade_lotacao_id: "u-1", codigo_inscricao: "TS-1", ordem: 0,
        vagas_ampla_concorrencia: 2, vagas_pcd: 0, vagas_negros: 0 }],
      error: null,
    });
    renderWithProviders(<TerritorialidadeELotacao editalId="ed-1" />);
    const codigo = await screen.findByLabelText("Código de inscrição de UBSF Teste");
    await userEvent.clear(codigo);
    await userEvent.type(codigo, "TS-9");
    await userEvent.tab();
    await userEvent.tab();
    expect(await escrita("edital_cargo_unidades", "update", 1)).toEqual({ id: "v-1", codigo_inscricao: "TS-9" });
    expect(await escrita("edital_cargo_unidades", "update", 2)).toEqual({ id: "v-1", vagas_ampla_concorrencia: 2 });
  });

  it("Investidura: o interruptor não regrava o nome do documento", async () => {
    setTableResult("documentos_investidura", {
      data: [{ id: "di-1", nome_documento: "RG", aplica_a_todos_os_cargos: true, cargo_id: null, obrigatorio: true,
        conselho_exigido: null, ordem: 0 }],
      error: null,
    });
    renderWithProviders(<ChecklistDeInvestidura editalId="ed-1" />);
    const nome = await screen.findByLabelText("Nome do documento RG");
    await userEvent.clear(nome);
    await userEvent.type(nome, "Carteira de identidade");
    await userEvent.click(screen.getByLabelText("RG é obrigatório"));
    expect(await escrita("documentos_investidura", "update", 1)).toEqual({ id: "di-1", nome_documento: "Carteira de identidade" });
    expect(await escrita("documentos_investidura", "update", 2)).toEqual({ id: "di-1", obrigatorio: false });
  });

  it("Cronograma: o tipo não regrava as datas, e a edição não carimba `created_by`", async () => {
    setTableResult("cronograma_etapas", {
      data: [{ id: "ce-1", chave: "retirada_atestado_pcd", nome_evento: "Retirada do atestado médico (PCD)", tipo: "ALTERNATIVAS",
        datas: ["2026-05-28", "2026-06-01"], ordem: 0 }],
      error: null,
    });
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    const NOME = "Retirada do atestado médico (PCD)";
    const dia2 = await screen.findByLabelText(`Dia 2 de ${NOME}`);
    await userEvent.clear(dia2);
    await userEvent.type(dia2, "2026-06-02");
    await userEvent.click(screen.getByLabelText(`Forma da data de ${NOME}`));
    await userEvent.click(await screen.findByRole("option", { name: "Intervalo" }));
    expect(await escrita("cronograma_etapas", "update", 1)).toEqual({ id: "ce-1", datas: ["2026-05-28", "2026-06-02"] });
    expect(await escrita("cronograma_etapas", "update", 2)).toEqual({ id: "ce-1", tipo: "INTERVALO" });
  });

  it("Desempate: a disciplina não regrava a posição", async () => {
    setTableResult("provas_objetivas_config", { data: [], error: null });
    setTableResult("titulos_config", { data: null, error: null });
    setTableResult("provas_disciplinas", {
      data: [
        { id: "d-1", edital_cargo_id: "ec-1", nome_disciplina: "Língua Portuguesa", quantidade_questoes: 10, ordem: 0 },
        { id: "d-2", edital_cargo_id: "ec-1", nome_disciplina: "Matemática", quantidade_questoes: 10, ordem: 1 },
      ],
      error: null,
    });
    setTableResult("criterios_desempate", {
      data: [{ id: "cd-1", lista: "GERAL", criterio_tipo: "PONTUACAO_DISCIPLINA", ordem_prioridade: 1,
        disciplina_referencia: "Língua Portuguesa", aplica_a_todos_os_cargos: true, cargo_id: null }],
      error: null,
    });
    renderWithProviders(<CriteriosDeDesempate editalId="ed-1" />);
    await userEvent.click(await screen.findByLabelText("Disciplina do 1º critério"));
    await userEvent.click(await screen.findByRole("option", { name: "Matemática" }));
    // Com a linha inteira, a `ordem_prioridade` lida antes voltaria ao banco — no meio de um
    // "subir", desfazia o passo temporário e a troca morria no índice único.
    expect(await escrita("criterios_desempate", "update", 1)).toEqual({ id: "cd-1", disciplina_referencia: "Matemática" });
  });

  it("Ações afirmativas: o campo seguinte não regrava as leis da reserva PcD", async () => {
    setTableResult("regras_pcd", {
      data: { edital_id: "ed-1", percentual_reserva: 5, leis_base: "Lei velha", validade_meses_laudo_temporario: 12,
        aceita_laudo_indeterminado: true, obriga_rubrica_todas_folhas: true, local_pericia: null },
      error: null,
    });
    setTableResult("regras_cotas_raciais", { data: null, error: null });
    setTableResult("regras_lactantes", { data: null, error: null });
    renderWithProviders(<AcoesAfirmativas editalId="ed-1" capitulo="vagas_pcd" />);
    const leis = await screen.findByLabelText("Leis que fundamentam a reserva");
    await userEvent.clear(leis);
    await userEvent.type(leis, "Leis Municipais 3.113/94 e 3.221/95");
    await userEvent.tab();
    await userEvent.tab();
    expect(await escrita("regras_pcd", "upsert", 1)).toEqual({ leis_base: "Leis Municipais 3.113/94 e 3.221/95", edital_id: "ed-1" });
    expect(await escrita("regras_pcd", "upsert", 2)).toEqual({ validade_meses_laudo_temporario: 12, edital_id: "ed-1" });
  });
});
