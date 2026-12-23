/**
 * As DATAS do edital — o cronograma do certame e a data de publicação, num formulário só.
 *
 * 🎯 **É aqui que o `"dia XX/xx/2026"` do Edital 004 deixa de ser possível.** Enquanto a
 * data é texto corrido, "vazio" não é estado. Vinda de um campo, etapa sem data aparece
 * no painel de pendências antes de alguém publicar.
 *
 * 🔵 **Formulário desde 2026-12-17.** Até então se escolhia uma etapa num seletor, clicava
 * "Acrescentar" e digitava `AAAA-MM-DD, AAAA-MM-DD` num campo de texto — 22 vezes, porque o
 * texto padrão cita as 22 etapas sugeridas. Agora as 22 já vêm listadas, na ordem do
 * certame, cada uma com seletor de data; preencher a primeira data INCLUI a etapa no
 * cronograma. A data de publicação também aparece aqui (o input original segue no Preâmbulo;
 * os dois gravam a mesma coluna).
 *
 * 🔴 **Três formas de data, e isso foi medido no cronograma real:** data única, intervalo
 * ("29/06 a 27/07") e ALTERNATIVAS ("06/07, 09/07, 13/07, 16/07 ou 20/07"). Espremer as
 * alternativas num intervalo publicaria um edital falso — os dias do meio não são
 * oferecidos. Ver `src/lib/edital-cronograma.ts`.
 *
 * 🔴 **Só vai ao banco o que cabe na CHECK** — ver `src/lib/edital-cronograma-formulario.ts`.
 * Intervalo com uma ponta só fica na tela como "incompleta, não salva".
 *
 * 🔵 **"Exibir data", por etapa (2026-12-23).** A etapa sai na TABELA do cronograma se, e só se,
 * a chave está ligada. Por isso a etapa ainda não incluída aparece DESLIGADA: ligar a inclui,
 * preencher a data também. Desligar não apaga nada: a data fica guardada, e os artigos que
 * citam a etapa dizem "data a ser divulgada".
 */
import { useRef, useState } from "react";
import { useCronograma, type EtapaGravada } from "@/hooks/useCronograma";
import { useEdital } from "@/hooks/useEdital";
import {
  conferirCronograma,
  DATA_NAO_EXIBIDA_NO_TEXTO,
  etapasNaTabela,
  type AvisoCronograma,
  type TipoDeData,
} from "@/lib/edital-cronograma";
import {
  camposDaForma,
  linhasDoFormulario,
  situacaoDoRascunho,
  type LinhaDoFormulario,
  type SituacaoDoRascunho,
} from "@/lib/edital-cronograma-formulario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, X, AlertTriangle, CircleAlert } from "lucide-react";

const ROTULO: Record<TipoDeData, string> = {
  DATA_UNICA: "Data única",
  INTERVALO: "Intervalo",
  ALTERNATIVAS: "Datas alternativas",
};

type Salvar = ReturnType<typeof useCronograma>["salvar"];

