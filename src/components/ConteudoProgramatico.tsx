/**
 * O conteúdo programático — o Anexo de ementas.
 *
 * 🎯 **O indicador de cobertura é a peça central**, e é o que o roadmap pedia: quais áreas
 * da prova de cada cargo JÁ têm ementa e quais não — é o que impede o anexo sair incompleto.
 *
 * 🔵 **Desde 2026-12-18 (etapa 6 da Prova Objetiva nova) a ementa ESCOLHE a área** de prova
 * (`area_id`), em vez de digitar um nome. O `LESGISLAÇÃO DO SUS` do Edital 003 — o anexo
 * descrevendo uma disciplina de nome diferente da que a prova cobrava — ficou impossível.
 * A lista segue a ordem das áreas no cadastro (decisão V), como o anexo.
 */
import { useState } from "react";
import { useEditalCargos } from "@/hooks/useEditalCargos";
import { useProvasDoEdital } from "@/hooks/useProvasDoEdital";
import { useConteudoProgramatico, type EmentaGravada } from "@/hooks/useConteudoProgramatico";
import {
  conferirConteudo, coberturaPorCargo, cargosNasProvas, type CargoNaProva,
} from "@/lib/edital-conteudo";
import { ordenarEmentas } from "@/lib/edital-documento";
import { nomeDoCargo as nomeNoEdital } from "@/lib/edital-conferencias";
import type { AreaDoEdital } from "@/lib/edital-provas";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, AlertTriangle, CircleAlert, BookOpen, Check, X } from "lucide-react";

const TODOS = "__todos__";

