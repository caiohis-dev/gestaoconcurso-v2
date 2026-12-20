/**
 * O quadro das provas com arrasto (etapa 4 de 7, 2026-12-18) — a segunda seção do capítulo
 * "Da Prova Objetiva".
 *
 * À esquerda, as peças: "Cargos sem prova" e todas as "Áreas" (uma área vai a várias
 * provas, então nunca sai da lista). À direita, os cartões "Prova N". Decisões do usuário:
 *  - **M** — cada soltura GRAVA NA HORA (não há rascunho, ao contrário da Alocação);
 *  - **N** — tirar da prova: o X do item OU arrastar de volta para a coluna da esquerda;
 *  - **O** — cargo arrastado de uma prova para outra MUDA direto.
 * O que cada arrasto faz é decidido por `resultadoDoArrasto` (função pura, testada sem React).
 *
 * 🔴 O quadro desenha o que foi LIDO, mais a ação que está gravando (`comAcaoEmCurso`): a peça
 * aparece no destino na hora da soltura, pulsando até a releitura, e o clone do overlay NÃO
 * volta deslizando para a origem (`dropAnimation={null}`). Antes (até 2026-12-20) ela voltava
 * para a coluna e só depois saltava para a prova — parecia que o arrasto não tinha ido.
 * Enquanto uma gravação está em curso, os arrastos ficam travados.
 *
 * Escrito do zero para Editais (não importa os componentes da Alocação), seguindo as quatro
 * armadilhas do dnd-kit 6.3.1 documentadas em `alocacao-candidatos/00-modulo.md`:
 *  1. `useDroppable` só em componente DENTRO do `DndContext` (`ColunaDasPecas`, `CartaoDaProva`);
 *  2. o clone do `DragOverlay` é visual puro (`VisualDaPeca`), sem `useDraggable`;
 *  3. `pointerWithin`, com queda para `rectIntersection` e só então `closestCenter` (ver
 *     `detectarColisao`);
 *  4. sem `transform` no nó de origem — quem se move é o clone.
 */
import { useState, type ReactNode } from "react";
import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, pointerWithin, rectIntersection,
  useDndContext, useDraggable, useDroppable, useSensor, useSensors,
  type Announcements, type CollisionDetection, type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import type { useEdicaoDasProvas } from "@/hooks/useProvasDoEdital";
import {
  cargosSemProva, comAcaoEmCurso, minimoParaAprovacao, resultadoDoArrasto, totalDaProva,
  type AreaNaProva, type DadosDasProvas, type Destino, type PecaArrastada, type ProvaDoEdital,
} from "@/lib/edital-provas";
import { BotoesDeOrdem, CampoQueGravaAoSair } from "@/components/CamposDaProvaObjetiva";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { GripVertical, Plus, Trash2, X } from "lucide-react";

type Edicao = ReturnType<typeof useEdicaoDasProvas>;
interface CargoDoQuadro { id: string; cargo_nome: string }
interface DadosDaPeca { peca: PecaArrastada; nome: string }

/**
 * Mouse e toque: onde o ponteiro está. Teclado (não há ponteiro): o destino que a peça COBRE
 * (`rectIntersection`, o padrão do próprio dnd-kit). `closestCenter` só resta para a peça
 * solta entre destinos — sozinho, ele mede centro a centro, e o cartão largo da prova perde
 * para a coluna estreita mesmo com a peça dentro dele. ⚠️ Isso é o raciocínio, NÃO uma
 * medição: no navegador (2026-12-18) as duas variantes deixaram a peça na prova certa pelo
 * teclado; a falha que motivou a troca não se reproduziu.
 */
const detectarColisao: CollisionDetection = (args) => {
  const porPonteiro = pointerWithin(args);
  if (porPonteiro.length > 0) return porPonteiro;
  const porArea = rectIntersection(args);
  return porArea.length > 0 ? porArea : closestCenter(args);
};

const lerPeca = (d: unknown): DadosDaPeca | null => (d && typeof d === "object" && "peca" in d ? (d as DadosDaPeca) : null);
const lerDestino = (d: unknown): Destino | null =>
  d && typeof d === "object" && "destino" in d ? (d as { destino: Destino }).destino : null;

