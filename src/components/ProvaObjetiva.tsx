/**
 * O painel do capítulo "Da Prova Objetiva" (etapa 3 de 7, 2026-12-18).
 *
 * Três partes, nesta ordem (decisão L: a regra geral fica embaixo):
 *  1. **Áreas de prova** do edital — as colunas do Quadro II, na ordem do cadastro.
 *  2. **Provas** — "Prova N" é a posição; subir/descer renumera (decisão F). Cargos e áreas
 *     entram por ARRASTO (etapa 4), no `QuadroDasProvas.tsx`; o total é a soma (decisão C).
 *  3. **Regra geral do concurso** — uma por edital, valendo para todas as provas (decisão B).
 *
 * 🔴 Nada aqui reimplementa regra do banco: nome repetido, área em uso, tempo maior que a
 * duração — quem recusa é o banco, e a mensagem dele chega traduzida (`mensagemErroProva`).
 * A ordem também: a tela só mostra a ordem nova depois que o banco a confirmou.
 *
 * Substituiu a `MatrizDaProva` (por cargo) neste capítulo; ela e as tabelas dela saíram na
 * etapa 6 (2026-12-18).
 */
import { useState } from "react";
import { useEditalCargos } from "@/hooks/useEditalCargos";
import { useEdicaoDasProvas, useProvasDoEdital } from "@/hooks/useProvasDoEdital";
import type { AreaDoEdital, RegraDaProvaObjetiva } from "@/lib/edital-provas";
import { SimNao } from "@/components/ChavesDoEdital";
import { BotoesDeOrdem, CampoQueGravaAoSair } from "@/components/CamposDaProvaObjetiva";
import { QuadroDasProvas } from "@/components/QuadroDasProvas";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

type Edicao = ReturnType<typeof useEdicaoDasProvas>;

// ── 1. Áreas ─────────────────────────────────────────────────────────────────────

function LinhaDaArea({ area, i, ids, edicao }: { area: AreaDoEdital; i: number; ids: string[]; edicao: Edicao }) {
  const [confirmando, setConfirmando] = useState(false);
  return (
    <li className="flex items-center gap-1">
      <span className="w-6 text-right text-sm text-muted-foreground">{i + 1}.</span>
      <CampoQueGravaAoSair className="flex-1" rotulo={`Área ${i + 1}`} valor={area.nome}
        gravar={(nome) => edicao.renomearArea({ id: area.id, nome })} />
      <BotoesDeOrdem nome={area.nome} i={i} ids={ids} ocupado={edicao.isReordenandoAreas} reordenar={edicao.reordenarAreas} />
      {confirmando ? (
        <span className="flex items-center gap-1">
          <Button variant="destructive" size="sm" onClick={() => { setConfirmando(false); edicao.excluirArea(area.id); }}>
            Excluir {area.nome}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirmando(false)}>Cancelar</Button>
        </span>
      ) : (
        <Button variant="ghost" size="icon" aria-label={`Excluir ${area.nome}`} onClick={() => setConfirmando(true)}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      )}
    </li>
  );
}

function AreasDeProva({ areas, edicao }: { areas: AreaDoEdital[]; edicao: Edicao }) {
  const [nova, setNova] = useState("");
  const ids = areas.map((a) => a.id);
  const acrescentar = async () => {
    try { await edicao.acrescentarArea(nova); setNova(""); } catch { /* o toast do hook avisa; o texto fica para corrigir */ }
  };
  return (
    <section className="space-y-2">
      <h3 className="font-medium">Áreas de prova</h3>
      <p className="text-xs text-muted-foreground">A ordem aqui é a das colunas do quadro das provas no edital.</p>
      {areas.length === 0
        ? <p className="text-sm text-muted-foreground">Nenhuma área cadastrada.</p>
        : <ul className="space-y-1">{areas.map((a, i) => <LinhaDaArea key={a.id} area={a} i={i} ids={ids} edicao={edicao} />)}</ul>}
      <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void acrescentar(); }}>
        <Input aria-label="Nova área" placeholder="Nova área (ex.: Língua Portuguesa)" value={nova}
          onChange={(e) => setNova(e.target.value)} />
        <Button type="submit" className="gap-2" disabled={!nova.trim() || edicao.isAcrescentandoArea}>
          <Plus className="h-4 w-4" /> Acrescentar
        </Button>
      </form>
    </section>
  );
}

