/**
 * A prévia do edital diante de uma consulta que FALHOU (E5, 2026-12-16).
 *
 * O que guarda: os hooks do módulo leem falha como `[]`, então um anexo ou quadro cuja
 * consulta falhou monta com a pendência "sem linha" — falsa, e mandando preencher o que já
 * está preenchido. Com consulta em erro, a prévia mostra a FAIXA nomeando a consulta e NÃO
 * mostra o documento. Sem erro, o documento (pendências verdadeiras incluídas) aparece — o
 * controle positivo, sem o qual "não mostra a pendência" passaria com a prévia quebrada.
 *
 * Quem decide QUAIS consultas estão em erro é `useConsultasComErro`, com teste próprio
 * (QueryClient real). Aqui a lista entra por prop.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { DocumentoMontado } from "@/lib/edital-documento";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});

import { ConteudoDaPrevia } from "@/pages/EditalStudio";

const PENDENCIA = "Nenhuma ementa cadastrada — preencha no capítulo do conteúdo programático.";

/** O que o documento monta quando a consulta das ementas devolve `[]` — por vazio OU por falha. */
const DOCUMENTO: DocumentoMontado = {
  cabecalho: { linhas: ["EDITAL Nº 002/2026-SMA"], pendencias: [] },
  capitulos: [],
  anexos: [
    {
      chave: "conteudo_programatico",
      numero: "I",
      titulo: "CONTEÚDO PROGRAMÁTICO",
      conteudo: [],
      abrangencia: null,
      pendencia: PENDENCIA,
    },
  ],
};

describe("ConteudoDaPrevia — falha não é vazio", () => {
  it("⭐ controle positivo: sem consulta em erro, o documento sai, com a pendência verdadeira", () => {
    render(<ConteudoDaPrevia documento={DOCUMENTO} consultasComErro={[]} />);

    expect(screen.getByText("EDITAL Nº 002/2026-SMA")).toBeInTheDocument();
    expect(screen.getByText(PENDENCIA, { exact: false })).toBeInTheDocument();
    expect(screen.queryByText("Não foi possível ler todos os dados do edital.")).not.toBeInTheDocument();
  });

  it("🔴 consulta em erro: a faixa nomeia a consulta e a pendência falsa NÃO aparece", () => {
    render(<ConteudoDaPrevia documento={DOCUMENTO} consultasComErro={["conteudo_programatico", "edital_cargos"]} />);

    expect(screen.getByText("Não foi possível ler todos os dados do edital.")).toBeInTheDocument();
    expect(screen.getByText("conteudo_programatico, edital_cargos")).toBeInTheDocument();
    // Nunca as duas coisas: nem a pendência, nem o resto do documento.
    expect(screen.queryByText(PENDENCIA, { exact: false })).not.toBeInTheDocument();
    expect(screen.queryByText("EDITAL Nº 002/2026-SMA")).not.toBeInTheDocument();
  });

  it("🔴 falha do PRÓPRIO edital (documento nunca chega): faixa, não spinner eterno", () => {
    render(<ConteudoDaPrevia documento={undefined} consultasComErro={["editais"]} />);

    expect(screen.getByText("Não foi possível ler todos os dados do edital.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Montando o documento")).not.toBeInTheDocument();
  });

  it("carregando sem erro: spinner, e nada de documento pela metade", () => {
    render(<ConteudoDaPrevia documento={undefined} consultasComErro={[]} />);

    expect(screen.getByLabelText("Montando o documento")).toBeInTheDocument();
    expect(screen.queryByText("Não foi possível ler todos os dados do edital.")).not.toBeInTheDocument();
  });
});