const anuncios: Announcements = {
  onDragStart: ({ active }) => `Pegou ${lerPeca(active.data.current)?.nome ?? "o item"}.`,
  onDragOver: ({ over }) => (over ? `Sobre ${over.data.current?.rotulo ?? "um destino"}.` : "Fora dos destinos."),
  onDragEnd: ({ over }) => (over ? `Soltou em ${over.data.current?.rotulo ?? "um destino"}.` : "Soltou fora dos destinos."),
  onDragCancel: () => "Arrasto cancelado.",
};
const instrucoes = {
  draggable: "Para pegar, pressione espaço ou Enter. Use as setas para mover, espaço ou Enter para soltar, Esc para cancelar.",
};

/** A moldura da peça: borda e fundo (cargo no cinza claro do fundo da página, área no `muted`). */
const moldura = (tipo: PecaArrastada["tipo"]) =>
  cn("inline-flex items-center rounded-md border text-sm", tipo === "cargo" ? "bg-background" : "bg-muted");

/** O visual da peça — também é o clone do overlay, por isso não chama `useDraggable`. */
function VisualDaPeca({ nome, tipo, flutuando }: { nome: string; tipo: PecaArrastada["tipo"]; flutuando?: boolean }) {
  return (
    <span className={cn(moldura(tipo), "gap-1 px-2 py-1", flutuando && "shadow-lg ring-2 ring-primary")}>
      <GripVertical className="h-3 w-3 text-muted-foreground" />
      {nome}
    </span>
  );
}

/**
 * A peça arrastável. `acessorio` (o X de tirar da prova) fica DENTRO da moldura, mas FORA do
 * nó que recebe os `listeners`: dentro dele, o Enter no X começaria um arrasto pelo teclado,
 * e o leitor de tela acharia um botão dentro de outro.
 */
function Arrastavel({ id, peca, nome, travado, emCurso, acessorio }: {
  id: string; peca: PecaArrastada; nome: string; travado: boolean; emCurso?: boolean; acessorio?: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id, data: { peca, nome }, disabled: travado });
  return (
    <span className={cn(moldura(peca.tipo), isDragging && "opacity-40", emCurso && "animate-pulse")}>
      <span ref={setNodeRef} {...attributes} {...listeners} aria-label={`Arrastar ${nome}`}
        className={cn("inline-flex cursor-grab touch-none items-center gap-1 py-1 pl-2", acessorio ? "pr-1" : "pr-2", travado && "cursor-wait")}>
        <GripVertical className="h-3 w-3 text-muted-foreground" />
        {nome}
      </span>
      {acessorio}
    </span>
  );
}

/** A peça que o arrasto em curso carrega, e se ela pode cair neste destino. */
function usePodeSoltar(destino: Destino, areasNasProvas: readonly AreaNaProva[]) {
  const { active } = useDndContext();
  const peca = lerPeca(active?.data.current)?.peca ?? null;
  return peca !== null && resultadoDoArrasto(peca, destino, areasNasProvas).tipo !== "nada";
}

// ── A coluna das peças ────────────────────────────────────────────────────────────

