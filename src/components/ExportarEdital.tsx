/**
 * Os botões "Exportar .md" e "Exportar .docx" do Studio — o arquivo do edital, atrás do PORTÃO.
 *
 * 🔵 Fatia 12, etapa 4 (2026-11-16). O portão é `avaliarExportacao`
 * (`src/lib/edital-exportacao.ts`); aqui só se desenha o estado que ele devolve e se
 * guarda QUAIS pendências a pessoa confirmou.
 *
 * 🔵 2026-12-20 (.docx, etapa 5, decisão F1): DOIS BOTÕES, um por formato, abrindo o MESMO
 * diálogo — o portão é um código só, não uma cópia por formato. O formato escolhido só muda o
 * que sai no clique de baixar (`documentoEmMarkdown` ou `documentoEmDocx`) e o nome do arquivo.
 * Um componente com os dois botões, e não dois componentes: assim o documento e as pendências
 * se calculam uma vez.
 *
 * 🔵 **"Marcar todas" EXISTE desde 2026-12-20, por pedido do usuário** — que reverteu a própria
 * D-P1 (16/11: "liberar só com confirmação que nomeie cada pendência"). ⚠️ Até essa data este
 * comentário dizia "Não existe 'marcar todas'", e um teste o garantia. O que continua valendo:
 * a lista inteira segue À VISTA (o seletor marca as caixas, não as esconde), a confirmação
 * continua presa ao ID (que inclui o texto) — uma pendência que aparecer DEPOIS de marcar todas
 * chega desmarcada e trava o botão —, e as pendências saem visíveis no arquivo.
 *
 * ⚠️ As confirmações valem enquanto o diálogo está aberto: fechar zera. Uma confirmação
 * guardada de ontem cobriria uma pendência que hoje pode significar outra coisa.
 */
import { useState } from "react";
import { useDocumentoDoEdital } from "@/hooks/useDocumentoDoEdital";
import { useConsultasComErro } from "@/hooks/useConsultasComErro";
import { useToast } from "@/hooks/use-toast";
import { documentoEmMarkdown } from "@/lib/edital-markdown";
import { documentoEmDocx } from "@/lib/edital-docx";
import { avaliarExportacao, nomeDoArquivo, type EstadoDaExportacao } from "@/lib/edital-exportacao";
import { comporNumeroDoEdital } from "@/lib/edital-campos";
import type { EditalMetadados } from "@/hooks/useEdital";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckCircle2, CircleAlert, Download, Loader2 } from "lucide-react";

export type FormatoDaExportacao = "md" | "docx";

const ROTULO: Record<FormatoDaExportacao, { botao: string; titulo: string; baixar: string; descricao: string }> = {
  md: {
    botao: "Exportar .md",
    titulo: "Exportar o edital em Markdown (.md)",
    baixar: "Baixar Markdown",
    descricao:
      "Gera o arquivo Markdown do documento montado — o mesmo da prévia —, com a numeração escrita como texto para o Word não renumerar.",
  },
  docx: {
    botao: "Exportar .docx",
    titulo: "Exportar o edital em Word (.docx)",
    baixar: "Baixar Word",
    descricao:
      "Gera o arquivo do Word do documento montado — o mesmo da prévia —, com cabeçalho, quadros em tabela e a numeração escrita como texto.",
  },
};

