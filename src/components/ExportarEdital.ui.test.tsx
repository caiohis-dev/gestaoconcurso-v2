/**
 * O diálogo de exportação — a confirmação NOMEADA da D-P1, na tela.
 *
 * O harness usa o portão DE VERDADE (`avaliarExportacao`), não um estado fabricado: o que
 * se afirma é que clicar nas caixas libera o botão exatamente quando o portão libera.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExportarEdital, PainelDaExportacao, type FormatoDaExportacao } from "@/components/ExportarEdital";
import { avaliarExportacao, type PendenciaDeExportacao } from "@/lib/edital-exportacao";
import type { DocumentoMontado } from "@/lib/edital-documento";

// O componente inteiro (os dois botões) lê o documento e as consultas por hook; aqui eles são
// simulados, e o PORTÃO continua o de verdade — é ele que o teste exercita.
const doDocumento = vi.hoisted(() => ({ atual: { documento: undefined as unknown, pendencias: undefined as unknown } }));
const consultasComErro = vi.hoisted(() => ({ atual: [] as string[] }));
const documentoEmDocx = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/useDocumentoDoEdital", () => ({ useDocumentoDoEdital: () => doDocumento.atual }));
vi.mock("@/hooks/useConsultasComErro", () => ({ useConsultasComErro: () => consultasComErro.atual }));
vi.mock("@/lib/edital-docx", () => ({ documentoEmDocx }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }), toast }));

const pend = (id: string, texto: string): PendenciaDeExportacao => ({
  id,
  origem: "linter",
  severidade: "erro",
  capitulo: null,
  texto,
});

function Harness(props: {
  pendencias?: PendenciaDeExportacao[];
  consultasComErro?: string[];
  rascunhosSujos?: number;
  aoBaixar: () => void;
  formato?: FormatoDaExportacao;
  gerando?: boolean;
}) {
  const [confirmadas, setConfirmadas] = useState<ReadonlySet<string>>(new Set());
  const estado = avaliarExportacao({
    consultasComErro: props.consultasComErro ?? [],
    pendencias: props.pendencias,
    rascunhosSujos: props.rascunhosSujos ?? 0,
    confirmadas,
  });
  return (
    <PainelDaExportacao
      estado={estado}
      confirmadas={confirmadas}
      alternar={(id) =>
        setConfirmadas((a) => {
          const n = new Set(a);
          if (n.has(id)) n.delete(id);
          else n.add(id);
          return n;
        })
      }
      aoBaixar={props.aoBaixar}
      definirTodas={setConfirmadas}
      formato={props.formato}
      gerando={props.gerando}
    />
  );
}

describe("PainelDaExportacao", () => {
  it("🔴 com pendência, o botão só habilita quando CADA uma é confirmada pelo nome", async () => {
    const aoBaixar = vi.fn();
    render(<Harness pendencias={[pend("a", "Campo X sem valor"), pend("b", "Anexo I vazio")]} aoBaixar={aoBaixar} />);
    const botao = screen.getByRole("button", { name: /baixar com as pendências confirmadas/i });

    expect(botao).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: "Campo X sem valor" }));
    expect(botao).toBeDisabled(); // uma de duas não basta
    await userEvent.click(screen.getByRole("checkbox", { name: "Anexo I vazio" }));
    expect(botao).toBeEnabled();

    // desmarcar volta a bloquear
    await userEvent.click(screen.getByRole("checkbox", { name: "Anexo I vazio" }));
    expect(botao).toBeDisabled();
    await userEvent.click(botao);
    expect(aoBaixar).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("checkbox", { name: "Anexo I vazio" }));
    await userEvent.click(botao);
    expect(aoBaixar).toHaveBeenCalledTimes(1);
  });

  it("🔴 lista longa ROLA: as 40 pendências ficam num contêiner com rolagem própria", () => {
    // Relato de 2026-12-17: "como não há barra de rolagem, quando são muitos erros não é possível
    // visualizar todos". Era <ScrollArea className="max-h-[50vh]">: no Radix o limite fica na
    // raiz (overflow-hidden) e quem rola é o viewport, que crescia com o conteúdo — o excesso era
    // cortado, sem barra. O jsdom não mede altura; o que se guarda é o desenho: toda caixa de
    // marcar dentro de um contêiner com teto E overflow próprio.
    const muitas = Array.from({ length: 40 }, (_, i) => pend(`p${i}`, `Pendência ${i}`));
    render(<Harness pendencias={muitas} aoBaixar={vi.fn()} />);
    const rolagem = screen.getByTestId("rolagem");
    expect(rolagem.className).toMatch(/\bmax-h-\[/);
    expect(rolagem.className).toMatch(/\boverflow-y-auto\b/);
    // O "Marcar todas" fica FORA da rolagem, acima da lista: tem de estar à vista sempre.
    const todas = screen.getByRole("checkbox", { name: /marcar todas/i });
    expect(rolagem).not.toContainElement(todas);
    const caixas = screen.getAllByRole("checkbox").filter((c) => c !== todas);
    expect(caixas).toHaveLength(40);
    for (const c of caixas) expect(rolagem).toContainElement(c);
  });

  // 🔵 2026-12-20: "Marcar todas" a pedido do usuário, revertendo a D-P1. ⚠️ Até essa data aqui
  // havia o teste "não existe atalho para confirmar todas".
  describe("Marcar todas", () => {
    const seletor = () => screen.getByRole("checkbox", { name: /marcar todas/i });
    const baixar = () => screen.getByRole("button", { name: /baixar com as pendências confirmadas/i });

    it("marca todas de uma vez e libera; desmarcar todas trava de novo", async () => {
      render(<Harness pendencias={[pend("a", "A"), pend("b", "B"), pend("c", "C")]} aoBaixar={vi.fn()} />);
      expect(seletor()).toHaveAccessibleName("Marcar todas (0 de 3)");
      await userEvent.click(seletor());
      for (const n of ["A", "B", "C"]) expect(screen.getByRole("checkbox", { name: n })).toBeChecked();
      expect(seletor()).toBeChecked();
      expect(baixar()).toBeEnabled();
      await userEvent.click(seletor());
      for (const n of ["A", "B", "C"]) expect(screen.getByRole("checkbox", { name: n })).not.toBeChecked();
      expect(baixar()).toBeDisabled();
    });

    it("parcial fica INDETERMINADO, e clicar nele completa; marcar uma a uma também enche o seletor", async () => {
      render(<Harness pendencias={[pend("a", "A"), pend("b", "B")]} aoBaixar={vi.fn()} />);
      await userEvent.click(screen.getByRole("checkbox", { name: "A" }));
      expect(seletor()).toHaveAttribute("aria-checked", "mixed");
      expect(seletor()).toHaveAccessibleName("Marcar todas (1 de 2)");
      await userEvent.click(seletor());
      expect(screen.getByRole("checkbox", { name: "B" })).toBeChecked();
      expect(baixar()).toBeEnabled();
      // Controle: desmarcar uma depois de "todas" volta a travar — o seletor não é um passe livre.
      await userEvent.click(screen.getByRole("checkbox", { name: "A" }));
      expect(baixar()).toBeDisabled();
      await userEvent.click(screen.getByRole("checkbox", { name: "A" }));
      expect(seletor()).toBeChecked();
    });

    it("🔴 pendência que aparece DEPOIS de marcar todas chega desmarcada e trava o botão", async () => {
      const { rerender } = render(<Harness pendencias={[pend("a", "A"), pend("b", "B")]} aoBaixar={vi.fn()} />);
      await userEvent.click(seletor());
      expect(baixar()).toBeEnabled();
      // O texto de "b" mudou (renumerou: o id muda junto) e surgiu "c".
      rerender(<Harness pendencias={[pend("a", "A"), pend("b2", "B'"), pend("c", "C")]} aoBaixar={vi.fn()} />);
      expect(screen.getByRole("checkbox", { name: "B'" })).not.toBeChecked();
      expect(screen.getByRole("checkbox", { name: "C" })).not.toBeChecked();
      expect(seletor()).toHaveAttribute("aria-checked", "mixed");
      expect(seletor()).toHaveAccessibleName("Marcar todas (1 de 3)");
      expect(baixar()).toBeDisabled();
    });
  });

  it("controle positivo: sem pendência, baixa direto", async () => {
    const aoBaixar = vi.fn();
    render(<Harness pendencias={[]} aoBaixar={aoBaixar} />);
    await userEvent.click(screen.getByRole("button", { name: /baixar markdown/i }));
    expect(aoBaixar).toHaveBeenCalledTimes(1);
  });

  it("🔴 consulta que falhou: recusa sem botão nenhum, nomeando a consulta", () => {
    render(<Harness pendencias={[]} consultasComErro={["edital_itens"]} aoBaixar={vi.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent("edital_itens");
    expect(screen.queryByRole("button", { name: /baixar/i })).toBeNull();
  });

  it("🔴 rascunho não salvo: recusa sem botão nenhum", () => {
    render(<Harness pendencias={[]} rascunhosSujos={3} aoBaixar={vi.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent("3 artigo(s) não salvo(s)");
    expect(screen.queryByRole("button", { name: /baixar/i })).toBeNull();
  });

  it("carregando: nem botão, nem lista", () => {
    render(<Harness pendencias={undefined} aoBaixar={vi.fn()} />);
    expect(screen.getByLabelText("Montando o documento")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 🔵 .docx, etapa 5 (2026-12-20) — dois botões, UM portão
// ─────────────────────────────────────────────────────────────────────────────

describe("PainelDaExportacao no formato .docx — o MESMO portão do .md", () => {
  it("🔴 com pendência, o botão só habilita quando CADA uma é confirmada pelo nome", async () => {
    const aoBaixar = vi.fn();
    render(<Harness formato="docx" pendencias={[pend("a", "Quadro I sem cargo."), pend("b", "Falta o número.")]} aoBaixar={aoBaixar} />);
    const botao = screen.getByRole("button", { name: /baixar com as pendências confirmadas/i });
    expect(botao).toBeDisabled();
    await userEvent.click(screen.getByLabelText("Quadro I sem cargo."));
    expect(botao).toBeDisabled();
    await userEvent.click(screen.getByLabelText("Falta o número."));
    expect(botao).toBeEnabled();
  });

  it("🔴 consulta que falhou e rascunho não salvo: recusa sem botão nenhum", () => {
    const { unmount } = render(<Harness formato="docx" consultasComErro={["edital_itens"]} pendencias={[]} aoBaixar={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /baixar/i })).toBeNull();
    unmount();
    render(<Harness formato="docx" rascunhosSujos={1} pendencias={[]} aoBaixar={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /baixar/i })).toBeNull();
  });

  it("sem pendência: 'Baixar Word'; gerando: travado e dizendo isso", () => {
    const { rerender } = render(<Harness formato="docx" pendencias={[]} aoBaixar={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Baixar Word" })).toBeEnabled();
    rerender(<Harness formato="docx" pendencias={[]} aoBaixar={vi.fn()} gerando />);
    expect(screen.getByRole("button", { name: /gerando o arquivo/i })).toBeDisabled();
  });
});

describe("ExportarEdital — os dois botões (decisão F1)", () => {
  const DOCUMENTO = {
    cabecalho: { linhas: ["MUNICÍPIO DE VOLTA REDONDA"], pendencias: [] },
    capitulos: [{ chave: "inscricao", titulo: "Das inscrições", numero: 7, artigos: [] }],
    anexos: [],
  } as DocumentoMontado;
  const EDITAL = { nome: "Concurso SME", numero_edital: "002", ano: 2026, secretaria_sigla: "SMA" };
  let baixados: string[];

  beforeEach(() => {
    doDocumento.atual = { documento: DOCUMENTO, pendencias: [] };
    consultasComErro.atual = [];
    documentoEmDocx.mockReset().mockResolvedValue(new Blob(["docx"]));
    toast.mockReset();
    baixados = [];
    // O jsdom não tem `createObjectURL`; o nome do arquivo baixado é o `download` da âncora.
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: vi.fn() }));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      baixados.push(this.download);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  const montar = (rascunhosSujos = 0) =>
    render(<ExportarEdital editalId="ed-1" edital={EDITAL} rascunhosSujos={rascunhosSujos} />);

  it("dois botões no cabeçalho, um por formato", () => {
    montar();
    expect(screen.getByRole("button", { name: "Exportar .md" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar .docx" })).toBeInTheDocument();
  });

  it("🔴 .docx: gera pelo exportador do Word, com o título, e baixa com o MESMO nome do .md", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole("button", { name: "Exportar .docx" }));
    const dialogo = screen.getByRole("dialog", { name: "Exportar o edital em Word (.docx)" });
    await user.click(within(dialogo).getByRole("button", { name: "Baixar Word" }));
    await waitFor(() => expect(baixados).toEqual(["edital-002-2026-sma.docx"]));
    expect(documentoEmDocx).toHaveBeenCalledWith(DOCUMENTO, { titulo: "Concurso SME" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("⭐ CONTROLE: .md segue baixando Markdown, sem tocar no exportador do Word", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole("button", { name: "Exportar .md" }));
    await user.click(within(screen.getByRole("dialog", { name: /markdown/i })).getByRole("button", { name: "Baixar Markdown" }));
    expect(baixados).toEqual(["edital-002-2026-sma.md"]);
    expect(documentoEmDocx).not.toHaveBeenCalled();
  });

  it("🔴 o portão vale para o .docx: rascunho sujo recusa, sem botão de baixar", async () => {
    const user = userEvent.setup();
    montar(1);
    await user.click(screen.getByRole("button", { name: "Exportar .docx" }));
    const dialogo = screen.getByRole("dialog", { name: /word/i });
    expect(within(dialogo).getByRole("alert")).toHaveTextContent("não salvo");
    expect(within(dialogo).queryByRole("button", { name: /baixar/i })).toBeNull();
  });

  // ⚠️ Duas barreiras guardam isto: fechar o diálogo zera, e abrir pelo outro botão também zera.
  // Como o diálogo é modal, só se troca de formato FECHANDO — então tirar só uma das duas não
  // derruba este teste (medido em 2026-12-20); tirar as duas, derruba.
  it("🔴 trocar de formato ZERA as confirmações — uma confirmação não vale para o outro arquivo", async () => {
    doDocumento.atual = { documento: DOCUMENTO, pendencias: [pend("a", "Quadro I sem cargo.")] };
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole("button", { name: "Exportar .md" }));
    await user.click(screen.getByLabelText("Quadro I sem cargo."));
    expect(screen.getByRole("button", { name: /baixar com as pendências/i })).toBeEnabled();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Exportar .docx" }));
    expect(screen.getByLabelText("Quadro I sem cargo.")).not.toBeChecked();
    expect(screen.getByRole("button", { name: /baixar com as pendências/i })).toBeDisabled();
  });

  it("🔴 falha ao gerar o .docx: avisa, NÃO baixa e mantém o diálogo aberto", async () => {
    documentoEmDocx.mockRejectedValue(new Error("Não foi possível carregar o logo do cabeçalho (HTTP 404)."));
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole("button", { name: "Exportar .docx" }));
    await user.click(screen.getByRole("button", { name: "Baixar Word" }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({
      title: "Não foi possível gerar o .docx", description: "Não foi possível carregar o logo do cabeçalho (HTTP 404).", variant: "destructive",
    })));
    expect(baixados).toEqual([]);
    expect(screen.getByRole("dialog", { name: /word/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Baixar Word" })).toBeEnabled();
  });
});
