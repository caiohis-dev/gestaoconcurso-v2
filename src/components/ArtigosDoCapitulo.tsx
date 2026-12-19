/**
 * A lista de ARTIGOS de um capítulo — um input por artigo.
 *
 * 🔴 **O número à esquerda é calculado e não se edita.** É o invariante central do
 * módulo em escala de artigo: inserir, apagar ou mover um renumera todos abaixo e
 * atualiza toda referência que aponte para eles. O Edital 002 publicado carrega o
 * resíduo de numerar à mão — a linha solta "10. e seus subitens" dentro do capítulo 7.
 *
 * ⚠️ **Por que botões e não arrastar.** Mudar de NÍVEL por arrasto é a parte difícil, e
 * a memória deste repo registra 4 armadilhas silenciosas no @dnd-kit 6.3.1. Quatro
 * botões com `aria-label` resolvem o mesmo e funcionam pelo teclado.
 *
 * ⚠️ **Este arquivo mora fora de `EditalStudio.tsx` de propósito:** a página já passou de
 * 400 linhas e foi onde a complexidade do lint subiu quatro vezes nesta v3.
 *
 * 🔵 **2026-12-19: o campo do artigo cresce com o texto, e o capítulo tem dois modos.** Em
 * "Marcadores" se edita, com cada `{{…}}` pintado por uma camada atrás do campo; em "Valores"
 * o artigo aparece como sai no documento — somente leitura, porque editar o texto resolvido
 * gravaria o valor no lugar do marcador. Ver "O campo do artigo" no `00-modulo.md`.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  foraDoDocumento,
  numerarItens,
  PREFIXO_REGRA,
  QUADRO_FONTES,
  type ItemBruto,
  type QuadroFonte,
} from "@/lib/edital-itens";
import { segmentarNegrito } from "@/lib/edital-texto";
import {
  marcadoresDoTexto,
  segmentarResolucao,
  sobreporAncorasDoRascunho,
  type ContextoDeResolucao,
  type TipoDoTrecho,
} from "@/lib/edital-documento";
import { cn } from "@/lib/utils";
import { avaliarRegra, descreverExpressao } from "@/lib/edital-regras";
import { CAPITULO_POR_CHAVE } from "@/lib/edital-capitulos";
import type { ArtigoEditado } from "@/hooks/useEditalItens";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  Indent,
  ListTree,
  Outdent,
  Plus,
  Table2,
  Trash2,
} from "lucide-react";

/** Rascunho local: sem ele, cada tecla dispararia uma gravação. */
export type Rascunhos = Record<string, { texto: string; ancora: string }>;

/** "Marcadores": o texto cru, editável. "Valores": como sai no documento, só leitura. */
type ModoDoTexto = "marcadores" | "valores";

/** O que o artigo mostra à esquerda: `7.1`, `a)` ou nada. */
function Marcador({ numero, nivel }: { numero: string; nivel: number }) {
  if (!numero) return <span className="w-14 shrink-0" />;
  return (
    <span className="w-14 shrink-0 pt-2 text-right text-sm font-medium tabular-nums text-foreground">
      {nivel === 2 ? `${numero})` : `${numero}.`}
    </span>
  );
}

/** O texto como sairá no documento — só `**negrito**`, nada além. */
export function TextoFormatado({ texto }: { texto: string }) {
  return (
    <>
      {segmentarNegrito(texto).map((s, i) =>
        s.negrito ? <strong key={i}>{s.texto}</strong> : <span key={i}>{s.texto}</span>,
      )}
    </>
  );
}