function baixarArquivo(nome: string, conteudo: Blob) {
  const url = URL.createObjectURL(conteudo);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function Recusa({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div role="alert" className="space-y-1 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
      <p className="flex items-center gap-2 font-medium text-destructive">
        <CircleAlert className="h-4 w-4" />
        {titulo}
      </p>
      <div className="text-muted-foreground">{children}</div>
    </div>
  );
}

/**
 * O corpo do diálogo, só apresentação — recebe o estado do portão pronto. Separado para
 * ser testável sem montar as dez consultas do documento.
 */
export function PainelDaExportacao({
  estado,
  confirmadas,
  alternar,
  aoBaixar,
  definirTodas,
  formato = "md",
  gerando = false,
}: {
  estado: EstadoDaExportacao;
  confirmadas: ReadonlySet<string>;
  alternar: (id: string) => void;
  aoBaixar: () => void;
  /** "Marcar todas": confirma os IDs listados AGORA (ou nenhum, ao desmarcar). */
  definirTodas: (ids: ReadonlySet<string>) => void;
  formato?: FormatoDaExportacao;
  /** O .docx é gerado em segundo plano (e baixa o pacote na 1ª vez): o botão trava enquanto isso. */
  gerando?: boolean;
}) {
  if (estado.tipo === "carregando") {
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Montando o documento" />
      </div>
    );
  }

  if (estado.tipo === "falha") {
    return (
      <Recusa titulo="Não foi possível ler todos os dados do edital.">
        <p>
          Falhou a leitura de: <span className="font-mono">{estado.consultas.join(", ")}</span>. Exportar agora
          produziria um arquivo com dado faltando, e a falha apareceria como “sem linha”. Recarregue a página e tente
          de novo.
        </p>
      </Recusa>
    );
  }

  if (estado.tipo === "rascunho") {
    return (
      <Recusa titulo={`Há ${estado.quantidade} artigo(s) não salvo(s) no capítulo aberto.`}>
        <p>
          A exportação lê o que está salvo, não o que está na tela — o arquivo sairia diferente do texto que você vê.
          Salve o capítulo (ou descarte as alterações) e exporte de novo.
        </p>
      </Recusa>
    );
  }

  const pendencias = estado.pendencias;
  const livre = estado.tipo === "livre";
  // Conta pelos IDs DA LISTA, não pelo tamanho do conjunto: uma confirmação velha (de um texto
  // que mudou) não pode fazer o seletor parecer cheio.
  const marcadas = pendencias.filter((p) => confirmadas.has(p.id)).length;
  const estadoDoSeletor = marcadas === 0 ? false : marcadas === pendencias.length ? true : ("indeterminate" as const);

  return (
    <div className="space-y-3">
      {pendencias.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-green-800">
          <CheckCircle2 className="h-4 w-4" />
          Nenhuma pendência. O arquivo sai com a numeração do documento montado.
        </p>
      ) : (
        <>
          <p className="text-sm">
            {pendencias.length} pendência(s) aberta(s). Elas saem <strong>visíveis</strong> no arquivo. Para exportar
            mesmo assim, confirme cada uma:
          </p>
          <div className="flex items-center gap-2 px-3">
            <Checkbox
              id="confirma-todas"
              checked={estadoDoSeletor}
              onCheckedChange={() =>
                definirTodas(estadoDoSeletor === true ? new Set() : new Set(pendencias.map((p) => p.id)))
              }
            />
            <label htmlFor="confirma-todas" className="text-xs font-medium">
              Marcar todas ({marcadas} de {pendencias.length})
            </label>
          </div>
          {/* 🔴 div com rolagem NATIVA, não <ScrollArea>: no Radix o max-h fica na raiz, mas quem rola é o
              viewport (h-full, cresce com o conteúdo) — a lista longa era cortada sem barra. */}
          <div className="max-h-[50vh] overflow-y-auto rounded-md border" data-testid="rolagem">
            <ul className="divide-y">
              {pendencias.map((p) => (
                <li key={p.id} className="flex items-start gap-2 px-3 py-2">
                  <Checkbox
                    id={`confirma-${p.id}`}
                    checked={confirmadas.has(p.id)}
                    onCheckedChange={() => alternar(p.id)}
                    className="mt-0.5"
                  />
                  <label
                    htmlFor={`confirma-${p.id}`}
                    className={`text-xs ${p.severidade === "erro" ? "text-destructive" : "text-amber-700"}`}
                  >
                    {p.texto}
                  </label>
                </li>
              ))}
            </ul>
          </div>
          {!livre && (
            <p className="text-xs text-muted-foreground">Falta(m) confirmar {estado.faltam.length}.</p>
          )}
        </>
      )}
      <DialogFooter>
        <Button onClick={aoBaixar} disabled={!livre || gerando} className="gap-2">
          {gerando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {gerando
            ? "Gerando o arquivo…"
            : pendencias.length === 0
              ? ROTULO[formato].baixar
              : "Baixar com as pendências confirmadas"}
        </Button>
      </DialogFooter>
    </div>
  );
}

export function ExportarEdital({
  editalId,
  edital,
  rascunhosSujos,
}: {
  editalId: string | undefined;
  edital: Pick<EditalMetadados, "nome" | "numero_edital" | "ano" | "secretaria_sigla"> | null | undefined;
  rascunhosSujos: number;
}) {
  const { documento, pendencias } = useDocumentoDoEdital(editalId);
  const consultasComErro = useConsultasComErro();
  const { toast } = useToast();
  const [aberto, setAberto] = useState(false);
  const [formato, setFormato] = useState<FormatoDaExportacao>("md");
  const [gerando, setGerando] = useState(false);
  const [confirmadas, setConfirmadas] = useState<ReadonlySet<string>>(new Set());

  const estado = avaliarExportacao({ consultasComErro, pendencias, rascunhosSujos, confirmadas });

  const alternar = (id: string) =>
    setConfirmadas((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });

  const aoBaixar = async () => {
    // Reavalia na hora do clique: o botão só habilita em "livre", mas a decisão final não
    // pode depender de um render que já passou.
    if (estado.tipo !== "livre" || !documento || gerando) return;
    const numeroComposto = edital
      ? comporNumeroDoEdital({ numero: edital.numero_edital, ano: edital.ano, sigla: edital.secretaria_sigla })
      : null;
    const nome = nomeDoArquivo({ nome: edital?.nome, numeroComposto }, formato);
    const titulo = edital?.nome ?? undefined;
    if (formato === "md") {
      baixarArquivo(nome, new Blob([documentoEmMarkdown(documento, { titulo })], { type: "text/markdown;charset=utf-8" }));
      setAberto(false);
      return;
    }
    setGerando(true);
    try {
      baixarArquivo(nome, await documentoEmDocx(documento, { titulo }));
      setAberto(false);
    } catch (e) {
      // O diálogo fica aberto, com as confirmações: falhar ao gerar não é motivo para refazê-las.
      toast({
        title: "Não foi possível gerar o .docx",
        description: e instanceof Error ? e.message : String(e),
        variant: "destructive",
      });
    } finally {
      setGerando(false);
    }
  };

  const abrir = (f: FormatoDaExportacao) => {
    setFormato(f);
    setConfirmadas(new Set());
    setAberto(true);
  };

  return (
    <>
      {(["md", "docx"] as const).map((f) => (
        <Button key={f} variant="outline" className="gap-2" onClick={() => abrir(f)}>
          <Download className="h-4 w-4" />
          {ROTULO[f].botao}
        </Button>
      ))}
      <Dialog
        open={aberto}
        onOpenChange={(v) => {
          // Enquanto gera, fechar perderia o aviso de falha e deixaria o download chegar "do nada".
          if (gerando) return;
          setAberto(v);
          setConfirmadas(new Set());
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{ROTULO[formato].titulo}</DialogTitle>
            <DialogDescription>{ROTULO[formato].descricao}</DialogDescription>
          </DialogHeader>
          <PainelDaExportacao
            estado={estado}
            confirmadas={confirmadas}
            alternar={alternar}
            aoBaixar={aoBaixar}
            definirTodas={setConfirmadas}
            formato={formato}
            gerando={gerando}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
