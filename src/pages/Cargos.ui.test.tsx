/**
 * Bateria da página de gestão de CARGOS.
 *
 * O que ela guarda, e por que cada caso está aqui:
 *
 *  - **A invalidação dupla do rename** vive no hook e tem teste lá; aqui o que se guarda é
 *    o caminho da tela até ele — que o diálogo de edição chegue com o nome certo e que o
 *    submit chame `atualizar`, não `criar`. Um diálogo só serve aos dois, e trocar o ramo
 *    é o erro fácil.
 *  - **⭐ O aviso de que os apelidos vão junto.** `cargo_apelidos.cargo_id` é CASCADE:
 *    excluir o cargo apaga em silêncio a memória de "texto sujo → cargo" que pré-preenche
 *    as próximas importações. É perda real e invisível; sem teste, o aviso some na primeira
 *    refatoração do diálogo e ninguém percebe.
 *  - **⭐ Que APELIDO não tranca, e INSCRITO tranca.** É a regra de 01/08, e o par de
 *    casos existe nos dois sentidos: sem o controle positivo, eles provariam só que a tela
 *    travou tudo. ⚠️ Entre 31/07 e 01/08 a suíte afirmava o oposto sobre o apelido.
 *  - **A ausência de pré-check de uso.** Quem barra a exclusão é a FK do banco, não um
 *    `if` aqui. A tela informa a contagem; ela não decide.
 *
 * Ler `my_rules/estrutura/transversais/testes.md` (as 8 armadilhas) antes de estender.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import type { ReactNode } from "react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  setTableResult,
  setTableResultSequence,
  resetSupabaseMock,
  erroPostgrest,
  builderQueChamou,
  buildersDaTabela,
  setRpcResult,
  supabaseMock,
} from "@/test/supabase-mock";
import { renderWithProviders } from "@/test/utils";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});

const { toastMock } = vi.hoisted(() => ({ toastMock: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: toastMock }),
  toast: toastMock,
}));

const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));
vi.mock("react-router-dom", async () => {
  const real = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...real, useNavigate: () => navigateMock };
});

/**
 * O `Layout` que a página envolve consome o `useAuth` inteiro. Mockar o hook — e não
 * montar o AuthProvider — segue o padrão de `Candidatos.ui.test.tsx` e do
 * `guards.test.tsx`: o objeto de teste aqui é o CRUD, não a sessão.
 */
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u-1", email: "admin@fevre.test", user_metadata: {} },
    session: null,
    loading: false,
    role: "admin",
    roles: ["admin"],
    rolesLoaded: true,
    isAdmin: true,
    isSuperAdmin: false,
    isCoordenador: false,
    isColaborador: false,
    isLoggingOut: false,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
  }),
  AuthProvider: ({ children }: { children: ReactNode }) => children,
}));

import Cargos from "./Cargos";

/**
 * Uma linha do catálogo no formato que o embed de agregação devolve.
 *
 * 🔴 Ela traz `escolaridade_minima` e `conselho_classe_obrigatorio` desde 2026-12-17. Antes
 * a fixture omitia os dois — exatamente como o SELECT do hook —, e o teste de renomear
 * afirmava `null` contra `null`: verde, guardando o defeito de que renomear APAGAVA a
 * declaração do cargo (armadilha 8 de `testes.md`).
 */
/** Código, grupo e carga da fixture — fora de `linha` só para ela não passar do teto de complexidade. */
function camposDe2026_12_22(d: { codigo?: string | null; grupo?: string | null; carga?: [number, string, string] | null }) {
  const [valor, medida, periodo] = d.carga ?? [null, null, null];
  return {
    codigo: d.codigo ?? null,
    grupo: d.grupo ?? null,
    carga_horaria_valor: valor,
    carga_horaria_medida: medida,
    carga_horaria_periodo: periodo,
  };
}

function linha(
  nome: string,
  candidatos: number,
  apelidos: number,
  id = nome.toLowerCase(),
  declaracao: {
    escolaridade?: string | null;
    conselho?: string | null;
    // 🔵 2026-12-22 — na fixture desde o 1º dia, pela lição do bloco acima.
    codigo?: string | null;
    grupo?: string | null;
    carga?: [number, string, string] | null;
  } = {},
  uso: { editais?: string[]; atribuicoes?: number; descricao?: string | null } = {},
) {
  return {
    id,
    nome,
    nome_chave: nome.toLowerCase(),
    ativo: true,
    escolaridade_minima: declaracao.escolaridade ?? null,
    conselho_classe_obrigatorio: declaracao.conselho ?? null,
    descricao_sumaria: uso.descricao ?? null,
    ...camposDe2026_12_22(declaracao),
    created_at: null,
    updated_at: null,
    candidatos: [{ count: candidatos }],
    cargo_apelidos: [{ count: apelidos }],
    cargo_atribuicoes: [{ count: uso.atribuicoes ?? 0 }],
    edital_cargos: (uso.editais ?? []).map((edital_id) => ({ edital_id })),
    conteudo_programatico: [],
    criterios_desempate: [],
    documentos_investidura: [],
  };
}

const EM_USO = linha("DOCENTE II", 3756, 2, "cargo-docente-ii");
const SEM_USO = linha("ARTE", 0, 0, "cargo-arte");
/**
 * Cargo com apelido e SEM inscrito — desde 01/08 ele é editável e excluível.
 *
 * ⚠️ Não é um caso de laboratório: é o estado em que o passo 3 do assistente DEIXA todo
 * cargo que ele cria — `salvarApelidos` grava a memória antes de a importação escrever um
 * só inscrito. Entre 31/07 e 01/08 essa combinação travava, e era o defeito.
 */