/** O conteúdo editável: legenda + fonte no quadro, texto corrido no resto. */
function CorpoDoArtigo({
  item,
  texto,
  numero,
  fora = false,
  onMudar,
  modo,
  contexto,
  focar,
  onEditar,
}: {
  item: ItemBruto;
  texto: string;
  numero: string;
  /** Fora do documento (E12): não tem número, e não é parágrafo — o rótulo diz isso. */
  fora?: boolean;
  onMudar: (campo: "texto" | "ancora", valor: string) => void;
  modo: ModoDoTexto;
  /** `undefined` enquanto o documento carrega: o modo "Valores" não abre sem ele. */
  contexto: ContextoDeResolucao | undefined;
  /** Este artigo recebe o foco ao voltar do modo "Valores" — foi nele que se clicou. */
  focar: boolean;
  onEditar: () => void;
}) {
  // 🔵 Modelo 1.5 (2026-12-18). O artigo gerado é SOMENTE LEITURA: o texto dele é só a legenda,
  // e um campo editável faria alguém reescrevê-la achando que redige o capítulo. Quem escreve o
  // conteúdo é o sistema, um bloco por cargo do Quadro I (`edital-atribuicoes.ts`).
  if (item.tipo === "gerado") {
    return (
      <div className="rounded-md border border-dashed bg-muted/40 px-3 py-2 text-sm" aria-label="Artigo gerado pelo sistema">
        <p className="flex items-center gap-1.5 font-medium">
          <ListTree className="h-4 w-4" />
          Gerado: um bloco por cargo do Quadro I
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          O nome, a descrição sumária e as atribuições de cada cargo vêm da cópia que este edital guarda,
          importada do cadastro quando o cargo foi incluído. Veja o resultado na prévia.
        </p>
      </div>
    );
  }

  if (item.tipo === "quadro") {
    const fonte = QUADRO_FONTES.find((f) => f.fonte === item.quadro_fonte);
    return (
      <>
        <Input
          value={texto}
          onChange={(e) => onMudar("texto", e.target.value)}
          placeholder="Legenda do quadro (ex.: QUADRO I: DOS CARGOS…)"
          aria-label="Legenda do quadro"
        />
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Table2 className="h-3.5 w-3.5" />
          Tabela gerada de: <strong>{fonte?.rotulo ?? item.quadro_fonte}</strong>
        </p>
      </>
    );
  }

  const rotulo = numero ? `Texto do item ${numero}` : fora ? "Texto do artigo fora do documento" : "Texto do parágrafo";

  if (modo === "valores" && contexto) {
    return (
      <TextoComValores
        trechos={segmentarResolucao(texto, contexto)}
        rotulo={`${rotulo}, com os valores`}
        onEditar={onEditar}
      />
    );
  }

  return (
    <CampoComMarcadores
      texto={texto}
      contexto={contexto}
      focar={focar}
      onMudar={(v) => onMudar("texto", v)}
      placeholder={item.tipo === "prosa" ? "Parágrafo sem número" : "Texto do artigo"}
      rotulo={rotulo}
    />
  );
}

/** Como cada trecho é pintado. Fundo azul: veio de marcador. Vermelho: não resolve, ou falta redigir. */
const FUNDO_DO_TRECHO: Record<TipoDoTrecho, string> = {
  literal: "",
  resolvido: "rounded-sm bg-sky-100 dark:bg-sky-900/50",
  nao_resolvido: "rounded-sm bg-red-100 dark:bg-red-900/50",
  redigir: "rounded-sm bg-red-100 dark:bg-red-900/50",
};

/**
 * O campo cresce com o texto: a altura é a do conteúdo, recalculada a cada tecla e quando a
 * LARGURA muda (o painel encolhe, a linha quebra noutro ponto).
 *
 * ⚠️ Não é `field-sizing: content` porque o Firefox não o suporta.
 */
function useAlturaDoTexto(texto: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const ajustar = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    // `scrollHeight` não conta a borda, e o `box-sizing` é `border-box`.
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  };
  useLayoutEffect(() => ajustar(ref.current), [texto]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let largura = el.clientWidth;
    const observador = new ResizeObserver(() => {
      if (el.clientWidth === largura) return;
      largura = el.clientWidth;
      ajustar(el);
    });
    observador.observe(el);
    return () => observador.disconnect();
  }, []);
  return ref;
}

/**
 * O campo de edição, com os marcadores pintados.
 *
 * 🔴 **A camada de trás tem de quebrar as linhas EXATAMENTE como o campo**, senão o fundo azul
 * cai na palavra errada — e destaque deslocado é pior que nenhum. Por isso: mesma borda (só que
 * transparente), mesmo padding, mesma fonte (`text-sm` nos dois), `pre-wrap` + `break-words`
 * (o que o navegador já aplica num `<textarea>`), e o campo SEM barra de rolagem — a altura
 * automática a torna desnecessária, e ela roubaria largura só do campo. ⚠️ Só COR DE FUNDO na
 * camada: negrito ou itálico mudam a largura das letras e desalinhariam tudo depois deles. E
 * nenhum padding horizontal nos `<span>`, pelo mesmo motivo. O jsdom não calcula layout: o
 * alinhamento só se confere no navegador.
 */