// ── 2. Provas: o quadro de arrasto mora em `QuadroDasProvas.tsx` ─────────────────

// ── 3. Regra geral ───────────────────────────────────────────────────────────────

type Gravar = (campo: Partial<RegraDaProvaObjetiva>) => Promise<unknown>;
// Cada campo grava pela CHAVE da coluna — o teste do catálogo de campos lê isso no fonte.
const CAMPOS_NUMERICOS: {
  rotulo: string; passo?: string; ler: (r: RegraDaProvaObjetiva) => number | null; gravar: (g: Gravar, v: number | null) => Promise<unknown>;
}[] = [
  { rotulo: "Duração (min)", ler: (r) => r.duracao_minutos, gravar: (g, v) => g({ duracao_minutos: v }) },
  {
    rotulo: "Permanência mínima (min)", ler: (r) => r.tempo_minimo_permanencia_minutos,
    gravar: (g, v) => g({ tempo_minimo_permanencia_minutos: v }),
  },
  {
    rotulo: "Levar o caderno após (min)", ler: (r) => r.tempo_minimo_levar_caderno_minutos,
    gravar: (g, v) => g({ tempo_minimo_levar_caderno_minutos: v }),
  },
  {
    rotulo: "Nota de corte (%)", passo: "0.01", ler: (r) => r.nota_corte_percentual,
    gravar: (g, v) => g({ nota_corte_percentual: v }),
  },
];

function RegraGeral({ regra, edicao }: { regra: RegraDaProvaObjetiva | null; edicao: Edicao }) {
  return (
    <section className="space-y-2">
      <h3 className="font-medium">Regra geral do concurso</h3>
      <p className="text-xs text-muted-foreground">Vale para todas as provas deste edital.</p>
      <div className="grid gap-3 sm:grid-cols-4">
        {CAMPOS_NUMERICOS.map(({ rotulo, passo, ler, gravar }) => {
          const atual = regra ? ler(regra) : null;
          return (
            <label key={rotulo} className="text-sm">
              {rotulo}
              <CampoQueGravaAoSair type="number" step={passo ?? "1"} rotulo={rotulo}
                valor={atual == null ? "" : String(atual)}
                gravar={(texto) => {
                  const valor = texto.trim() === "" ? null : Number(texto);
                  if (valor !== null && Number.isNaN(valor)) return Promise.reject(new Error("número inválido"));
                  return gravar(edicao.salvarRegra, valor);
                }} />
            </label>
          );
        })}
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span>Pode zerar uma área?</span>
        <SimNao rotulo="Pode zerar uma área?" valor={regra?.permite_zerar_area}
          gravar={(v) => edicao.salvarRegra({ permite_zerar_area: v })} />
      </div>
    </section>
  );
}

// ── O painel ─────────────────────────────────────────────────────────────────────

export function ProvaObjetiva({ editalId }: { editalId: string }) {
  const { dados, error } = useProvasDoEdital(editalId);
  const { cargosDoEdital, isLoading: carregandoCargos, error: erroCargos } = useEditalCargos(editalId);
  const edicao = useEdicaoDasProvas(editalId);

  const falha = error ?? erroCargos;
  if (falha) {
    return (
      <p className="text-sm text-destructive">
        Não foi possível carregar a prova objetiva: {(falha as Error).message}. Recarregue a página.
      </p>
    );
  }
  if (!dados || carregandoCargos) return <p className="text-sm text-muted-foreground">Carregando a prova objetiva…</p>;

  return (
    <div className="space-y-6">
      <AreasDeProva areas={dados.areas} edicao={edicao} />
      <QuadroDasProvas dados={dados} cargos={cargosDoEdital} edicao={edicao} />
      <RegraGeral regra={dados.regra} edicao={edicao} />
    </div>
  );
}