function ColunaDasPecas({ dados, cargos, travado }: { dados: DadosDasProvas; cargos: CargoDoQuadro[]; travado: boolean }) {
  const destino: Destino = { tipo: "pecas" };
  const { setNodeRef, isOver } = useDroppable({ id: "pecas", data: { destino, rotulo: "a coluna das peças (tira da prova)" } });
  const acende = usePodeSoltar(destino, dados.areasNasProvas) && isOver;
  const soltos = cargosSemProva(cargos, dados.cargosNasProvas).sort((a, b) => a.cargo_nome.localeCompare(b.cargo_nome, "pt-BR"));
  return (
    <div ref={setNodeRef} role="region" aria-label="Peças"
      className={cn("space-y-4 rounded-md border border-dashed p-3", acende && "border-primary bg-primary/5")}>
      <div className="space-y-2">
        <h4 className="text-sm font-medium">Cargos sem prova</h4>
        {cargos.length === 0 ? (
          <p className="text-xs text-muted-foreground">Acrescente os cargos no capítulo Do Quadro de Cargos.</p>
        ) : soltos.length === 0 ? (
          <p className="text-xs text-muted-foreground">Todos os cargos estão em uma prova.</p>
        ) : (
          <ul className="flex flex-wrap gap-1">
            {soltos.map((c) => (
              <li key={c.id}>
                <Arrastavel id={`cargo:${c.id}`} nome={c.cargo_nome} travado={travado}
                  peca={{ tipo: "cargo", editalCargoId: c.id, vinculoId: null, provaId: null }} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="space-y-2">
        <h4 className="text-sm font-medium">Áreas</h4>
        {dados.areas.length === 0 ? (
          <p className="text-xs text-muted-foreground">Cadastre as áreas acima.</p>
        ) : (
          <ul className="flex flex-wrap gap-1">
            {dados.areas.map((a) => (
              <li key={a.id}>
                <Arrastavel id={`area:${a.id}`} nome={a.nome} travado={travado}
                  peca={{ tipo: "area", areaId: a.id, vinculoId: null, provaId: null }} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Arraste para uma prova. Para tirar da prova, arraste de volta para cá.</p>
    </div>
  );
}

// ── O cartão da prova ─────────────────────────────────────────────────────────────

function CartaoDaProva({ prova, i, ids, dados, emCurso, nomeDoCargo, edicao }: {
  prova: ProvaDoEdital; i: number; ids: string[]; dados: DadosDasProvas; emCurso: string | null;
  nomeDoCargo: (editalCargoId: string) => string; edicao: Edicao;
}) {
  const titulo = `Prova ${i + 1}`;
  const destino: Destino = { tipo: "prova", provaId: prova.id };
  const { setNodeRef, isOver } = useDroppable({ id: `prova:${prova.id}`, data: { destino, rotulo: titulo } });
  const acende = usePodeSoltar(destino, dados.areasNasProvas) && isOver;
  const travado = edicao.isAplicandoArrasto;

  const cargos = dados.cargosNasProvas.filter((c) => c.prova_id === prova.id)
    .map((c) => ({ ...c, nome: nomeDoCargo(c.edital_cargo_id) }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const posicaoDaArea = new Map(dados.areas.map((a, n) => [a.id, n]));
  const nomeDaArea = new Map(dados.areas.map((a) => [a.id, a.nome]));
  const areas = dados.areasNasProvas.filter((a) => a.prova_id === prova.id)
    .sort((a, b) => (posicaoDaArea.get(a.area_id) ?? 0) - (posicaoDaArea.get(b.area_id) ?? 0));
  const { soma, aDefinir } = totalDaProva(areas);
  const minimo = aDefinir === 0 ? minimoParaAprovacao(soma, dados.regra?.nota_corte_percentual ?? null) : null;

  return (
    <Card ref={setNodeRef} role="region" aria-label={titulo} className={cn(acende && "ring-2 ring-primary")}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 py-3">
        <CardTitle className="text-base">{titulo}</CardTitle>
        <div className="flex items-center">
          <BotoesDeOrdem nome={titulo} i={i} ids={ids} ocupado={edicao.isReordenandoProvas} reordenar={edicao.reordenarProvas} />
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Excluir ${titulo}`}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir a {titulo}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Os cargos e as áreas saem desta prova; os cargos continuam no Quadro I e as áreas no cadastro.
                  As provas seguintes são renumeradas.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => edicao.excluirProva(prova.id)}>Excluir</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="space-y-1">
          <div className="text-xs font-medium text-muted-foreground">Cargos</div>
          {cargos.length === 0 ? (
            <p className="text-muted-foreground">Arraste os cargos para cá.</p>
          ) : (
            <ul className="flex flex-wrap gap-1">
              {cargos.map((c) => (
                <li key={c.id}>
                  <Arrastavel id={`vinculo-cargo:${c.id}`} nome={c.nome} travado={travado} emCurso={c.id === emCurso}
                    peca={{ tipo: "cargo", editalCargoId: c.edital_cargo_id, vinculoId: c.id, provaId: prova.id }}
                    acessorio={
                      <Button variant="ghost" size="icon" className="mr-0.5 h-5 w-5" aria-label={`Tirar ${c.nome} da ${titulo}`}
                        disabled={travado} onClick={() => edicao.aplicarArrasto({ tipo: "tirarCargo", vinculoId: c.id })}>
                        <X className="h-3 w-3" />
                      </Button>
                    } />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-1">
          <div className="text-xs font-medium text-muted-foreground">Áreas e questões</div>
          {areas.length === 0 ? (
            <p className="text-muted-foreground">Arraste as áreas para cá.</p>
          ) : (
            <ul className="space-y-1">
              {areas.map((a) => {
                const nome = nomeDaArea.get(a.area_id) ?? "(área)";
                return (
                  <li key={a.id} className="flex items-center gap-2">
                    <span className="flex-1">
                      <Arrastavel id={`vinculo-area:${a.id}`} nome={nome} travado={travado} emCurso={a.id === emCurso}
                        peca={{ tipo: "area", areaId: a.area_id, vinculoId: a.id, provaId: prova.id }} />
                    </span>
                    <CampoQueGravaAoSair type="number" min={1} className="h-8 w-24" placeholder="a definir" disabled={a.id === emCurso}
                      rotulo={`Questões de ${nome} na ${titulo}`}
                      valor={a.quantidade_questoes === null ? "" : String(a.quantidade_questoes)}
                      gravar={(texto) => {
                        const quantidade = texto.trim() === "" ? null : Number(texto);
                        if (quantidade !== null && Number.isNaN(quantidade)) return Promise.reject(new Error("número inválido"));
                        return edicao.salvarQuestoes({ vinculoId: a.id, quantidade });
                      }} />
                    <span className="w-16 text-xs text-muted-foreground">questões</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Tirar ${nome} da ${titulo}`}
                      disabled={travado} onClick={() => edicao.aplicarArrasto({ tipo: "tirarArea", vinculoId: a.id })}>
                      <X className="h-3 w-3" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {areas.length > 0 && (
          <p className="font-medium">
            Total: {soma} questões
            {aDefinir > 0 && <span className="font-normal text-amber-700"> · {aDefinir === 1 ? "1 área" : `${aDefinir} áreas`} sem número de questões</span>}
            {minimo !== null && soma > 0 && <span className="font-normal text-muted-foreground"> · aprovação a partir de {minimo} acertos</span>}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ── O quadro ──────────────────────────────────────────────────────────────────────

export function QuadroDasProvas({ dados, cargos, edicao }: { dados: DadosDasProvas; cargos: CargoDoQuadro[]; edicao: Edicao }) {
  const [arrastando, setArrastando] = useState<DadosDaPeca | null>(null);
  const sensors = useSensors(
    // Distância mínima: sem ela, um clique (no X, no campo) já dispararia arrasto.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 100, tolerance: 5 } }),
    useSensor(KeyboardSensor),
  );
  const ids = dados.provas.map((p) => p.id);
  const nomes = new Map(cargos.map((c) => [c.id, c.cargo_nome]));
  const nomeDoCargo = (id: string) => nomes.get(id) ?? "(cargo)";

  // O que se DESENHA: o lido mais a ação gravando. As decisões (`aoSoltar`) usam só o lido.
  const { dados: vistos, emCurso } = edicao.arrastoEmCurso
    ? comAcaoEmCurso(dados, edicao.arrastoEmCurso)
    : { dados, emCurso: null };

  const aoComecar = (e: DragStartEvent) => setArrastando(lerPeca(e.active.data.current));
  const aoSoltar = (e: DragEndEvent) => {
    setArrastando(null);
    const acao = resultadoDoArrasto(lerPeca(e.active.data.current)?.peca ?? null, lerDestino(e.over?.data.current), dados.areasNasProvas);
    if (acao.tipo !== "nada") edicao.aplicarArrasto(acao);
  };

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Provas</h3>
        <div className="flex items-center gap-3">
          {edicao.isAplicandoArrasto && <span className="text-xs text-muted-foreground" role="status">Gravando…</span>}
          <Button size="sm" className="gap-2" disabled={edicao.isAcrescentandoProva} onClick={() => edicao.acrescentarProva()}>
            <Plus className="h-4 w-4" /> Nova prova
          </Button>
        </div>
      </div>
      <DndContext sensors={sensors} collisionDetection={detectarColisao} onDragStart={aoComecar} onDragEnd={aoSoltar}
        onDragCancel={() => setArrastando(null)} accessibility={{ announcements: anuncios, screenReaderInstructions: instrucoes }}>
        <div className="grid items-start gap-4 md:grid-cols-[16rem_1fr]">
          <ColunaDasPecas dados={vistos} cargos={cargos} travado={edicao.isAplicandoArrasto} />
          <div className="space-y-3">
            {dados.provas.length === 0
              ? <p className="text-sm text-muted-foreground">Nenhuma prova criada.</p>
              : dados.provas.map((p, i) => (
                <CartaoDaProva key={p.id} prova={p} i={i} ids={ids} dados={vistos} emCurso={emCurso} nomeDoCargo={nomeDoCargo} edicao={edicao} />
              ))}
          </div>
        </div>
        {/* Sem animação de soltura: a padrão leva o clone de volta à ORIGEM, e a peça parecia não ter ido. */}
        <DragOverlay dropAnimation={null}>
          {arrastando && <VisualDaPeca nome={arrastando.nome} tipo={arrastando.peca.tipo} flutuando />}
        </DragOverlay>
      </DndContext>
    </section>
  );
}