function CampoComMarcadores({
  texto,
  contexto,
  focar,
  onMudar,
  placeholder,
  rotulo,
}: {
  texto: string;
  contexto: ContextoDeResolucao | undefined;
  focar: boolean;
  onMudar: (valor: string) => void;
  placeholder: string;
  rotulo: string;
}) {
  const ref = useAlturaDoTexto(texto);
  return (
    <div className="relative">
      <div
        aria-hidden
        data-testid="camada-dos-marcadores"
        className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words rounded-md border border-transparent bg-background px-3 py-2 text-sm text-transparent"
      >
        {marcadoresDoTexto(texto, contexto).map((t, i) =>
          t.tipo === "literal" ? (
            <span key={i}>{t.texto}</span>
          ) : (
            <span key={i} data-tipo={t.tipo} className={FUNDO_DO_TRECHO[t.tipo]}>
              {t.texto}
            </span>
          ),
        )}
      </div>
      <Textarea
        ref={ref}
        value={texto}
        onChange={(e) => onMudar(e.target.value)}
        rows={1}
        autoFocus={focar}
        className="relative min-h-[2.5rem] resize-none overflow-hidden bg-transparent"
        placeholder={placeholder}
        aria-label={rotulo}
      />
    </div>
  );
}

/**
 * O artigo como sai no documento — SOMENTE LEITURA. Clicar (ou Enter) volta a editar.
 *
 * ⚠️ Não é campo editável de propósito: o que se vê aqui é o valor, e editar o valor apagaria
 * o marcador e gravaria o texto fixo — o defeito que o `{{campo:}}` existe para impedir.
 */
function TextoComValores({
  trechos,
  rotulo,
  onEditar,
}: {
  trechos: ReturnType<typeof segmentarResolucao>;
  rotulo: string;
  onEditar: () => void;
}) {
  return (
    <div
      role="textbox"
      aria-readonly="true"
      aria-label={rotulo}
      tabIndex={0}
      title="Clique para editar"
      onClick={onEditar}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onEditar();
        }
      }}
      className="min-h-[2.5rem] cursor-text whitespace-pre-wrap break-words rounded-md border border-dashed border-input bg-muted/30 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {trechos.map((t, i) => {
        const conteudo =
          t.tipo === "literal" ? t.texto : <span className={cn("italic", FUNDO_DO_TRECHO[t.tipo])}>{t.texto}</span>;
        return t.negrito ? <strong key={i}>{conteudo}</strong> : <span key={i}>{conteudo}</span>;
      })}
    </div>
  );
}