/** 🎯 Quais áreas da prova de cada cargo já têm ementa — o que impede o anexo sair incompleto. */
function Cobertura({
  cargos, ementas, nomeDaArea,
}: { cargos: CargoNaProva[]; ementas: EmentaGravada[]; nomeDaArea: (id: string) => string }) {
  const cobertura = coberturaPorCargo(cargos, ementas, nomeDaArea);
  if (cobertura.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        A cobertura é conferida contra as provas. Monte as provas no capítulo{" "}
        <strong>Da Prova Objetiva</strong> para o sistema saber quais áreas o anexo precisa
        descrever.
      </p>
    );
  }
  return (
    <div className="space-y-1 text-xs">
      {cobertura.map((c) => (
        <div key={c.cargo_id} className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{c.nomeDoCargo}</span>
          {c.comEmenta.map((d) => (
            <span key={d} className="flex items-center gap-1 rounded bg-muted px-1.5 py-0.5">
              <Check className="h-3 w-3" /> {d}
            </span>
          ))}
          {c.semEmenta.map((d) => (
            <span key={d} className="flex items-center gap-1 rounded bg-destructive/10 px-1.5 py-0.5 text-destructive">
              <X className="h-3 w-3" /> {d}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function LinhaDeEmenta({
  e, areas, nomeDaArea, cargos, nomeDoCargo, salvar, remover,
}: {
  e: EmentaGravada;
  areas: readonly AreaDoEdital[];
  nomeDaArea: (id: string) => string;
  cargos: { id: string; nome: string }[];
  nomeDoCargo: (id: string) => string;
  salvar: ReturnType<typeof useConteudoProgramatico>["salvar"];
  remover: (id: string) => void;
}) {
  return (
    <li className="space-y-1 rounded-md border p-2">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={e.area_id} onValueChange={(v) => { if (v !== e.area_id) salvar({ id: e.id, area_id: v }); }}>
          <SelectTrigger className="min-w-[14rem] flex-1 font-medium" aria-label={`Área da ementa de ${nomeDaArea(e.area_id)}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {areas.map((a) => <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>)}
          </SelectContent>
        </Select>
        {/* 🔴 Escolha EXPLÍCITA: o banco recusa a linha sem ela (`chk_conteudo_escopo`),
            para que "vale para todos" não se confunda com "esqueci de escolher". */}
        <Select
          value={e.aplica_a_todos_os_cargos ? TODOS : (e.cargo_id ?? TODOS)}
          onValueChange={(v) =>
            salvar({ id: e.id, cargo_id: v === TODOS ? null : v, aplica_a_todos_os_cargos: v === TODOS })
          }
        >
          <SelectTrigger className="w-56" aria-label={`Escopo da ementa de ${nomeDaArea(e.area_id)}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Comum a todos os cargos</SelectItem>
            {cargos.map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="icon" aria-label={`Remover a ementa de ${nomeDaArea(e.area_id)}`}
          onClick={() => remover(e.id)}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
      {/* ⚠️ Textarea simples: a ementa é texto corrido em parágrafos nos três editais, não
          lista numerada. Não usa o mecanismo de itens da fatia 1 nem inventa uma segunda
          sintaxe de lista — era a pergunta aberta do roadmap. */}
      <Textarea rows={4} className="text-sm" defaultValue={e.texto_ementa}
        aria-label={`Ementa de ${nomeDaArea(e.area_id)}`}
        onBlur={(ev) => {
          const v = ev.target.value.trim();
          if (v && v !== e.texto_ementa) salvar({ id: e.id, texto_ementa: v });
        }} />
      {e.cargo_id && (
        <p className="text-xs text-muted-foreground">só para {nomeDoCargo(e.cargo_id)}</p>
      )}
    </li>
  );
}

export function ConteudoProgramatico({ editalId }: { editalId: string }) {
  const { cargosDoEdital, isLoading: carregandoCargos } = useEditalCargos(editalId);
  const { dados: provas } = useProvasDoEdital(editalId);
  const { ementas, isLoading, salvar, remover, isSalvando } = useConteudoProgramatico(editalId);
  const [novo, setNovo] = useState({ area: "", escopo: TODOS });

  // 🔴 As provas fazem parte da espera: sem elas a cobertura diria "monte as provas" e o
  // portão desta tela acusaria toda ementa de fora da prova — "vazio enquanto carrega".
  if (isLoading || carregandoCargos || !provas) {
    return <p className="text-sm text-muted-foreground">Carregando as ementas…</p>;
  }

  // 🔴 O nome que o EDITAL guarda, nunca o do catálogo (decisão do usuário, 2026-12-18).
  const nomeDoCargo = (id: string) => nomeNoEdital(cargosDoEdital, id);
  const listaDeCargos = cargosDoEdital.map((ec) => ({
    id: ec.cargo_id, nome: nomeDoCargo(ec.cargo_id),
  }));
  const nomes = new Map(provas.areas.map((a) => [a.id, a.nome]));
  const nomeDaArea = (id: string) => nomes.get(id) ?? "(área removida)";

  // A MESMA entrada que o portão da exportação monta — ver `edital-conferencias.ts`.
  const cargos = cargosNasProvas(provas, cargosDoEdital);
  const avisos = conferirConteudo({ ementas, provas, cargosDoEdital });
  const ordenadas = ordenarEmentas(ementas, provas.areas, (id) => nomeDoCargo(id));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BookOpen className="h-4 w-4" />
          Conteúdo programático — {ementas.length} ementa(s)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Cobertura cargos={cargos} ementas={ementas} nomeDaArea={nomeDaArea} />

        {ordenadas.length > 0 && (
          <ul className="space-y-2">
            {ordenadas.map((e) => (
              <LinhaDeEmenta key={e.id} e={e} areas={provas.areas} nomeDaArea={nomeDaArea}
                cargos={listaDeCargos} nomeDoCargo={nomeDoCargo} salvar={salvar} remover={remover} />
            ))}
          </ul>
        )}

        {provas.areas.length === 0 ? (
          <p className="border-t pt-3 text-xs text-muted-foreground">
            Cadastre as áreas de prova no capítulo <strong>Da Prova Objetiva</strong> — cada ementa descreve uma área.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <Select value={novo.area} onValueChange={(v) => setNovo({ ...novo, area: v })}>
              <SelectTrigger className="min-w-[12rem] flex-1" aria-label="Área da nova ementa">
                <SelectValue placeholder="Escolha a área" />
              </SelectTrigger>
              <SelectContent>
                {provas.areas.map((a) => <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={novo.escopo} onValueChange={(v) => setNovo({ ...novo, escopo: v })}>
              <SelectTrigger className="w-56" aria-label="Escopo da nova ementa"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Comum a todos os cargos</SelectItem>
                {listaDeCargos.map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
              </SelectContent>
            </Select>
            {/* 🔴 Nasce com um texto de partida, e NÃO é placeholder inventado: o banco
                recusa ementa em branco (`chk_conteudo_ementa`), e a frase diz o que fazer em
                vez de fingir conteúdo. Quem abrir o anexo sem preencher vê a instrução. */}
            <Button className="gap-2" disabled={!novo.area || isSalvando}
              onClick={() => {
                salvar({
                  area_id: novo.area,
                  texto_ementa: "Descreva aqui o programa desta área.",
                  cargo_id: novo.escopo === TODOS ? null : novo.escopo,
                  aplica_a_todos_os_cargos: novo.escopo === TODOS,
                });
                setNovo({ area: "", escopo: TODOS });
              }}>
              <Plus className="h-4 w-4" />
              Acrescentar
            </Button>
          </div>
        )}

        {avisos.length > 0 && (
          <ul className="space-y-1 text-xs">
            {avisos.map((a, i) => (
              <li key={i} className={`flex items-start gap-1 ${a.severidade === "erro" ? "text-destructive" : "text-amber-700"}`}>
                {a.severidade === "erro"
                  ? <CircleAlert className="mt-0.5 h-3 w-3 shrink-0" />
                  : <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />}
                {a.mensagem}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
