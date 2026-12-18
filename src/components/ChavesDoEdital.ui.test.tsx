/**
 * As chaves do edital (2026-12-18): viram NA HORA, bloqueiam enquanto gravam e voltam no erro.
 *
 * 🔴 O defeito que estes testes guardam: a chave antiga mostrava o valor do servidor, e dois
 * cliques antes da releitura gravavam o MESMO valor duas vezes — "ligar e desligar" terminava
 * LIGADO, calado. E o Sim/Não guarda a decisão do usuário: "não respondido" não é "não".
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { SimNao, ChaveOtimista } from "@/components/ChavesDoEdital";

/** Uma promessa que o teste resolve ou rejeita quando quiser — a gravação "no meio do caminho". */
function adiada() {
  let resolver!: () => void;
  let rejeitar!: (e: Error) => void;
  const promessa = new Promise<void>((res, rej) => { resolver = res; rejeitar = rej; });
  return { promessa, resolver, rejeitar };
}

const pressionado = (nome: "Sim" | "Não") =>
  within(screen.getByRole("group", { name: "Pergunta" })).getByRole("button", { name: nome });

describe("SimNao", () => {
  it("🔴 'não respondido' (null) NÃO aparece como 'Não' — nenhum dos dois marcado", () => {
    render(<SimNao rotulo="Pergunta" valor={null} gravar={vi.fn()} />);
    expect(pressionado("Sim")).toHaveAttribute("aria-pressed", "false");
    expect(pressionado("Não")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("não respondido")).toBeInTheDocument();
  });

  it("controle: false aparece como 'Não', true como 'Sim'", () => {
    const { rerender } = render(<SimNao rotulo="Pergunta" valor={false} gravar={vi.fn()} />);
    expect(pressionado("Não")).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("não respondido")).toBeNull();
    rerender(<SimNao rotulo="Pergunta" valor={true} gravar={vi.fn()} />);
    expect(pressionado("Sim")).toHaveAttribute("aria-pressed", "true");
  });

  it("🔴 vira NA HORA e bloqueia enquanto grava — o segundo clique não grava nada", async () => {
    const g = adiada();
    const gravar = vi.fn(() => g.promessa);
    render(<SimNao rotulo="Pergunta" valor={null} gravar={gravar} />);
    await userEvent.click(pressionado("Sim"));
    expect(pressionado("Sim")).toHaveAttribute("aria-pressed", "true"); // antes do banco responder
    expect(pressionado("Não")).toBeDisabled();
    await userEvent.click(pressionado("Não"));
    expect(gravar).toHaveBeenCalledTimes(1);
    expect(gravar).toHaveBeenCalledWith(true);
    g.resolver();
    await waitFor(() => expect(pressionado("Não")).not.toBeDisabled());
  });

  it("🔴 recusa do banco DESVIRA para o valor do servidor", async () => {
    const g = adiada();
    render(<SimNao rotulo="Pergunta" valor={false} gravar={() => g.promessa} />);
    await userEvent.click(pressionado("Sim"));
    expect(pressionado("Sim")).toHaveAttribute("aria-pressed", "true");
    g.rejeitar(new Error("recusado"));
    await waitFor(() => expect(pressionado("Não")).toHaveAttribute("aria-pressed", "true"));
  });

  it("não pisca de volta entre o fim da gravação e a releitura", async () => {
    // O servidor só passa a dizer `true` DEPOIS que a gravação terminou (a releitura).
    function Tela() {
      const [servidor, setServidor] = useState<boolean | null>(null);
      return (
        <>
          <SimNao rotulo="Pergunta" valor={servidor} gravar={async () => {}} />
          <button onClick={() => setServidor(true)}>releu</button>
        </>
      );
    }
    render(<Tela />);
    await userEvent.click(pressionado("Sim"));
    await waitFor(() => expect(pressionado("Não")).not.toBeDisabled());
    expect(pressionado("Sim")).toHaveAttribute("aria-pressed", "true"); // gravou, ainda não releu
    await userEvent.click(screen.getByText("releu"));
    expect(pressionado("Sim")).toHaveAttribute("aria-pressed", "true");
  });

  it("clicar na opção já marcada não grava", async () => {
    const gravar = vi.fn(async () => {});
    render(<SimNao rotulo="Pergunta" valor={true} gravar={gravar} />);
    await userEvent.click(pressionado("Sim"));
    expect(gravar).not.toHaveBeenCalled();
  });
});

describe("ChaveOtimista", () => {
  it("🔴 o clique duplo grava UMA vez, e a chave fica no estado pedido", async () => {
    const g = adiada();
    const gravar = vi.fn(() => g.promessa);
    render(<ChaveOtimista rotulo="Incluir" valor={false} gravar={gravar} />);
    const chave = screen.getByRole("switch", { name: "Incluir" });
    await userEvent.click(chave);
    await userEvent.click(chave);
    expect(gravar).toHaveBeenCalledTimes(1);
    expect(chave).toHaveAttribute("data-state", "checked");
    g.resolver();
  });

  it("🔴 recusa do banco desvira a chave", async () => {
    const g = adiada();
    render(<ChaveOtimista rotulo="Incluir" valor={true} gravar={() => g.promessa} />);
    const chave = screen.getByRole("switch", { name: "Incluir" });
    await userEvent.click(chave);
    expect(chave).toHaveAttribute("data-state", "unchecked");
    g.rejeitar(new Error("recusado"));
    await waitFor(() => expect(chave).toHaveAttribute("data-state", "checked"));
  });
});