/** Mover, aninhar e remover. Tudo com `aria-label`: é o teclado que substitui o arrasto. */
function BotoesDoArtigo({
  nivel,
  primeiro,
  ultimo,
  travado,
  onMover,
  onNivel,
  onRemover,
}: {
  nivel: number;
  primeiro: boolean;
  ultimo: boolean;
  travado: boolean;
  onMover: (delta: -1 | 1) => void;
  onNivel: (delta: -1 | 1) => void;
  onRemover: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 pt-1">
      <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Subir artigo"
              disabled={primeiro || travado} onClick={() => onMover(-1)}>
        <ArrowUp className="h-3.5 w-3.5" />
      </Button>
      <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Descer artigo"
              disabled={ultimo || travado} onClick={() => onMover(1)}>
        <ArrowDown className="h-3.5 w-3.5" />
      </Button>
      <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Avançar um nível"
              disabled={nivel >= 2 || travado} onClick={() => onNivel(1)}>
        <Indent className="h-3.5 w-3.5" />
      </Button>
      <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Recuar um nível"
              disabled={nivel <= 0 || travado} onClick={() => onNivel(-1)}>
        <Outdent className="h-3.5 w-3.5" />
      </Button>
      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive"
              aria-label="Remover artigo" disabled={travado} onClick={onRemover}>
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

/**
 * 🔵 E12. A marca "só com o capítulo X", à vista. ⚠️ O artigo fora do documento NÃO some da
 * tela: some só do documento. Escondê-lo aqui também seria perda silenciosa, porque quem liga
 * o capítulo não saberia o que volta, e quem o desliga não saberia o que sai.
 */
function MarcaDeDependencia({ dependeDe, fora }: { dependeDe: string; fora: boolean }) {
  const titulo = CAPITULO_POR_CHAVE.get(dependeDe)?.titulo ?? dependeDe;
  return (
    <p className={fora ? "text-xs font-medium text-amber-700" : "text-xs text-muted-foreground"}>
      {fora
        ? `Fora do documento: só sai com "${titulo}" incluído, e esse capítulo está desligado.`
        : `Só sai com "${titulo}" incluído.`}
    </p>
  );
}

/**
 * 🔵 Modelo 1.4 (2026-12-18): o artigo que só sai com uma resposta Sim/Não. Mostra a resposta
 * de que ele depende, e o estado: fora, saindo, ou esperando resposta (fica, e o portão acusa).
 */
function MarcaDeRegra({ expr, valores }: { expr: string; valores: ReadonlyMap<string, string> | undefined }) {
  const av = avaliarRegra(expr, valores);
  const quando = descreverExpressao(expr);
  if (av.estado === "fora") {
    return <p className="text-xs font-medium text-amber-700">Fora do documento: só sai com {quando}.</p>;
  }
  if (av.estado === "nao_declarada" && valores) {
    return (
      <p className="text-xs font-medium text-destructive">
        Só sai com {quando} — falta responder; até lá, ele sai.
      </p>
    );
  }
  return <p className="text-xs text-muted-foreground">Só sai com {quando}.</p>;
}

/**
 * As marcas de dependência de um artigo. O motivo de estar fora vem do capítulo OU da regra
 * (`PREFIXO_REGRA`); um filho que saiu com o pai herda o motivo dele.
 */
function MarcasDoArtigo({ item, fora, valores }: {
  item: ItemBruto;
  fora: string | null;
  valores: ReadonlyMap<string, string> | undefined;
}) {
  const foraPorRegra = fora !== null && fora.startsWith(PREFIXO_REGRA);
  return (
    <>
      {fora !== null && !foraPorRegra && <MarcaDeDependencia dependeDe={fora} fora />}
      {foraPorRegra && !item.depende_da_regra && <MarcaDeRegra expr={fora.slice(PREFIXO_REGRA.length)} valores={valores} />}
      {fora === null && item.depende_do_capitulo && <MarcaDeDependencia dependeDe={item.depende_do_capitulo} fora={false} />}
      {item.depende_da_regra && (fora === null || foraPorRegra) && <MarcaDeRegra expr={item.depende_da_regra} valores={valores} />}
    </>
  );
}

function LinhaDeArtigo({
  item,
  numero,
  fora,
  primeiro,
  ultimo,
  rascunho,
  onMudar,
  onMover,
  onNivel,
  onRemover,
  travado,
  valores,
  modo,
  contexto,
  focar,
  onEditar,
}: {
  item: ItemBruto;
  numero: string;
  modo: ModoDoTexto;
  contexto: ContextoDeResolucao | undefined;
  focar: boolean;
  onEditar: () => void;
  /**
   * O motivo que tira este artigo do documento, ou `null`: a chave do capítulo desligado, ou
   * `regra:<expressão>` (modelo 1.4).
   */
  fora: string | null;
  valores: ReadonlyMap<string, string> | undefined;
  primeiro: boolean;
  ultimo: boolean;
  rascunho: { texto: string; ancora: string } | undefined;
  onMudar: (campo: "texto" | "ancora", valor: string) => void;
  onMover: (delta: -1 | 1) => void;
  onNivel: (delta: -1 | 1) => void;
  onRemover: () => void;
  travado: boolean;
}) {
  const ancora = rascunho?.ancora ?? item.ancora ?? "";

  return (
    <li
      className={
        "flex items-start gap-2 rounded-md border border-transparent px-1 py-1 hover:border-border" +
        (fora ? " opacity-60" : "")
      }
      style={{ marginLeft: `${item.nivel * 1.5}rem` }}
    >
      <Marcador numero={numero} nivel={item.nivel} />

      <div className="min-w-0 flex-1 space-y-1">
        <CorpoDoArtigo
          item={item}
          numero={numero}
          fora={fora !== null}
          texto={rascunho?.texto ?? item.texto ?? ""}
          onMudar={onMudar}
          modo={modo}
          contexto={contexto}
          focar={focar}
          onEditar={onEditar}
        />

        <MarcasDoArtigo item={item} fora={fora} valores={valores} />

        {/* O artigo gerado não leva âncora: ele vira vários artigos, e a âncora não saberia
            para qual apontar. */}
        {item.tipo !== "gerado" && (
        <div className="flex items-center gap-2">
          <Input
            value={ancora}
            onChange={(e) => onMudar("ancora", e.target.value)}
            placeholder="âncora (opcional)"
            aria-label="Âncora para referência cruzada"
            className="h-7 w-48 text-xs"
          />
          {ancora && (
            <span className="text-xs text-muted-foreground">
              referencie com <code>{`{{item:${ancora}}}`}</code>
            </span>
          )}
          {rascunho !== undefined && <span className="text-xs text-muted-foreground">não salvo</span>}
        </div>
        )}
      </div>

      <BotoesDoArtigo
        nivel={item.nivel}
        primeiro={primeiro}
        ultimo={ultimo}
        travado={travado}
        onMover={onMover}
        onNivel={onNivel}
        onRemover={onRemover}
      />
    </li>
  );
}

/** O diálogo de colagem — sem ele, montar um edital real é clicar 300 vezes. */
function BotaoDeColagem({ onImportar }: { onImportar: (texto: string) => void }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <ClipboardPaste className="mr-1.5 h-4 w-4" />
          Colar vários
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Colar vários artigos</DialogTitle>
          <DialogDescription>
            Um artigo por linha, começando com <code>-</code>. Dois espaços de recuo criam
            um subitem, quatro criam uma alínea. <strong>Não digite os números</strong> — o
            sistema os calcula.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={12}
          className="font-mono text-xs"
          aria-label="Artigos a colar"
          placeholder={"- Primeiro artigo.\n- Segundo artigo.\n  - Subitem do segundo.\n    - alínea\n- {#laudo} Artigo com âncora."}
        />
        <DialogFooter>
          <Button
            disabled={texto.trim() === ""}
            onClick={() => {
              onImportar(texto);
              setTexto("");
              setAberto(false);
            }}
          >
            Importar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** O select de fonte do quadro — o domínio fechado, espelhando a CHECK do banco. */
function BotaoDeQuadro({ onAdicionar }: { onAdicionar: (f: QuadroFonte) => void }) {
  const [fonte, setFonte] = useState<string>("");
  return (
    <div className="flex items-center gap-1">
      <Select value={fonte} onValueChange={setFonte}>
        <SelectTrigger className="h-9 w-64" aria-label="Fonte do quadro">
          <SelectValue placeholder="+ Quadro (escolha a fonte)" />
        </SelectTrigger>
        <SelectContent>
          {QUADRO_FONTES.map((f) => (
            <SelectItem key={f.fonte} value={f.fonte}>
              {f.rotulo}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        size="sm"
        disabled={!fonte}
        onClick={() => {
          onAdicionar(fonte as QuadroFonte);
          setFonte("");
        }}
      >
        <Table2 className="mr-1.5 h-4 w-4" />
        Inserir
      </Button>
    </div>
  );
}

export interface ArtigosDoCapituloProps {
  itens: readonly ItemBruto[];
  /**
   * Chave → incluído, de TODOS os capítulos. Com ele a tela numera como o documento (E12).
   * Ausente = nenhum artigo sai, e a tela numera tudo, como antes da E12.
   */
  capitulosIncluidos?: ReadonlyMap<string, boolean>;
  /**
   * 🔵 Modelo 1.4: o mapa de `{{campo:}}`, que leva as respostas Sim/Não (`regra:<nome>`). Com
   * ele a tela tira os artigos respondidos contra, como o documento. Ausente = nenhuma regra
   * tira artigo.
   */
  valores?: ReadonlyMap<string, string>;
  /**
   * 🔵 2026-12-19: o contexto com que o DOCUMENTO resolve os marcadores (`useDocumentoDoEdital`),
   * para o modo "Valores" mostrar os mesmos números e valores da prévia. `undefined` enquanto
   * carrega — e aí o modo não abre.
   */
  contexto?: ContextoDeResolucao;
  numeroCapitulo: number | null;
  capituloChave: string;
  rascunhos: Rascunhos;
  setRascunhos: (r: Rascunhos) => void;
  onAdicionar: (tipo: "item" | "prosa" | "quadro", fonte?: QuadroFonte) => void;
  onRemover: (id: string) => void;
  onMover: (id: string, delta: -1 | 1) => void;
  onNivel: (id: string, delta: -1 | 1) => void;
  onImportar: (texto: string) => void;
  travado: boolean;
}

export function ArtigosDoCapitulo({
  itens,
  capitulosIncluidos,
  valores,
  contexto,
  numeroCapitulo,
  capituloChave,
  rascunhos,
  setRascunhos,
  onAdicionar,
  onRemover,
  onMover,
  onNivel,
  onImportar,
  travado,
}: ArtigosDoCapituloProps) {
  // 🔴 A tela numera como o documento: o artigo que sai não ocupa número aqui também, senão o
  // painel mostraria "2.4" onde o arquivo imprime "2.2". A regra é a mesma da montagem.
  const fora = foraDoDocumento(itens, capitulosIncluidos ?? new Map(), valores);
  const numeroDe = new Map(
    numerarItens(itens.filter((_, i) => fora[i] === null), numeroCapitulo).map((n) => [n.id, n.numero]),
  );
  const numerados = itens.map((item) => ({ ...item, numero: numeroDe.get(item.id) ?? "" }));

  // O modo é do capítulo: trocar de capítulo volta a "Marcadores".
  const [estadoDoModo, setEstadoDoModo] = useState<{ chave: string; modo: ModoDoTexto; focar: string | null }>({
    chave: capituloChave,
    modo: "marcadores",
    focar: null,
  });
  const mesmoCapitulo = estadoDoModo.chave === capituloChave;
  const modo: ModoDoTexto = mesmoCapitulo && contexto ? estadoDoModo.modo : "marcadores";
  const focar = mesmoCapitulo ? estadoDoModo.focar : null;
  const mudarModo = (novo: ModoDoTexto, focarId: string | null = null) =>
    setEstadoDoModo({ chave: capituloChave, modo: novo, focar: focarId });

  // O contexto vem do que está GRAVADO; a âncora em rascunho entra por cima, com o número que
  // esta tela calcula — senão `{{item:nova}}` sairia `[?item:nova]` até salvar.
  const contextoDaTela =
    contexto &&
    sobreporAncorasDoRascunho(
      contexto,
      numerados.map((item) => ({
        ancoraGravada: item.ancora ?? "",
        ancoraAtual: rascunhos[item.id]?.ancora ?? item.ancora ?? "",
        numero: item.numero,
        quadro: item.tipo === "quadro",
      })),
      capitulosIncluidos?.get(capituloChave) !== false,
    );

  const mudar = (item: ItemBruto, campo: "texto" | "ancora", valor: string) => {
    const atual = rascunhos[item.id] ?? { texto: item.texto ?? "", ancora: item.ancora ?? "" };
    setRascunhos({ ...rascunhos, [item.id]: { ...atual, [campo]: valor } });
  };

  return (
    <div className="space-y-3">
      {numerados.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Mostrar o texto com:</span>
          <div role="group" aria-label="Como mostrar o texto dos artigos" className="inline-flex rounded-md border p-0.5">
            <Button
              type="button"
              size="sm"
              variant={modo === "marcadores" ? "secondary" : "ghost"}
              aria-pressed={modo === "marcadores"}
              className="h-7 px-2 text-xs"
              onClick={() => mudarModo("marcadores")}
            >
              Marcadores
            </Button>
            <Button
              type="button"
              size="sm"
              variant={modo === "valores" ? "secondary" : "ghost"}
              aria-pressed={modo === "valores"}
              disabled={!contextoDaTela}
              className="h-7 px-2 text-xs"
              onClick={() => mudarModo("valores")}
            >
              {contextoDaTela ? "Valores" : "Valores (carregando…)"}
            </Button>
          </div>
          {modo === "valores" && <span>Somente leitura: clique num artigo para editá-lo.</span>}
        </div>
      )}

      {numerados.length === 0 ? (
        <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          Este capítulo ainda não tem nenhum artigo.
        </p>
      ) : (
        <ul className="space-y-1">
          {numerados.map((item, i) => (
            <LinhaDeArtigo
              key={item.id}
              item={item}
              numero={item.numero}
              fora={fora[i]}
              primeiro={i === 0}
              ultimo={i === numerados.length - 1}
              rascunho={rascunhos[item.id]}
              onMudar={(campo, valor) => mudar(item, campo, valor)}
              onMover={(delta) => onMover(item.id, delta)}
              onNivel={(delta) => onNivel(item.id, delta)}
              onRemover={() => onRemover(item.id)}
              travado={travado}
              valores={valores}
              modo={modo}
              contexto={contextoDaTela}
              focar={focar === item.id}
              onEditar={() => mudarModo("marcadores", item.id)}
            />
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <Button variant="outline" size="sm" disabled={travado} onClick={() => onAdicionar("item")}>
          <Plus className="mr-1.5 h-4 w-4" />
          Artigo
        </Button>
        <Button variant="outline" size="sm" disabled={travado} onClick={() => onAdicionar("prosa")}>
          <Plus className="mr-1.5 h-4 w-4" />
          Parágrafo sem número
        </Button>
        <BotaoDeQuadro onAdicionar={(f) => onAdicionar("quadro", f)} />
        <BotaoDeColagem onImportar={onImportar} />
      </div>
    </div>
  );
}
