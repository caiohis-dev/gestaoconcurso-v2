/**
 * O editor da descrição sumária e das atribuições de UM cargo — o mesmo no cadastro e no edital.
 *
 * 🔵 Extraído do `AtribuicoesDialog` em 2026-12-18 (etapa 5 de "as atribuições entram no
 * edital"). O cadastro (`/cargos`) e o edital (capítulo "Das Atribuições dos Cargos") editam
 * cópias diferentes, em tabelas diferentes, com a MESMA tela: duas cópias dela divergiriam no
 * primeiro conserto. Os dados e as ações chegam por props; quem grava é o hook de cada lado.
 *
 * - Descrição: grava ao sair do campo, e só se mudou. Esvaziar APAGA (grava `null`) — de
 *   propósito o contrário da atribuição, porque a descrição não tem botão de excluir.
 * - Editar: o texto grava ao sair do campo, e só se mudou. Esvaziar NÃO apaga — o banco
 *   recusaria (a CHECK de texto) e o texto volta, com o aviso de usar "Excluir".
 * - Ordem: subir/descer mandam a lista inteira à RPC de reordenar. A tela NÃO troca as linhas
 *   antes de o banco confirmar — a ordem mostrada é sempre a gravada.
 * - Excluir: confirmação NA LINHA, e não um AlertDialog — no cadastro o editor mora dentro de
 *   um Dialog, e empilhar camadas do Radix já custou um defeito neste repo.
 */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { idsComTroca } from "@/hooks/useCargoAtribuicoes";

export interface LinhaDeAtribuicao {
  id: string;
  texto: string;
}

/**
 * O campo, já com o texto gravado. Remonta (pela `key`) quando o gravado muda — assim, depois
 * de gravar, ele mostra o texto como o banco o guardou (aparado).
 *
 * ⚠️ Se a gravação falhar, o texto DIGITADO fica no campo: o hook já mostrou a mensagem do
 * banco, e apagar o que a pessoa escreveu seria perda calada.
 */
function TextoDaDescricao({ gravado, salvar, ocupado }: {
  gravado: string;
  salvar: (texto: string) => Promise<void>;
  ocupado: boolean;
}) {
  const [texto, setTexto] = useState(gravado);
  return (
    <Textarea
      value={texto}
      rows={3}
      disabled={ocupado}
      aria-label="Descrição sumária"
      placeholder="O que a pessoa faz, em um parágrafo, e sob quais diretrizes legais"
      onChange={(e) => setTexto(e.target.value)}
      onBlur={() => {
        if (texto.trim() !== gravado) salvar(texto).catch(() => undefined);
      }}
    />
  );
}

export function CampoDaDescricao({ descricao, isLoading, error, salvar, isSalvando, ajuda }: {
  descricao: string | null | undefined;
  isLoading: boolean;
  error: unknown;
  salvar: (texto: string) => Promise<void>;
  isSalvando: boolean;
  /** A frase de baixo: diz onde o texto vai parar (o cadastro e o edital dizem coisas diferentes). */
  ajuda: string;
}) {
  return (
    <div className="space-y-1 border-b pb-3">
      <p className="text-sm font-medium">
        Descrição sumária <span className="font-normal text-muted-foreground">(opcional)</span>
      </p>
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
      ) : error ? (
        // Falha NÃO é descrição vazia: um campo em branco aqui convidaria a reescrevê-la.
        <p className="text-sm text-destructive">Não foi possível carregar a descrição. Feche e abra de novo.</p>
      ) : (
        <>
          <TextoDaDescricao key={descricao ?? ""} gravado={descricao ?? ""} salvar={salvar} ocupado={isSalvando} />
          <p className="text-xs text-muted-foreground">{ajuda} Grava ao sair do campo; esvaziar apaga.</p>
        </>
      )}
    </div>
  );
}