const iguais = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** O que a linha diz embaixo das datas: a chave desligada, o rascunho que não salva e as conferências. */
function RecadosDaLinha({
  desligada, situacao, avisos,
}: {
  /** Está no cronograma, com "Exibir data" desligado. */
  desligada: boolean;
  situacao: SituacaoDoRascunho;
  avisos: readonly AvisoCronograma[];
}) {
  return (
    <>
      {desligada && (
        <p className="mt-1 text-xs text-muted-foreground">
          Não sai na tabela do cronograma. Os artigos que a citam dizem “{DATA_NAO_EXIBIDA_NO_TEXTO}”.
        </p>
      )}
      {(situacao.tipo === "incompleto" || situacao.tipo === "invertido") && (
        <p className="mt-1 flex items-start gap-1 text-xs text-destructive">
          <CircleAlert className="mt-0.5 h-3 w-3 shrink-0" />
          Não salva: {situacao.motivo}.
        </p>
      )}
      {avisos.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-xs">
          {avisos.map((p, i) => (
            <li key={i} className={`flex items-start gap-1 ${p.severidade === "erro" ? "text-destructive" : "text-amber-700"}`}>
              {p.severidade === "erro"
                ? <CircleAlert className="mt-0.5 h-3 w-3 shrink-0" />
                : <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />}
              {p.mensagem}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function LinhaDaEtapa({
  linha, salvar, remover, avisos,
}: {
  linha: LinhaDoFormulario<EtapaGravada>;
  salvar: Salvar;
  remover: (id: string) => void;
  avisos: readonly AvisoCronograma[];
}) {
  const { gravada, nome } = linha;
  // O rascunho é a verdade enquanto a linha está montada: o banco só recebe o que fecha.
  const [tipo, setTipo] = useState<TipoDeData>(gravada?.tipo ?? linha.tipoSugerido);
  const [campos, setCampos] = useState<string[]>(() => camposDaForma(gravada?.tipo ?? linha.tipoSugerido, gravada?.datas ?? []));
  // ⚠️ Entre o INSERT e a releitura a linha ainda não tem id; um segundo blur nesse intervalo
  // criaria a mesma etapa duas vezes — e nada no banco impede (não há UNIQUE por chave).
  const [criando, setCriando] = useState(false);
  const [exibir, setExibir] = useState(gravada?.exibir_data ?? false);
  // O que ESTA linha gravou por último. Comparar com `gravada` — a última LEITURA — reenviaria
  // um campo já gravado enquanto a releitura não chega (E13: a releitura atrasada é o caso normal).
  const ultimo = useRef<{ tipo: TipoDeData; datas: readonly string[] } | null>(
    gravada ? { tipo: gravada.tipo, datas: gravada.datas } : null,
  );

  const situacao = situacaoDoRascunho(tipo, campos);

  const gravar = (t: TipoDeData, c: string[]) => {
    const s = situacaoDoRascunho(t, c);
    if (s.tipo === "incompleto" || s.tipo === "invertido") return;
    const datas = s.tipo === "completo" ? s.datas : [];
    if (gravada) {
      // E13: só o que mudou — a linha inteira regravaria o que outra edição acabou de mudar.
      const base = ultimo.current ?? { tipo: gravada.tipo, datas: gravada.datas };
      const mudou: { tipo?: TipoDeData; datas?: string[] } = {};
      if (t !== base.tipo) mudou.tipo = t;
      if (!iguais(datas, base.datas)) mudou.datas = datas;
      if (Object.keys(mudou).length) {
        ultimo.current = { tipo: t, datas };
        // se falhar, o próximo blur tem de tentar de novo — não achar que já gravou
        salvar({ id: gravada.id, ...mudou }).catch(() => { ultimo.current = base; });
      }
      return;
    }
    if (datas.length === 0) return; // etapa fora do cronograma, e continua fora
    incluir(t, datas);
  };

  const incluir = (t: TipoDeData, datas: string[]) => {
    if (criando) return;
    setCriando(true);
    setExibir(true);
    ultimo.current = { tipo: t, datas };
    salvar({ chave: linha.chave, nome_evento: nome, tipo: t, datas, ordem: linha.ordem, exibir_data: true })
      // não entrou no cronograma: a chave volta a dizer o que o banco tem
      .catch(() => setExibir(false))
      .finally(() => setCriando(false));
  };

  const trocarExibir = (v: boolean) => {
    if (gravada) {
      setExibir(v);
      salvar({ id: gravada.id, exibir_data: v }).catch(() => setExibir(!v));
      return;
    }
    // Intervalo pela metade não cabe na CHECK: a etapa entra sem data e o rascunho segue na tela.
    const s = situacaoDoRascunho(tipo, campos);
    incluir(tipo, s.tipo === "completo" ? s.datas : []);
  };

  const mudarCampo = (i: number, v: string) => setCampos((c) => c.map((x, k) => (k === i ? v : x)));

  const trocarTipo = (t: TipoDeData) => {
    const novos = camposDaForma(t, campos);
    setTipo(t);
    setCampos(novos);
    gravar(t, novos);
  };

  const campoDeData = (i: number, rotulo: string) => (
    <Input
      key={i}
      type="date"
      className="w-40"
      value={campos[i] ?? ""}
      disabled={criando}
      aria-label={rotulo}
      onChange={(e) => mudarCampo(i, e.target.value)}
      onBlur={() => gravar(tipo, campos)}
    />
  );

  return (
    <TableRow className={gravada ? undefined : "bg-muted/30"}>
      <TableCell className="align-top">
        <div className="font-medium">{nome}</div>
        {!gravada && <div className="text-xs text-muted-foreground">fora do cronograma — preencha para incluir</div>}
      </TableCell>
      <TableCell className="align-top">
        <Select value={tipo} onValueChange={(t) => trocarTipo(t as TipoDeData)}>
          <SelectTrigger aria-label={`Forma da data de ${nome}`}><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(ROTULO) as TipoDeData[]).map((t) => (
              <SelectItem key={t} value={t}>{ROTULO[t]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell className="align-top">
        <div className="flex flex-wrap items-center gap-2">
          {tipo === "DATA_UNICA" && campoDeData(0, `Data de ${nome}`)}
          {tipo === "INTERVALO" && (
            <>
              {campoDeData(0, `Início de ${nome}`)}
              <span className="text-sm text-muted-foreground">a</span>
              {campoDeData(1, `Fim de ${nome}`)}
            </>
          )}
          {tipo === "ALTERNATIVAS" && (
            <>
              {campos.map((_, i) => (
                <span key={i} className="flex items-center">
                  {campoDeData(i, `Dia ${i + 1} de ${nome}`)}
                  {campos.length > 1 && (
                    <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Tirar o dia ${i + 1} de ${nome}`}
                      onClick={() => {
                        const novos = campos.filter((__, k) => k !== i);
                        setCampos(novos);
                        gravar(tipo, novos);
                      }}>
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </span>
              ))}
              <Button variant="outline" size="sm" className="gap-1" aria-label={`Acrescentar dia em ${nome}`}
                onClick={() => setCampos((c) => [...c, ""])}>
                <Plus className="h-3 w-3" />
                dia
              </Button>
            </>
          )}
        </div>
        <RecadosDaLinha desligada={!!gravada && !exibir} situacao={situacao} avisos={avisos} />
      </TableCell>
      <TableCell className="align-top">
        <Switch
          className="mt-2"
          checked={exibir}
          disabled={criando}
          onCheckedChange={trocarExibir}
          aria-label={`Exibir data de ${nome}`}
        />
      </TableCell>
      <TableCell className="align-top">
        {gravada && (
          <Button variant="ghost" size="icon" aria-label={`Tirar ${nome} do cronograma`}
            onClick={() => {
              remover(gravada.id);
              ultimo.current = null;
              setCampos(camposDaForma(tipo, []));
              setExibir(false);
            }}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}

function DataDePublicacao({ editalId }: { editalId: string }) {
  const { edital, isLoading, salvarMetadados } = useEdital(editalId);
  if (isLoading || !edital) return null;
  return (
    <label className="flex flex-wrap items-center gap-3 text-sm">
      <span className="font-medium">Data de publicação</span>
      <Input
        type="date"
        className="w-40"
        defaultValue={edital.data_publicacao ?? ""}
        aria-label="Data de publicação"
        onBlur={(e) => {
          const v = e.target.value.trim() || null;
          if (v !== edital.data_publicacao) salvarMetadados({ data_publicacao: v });
        }}
      />
      <span className="text-xs text-muted-foreground">sai no fecho: “Volta Redonda, … de … de …”</span>
    </label>
  );
}

export function CronogramaEtapas({ editalId }: { editalId: string }) {
  const { etapas, isLoading, salvar, remover } = useCronograma(editalId);

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando o cronograma…</p>;

  const avisos = conferirCronograma(etapas);
  const linhas = linhasDoFormulario(etapas);
  const noCronograma = etapasNaTabela(etapas).length;

  return (
    <div className="space-y-4">
      <DataDePublicacao editalId={editalId} />

      <p className="text-sm text-muted-foreground">
        {noCronograma} de {linhas.length} etapas na tabela do cronograma. As etapas sugeridas vêm do cronograma real dos
        editais da FEVRE; a que ficar em branco não entra no quadro — mas, se o texto do edital a citar, a
        exportação a aponta como pendência.
      </p>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Etapa</TableHead>
              <TableHead className="w-44">Forma</TableHead>
              <TableHead>Datas</TableHead>
              <TableHead className="w-28">Exibir data</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {linhas.map((l) => (
              <LinhaDaEtapa
                key={l.chaveDaLinha}
                linha={l}
                salvar={salvar}
                remover={remover}
                avisos={l.gravada ? avisos.filter((a) => a.chave !== null && a.chave === l.gravada!.chave) : []}
              />
            ))}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground">
        <strong>Intervalo</strong> pede início e fim; <strong>datas alternativas</strong> lista os dias específicos
        oferecidos — e não é a mesma coisa que um intervalo, porque os dias do meio não valem.
      </p>
      <p className="text-xs text-muted-foreground">
        <strong>Exibir data</strong>: só as etapas com a chave ligada saem na tabela do cronograma. Desligar guarda a
        data digitada, e os artigos que citam a etapa passam a dizer “{DATA_NAO_EXIBIDA_NO_TEXTO}”. Ligada sem data, a
        etapa sai como “— sem data” e fica como pendência.
      </p>
    </div>
  );
}