const SO_APELIDO = linha("DOCENTE I ¿ HISTÓRIA", 0, 3, "cargo-historia");

/** Em edital e sem inscrito: renomeia, mas NÃO exclui (CA013). Tem 2 atribuições. */
const EM_EDITAL = linha("ENGENHEIRO", 0, 0, "cargo-engenheiro", {}, { editais: ["ed-1"], atribuicoes: 2 });

/** Cargo com escolaridade e conselho declarados, sem inscrito — editável. */
const DECLARADO = linha("ENFERMEIRO", 0, 0, "cargo-enfermeiro", {
  escolaridade: "SUPERIOR",
  conselho: "COREN",
  codigo: "ENF 7",
  grupo: "SAÚDE",
  carga: [37.5, "HORAS", "SEMANA"],
});

function abrir() {
  renderWithProviders(<Cargos />, { route: "/cargos" });
  return userEvent.setup();
}

describe("Cargos (interação)", () => {
  beforeEach(() => {
    resetSupabaseMock();
    toastMock.mockClear();
    navigateMock.mockClear();
    setTableResult("cargos", { data: [EM_USO, SEM_USO, SO_APELIDO], error: null });
    // 🔵 Desde 2026-12-17 as opções de conselho do diálogo vêm do cadastro `conselhos_classe`.
    setTableResult("conselhos_classe", {
      data: [
        { sigla: "COREN", nome: "Conselho Regional de Enfermagem" },
        { sigla: "CRM", nome: "Conselho Regional de Medicina" },
      ],
      error: null,
    });
  });

  describe("listagem", () => {
    it("mostra o uso de cada cargo — é o que decide se dá para excluir", async () => {
      abrir();

      const linhaEmUso = (await screen.findByText("DOCENTE II")).closest("tr") as HTMLElement;
      expect(within(linhaEmUso).getByText("3756")).toBeInTheDocument();
      expect(within(linhaEmUso).getByText("2")).toBeInTheDocument();
    });

    it("o estado vazio diz o que fazer, e nomeia as duas portas", async () => {
      setTableResult("cargos", { data: [], error: null });
      abrir();

      expect(await screen.findByText("Nenhum cargo cadastrado")).toBeInTheDocument();
      // As DUAS portas: o botão daqui e o passo Cargos do assistente. Dizer só uma
      // deixaria o usuário achando que precisa cadastrar os 9 à mão antes de importar.
      expect(screen.getByText(/para criar o primeiro/i)).toBeInTheDocument();
      expect(screen.getByText(/assistente também cadastra/i)).toBeInTheDocument();
    });
  });

  describe("🔴 cargo com INSCRITO é IMUTÁVEL (2026-08-01)", () => {
    it("⭐ não oferece Renomear nem Excluir, e DIZ por quê", async () => {
      // Botão cinza e mudo deixa o usuário procurando o que fazer. E deixá-lo clicável
      // seria pior: ele digitaria um nome novo para só então levar erro do banco.
      abrir();

      const linhaEmUso = (await screen.findByText("DOCENTE II")).closest("tr") as HTMLElement;
      expect(within(linhaEmUso).getByText(/não editável/i)).toBeInTheDocument();
      expect(within(linhaEmUso).queryByRole("button", { name: /^Editar/i })).not.toBeInTheDocument();
      expect(within(linhaEmUso).queryByRole("button", { name: /Excluir/i })).not.toBeInTheDocument();
    });

    it("⭐ APELIDO sozinho NÃO tranca — só inscrito tranca", async () => {
      // 🔴 ESTE TESTE JÁ AFIRMOU O CONTRÁRIO. Entre 31/07 e 01/08 ele se chamava "APELIDO
      // sozinho também tranca — menção é menção", e travar por apelido deixava os 9 cargos
      // reais imutáveis (0 inscritos, 1 apelido cada) com os 7 nomes sujos permanentes.
      //
      // É o caso que a mudança de 01/08 existe para destravar, então é ele que cai
      // primeiro se alguém reintroduzir a contagem de apelidos em `cargoTemInscritos`.
      abrir();

      const l = (await screen.findByText("DOCENTE I ¿ HISTÓRIA")).closest("tr") as HTMLElement;
      expect(within(l).queryByText(/não editável/i)).not.toBeInTheDocument();
      expect(within(l).getByRole("button", { name: /^Editar/i })).toBeInTheDocument();
      expect(within(l).getByRole("button", { name: /Excluir/i })).toBeInTheDocument();
      // A contagem continua VISÍVEL — ela informa, não decide.
      expect(within(l).getByText("3")).toBeInTheDocument();
    });

    it("⚠️ o texto do cabeçalho descreve a regra CERTA — ele já descreveu a errada", async () => {
      // Afirmação sobre COMPORTAMENTO na tela é o que `docs:conferir` NÃO pega, e este
      // parágrafo sobreviveu à mudança de 01/08 dizendo "cargo com qualquer menção —
      // inscritos ou textos memorizados — não pode ser alterado". Estava mentindo para o
      // usuário na única tela onde a regra é explicada.
      abrir();

      const cabecalho = await screen.findByText(/O catálogo é global/i);
      expect(cabecalho).toHaveTextContent(/já tem inscritos não pode ser alterado/i);
      expect(cabecalho).toHaveTextContent(/textos memorizados não impedem/i);
    });

    it("CONTROLE POSITIVO: cargo sem menção nenhuma continua editável", async () => {
      // Sem este caso, o primeiro provaria só que a tela travou tudo.
      abrir();

      const l = (await screen.findByText("ARTE")).closest("tr") as HTMLElement;
      expect(within(l).getByRole("button", { name: /^Editar/i })).toBeInTheDocument();
      expect(within(l).getByRole("button", { name: /Excluir/i })).toBeInTheDocument();
    });
  });

  describe("criar e renomear — um diálogo só", () => {
    it("⭐ 'Novo cargo' abre em branco e chama a CRIAÇÃO", async () => {
      const user = abrir();
      await screen.findByText("DOCENTE II");

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      const campo = await screen.findByLabelText(/Nome do cargo/i);
      expect(campo).toHaveValue("");

      await user.type(campo, "DOCENTE I — GEOGRAFIA");
      await user.click(screen.getByRole("button", { name: "Criar" }));

      // 🔵 INSERT desde 2026-12-17 — era o upsert da importação, que aceitava nome repetido.
      await waitFor(() =>
        expect(builderQueChamou("cargos", "insert").insert).toHaveBeenCalledWith(
          expect.objectContaining({ nome: "DOCENTE I — GEOGRAFIA" }),
        ),
      );
      expect(buildersDaTabela("cargos").some((b) => b.upsert.mock.calls.length > 0)).toBe(false);
    });

    it("⭐ 'Renomear' abre COM o nome atual e chama o UPDATE, não o upsert", async () => {
      // O erro fácil aqui é o diálogo compartilhado cair no ramo errado: renomear passaria
      // a criar um cargo novo, e o antigo ficaria lá com todos os inscritos.
      const user = abrir();
      await screen.findByText("DOCENTE II");

      await user.click(screen.getByRole("button", { name: "Editar ARTE" }));
      const campo = await screen.findByLabelText(/Nome do cargo/i);
      expect(campo).toHaveValue("ARTE");

      await user.clear(campo);
      await user.type(campo, "DOCENTE I - ARTE");
      await user.click(screen.getByRole("button", { name: "Salvar" }));

      // 🔵 Desde 2026-09-17 o UPDATE leva também escolaridade e conselho (fatia 8), e o
      // `null` deles é significativo: é "não declarado", distinto de "declarado: não
      // exige" ('NENHUM'). Aqui o cargo é de fato não declarado, então o nulo é o certo —
      // é o CONTROLE POSITIVO do caso "🔴 renomear NÃO apaga", logo abaixo.
      // ⚠️ Até 2026-12-17 este comentário dizia que "o diálogo manda o que estava
      // carregado" — e nada era carregado: hook e fixture omitiam os dois campos.
      await waitFor(() =>
        expect(builderQueChamou("cargos", "update").update).toHaveBeenCalledWith({
          nome: "DOCENTE I - ARTE",
          escolaridade_minima: null,
          conselho_classe_obrigatorio: null,
          codigo: null,
          grupo: null,
          carga_horaria_valor: null,
          carga_horaria_medida: null,
          carga_horaria_periodo: null,
        }),
      );
      expect(buildersDaTabela("cargos").some((b) => b.upsert.mock.calls.length > 0)).toBe(false);
    });

    it("⚠️ abrir 'Novo' depois de 'Renomear' NÃO traz o formulário sujo", async () => {
      // A armadilha do `useEffect` sem ramo `else`: o usuário renomearia sem querer, ou
      // criaria um duplicado do cargo que acabou de editar.
      const user = abrir();
      await screen.findByText("DOCENTE II");

      await user.click(screen.getByRole("button", { name: "Editar ARTE" }));
      expect(await screen.findByLabelText(/Nome do cargo/i)).toHaveValue("ARTE");
      await user.click(screen.getByRole("button", { name: /Cancelar/i }));

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      expect(await screen.findByLabelText(/Nome do cargo/i)).toHaveValue("");
    });
  });

  describe("escolaridade e conselho no diálogo (defeito de 2026-12-17)", () => {
    it("🔴 'Renomear' abre COM a escolaridade e o conselho já salvos", async () => {
      // O diálogo abria com "Não declarada" / "Não declarado" para todo cargo: a lista da
      // tela (`useCargosComUso`) não buscava as duas colunas.
      setTableResult("cargos", { data: [DECLARADO, SEM_USO], error: null });
      const user = abrir();
      await screen.findByText("ENFERMEIRO");

      await user.click(screen.getByRole("button", { name: "Editar ENFERMEIRO" }));
      const dialogo = await screen.findByRole("dialog");
      expect(within(dialogo).getByLabelText(/Escolaridade mínima/i)).toHaveTextContent("Superior");
      expect(within(dialogo).getByLabelText(/Conselho de classe/i)).toHaveTextContent(
        "COREN — Conselho Regional de Enfermagem",
      );
    });

    it("🔴 o CICLO do usuário: salvar escolaridade e conselho, fechar e REABRIR mostra os novos", async () => {
      // Relato de 2026-12-17, no site publicado: "alterei conselho e escolaridade; ao
      // reabrir, não aparecem os valores novos". Os testes acima abrem o diálogo a partir
      // de um dado JÁ gravado; nenhum percorria salvar → refetch → reabrir.
      // A sequência de `from("cargos")`: listagem, UPDATE, listagem refeita.
      const salvo = linha("ARTE", 0, 0, "cargo-arte", { escolaridade: "SUPERIOR", conselho: "CRM" });
      setTableResultSequence("cargos", [
        { data: [SEM_USO], error: null },
        { data: null, error: null },
        { data: [salvo], error: null },
      ]);
      const user = abrir();
      await screen.findByText("ARTE");

      await user.click(screen.getByRole("button", { name: "Editar ARTE" }));
      await user.click(await screen.findByLabelText(/Escolaridade mínima/i));
      await user.click(await screen.findByRole("option", { name: "Superior" }));
      await user.click(screen.getByLabelText(/Conselho de classe/i));
      await user.click(await screen.findByRole("option", { name: "CRM — Conselho Regional de Medicina" }));
      await user.click(screen.getByRole("button", { name: "Salvar" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      // espera a listagem refeita chegar (3ª chamada) antes de reabrir
      await waitFor(() => expect(buildersDaTabela("cargos").length).toBeGreaterThanOrEqual(3));

      await user.click(screen.getByRole("button", { name: "Editar ARTE" }));
      const dialogo = await screen.findByRole("dialog");
      expect(within(dialogo).getByLabelText(/Escolaridade mínima/i)).toHaveTextContent("Superior");
      expect(within(dialogo).getByLabelText(/Conselho de classe/i)).toHaveTextContent(
        "CRM — Conselho Regional de Medicina",
      );
    });

    it("🔵 o seletor de conselho é o CADASTRO: oferece o que está lá, e só isso", async () => {
      // Até 2026-12-17 as opções eram uma constante de 14 siglas. Um conselho cadastrado
      // depois (o CAU, do Arquiteto) não aparecia; e um que saísse do cadastro seguia
      // oferecido — e o banco recusaria pela FK.
      setTableResult("conselhos_classe", {
        data: [{ sigla: "CAU", nome: "Conselho de Arquitetura e Urbanismo" }],
        error: null,
      });
      const user = abrir();
      await screen.findByText("ARTE");

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      await user.click(await screen.findByLabelText(/Conselho de classe/i));
      expect(await screen.findByRole("option", { name: "CAU — Conselho de Arquitetura e Urbanismo" })).toBeInTheDocument();
      expect(screen.queryByRole("option", { name: /^COREN/ })).not.toBeInTheDocument();
      // ⭐ Os dois estados que não são conselho seguem lá.
      expect(screen.getByRole("option", { name: "Não declarado" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "Não exige conselho" })).toBeInTheDocument();
    });

    it("🔴 renomear NÃO apaga a declaração — o UPDATE devolve o que estava salvo", async () => {
      // A metade grave do defeito: com os campos em branco no diálogo, salvar mandava
      // `null` para os dois e o banco apagava a declaração, sem erro nenhum na tela.
      setTableResult("cargos", { data: [DECLARADO, SEM_USO], error: null });
      const user = abrir();
      await screen.findByText("ENFERMEIRO");

      await user.click(screen.getByRole("button", { name: "Editar ENFERMEIRO" }));
      const campo = await screen.findByLabelText(/Nome do cargo/i);
      await user.clear(campo);
      await user.type(campo, "ENFERMEIRO PLANTONISTA");
      await user.click(screen.getByRole("button", { name: "Salvar" }));

      await waitFor(() =>
        expect(builderQueChamou("cargos", "update").update).toHaveBeenCalledWith({
          nome: "ENFERMEIRO PLANTONISTA",
          escolaridade_minima: "SUPERIOR",
          conselho_classe_obrigatorio: "COREN",
          // 🔵 2026-12-22 — o mesmo defeito, campos novos: renomear não pode apagá-los.
          codigo: "ENF 7",
          grupo: "SAÚDE",
          carga_horaria_valor: 37.5,
          carga_horaria_medida: "HORAS",
          carga_horaria_periodo: "SEMANA",
        }),
      );
    });
  });

  describe("código, grupo e carga horária (2026-12-22)", () => {
    it("editar abre COM código, grupo e carga já salvos", async () => {
      setTableResult("cargos", { data: [DECLARADO, SEM_USO], error: null });
      const user = abrir();
      await screen.findByText("ENFERMEIRO");

      await user.click(screen.getByRole("button", { name: "Editar ENFERMEIRO" }));
      const dialogo = await screen.findByRole("dialog");
      expect(within(dialogo).getByLabelText("Código")).toHaveValue("ENF 7");
      expect(within(dialogo).getByLabelText("Grupo")).toHaveValue("SAÚDE");
      expect(within(dialogo).getByLabelText(/Carga horária — número/)).toHaveValue("37.5");
      expect(within(dialogo).getByLabelText(/Carga horária — medida/)).toHaveTextContent("horas");
      expect(within(dialogo).getByLabelText(/Carga horária — período/)).toHaveTextContent("por semana");
    });

    it("criar com tudo grava numa gravação só; vírgula decimal vale; código aparado", async () => {
      const user = abrir();
      await screen.findByText("DOCENTE II");

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      await user.type(await screen.findByLabelText(/Nome do cargo/i), "PROFESSOR");
      await user.type(screen.getByLabelText("Código"), "  P-01  ");
      await user.type(screen.getByLabelText("Grupo"), "MAGISTÉRIO");
      await user.type(screen.getByLabelText(/Carga horária — número/), "16,5");
      await user.click(screen.getByLabelText(/Carga horária — medida/));
      await user.click(await screen.findByRole("option", { name: "horas-aula" }));
      await user.click(screen.getByLabelText(/Carga horária — período/));
      await user.click(await screen.findByRole("option", { name: "por mês" }));
      await user.click(screen.getByRole("button", { name: "Criar" }));

      await waitFor(() =>
        expect(builderQueChamou("cargos", "insert").insert).toHaveBeenCalledWith(
          expect.objectContaining({
            nome: "PROFESSOR",
            codigo: "P-01",
            grupo: "MAGISTÉRIO",
            carga_horaria_valor: 16.5,
            carga_horaria_medida: "HORAS_AULA",
            carga_horaria_periodo: "MES",
          }),
        ),
      );
    });

    it("🔴 carga incompleta NÃO grava e aponta os campos que faltam", async () => {
      // Espelha `chk_cargo_carga_horaria_completa`: "40" sem medida nem período sairia no
      // edital como "40h", com a unidade inventada pela formatação.
      const user = abrir();
      await screen.findByText("DOCENTE II");

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      await user.type(await screen.findByLabelText(/Nome do cargo/i), "VIGIA");
      await user.type(screen.getByLabelText(/Carga horária — número/), "40");
      await user.click(screen.getByRole("button", { name: "Criar" }));

      expect(await screen.findByText("Escolha minutos, horas ou horas-aula")).toBeInTheDocument();
      expect(screen.getByText("Escolha por semana ou por mês")).toBeInTheDocument();
      expect(buildersDaTabela("cargos").some((b) => b.insert.mock.calls.length > 0)).toBe(false);
    });

    it("🔴 carga zero NÃO grava", async () => {
      const user = abrir();
      await screen.findByText("DOCENTE II");

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      await user.type(await screen.findByLabelText(/Nome do cargo/i), "VIGIA");
      await user.type(screen.getByLabelText(/Carga horária — número/), "0");
      await user.click(screen.getByLabelText(/Carga horária — medida/));
      await user.click(await screen.findByRole("option", { name: "horas" }));
      await user.click(screen.getByLabelText(/Carga horária — período/));
      await user.click(await screen.findByRole("option", { name: "por semana" }));
      await user.click(screen.getByRole("button", { name: "Criar" }));

      expect(await screen.findByText("Informe um número maior que zero")).toBeInTheDocument();
      expect(buildersDaTabela("cargos").some((b) => b.insert.mock.calls.length > 0)).toBe(false);
    });

    it("🔴 código REPETIDO é recusado pelo banco: a mensagem diz o código, e o diálogo fica aberto", async () => {
      // Decisão do usuário (2026-12-22): dois cargos não têm o mesmo código. Quem barra é o
      // índice único `cargos_codigo_sem_caixa_key`; a tela não pré-confere (seria corrida).
      setTableResultSequence("cargos", [
        { data: [DECLARADO, SEM_USO], error: null },
        {
          data: null,
          error: erroPostgrest(
            "23505",
            'duplicate key value violates unique constraint "cargos_codigo_sem_caixa_key"',
          ),
        },
      ]);
      const user = abrir();
      await screen.findByText("ENFERMEIRO");

      await user.click(screen.getByRole("button", { name: "Editar ARTE" }));
      await user.type(await screen.findByLabelText("Código"), "enf 7");
      await user.click(screen.getByRole("button", { name: "Salvar" }));

      await waitFor(() =>
        expect(toastMock).toHaveBeenCalledWith(
          expect.objectContaining({ description: expect.stringMatching(/já existe um cargo com esse código/i) }),
        ),
      );
      const titulosDosToasts = toastMock.mock.calls.map((c) => (c[0] as { title?: string }).title ?? "");
      expect(titulosDosToasts).not.toContain("Cargo atualizado");
      expect(screen.getByLabelText("Código")).toHaveValue("enf 7");
    });

    it("controle: sem código, grupo nem carga, grava com os três `null`", async () => {
      const user = abrir();
      await screen.findByText("DOCENTE II");

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      await user.type(await screen.findByLabelText(/Nome do cargo/i), "VIGIA");
      await user.type(screen.getByLabelText("Código"), "   ");
      await user.click(screen.getByRole("button", { name: "Criar" }));

      await waitFor(() =>
        expect(builderQueChamou("cargos", "insert").insert).toHaveBeenCalledWith(
          expect.objectContaining({
            nome: "VIGIA", codigo: null, grupo: null,
            carga_horaria_valor: null, carga_horaria_medida: null, carga_horaria_periodo: null,
          }),
        ),
      );
    });
  });

  describe("mensagens de sucesso (defeito de 2026-12-17)", () => {
    const titulos = () =>
      toastMock.mock.calls.map((c) => (c[0] as { title?: string }).title ?? "");

    it("🔴 criar com escolaridade diz 'Cargo criado' — e NUNCA 'renomeado'", async () => {
      // O 2º passo da criação reusa a mutação de atualizar, e era dela que vinha o
      // "Cargo renomeado" que o usuário lia logo depois de criar.
      setTableResult("cargos", { data: [DECLARADO, SEM_USO], error: null });
      const user = abrir();
      await screen.findByText("ENFERMEIRO");

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      await user.type(await screen.findByLabelText(/Nome do cargo/i), "TÉCNICO DE ENFERMAGEM");
      await user.click(screen.getByLabelText(/Escolaridade mínima/i));
      await user.click(await screen.findByRole("option", { name: "Superior" }));
      await user.click(screen.getByRole("button", { name: "Criar" }));

      // 🔵 Desde 2026-12-17 não há mais 2º passo: a escolaridade vai no PRÓPRIO insert.
      await waitFor(() =>
        expect(builderQueChamou("cargos", "insert").insert).toHaveBeenCalledWith(
          expect.objectContaining({ nome: "TÉCNICO DE ENFERMAGEM", escolaridade_minima: "SUPERIOR" }),
        ),
      );
      expect(buildersDaTabela("cargos").some((b) => b.update.mock.calls.length > 0)).toBe(false);
      await waitFor(() => expect(titulos()).toContain("Cargo criado"));
      expect(titulos().some((t) => /renomead/i.test(t))).toBe(false);
    });

    it("criar SEM escolaridade nem conselho também diz 'Cargo criado'", async () => {
      // Sem 2º passo não havia toast nenhum: `criarCargo` é silencioso no sucesso, de
      // propósito, porque a importação o chama em lote.
      const user = abrir();
      await screen.findByText("DOCENTE II");

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      await user.type(await screen.findByLabelText(/Nome do cargo/i), "DOCENTE I — GEOGRAFIA");
      await user.click(screen.getByRole("button", { name: "Criar" }));

      await waitFor(() => expect(titulos()).toContain("Cargo criado"));
      expect(buildersDaTabela("cargos").some((b) => b.update.mock.calls.length > 0)).toBe(false);
    });

    it("🔴 nome REPETIDO é recusado: não diz 'Cargo criado', não toca o existente, e o diálogo fica aberto", async () => {
      // O defeito de 2026-12-17: "Novo cargo" com o nome de um cargo que já existe virava
      // sucesso, e a escolaridade do formulário sobrescrevia a do cargo existente.
      // 1ª chamada a `from("cargos")` = a lista; 2ª = o insert, recusado pelo índice único.
      setTableResultSequence("cargos", [
        { data: [DECLARADO, SEM_USO], error: null },
        {
          data: null,
          error: erroPostgrest(
            "23505",
            'duplicate key value violates unique constraint "cargos_nome_chave_key"',
          ),
        },
      ]);
      const user = abrir();
      await screen.findByText("ENFERMEIRO");

      await user.click(screen.getByRole("button", { name: /Novo cargo/i }));
      await user.type(await screen.findByLabelText(/Nome do cargo/i), "enfermeiro");
      await user.click(screen.getByLabelText(/Escolaridade mínima/i));
      await user.click(await screen.findByRole("option", { name: "Ensino Médio" }));
      await user.click(screen.getByRole("button", { name: "Criar" }));

      await waitFor(() =>
        expect(toastMock).toHaveBeenCalledWith(
          expect.objectContaining({ description: expect.stringMatching(/já existe um cargo/i) }),
        ),
      );
      expect(titulos()).not.toContain("Cargo criado");
      // Nenhuma escrita além do insert recusado — em especial, nenhum UPDATE no existente.
      expect(buildersDaTabela("cargos").some((b) => b.update.mock.calls.length > 0)).toBe(false);
      expect(buildersDaTabela("cargos").some((b) => b.upsert.mock.calls.length > 0)).toBe(false);
      // O diálogo segue aberto com o que foi digitado, para corrigir o nome.
      expect(screen.getByLabelText(/Nome do cargo/i)).toHaveValue("enfermeiro");
    });

    it("editar diz 'Cargo atualizado'", async () => {
      const user = abrir();
      await screen.findByText("DOCENTE II");

      await user.click(screen.getByRole("button", { name: "Editar ARTE" }));
      const campo = await screen.findByLabelText(/Nome do cargo/i);
      await user.clear(campo);
      await user.type(campo, "ARTES");
      await user.click(screen.getByRole("button", { name: "Salvar" }));

      await waitFor(() => expect(titulos()).toContain("Cargo atualizado"));
      expect(titulos()).not.toContain("Cargo criado");
    });
  });

  describe("exclusão — com SENHA, pela RPC (2026-12-17)", () => {
    // ⚠️ O RAMO "N INSCRITOS VÃO BARRAR" NÃO EXISTE, e não deve voltar: o botão Excluir
    // não aparece para cargo com inscrito (nem em edital), então ele seria guarda que não pode
    // disparar. O ramo dos apelidos é outra história — eles vão junto por CASCADE, e as
    // atribuições também.

    it("⭐ o diálogo AVISA que os apelidos vão junto — eles somem por CASCADE", async () => {
      // Sem este teste o aviso some numa refatoração e a perda vira invisível: o usuário
      // reassocia todos os textos de planilha na próxima importação sem saber por quê.
      const user = abrir();
      await screen.findByText("DOCENTE I ¿ HISTÓRIA");

      await user.click(screen.getByRole("button", { name: "Excluir DOCENTE I ¿ HISTÓRIA" }));

      const dialogo = await screen.findByRole("alertdialog");
      expect(within(dialogo).getByText(/texto\(s\) de planilha memorizado/i)).toBeInTheDocument();
      expect(within(dialogo).getByText(/sem associação/i)).toBeInTheDocument();
      expect(within(dialogo).getByText("3")).toBeInTheDocument();
      // pede a senha
      expect(within(dialogo).getByLabelText(/Digite sua senha/i)).toBeInTheDocument();
    });

    it("⭐ avisa que as atribuições vão junto", async () => {
      setTableResult("cargos", { data: [linha("ARTE", 0, 0, "cargo-arte", {}, { atribuicoes: 5 })], error: null });
      const user = abrir();
      await screen.findByText("ARTE");
      await user.click(screen.getByRole("button", { name: "Excluir ARTE" }));
      const dialogo = await screen.findByRole("alertdialog");
      expect(within(dialogo).getByText(/atribuição\(ões\) do cargo serão/i)).toBeInTheDocument();
      expect(within(dialogo).getByText("5")).toBeInTheDocument();
    });

    it("não mostra avisos de perda quando não há nada a perder", async () => {
      // Aviso que sempre aparece vira ruído — e ruído é o que faz o usuário parar de ler.
      const user = abrir();
      await screen.findByText("ARTE");

      await user.click(screen.getByRole("button", { name: "Excluir ARTE" }));

      const dialogo = await screen.findByRole("alertdialog");
      expect(within(dialogo).queryByText(/texto\(s\) de planilha memorizado/i)).not.toBeInTheDocument();
      expect(within(dialogo).queryByText(/atribuição\(ões\)/i)).not.toBeInTheDocument();
      expect(within(dialogo).getByText(/Nenhum inscrito nem edital usa este cargo/i)).toBeInTheDocument();
    });

    it("cancelar não chama exclusão nenhuma", async () => {
      const user = abrir();
      await screen.findByText("ARTE");

      await user.click(screen.getByRole("button", { name: "Excluir ARTE" }));
      await user.click(await screen.findByRole("button", { name: /Cancelar/i }));

      expect(supabaseMock.rpc).not.toHaveBeenCalledWith("excluir_cargo", expect.anything());
    });

    it("🔴 confirmar: confere a SENHA no GoTrue e SÓ ENTÃO chama a RPC com o id", async () => {
      const user = abrir();
      await screen.findByText("ARTE");

      await user.click(screen.getByRole("button", { name: "Excluir ARTE" }));
      const dialogo = await screen.findByRole("alertdialog");
      await user.type(within(dialogo).getByLabelText(/Digite sua senha/i), "minha-senha");
      await user.click(within(dialogo).getByRole("button", { name: "Excluir" }));

      await waitFor(() =>
        expect(supabaseMock.rpc).toHaveBeenCalledWith("excluir_cargo", { p_cargo_id: "cargo-arte" }),
      );
      expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalledWith({
        email: "teste@fevre.test", password: "minha-senha",
      });
      // o login (que renova o `amr`) vem ANTES da RPC
      const ordemLogin = supabaseMock.auth.signInWithPassword.mock.invocationCallOrder[0];
      const ordemRpc = supabaseMock.rpc.mock.invocationCallOrder[
        supabaseMock.rpc.mock.calls.findIndex((c) => c[0] === "excluir_cargo")
      ];
      expect(ordemLogin).toBeLessThan(ordemRpc);
      // e não tenta o DELETE direto, que foi revogado
      expect(buildersDaTabela("cargos").some((b) => b.delete.mock.calls.length > 0)).toBe(false);
    });

    it("senha errada: não chama a RPC", async () => {
      supabaseMock.auth.signInWithPassword.mockResolvedValueOnce({
        data: { user: null, session: null },
        error: { message: "Invalid login credentials" },
      } as never);
      const user = abrir();
      await screen.findByText("ARTE");
      await user.click(screen.getByRole("button", { name: "Excluir ARTE" }));
      const dialogo = await screen.findByRole("alertdialog");
      await user.type(within(dialogo).getByLabelText(/Digite sua senha/i), "errada");
      await user.click(within(dialogo).getByRole("button", { name: "Excluir" }));

      expect(await within(dialogo).findByText("Senha incorreta")).toBeInTheDocument();
      expect(supabaseMock.rpc).not.toHaveBeenCalledWith("excluir_cargo", expect.anything());
    });

    it("🔴 recusa do banco (corrida: entrou num edital) aparece NO diálogo, que fica aberto", async () => {
      const msg = 'O cargo "ARTE" está associado ao(s) edital(is) Edital 001/2026 SMA, e não pode ser excluído. Tire-o desses editais antes.';
      setRpcResult("excluir_cargo", { data: null, error: erroPostgrest("CA013", msg) });
      const user = abrir();
      await screen.findByText("ARTE");
      await user.click(screen.getByRole("button", { name: "Excluir ARTE" }));
      const dialogo = await screen.findByRole("alertdialog");
      await user.type(within(dialogo).getByLabelText(/Digite sua senha/i), "minha-senha");
      await user.click(within(dialogo).getByRole("button", { name: "Excluir" }));

      expect(await within(dialogo).findByText(msg)).toBeInTheDocument();
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    });
  });

  describe("cargo em edital", () => {
    it("🔴 renomeia, mas NÃO oferece Excluir — e diz por quê", async () => {
      setTableResult("cargos", { data: [EM_EDITAL], error: null });
      abrir();
      await screen.findByText("ENGENHEIRO");
      expect(screen.getByRole("button", { name: "Editar ENGENHEIRO" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Excluir ENGENHEIRO" })).toBeNull();
      expect(screen.getByText(/Em edital — não excluível/)).toBeInTheDocument();
    });

    it("controle positivo: o mesmo cargo FORA de edital oferece Excluir", async () => {
      setTableResult("cargos", { data: [linha("ENGENHEIRO", 0, 0, "cargo-engenheiro")], error: null });
      abrir();
      await screen.findByText("ENGENHEIRO");
      expect(screen.getByRole("button", { name: "Excluir ENGENHEIRO" })).toBeInTheDocument();
    });
  });

  describe("ações por ÍCONE e o aviso da cópia no edital (2026-12-18)", () => {
    it("as ações da linha são só ícones — o nome está no rótulo acessível, não à vista", async () => {
      abrir();
      const l = (await screen.findByText("ARTE")).closest("tr") as HTMLElement;
      for (const nome of ["Descrição e atribuições de ARTE", "Editar ARTE", "Excluir ARTE"]) {
        expect(within(l).getByRole("button", { name: nome })).toHaveTextContent(/^$/);
      }
      // "Renomear" era impreciso: o diálogo grava nome, escolaridade e conselho.
      expect(within(l).queryByRole("button", { name: /Renomear/i })).toBeNull();
    });

    it("🔴 editar cargo EM EDITAL avisa que o edital NÃO muda, e diz em quantos está", async () => {
      setTableResult("cargos", { data: [EM_EDITAL], error: null });
      const user = abrir();
      await screen.findByText("ENGENHEIRO");
      await user.click(screen.getByRole("button", { name: "Editar ENGENHEIRO" }));
      const dialogo = await screen.findByRole("dialog");
      expect(within(dialogo).getByText("Editar cargo")).toBeInTheDocument();
      const aviso = within(dialogo).getByText(/os editais existentes não mudam/i);
      expect(aviso).toHaveTextContent(/1 edital\(is\)/);
      expect(aviso).toHaveTextContent(/Puxar do cadastro/);
    });

    it("controle: cargo fora de edital também avisa a regra, sem contagem", async () => {
      const user = abrir();
      await screen.findByText("ARTE");
      await user.click(screen.getByRole("button", { name: "Editar ARTE" }));
      const aviso = within(await screen.findByRole("dialog")).getByText(/os editais existentes não mudam/i);
      expect(aviso).not.toHaveTextContent(/edital\(is\)/);
    });

    it("o cabeçalho diz que mudar o cargo não altera editais existentes", async () => {
      abrir();
      expect(await screen.findByText(/O catálogo é global/i)).toHaveTextContent(/não altera editais existentes/i);
    });
  });

  describe("atribuições", () => {
    it("🔵 mostra a contagem, e NÃO avisa cargo sem descrição sumária — ela é opcional (2026-12-27)", async () => {
      const comDescricao = linha("ARQUITETO", 0, 0, "cargo-arq", {}, { atribuicoes: 4, descricao: "Projeta edificações." });
      const semDescricao = linha("ENGENHEIRO", 0, 0, "cargo-eng", {}, { atribuicoes: 3 });
      setTableResult("cargos", { data: [comDescricao, semDescricao], error: null });
      abrir();

      const linhaSem = (await screen.findByText("ENGENHEIRO")).closest("tr") as HTMLElement;
      const linhaCom = screen.getByText("ARQUITETO").closest("tr") as HTMLElement;
      expect(within(linhaSem).queryByText(/sem descrição/)).toBeNull();
      expect(within(linhaSem).getByText("3")).toBeInTheDocument();
      expect(within(linhaCom).queryByText(/sem descrição/)).toBeNull();
      expect(within(linhaCom).getByText("4")).toBeInTheDocument();
    });

    it("o botão existe para todo cargo — inclusive com inscritos (a CG001 só tranca o nome)", async () => {
      abrir();
      await screen.findByText("DOCENTE II");
      expect(screen.getByRole("button", { name: "Descrição e atribuições de DOCENTE II" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Descrição e atribuições de ARTE" })).toBeInTheDocument();
    });

    it("abre o diálogo do cargo, com as atribuições dele em ordem", async () => {
      setTableResult("cargos", { data: [EM_EDITAL], error: null });
      setTableResult("cargo_atribuicoes", {
        data: [
          { id: "a1", cargo_id: "cargo-engenheiro", texto: "Projetar obras", ordem: 0 },
          { id: "a2", cargo_id: "cargo-engenheiro", texto: "Fiscalizar obras", ordem: 1 },
        ],
        error: null,
      });
      const user = abrir();
      await screen.findByText("ENGENHEIRO");
      await user.click(screen.getByRole("button", { name: "Descrição e atribuições de ENGENHEIRO" }));

      const dialogo = await screen.findByRole("dialog");
      expect(within(dialogo).getByText("Descrição e atribuições — ENGENHEIRO")).toBeInTheDocument();
      expect(await within(dialogo).findByLabelText("Atribuição 1")).toHaveValue("Projetar obras");
      expect(within(dialogo).getByLabelText("Atribuição 2")).toHaveValue("Fiscalizar obras");
      expect(builderQueChamou("cargo_atribuicoes", "select").eq).toHaveBeenCalledWith("cargo_id", "cargo-engenheiro");
    });
  });

  it("não tem mais botão de voltar para Candidatos — é módulo próprio desde 2026-12-17", async () => {
    abrir();
    await screen.findByText("DOCENTE II");

    expect(screen.queryByRole("button", { name: /Voltar para a lista de candidatos/i })).toBeNull();
  });
});