function LinhaDaAtribuicao({
  atribuicao, posicao, total, ocupado, editar, excluir, mover,
}: {
  atribuicao: LinhaDeAtribuicao;
  posicao: number;
  total: number;
  ocupado: boolean;
  editar: (texto: string) => void;
  excluir: () => void;
  mover: (direcao: -1 | 1) => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [avisoVazio, setAvisoVazio] = useState(false);
  const n = posicao + 1;

  return (
    <li className="flex items-start gap-2 border-b py-2 last:border-0">
      <span className="w-6 pt-2 text-right text-sm text-muted-foreground">{n}.</span>
      <div className="flex-1 space-y-1">
        <Textarea
          defaultValue={atribuicao.texto}
          rows={2}
          aria-label={`Atribuição ${n}`}
          onBlur={(e) => {
            const v = e.target.value.trim();
            if (!v) {
              e.target.value = atribuicao.texto;
              setAvisoVazio(true);
              return;
            }
            setAvisoVazio(false);
            if (v !== atribuicao.texto) editar(v);
          }}
        />
        {avisoVazio && (
          <p className="text-xs text-destructive">
            A atribuição não pode ficar em branco — o texto voltou. Para tirá-la, use Excluir.
          </p>
        )}
        {confirmando && (
          <div className="flex items-center gap-2 text-sm">
            <span>Excluir esta atribuição?</span>
            <Button size="sm" variant="destructive" onClick={() => { setConfirmando(false); excluir(); }}>
              Excluir
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmando(false)}>Cancelar</Button>
          </div>
        )}
      </div>
      <div className="flex flex-col">
        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Subir a atribuição ${n}`}
          disabled={posicao === 0 || ocupado} onClick={() => mover(-1)}>
          <ArrowUp className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Descer a atribuição ${n}`}
          disabled={posicao === total - 1 || ocupado} onClick={() => mover(1)}>
          <ArrowDown className="h-4 w-4" />
        </Button>
      </div>
      <Button variant="ghost" size="icon" aria-label={`Excluir a atribuição ${n}`} onClick={() => setConfirmando(true)}>
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </li>
  );
}

export function ListaDeAtribuicoes({
  atribuicoes, isLoading, error, acrescentar, isAcrescentando, editar, excluir, reordenar, isReordenando,
  textoDaListaVazia = "Nenhuma atribuição cadastrada para este cargo.",
}: {
  atribuicoes: readonly LinhaDeAtribuicao[];
  isLoading: boolean;
  error: unknown;
  /** Rejeita se o banco recusar — e aí o texto fica no campo para corrigir. */
  acrescentar: (texto: string) => Promise<void>;
  isAcrescentando: boolean;
  editar: (id: string, texto: string) => void;
  excluir: (id: string) => void;
  reordenar: (ids: string[]) => void;
  isReordenando: boolean;
  textoDaListaVazia?: string;
}) {
  const [nova, setNova] = useState("");

  const enviarNova = async () => {
    if (!nova.trim()) return;
    try {
      await acrescentar(nova);
      setNova("");
    } catch {
      // o hook já avisou; o texto fica no campo para corrigir
    }
  };

  if (isLoading) {
    return <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }
  if (error) {
    // ⚠️ Falha NÃO é lista vazia: dizer "nenhuma atribuição" aqui convidaria a recadastrar.
    return <p className="text-sm text-destructive">Não foi possível carregar as atribuições. Feche e abra de novo.</p>;
  }

  return (
    <>
      <div className="max-h-[55vh] overflow-y-auto">
        {atribuicoes.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">{textoDaListaVazia}</p>
        ) : (
          <ol>
            {atribuicoes.map((a, i) => (
              <LinhaDaAtribuicao
                // A chave inclui o texto: se outra edição mudar a linha, o campo relê.
                key={`${a.id}-${a.texto}`}
                atribuicao={a}
                posicao={i}
                total={atribuicoes.length}
                ocupado={isReordenando}
                editar={(texto) => editar(a.id, texto)}
                excluir={() => excluir(a.id)}
                mover={(d) => {
                  const ids = idsComTroca(atribuicoes, a.id, d);
                  if (ids) reordenar(ids);
                }}
              />
            ))}
          </ol>
        )}
      </div>

      <div className="flex items-end gap-2 border-t pt-3">
        <Textarea
          value={nova}
          rows={2}
          onChange={(e) => setNova(e.target.value)}
          placeholder="Nova atribuição"
          aria-label="Nova atribuição"
        />
        <Button className="gap-2" disabled={!nova.trim() || isAcrescentando} onClick={enviarNova}>
          <Plus className="h-4 w-4" />
          Acrescentar
        </Button>
      </div>
    </>
  );
}
