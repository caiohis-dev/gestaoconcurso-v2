/**
 * Ações afirmativas — capítulos [8] PCD, [9] cotas raciais e [11] condições especiais.
 *
 * 🔴 **A data de corte da lactante aparece CALCULADA, nunca editável.** É o conserto de um
 * defeito real: o item 10.10 do Edital 003/2026 chama 16/09 de "data de realização da
 * prova" enquanto o cronograma marca 20/09, e deriva dali um corte uma semana errado.
 * Ver `src/lib/edital-acoes-afirmativas.ts`.
 *
 * ⚠️ Os presets recomendados são **aviso**, nunca trava: o Edital 002 não compensa tempo
 * de amamentação e é válido. O sistema recomenda; quem redige decide.
 */
import {
  useAcoesAfirmativas,
  type RegrasPcdLinha,
  type RegrasCotasLinha,
  type RegrasLactantesLinha,
} from "@/hooks/useAcoesAfirmativas";
import { useCronograma } from "@/hooks/useCronograma";
import { entradaDasAcoes } from "@/lib/edital-conferencias";
import { dataLimiteNascimentoLactente, conferirAcoesAfirmativas } from "@/lib/edital-acoes-afirmativas";
import { Input } from "@/components/ui/input";
import { SimNao } from "@/components/ChavesDoEdital";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, CircleAlert, CalendarCheck } from "lucide-react";

type Gravar = ReturnType<typeof useAcoesAfirmativas>["gravar"];
type GravarAsync = ReturnType<typeof useAcoesAfirmativas>["gravarAsync"];

const num = (v: string) => (v.trim() === "" ? null : Number(v));

function CardPcd({ pcd, gravar, gravarAsync }: { pcd: RegrasPcdLinha | null; gravar: Gravar; gravarAsync: GravarAsync }) {
  const salvar = (campos: Partial<RegrasPcdLinha>) =>
    gravar({ tabela: "regras_pcd", dados: campos });
  const chave = (campos: Partial<RegrasPcdLinha>) => gravarAsync({ tabela: "regras_pcd", dados: campos });
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Reserva para pessoas com deficiência</CardTitle></CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Percentual de reserva (%)
          <Input type="number" step="0.01" defaultValue={pcd?.percentual_reserva ?? ""}
            onBlur={(e) => salvar({ percentual_reserva: num(e.target.value) })} />
        </label>
        {/* 🔵 Desde 2026-11-16. A coluna existia e o texto do modelo a cita CINCO vezes
            ({{campo:leis_pcd}}), mas nenhum input a escrevia: o documento só podia sair com
            [?campo:leis_pcd]. */}
        <label className="col-span-full text-sm">Leis que fundamentam a reserva
          <Input defaultValue={pcd?.leis_base ?? ""} placeholder="Leis Municipais 3.113/94 e 3.221/95"
            onBlur={(e) => salvar({ leis_base: e.target.value.trim() || null })} />
        </label>
        <label className="text-sm">Validade do laudo temporário (meses)
          <Input type="number" defaultValue={pcd?.validade_meses_laudo_temporario ?? ""}
            onBlur={(e) => salvar({ validade_meses_laudo_temporario: num(e.target.value) })} />
        </label>
        <div className="col-span-full flex flex-wrap items-center gap-2 text-sm">
          <SimNao rotulo="Aceita laudo com validade indeterminada" valor={pcd?.aceita_laudo_indeterminado}
            gravar={(v) => chave({ aceita_laudo_indeterminado: v })} />
          Aceita laudo com validade indeterminada (Leis RJ 9.425/2021 e 10.186/2023 — irreversível, TEA e Down)
        </div>
        <div className="col-span-full flex flex-wrap items-center gap-2 text-sm">
          <SimNao rotulo="Exige rubrica em todas as folhas do envelope" valor={pcd?.obriga_rubrica_todas_folhas}
            gravar={(v) => chave({ obriga_rubrica_todas_folhas: v })} />
          Exige rubrica em todas as folhas do envelope
        </div>
        <label className="col-span-full text-sm">Local da perícia presencial
          <Input defaultValue={pcd?.local_pericia ?? ""}
            onBlur={(e) => salvar({ local_pericia: e.target.value || null })} />
        </label>
        <p className="col-span-full text-xs text-muted-foreground">
          ⚠️ As <strong>datas</strong> de perícia não se cadastram aqui: são uma etapa do tipo
          “datas alternativas” no cronograma. Duplicá-las criaria duas fontes, e uma envelheceria.
        </p>
      </CardContent>
    </Card>
  );
}

