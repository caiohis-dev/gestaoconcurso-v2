/**
 * Os dados do certame — o editor do capítulo `preambulo`.
 *
 * 🔴 **Ele fecha um buraco que existia desde a fatia 1 (2026-09-16):** as onze colunas de
 * metadados entraram em `editais` naquela migration e `useEdital` ganhou `salvarMetadados`
 * — mas **nenhuma tela chamava essa função**. Os campos existiam no banco e não havia por
 * onde preenchê-los. Sem isto, todo `{{campo:}}` deste grupo resolveria para
 * `[?campo:…]` para sempre, e o linter mandaria o autor a um lugar que não existe.
 *
 * ⚠️ Grava no `blur`, como os outros editores estruturados do módulo (`AcoesAfirmativas`,
 * `QuadroDeTitulos`). Não há botão de salvar aqui de propósito: o "Salvar capítulo" do
 * alto da tela é dos ARTIGOS, e ter dois botões com significados diferentes na mesma tela
 * é o começo de alguém salvar a coisa errada.
 */
import { useEdital, type EditalMetadados } from "@/hooks/useEdital";
import { comporNumeroDoEdital, problemaDoNumero } from "@/lib/edital-campos";
import { Input } from "@/components/ui/input";
import { SimNao } from "@/components/ChavesDoEdital";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Metadados = Partial<Omit<EditalMetadados, "id" | "nome">>;

/** Campo vazio é valor AUSENTE, nunca string vazia — ver o `por()` de `useCamposDoEdital`. */
const texto = (v: string): string | null => (v.trim() === "" ? null : v.trim());
const numero = (v: string): number | null => (v.trim() === "" ? null : Number(v));

function Campo({
  rotulo,
  dica,
  children,
  largo,
}: {
  rotulo: string;
  dica?: string;
  children: React.ReactNode;
  largo?: boolean;
}) {
  return (
    <label className={`text-sm ${largo ? "col-span-full" : ""}`}>
      {rotulo}
      {children}
      {dica && <span className="mt-0.5 block text-xs text-muted-foreground">{dica}</span>}
    </label>
  );
}

type Salvar = (campos: Metadados) => void;

/**
 * ⚠️ Os três cartões são componentes próprios porque, num só, a função passava de 15 de
 * complexidade no lint — cada `??` de valor anulável conta. Extrair é a saída deste repo;
 * elevar o baseline não é (ver `edital-linter.ts`, que já fez a mesma extração).
 */
function CardIdentificacao({ edital, salvar }: { edital: EditalMetadados; salvar: Salvar }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Identificação do certame</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <NumeroDoEdital edital={edital} salvar={salvar} />
        <Campo rotulo="Natureza jurídica">
          <Select
            defaultValue={edital.natureza_juridica ?? undefined}
            onValueChange={(v) => salvar({ natureza_juridica: v })}
          >
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="CONCURSO_PUBLICO">Concurso público</SelectItem>
              <SelectItem value="PROCESSO_SELETIVO">Processo seletivo</SelectItem>
            </SelectContent>
          </Select>
        </Campo>
        <Campo rotulo="Regime de trabalho" dica="Ex.: estatutário.">
          <Input
            defaultValue={edital.regime_trabalho ?? ""}
            onBlur={(e) => salvar({ regime_trabalho: texto(e.target.value) })}
          />
        </Campo>
        <Campo rotulo="Decreto autorizador" largo>
          <Input
            defaultValue={edital.decreto_autorizador ?? ""}
            onBlur={(e) => salvar({ decreto_autorizador: texto(e.target.value) })}
          />
        </Campo>
      </CardContent>
    </Card>
  );
}

/**
 * O número publicado em TRÊS partes (M11, 2026-11-20): número + ano + sigla → `004/2026-SMA`.
 *
 * 🔴 **Até 2026-11-20 a dica dizia o contrário** — "ex.: 004/2026-SMA" num campo só. Quem a
 * seguiu gravou a forma inteira, e compor por cima daria `004/2026-SMA/2026`. Por isso o
 * aviso embaixo do número (`problemaDoNumero`): é o único jeito de esse dado aparecer sem
 * que ninguém o reescreva por conta própria.
 *
 * A sigla anda JUNTO do nome da secretaria (decisão do usuário): é o mesmo fato, quem
 * publica, dito de duas formas. O nome é a 2ª linha do cabeçalho; cada um é opcional — o
 * Edital 003 publicou a sigla sem a linha.
 */
function NumeroDoEdital({ edital, salvar }: { edital: EditalMetadados; salvar: Salvar }) {
  const problema = problemaDoNumero(edital.numero_edital);
  const composto = comporNumeroDoEdital({
    numero: edital.numero_edital,
    ano: edital.ano,
    sigla: edital.secretaria_sigla,
  });
  return (
    <>
      <Campo rotulo="Número do edital" dica="Só o número — ex.: 004. O ano e a sigla têm campos próprios.">
        <Input
          defaultValue={edital.numero_edital ?? ""}
          aria-invalid={problema ? true : undefined}
          onBlur={(e) => salvar({ numero_edital: texto(e.target.value) })}
        />
        {problema && <span role="alert" className="mt-0.5 block text-xs text-destructive">{problema}</span>}
      </Campo>
      <Campo rotulo="Ano">
        <Input
          type="number"
          defaultValue={edital.ano ?? ""}
          onBlur={(e) => salvar({ ano: numero(e.target.value) })}
        />
      </Campo>
      <Campo rotulo="Secretaria que publica" dica="2ª linha do cabeçalho — ex.: Secretaria Municipal de Administração. Opcional.">
        <Input
          defaultValue={edital.secretaria_publicadora ?? ""}
          onBlur={(e) => salvar({ secretaria_publicadora: texto(e.target.value) })}
        />
      </Campo>
      <Campo rotulo="Sigla da secretaria" dica="Vai no número: 004/2026-SMA. Opcional.">
        <Input
          defaultValue={edital.secretaria_sigla ?? ""}
          onBlur={(e) => salvar({ secretaria_sigla: texto(e.target.value) })}
        />
      </Campo>
      <p className="col-span-full text-xs text-muted-foreground">
        Sai no edital como: <strong>{composto ? `Edital Nº. ${composto}` : problema ? "— (corrija o número acima)" : "— (falta número ou ano)"}</strong>
      </p>
    </>
  );
}

