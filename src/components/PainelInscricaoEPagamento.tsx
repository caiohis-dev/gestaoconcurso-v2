/**
 * Capítulo `inscricao_e_pagamento` — o valor do boleto por cargo e os canais de atendimento.
 *
 * 🔴 **UM PAINEL POR CAPÍTULO, desde 2026-12-17.** Até então um componente só
 * (`InscricaoTaxasEIsencao`) servia às duas chaves, e o capítulo de isenção mostrava a
 * tabela "Valor do boleto, por cargo" — dado que ele NÃO publica (o valor sai só no item
 * `valor_do_boleto` do capítulo de inscrição) — enquanto o de inscrição mostrava os critérios
 * de isenção. Cada aviso saía duas vezes. A divisão segue o que cada modelo publica:
 *
 * | capítulo | painel | o que o texto usa |
 * |---|---|---|
 * | `inscricao_e_pagamento` | `PainelInscricaoEPagamento`: taxas + canais | valor do boleto; posto presencial |
 * | `isencao_taxa` | `PainelIsencaoDaTaxa`: critérios + config | mínimo de doações, limite de envelopes (`edital-campos.ts` diz `ondeSePreenche: "isencao_taxa"`) |
 *
 * ⚠️ Os CANAIS são citados por vários capítulos (o 002 repete a sede em quatro finalidades),
 * mas se CADASTRAM num lugar só — aqui, no de inscrição. O painel de isenção aponta para lá.
 *
 * 🔴 **A taxa é por CARGO, e o sistema SUGERE pelo nível.** Medido nos três editais: 100
 * para superior, 80 para médio/técnico. Mas são 6 pontos com 2 valores — correlação, não
 * regra do documento. Por isso o botão "sugerir" propõe e o usuário decide, no mesmo
 * desenho do Quadro I.
 *
 * ⚠️ **Nada aqui defere isenção.** O capítulo DESCREVE a regra que sai no edital; quem
 * analisa o pedido do candidato é a banca. Isenção é a porta de fraude mais visada de um
 * concurso, e não há validação automática nenhuma neste módulo.
 */import { useState } from "react";
import { useEditalCargos } from "@/hooks/useEditalCargos";
import { useCargos } from "@/hooks/useCargos";
import { useInscricao, type CanalGravado } from "@/hooks/useInscricao";
import {
  conferirInscricaoEPagamento, taxaSugerida, TIPOS_DE_CANAL, type CargoComTaxa,
} from "@/lib/edital-inscricao";
import { cargosComTaxa } from "@/lib/edital-conferencias";
import { AvisosDoPainel } from "@/components/AvisosDoPainel";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Banknote, Contact } from "lucide-react";

const num = (v: string) => (v.trim() === "" ? null : Number(v));