function CardCotas({ cotas, gravar, gravarAsync }: { cotas: RegrasCotasLinha | null; gravar: Gravar; gravarAsync: GravarAsync }) {
  const salvar = (campos: Partial<RegrasCotasLinha>) =>
    gravar({ tabela: "regras_cotas_raciais", dados: campos });
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Reserva para negros</CardTitle></CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Percentual de reserva (%)
          <Input type="number" step="0.01" defaultValue={cotas?.percentual_reserva ?? ""}
            onBlur={(e) => salvar({ percentual_reserva: num(e.target.value) })} />
        </label>
        <label className="text-sm">Lei de base
          <Input defaultValue={cotas?.lei_base ?? ""} placeholder="Lei Municipal nº 5.309/2017"
            onBlur={(e) => salvar({ lei_base: e.target.value || null })} />
        </label>
        <div className="col-span-full flex flex-wrap items-center gap-2 text-sm">
          <SimNao rotulo="Exige autodeclaração original, datada e assinada" valor={cotas?.exige_autodeclaracao_datada_assinada}
            gravar={(v) => gravarAsync({ tabela: "regras_cotas_raciais", dados: { exige_autodeclaracao_datada_assinada: v } })} />
          Exige autodeclaração original, datada e assinada
        </div>
      </CardContent>
    </Card>
  );
}

function CardLactantes({
  lactantes, gravar, gravarAsync, corte, dataDaProva,
}: {
  lactantes: RegrasLactantesLinha | null;
  gravar: Gravar;
  gravarAsync: GravarAsync;
  corte: string | null;
  dataDaProva: string | null;
}) {
  const salvar = (campos: Partial<RegrasLactantesLinha>) =>
    gravar({ tabela: "regras_lactantes", dados: campos });
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Candidata lactante</CardTitle></CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Idade máxima do lactente (meses)
          <Input type="number" defaultValue={lactantes?.idade_maxima_lactente_meses ?? ""}
            onBlur={(e) => salvar({ idade_maxima_lactente_meses: num(e.target.value) })} />
        </label>

        {/* 🔴 CALCULADA, não editável — o conserto do defeito do Edital 003. */}
        <div className="text-sm">
          <span className="text-muted-foreground">Nascido a partir de</span>
          <div className="mt-1 flex h-10 items-center gap-2 rounded-md border bg-muted px-3">
            <CalendarCheck className="h-4 w-4 text-muted-foreground" />
            <strong>{corte ?? "—"}</strong>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Calculado a partir da data da prova no cronograma{dataDaProva ? ` (${dataDaProva})` : ""}.
            Não se digita: no Edital 003/2026 essa data foi derivada à mão e ficou uma semana errada.
          </p>
        </div>

        <div className="col-span-full flex flex-wrap items-center gap-2 text-sm">
          <SimNao rotulo="Compensa o tempo de amamentação" valor={lactantes?.permite_compensacao_tempo}
            gravar={(v) =>
              // ⚠️ "Não" LIMPA o tempo: o banco recusa a combinação, e deixar o número lá faria
              // o edital dizer as duas coisas. "Sim" não manda o tempo — não há o que mudar nele.
              gravarAsync({
                tabela: "regras_lactantes",
                dados: v ? { permite_compensacao_tempo: true } : { permite_compensacao_tempo: false, tempo_maximo_compensacao_minutos: null },
              })} />
          Compensa o tempo de amamentação
        </div>
        {lactantes?.permite_compensacao_tempo && (
          <label className="text-sm">Tempo máximo (minutos)
            <Input type="number" defaultValue={lactantes?.tempo_maximo_compensacao_minutos ?? ""}
              onBlur={(e) => salvar({ tempo_maximo_compensacao_minutos: num(e.target.value) })} />
          </label>
        )}
        <div className="col-span-full flex flex-wrap items-center gap-2 text-sm">
          <SimNao rotulo="Exige acompanhante maior de idade para a guarda da criança" valor={lactantes?.exige_acompanhante_maior}
            gravar={(v) => gravarAsync({ tabela: "regras_lactantes", dados: { exige_acompanhante_maior: v } })} />
          Exige acompanhante maior de idade para a guarda da criança
        </div>
      </CardContent>
    </Card>
  );
}

export function AcoesAfirmativas({ editalId, capitulo }: { editalId: string; capitulo: string }) {
  const { pcd, cotas, lactantes, isLoading, gravar, gravarAsync } = useAcoesAfirmativas(editalId);
  const { etapas } = useCronograma(editalId);

  // A MESMA entrada que o portão da exportação monta — ver `edital-conferencias.ts`.
  const entrada = entradaDasAcoes({ pcd, lactantes, etapas });
  const { dataDaProva } = entrada;
  const avisos = conferirAcoesAfirmativas(entrada);

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando as regras…</p>;

  const corte = dataLimiteNascimentoLactente(dataDaProva, lactantes?.idade_maxima_lactente_meses ?? null);

  return (
    <div className="space-y-4">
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
      {capitulo === "vagas_pcd" && <CardPcd pcd={pcd} gravar={gravar} gravarAsync={gravarAsync} />}
      {capitulo === "vagas_cotas_raciais" && <CardCotas cotas={cotas} gravar={gravar} gravarAsync={gravarAsync} />}
      {capitulo === "condicoes_especiais_prova" && (
        <CardLactantes lactantes={lactantes} gravar={gravar} gravarAsync={gravarAsync} corte={corte} dataDaProva={dataDaProva} />
      )}
    </div>
  );
}
