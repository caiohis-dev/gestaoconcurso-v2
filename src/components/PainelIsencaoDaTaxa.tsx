/**
 * Capítulo `isencao_taxa` — os critérios de isenção da taxa e as regras de entrega.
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
 */import { useInscricao, type CriterioGravado } from "@/hooks/useInscricao";
import { conferirIsencao, CRITERIOS_DE_ISENCAO, type TipoCriterioIsencao } from "@/lib/edital-inscricao";
import { AvisosDoPainel } from "@/components/AvisosDoPainel";
import { Input } from "@/components/ui/input";
import { ChaveOtimista, SimNao } from "@/components/ChavesDoEdital";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Ticket } from "lucide-react";

const num = (v: string) => (v.trim() === "" ? null : Number(v));

function Isencao({
  criterios, config, salvarCriterio, salvarCriterioAsync, removerCriterioAsync, salvarConfig, salvarConfigAsync,
}: {
  salvarCriterioAsync: ReturnType<typeof useInscricao>["salvarCriterioAsync"];
  removerCriterioAsync: ReturnType<typeof useInscricao>["removerCriterioAsync"];
  salvarConfigAsync: ReturnType<typeof useInscricao>["salvarConfigAsync"];
  criterios: CriterioGravado[];
  config: ReturnType<typeof useInscricao>["config"];
  salvarCriterio: ReturnType<typeof useInscricao>["salvarCriterio"];
  salvarConfig: ReturnType<typeof useInscricao>["salvarConfig"];
}) {
  const ligado = (tipo: TipoCriterioIsencao) => criterios.find((c) => c.tipo_criterio === tipo);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Ticket className="h-4 w-4" />
          Critérios de isenção da taxa
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* ⚠️ TRÊS critérios, e são os que os três editais publicam — palavra por palavra.
            O esboço do roadmap propunha quatro, separando doador de sangue de REDOME; o
            documento os junta numa alínea só, sob a mesma lei municipal. */}
        {CRITERIOS_DE_ISENCAO.map((def) => {
          const c = ligado(def.tipo);
          return (
            <div key={def.tipo} className="space-y-2 border-b pb-3 last:border-0">
              <label className="flex items-center gap-2 text-sm">
                {/* Presença de linha: sempre sim ou não — chave, não Sim/Não. Bloqueada enquanto
                    grava: o clique duplo criava o critério duas vezes (e o banco recusava). */}
                <ChaveOtimista
                  valor={!!c}
                  rotulo={def.rotulo}
                  gravar={(v) =>
                    v
                      ? salvarCriterioAsync({
                          tipo_criterio: def.tipo,
                          lei_referencia: def.leiPadrao,
                          minimo_doacoes_sangue_12m: def.tipo === "DOADOR_SANGUE_OU_MEDULA" ? 3 : null,
                          redome_exige_ano_vigente: def.tipo === "DOADOR_SANGUE_OU_MEDULA" ? true : null,
                          ordem: criterios.length,
                        })
                      : c ? removerCriterioAsync(c.id) : Promise.resolve()}
                />
                {def.rotulo}
              </label>

              {c && (
                <div className="ml-10 space-y-2">
                  <Input defaultValue={c.lei_referencia ?? ""}
                    placeholder="Lei que fundamenta o critério"
                    aria-label={`Lei do critério ${def.rotulo}`}
                    onBlur={(e) => salvarCriterio({ id: c.id, lei_referencia: e.target.value.trim() || null })} />

                  {def.tipo === "DOADOR_SANGUE_OU_MEDULA" && (
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <label className="flex items-center gap-2">
                        Mínimo de doações em 12 meses
                        <Input className="w-20" type="number" defaultValue={c.minimo_doacoes_sangue_12m ?? ""}
                          aria-label="Mínimo de doações em 12 meses"
                          onBlur={(e) => salvarCriterio({ id: c.id, minimo_doacoes_sangue_12m: num(e.target.value) })} />
                      </label>
                      {/* ⚠️ É o parâmetro que de fato VARIA: o 003 e o 004 exigem carteira
                          emitida no ano vigente; o 002 não. */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <SimNao rotulo="REDOME exige carteira do ano vigente" valor={c.redome_exige_ano_vigente}
                          gravar={(v) => salvarCriterioAsync({ id: c.id, redome_exige_ano_vigente: v })} />
                        carteira do REDOME emitida no ano vigente
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <div className="flex flex-wrap items-center gap-4 pt-1">
          {/* 🔴 O parâmetro que DIVERGE entre os três: o 003 e o 004 exigem procedimentos
              independentes por cargo; o 002 não tem a cláusula. */}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <SimNao rotulo="A documentação vale para um cargo apenas" valor={config?.documentacao_isencao_vale_para_um_cargo}
              gravar={(v) => salvarConfigAsync({ documentacao_isencao_vale_para_um_cargo: v })} />
            A documentação vale para um cargo apenas
          </div>
          <label className="flex items-center gap-2 text-sm">
            Limite de envelopes por candidato
            <Input className="w-20" type="number" defaultValue={config?.limite_envelopes_por_candidato ?? ""}
              aria-label="Limite de envelopes por candidato"
              onBlur={(e) => salvarConfig({ limite_envelopes_por_candidato: num(e.target.value) })} />
          </label>
        </div>
      </CardContent>
    </Card>
  );
}

/** Capítulo `isencao_taxa`: os critérios de isenção e as regras de entrega. */
export function PainelIsencaoDaTaxa({ editalId }: { editalId: string }) {
  const {
    criterios, config, isLoading, salvarCriterio, salvarConfig,
    salvarCriterioAsync, removerCriterioAsync, salvarConfigAsync,
  } = useInscricao(editalId);

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando o capítulo…</p>;

  const avisos = conferirIsencao({ criterios });

  return (
    <div className="space-y-4">
      <Isencao criterios={criterios} config={config} salvarCriterio={salvarCriterio}
        salvarCriterioAsync={salvarCriterioAsync} removerCriterioAsync={removerCriterioAsync}
        salvarConfig={salvarConfig} salvarConfigAsync={salvarConfigAsync} />
      <p className="text-xs text-muted-foreground">
        O valor do boleto por cargo e os canais de atendimento (como o posto de entrega dos
        envelopes) ficam no capítulo <strong>Dos Procedimentos para Inscrição e Forma de Pagamento</strong>.
      </p>
      <AvisosDoPainel avisos={avisos} />
    </div>
  );
}