function CardQuemRealiza({ edital, salvar }: { edital: EditalMetadados; salvar: Salvar }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Quem realiza</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="Órgão demandante">
          <Input
            defaultValue={edital.orgao_demandante ?? ""}
            onBlur={(e) => salvar({ orgao_demandante: texto(e.target.value) })}
          />
        </Campo>
        <Campo rotulo="Entidade executora">
          <Input
            defaultValue={edital.entidade_executora ?? ""}
            onBlur={(e) => salvar({ entidade_executora: texto(e.target.value) })}
          />
        </Campo>
        <Campo
          rotulo="Endereço da entidade executora"
          dica="Sai impresso onde o documento manda entregar envelope — 7 vezes no Edital 004."
          largo
        >
          <Input
            defaultValue={edital.executora_endereco ?? ""}
            onBlur={(e) => salvar({ executora_endereco: texto(e.target.value) })}
          />
        </Campo>
        <Campo rotulo="Site oficial do certame" dica="Onde as publicações saem — 9 ocorrências no Edital 004." largo>
          <Input
            defaultValue={edital.site_oficial ?? ""}
            onBlur={(e) => salvar({ site_oficial: texto(e.target.value) })}
          />
        </Campo>
        {/* 🔵 M5 (2026-12-16). ⚠️ O local de atendimento NÃO é o órgão demandante: nos três
            editais publicados é o Departamento de Gestão de Pessoas da SMA, enquanto o
            demandante é a Educação ou a Saúde. */}
        <Campo
          rotulo="Local de atendimento ao candidato"
          dica="Onde o convocado se apresenta e onde se pede alteração de dados — não é o órgão demandante. Sai depois de “ao”/“no”: ex.: Departamento de Gestão de Pessoas da Secretaria Municipal de Administração (SMA), Rua 1º de Maio, 106 – Aterrado."
          largo
        >
          <Input
            defaultValue={edital.local_atendimento_candidato ?? ""}
            onBlur={(e) => salvar({ local_atendimento_candidato: texto(e.target.value) })}
          />
        </Campo>
        <Campo rotulo="E-mail para impugnação do edital" dica="Não é o e-mail da vista da folha de respostas.">
          <Input
            type="email"
            defaultValue={edital.email_impugnacao ?? ""}
            onBlur={(e) => salvar({ email_impugnacao: texto(e.target.value) })}
          />
        </Campo>
        <Campo rotulo="Órgão oficial de publicação" dica="Onde sai a homologação — ex.: Órgão Oficial do Município – Jornal Volta Redonda em Destaque.">
          <Input
            defaultValue={edital.orgao_oficial_publicacao ?? ""}
            onBlur={(e) => salvar({ orgao_oficial_publicacao: texto(e.target.value) })}
          />
        </Campo>
      </CardContent>
    </Card>
  );
}

function CardValidadeEAssinatura({ edital, salvar, salvarAsync }: {
  edital: EditalMetadados; salvar: Salvar; salvarAsync: (campos: Metadados) => Promise<unknown>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Validade e assinatura</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="Prazo de validade (anos)">
          <Input
            type="number"
            defaultValue={edital.prazo_validade_anos ?? ""}
            onBlur={(e) => salvar({ prazo_validade_anos: numero(e.target.value) })}
          />
        </Campo>
        <Campo rotulo="Prorrogável por igual período">
          <div className="pt-2">
            {/* 🔵 Sim/Não desde 2026-12-18: a chave mostrava "não respondido" como "não". */}
            <SimNao rotulo="Prorrogável por igual período" valor={edital.prorrogavel}
              gravar={(v) => salvarAsync({ prorrogavel: v })} />
          </div>
        </Campo>
        <Campo rotulo="Nome de quem assina">
          <Input
            defaultValue={edital.signatario_nome ?? ""}
            onBlur={(e) => salvar({ signatario_nome: texto(e.target.value) })}
          />
        </Campo>
        <Campo rotulo="Cargo de quem assina">
          <Input
            defaultValue={edital.signatario_cargo ?? ""}
            onBlur={(e) => salvar({ signatario_cargo: texto(e.target.value) })}
          />
        </Campo>
        <Campo
          rotulo="Data de publicação"
          dica="O Edital 004 publicou esta linha em branco: “Volta Redonda, ___ de ________ de 2026”."
          largo
        >
          <Input
            type="date"
            defaultValue={edital.data_publicacao ?? ""}
            onBlur={(e) => salvar({ data_publicacao: texto(e.target.value) })}
          />
        </Campo>
      </CardContent>
    </Card>
  );
}

export function DadosDoEdital({ editalId }: { editalId: string }) {
  const { edital, isLoading, salvarMetadados, salvarMetadadosAsync } = useEdital(editalId);

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando os dados do certame…</p>;
  if (!edital) return null;

  return (
    <div className="space-y-4">
      <CardIdentificacao edital={edital} salvar={salvarMetadados} />
      <CardQuemRealiza edital={edital} salvar={salvarMetadados} />
      <CardValidadeEAssinatura edital={edital} salvar={salvarMetadados} salvarAsync={salvarMetadadosAsync} />
    </div>
  );
}