function Taxas({
  cargos, salvarCargo,
}: {
  cargos: CargoComTaxa[];
  salvarCargo: (p: { id: string; taxa_inscricao: number | null }) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Banknote className="h-4 w-4" />
          Valor do boleto, por cargo
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {cargos.length === 0 && (
          <p className="text-sm text-muted-foreground">
            A taxa é por cargo. Acrescente os cargos no capítulo{" "}
            <strong>Do Quadro de Cargos</strong> primeiro.
          </p>
        )}
        {cargos.map((c) => {
          const sugerida = taxaSugerida(c.escolaridade_minima);
          return (
            <div key={c.edital_cargo_id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="min-w-[14rem] flex-1 font-medium">{c.nome}</span>
              <span className="w-28 text-xs text-muted-foreground">
                {c.escolaridade_minima ?? "nível não declarado"}
              </span>
              <span className="text-xs text-muted-foreground">R$</span>
              <Input className="w-28" type="number" step="0.01"
                defaultValue={c.taxa_inscricao ?? ""}
                aria-label={`Taxa de inscrição de ${c.nome}`}
                onBlur={(e) =>
                  salvarCargo({ id: c.edital_cargo_id, taxa_inscricao: num(e.target.value) })
                } />
              {/* 🔴 Só existe quando há nível declarado. Para nível não medido a sugestão
                  é `null`, e um botão que propusesse um chute seria aceito sem conferência
                  — e o boleto sairia errado. */}
              {sugerida !== null && c.taxa_inscricao !== sugerida && (
                <Button variant="ghost" size="sm" className="text-xs"
                  aria-label={`Sugerir a taxa de ${c.nome}`}
                  onClick={() => salvarCargo({ id: c.edital_cargo_id, taxa_inscricao: sugerida })}>
                  sugerir R$ {sugerida}
                </Button>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function Canais({
  canais, salvarCanal, removerCanal,
}: {
  canais: CanalGravado[];
  salvarCanal: ReturnType<typeof useInscricao>["salvarCanal"];
  removerCanal: (id: string) => void;
}) {
  const [novo, setNovo] = useState({ tipo: "POSTO_PRESENCIAL", rotulo: "" });
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Contact className="h-4 w-4" />
          Canais de atendimento — {canais.length}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {/* 🔵 O canal é cadastrado UMA vez e citado por vários capítulos. No Edital 002 a
            mesma sede da FEVRE aparece em quatro finalidades — isenção, laudo PCD,
            autodeclaração e títulos —, e cada repetição digitada à mão é uma chance de
            divergir. O tipo é o MEIO; a finalidade vai no rótulo. */}
        {canais.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 text-sm">
            <Select value={c.tipo_canal} onValueChange={(v) => salvarCanal({ id: c.id, tipo_canal: v })}>
              <SelectTrigger className="w-40" aria-label={`Tipo do canal ${c.rotulo}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_DE_CANAL.map((t) => (
                  <SelectItem key={t.tipo} value={t.tipo}>{t.rotulo}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input className="w-48" defaultValue={c.rotulo} placeholder="Para que serve"
              aria-label={`Rótulo do canal ${c.rotulo}`}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v && v !== c.rotulo) salvarCanal({ id: c.id, rotulo: v });
              }} />
            <Input className="min-w-[14rem] flex-1" defaultValue={c.endereco ?? ""}
              placeholder="Endereço, e-mail ou telefone"
              aria-label={`Endereço do canal ${c.rotulo}`}
              onBlur={(e) => salvarCanal({ id: c.id, endereco: e.target.value.trim() || null })} />
            <Input className="w-40" defaultValue={c.horario_funcionamento ?? ""}
              placeholder="Horário"
              aria-label={`Horário do canal ${c.rotulo}`}
              onBlur={(e) => salvarCanal({ id: c.id, horario_funcionamento: e.target.value.trim() || null })} />
            <Button variant="ghost" size="icon" aria-label={`Remover o canal ${c.rotulo}`}
              onClick={() => removerCanal(c.id)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ))}

        <div className="flex items-center gap-2 border-t pt-3">
          <Select value={novo.tipo} onValueChange={(v) => setNovo({ ...novo, tipo: v })}>
            <SelectTrigger className="w-40" aria-label="Tipo do novo canal"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TIPOS_DE_CANAL.map((t) => (
                <SelectItem key={t.tipo} value={t.tipo}>{t.rotulo}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input className="flex-1" value={novo.rotulo}
            onChange={(e) => setNovo({ ...novo, rotulo: e.target.value })}
            placeholder="Para que serve (ex.: Entrega de envelopes)"
            aria-label="Rótulo do novo canal" />
          <Button className="gap-2" disabled={!novo.rotulo.trim()}
            onClick={() => {
              salvarCanal({ tipo_canal: novo.tipo, rotulo: novo.rotulo.trim(), ordem: canais.length });
              setNovo({ tipo: "POSTO_PRESENCIAL", rotulo: "" });
            }}>
            <Plus className="h-4 w-4" />
            Acrescentar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/** Capítulo `inscricao_e_pagamento`: o valor do boleto por cargo e os canais de atendimento. */
export function PainelInscricaoEPagamento({ editalId }: { editalId: string }) {
  const { cargosDoEdital, salvar: salvarCargo } = useEditalCargos(editalId);
  const { cargos } = useCargos();
  const { canais, emailDaVistaDeProva, isLoading, salvarCanal, removerCanal } = useInscricao(editalId);

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando o capítulo…</p>;

  // A MESMA entrada que o portão da exportação monta — ver `edital-conferencias.ts`.
  const comTaxa: CargoComTaxa[] = cargosComTaxa(cargosDoEdital, cargos);
  const avisos = conferirInscricaoEPagamento({ cargos: comTaxa, canais, emailDaVistaDeProva });

  return (
    <div className="space-y-4">
      <Taxas
        cargos={comTaxa}
        salvarCargo={(p) => {
          const ec = cargosDoEdital.find((x) => x.id === p.id);
          if (ec) salvarCargo({ cargo_id: ec.cargo_id, taxa_inscricao: p.taxa_inscricao });
        }}
      />
      <Canais canais={canais} salvarCanal={salvarCanal} removerCanal={removerCanal} />
      <AvisosDoPainel avisos={avisos} />
    </div>
  );
}
