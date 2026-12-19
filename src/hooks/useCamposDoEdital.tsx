/**
 * Os valores de `{{campo:}}` deste edital, já formatados.
 *
 * 🔴 **Este hook é a ÚNICA peça do mecanismo que fala com o banco.** O catálogo, a regex,
 * o resolvedor e os formatadores são função pura em `src/lib/edital-campos.ts`, testados
 * com os editais reais como fixture. É a mesma divisão das duas resoluções irmãs —
 * `resolverReferencias` recebe o documento pronto, `resolverReferenciasDeItem` recebe o
 * mapa de âncoras pronto — e é ela que mantém os 15 arquivos `edital-*.ts` puros.
 *
 * 🔴 **Nenhuma consulta nova.** Ele agrega hooks que a tela já monta, então o custo é
 * zero: o React Query devolve o mesmo cache que os painéis de capítulo já usam.
 *
 * ⚠️ **Enquanto carrega, devolve `undefined` — não um mapa vazio.** Um mapa vazio faria o
 * linter acusar dezenas de `campo-sem-valor` no primeiro frame e a prévia encher de
 * `[?campo:…]`, tudo sumindo sozinho um instante depois. É a armadilha "vazio enquanto
 * carrega", um dos dois padrões de defeito que mais se repetem neste repo — e a regra do
 * linter já está desenhada para não rodar sem o mapa.
 */
import { useMemo } from "react";
import { useEdital, type EditalMetadados } from "@/hooks/useEdital";
import { useCronograma } from "@/hooks/useCronograma";
import { useEditalCargos } from "@/hooks/useEditalCargos";
import { useInscricao } from "@/hooks/useInscricao";
import { useAcoesAfirmativas } from "@/hooks/useAcoesAfirmativas";
import { useTitulos } from "@/hooks/useTitulos";
import { useProvasDoEdital } from "@/hooks/useProvasDoEdital";
import type { RegraDaProvaObjetiva } from "@/lib/edital-provas";
import { paresDasRegras } from "@/lib/edital-regras";
import {
  comporNumeroDoEdital,
  formatarDataExtenso,
  formatarDuracao,
  formatarInteiro,
  formatarNatureza,
  formatarPercentual,
  formatarTexto,
  juntarComE,
} from "@/lib/edital-campos";
import { formatarDatasDaEtapa, primeiraData } from "@/lib/edital-cronograma";
import { dataLimiteNascimentoLactente } from "@/lib/edital-acoes-afirmativas";


/** Um par chave→valor pronto para o mapa. `null` significa "não entra". */
type Par = readonly [string, string | null];

/**
 * Os escalares que moram em colunas de `editais`.
 *
 * ⚠️ Mora fora do hook porque o `useMemo` passou de 15 de complexidade no lint com tudo junto —
 * cada `?.` e cada `??` conta. Extrair é a saída deste repo; elevar o baseline não é.
 */
// Exportada para o teste que a confere contra o CATÁLOGO inteiro: um campo de `editais` que
// esteja no catálogo e falte aqui sai `[?campo:…]` para sempre, sem teste nenhum caindo (medido
// em 2026-12-16, na M5).
export function paresDoEdital(edital: EditalMetadados): Par[] {
  return [
    // 🔵 Composto desde 2026-11-20 (M11): `004/2026-SMA`. A regra mora numa função só.
    [
      "numero_edital",
      comporNumeroDoEdital({ numero: edital.numero_edital, ano: edital.ano, sigla: edital.secretaria_sigla }),
    ],
    ["orgao_demandante", formatarTexto(edital.orgao_demandante)],
    ["entidade_executora", formatarTexto(edital.entidade_executora)],
    ["decreto_autorizador", formatarTexto(edital.decreto_autorizador)],
    ["prazo_validade_anos", formatarInteiro(edital.prazo_validade_anos)],
    ["natureza_juridica", formatarNatureza(edital.natureza_juridica)],
    ["regime_trabalho", formatarTexto(edital.regime_trabalho)],
    ["site_oficial", formatarTexto(edital.site_oficial)],
    ["executora_endereco", formatarTexto(edital.executora_endereco)],
    ["local_atendimento_candidato", formatarTexto(edital.local_atendimento_candidato)],
    ["email_impugnacao", formatarTexto(edital.email_impugnacao)],
    ["orgao_oficial_publicacao", formatarTexto(edital.orgao_oficial_publicacao)],
    ["signatario_nome", formatarTexto(edital.signatario_nome)],
    ["signatario_cargo", formatarTexto(edital.signatario_cargo)],
    ["data_publicacao", formatarDataExtenso(edital.data_publicacao)],
  ];
}

/**
 * Os escalares DERIVADOS das regras de INSCRIÇÃO.
 *
 * ⚠️ Separado de `paresDasAcoesAfirmativas` só por complexidade de lint: juntas, as duas listas
 * passavam de 15 (cada `?.` e cada `??` conta). Extrair é a saída deste repo.
 */
function paresDaInscricao(
  criterios: ReturnType<typeof useInscricao>["criterios"],
  configDeInscricao: ReturnType<typeof useInscricao>["config"],
): Par[] {
  const doador = criterios.find((c) => c.tipo_criterio === "DOADOR_SANGUE_OU_MEDULA");
  return [
    ["minimo_doacoes_sangue", formatarInteiro(doador?.minimo_doacoes_sangue_12m ?? null)],
    ["limite_envelopes", formatarInteiro(configDeInscricao?.limite_envelopes_por_candidato ?? null)],
  ];
}

/**
 * Os dois escalares da VISTA DA FOLHA DE RESPOSTAS, de `regras_vista_prova`.
 *
 * 🔴 O e-mail é o único valor do modelo que o teste do capítulo **proíbe** como literal — a regra
 * `nenhum LITERAL que devia ser marcador` pega endereço de e-mail. E ele não é só formatação: é o
 * mesmo valor que o linter cruza com os canais de inscrição (`email-da-vista-fora-dos-canais`),
 * então literal no texto seria uma segunda fonte para um endereço que o sistema já conhece.
 */
/** 🔵 Modelo 1.6: os três tempos da regra geral da prova objetiva, por extenso (decisão Q). */
function paresDaProvaObjetiva(regra: RegraDaProvaObjetiva | null): Par[] {
  return [
    ["prova_duracao", formatarDuracao(regra?.duracao_minutos)],
    ["prova_permanencia_minima", formatarDuracao(regra?.tempo_minimo_permanencia_minutos)],
    ["prova_tempo_caderno", formatarDuracao(regra?.tempo_minimo_levar_caderno_minutos)],
  ];
}

function paresDaVista(
  emailDaVista: string | null,
  intersticioHoras: number | null,
): Par[] {
  return [
    ["email_vista_folha", formatarTexto(emailDaVista)],
    ["intersticio_vista_horas", formatarInteiro(intersticioHoras)],
  ];
}

/**
 * Os escalares DERIVADOS das regras de ação afirmativa.
 *
 * 🔴 Todos já têm coluna, e é por isso que estão aqui em vez de literais no texto do modelo. O
 * percentual é o mais crítico: `edital-cotas.ts` CALCULA a reserva do Quadro I a partir dele, e um
 * número literal no documento divergiria do quadro em silêncio.
 */
function paresDasAcoesAfirmativas(
  pcd: ReturnType<typeof useAcoesAfirmativas>["pcd"],
  cotas: ReturnType<typeof useAcoesAfirmativas>["cotas"],
): Par[] {
  return [
    ["percentual_pcd", formatarPercentual(pcd?.percentual_reserva ?? null)],
    ["leis_pcd", formatarTexto(pcd?.leis_base ?? null)],
    ["validade_laudo_temporario_meses", formatarInteiro(pcd?.validade_meses_laudo_temporario ?? null)],
    ["local_pericia", formatarTexto(pcd?.local_pericia ?? null)],
    ["percentual_cotas_raciais", formatarPercentual(cotas?.percentual_reserva ?? null)],
    ["lei_cotas_raciais", formatarTexto(cotas?.lei_base ?? null)],
  ];
}

/**
 * Os escalares da LACTANTE — dois de coluna e um DERIVADO.
 *
 * 🔴 **`data_corte_lactante` não tem coluna, e é de propósito.** Ela sai da data da prova menos
 * a idade máxima, na renderização. Persistida, envelheceria calada no dia em que a prova mudasse
 * de data — e foi exatamente assim que o Edital 003/2026 publicou um corte 4 dias errado,
 * recusando por engano quem tivesse bebê nascido no intervalo. Ver `edital-acoes-afirmativas.ts`.
 *
 * ⚠️ Sem data de prova no cronograma, a derivação devolve `null` e o marcador fica `[?campo:…]`.
 * É o comportamento certo: melhor o buraco visível que uma data inventada num edital.
 */
function paresDaLactante(
  lactantes: ReturnType<typeof useAcoesAfirmativas>["lactantes"],
  etapas: ReturnType<typeof useCronograma>["etapas"],
): Par[] {
  const etapaDaProva = etapas.find((e) => e.chave === "prova_objetiva");
  const dataDaProva = etapaDaProva ? primeiraData(etapaDaProva) : null;
  const idade = lactantes?.idade_maxima_lactente_meses ?? null;
  return [
    ["idade_maxima_lactente", formatarInteiro(idade)],
    ["tempo_compensacao_lactante", formatarInteiro(lactantes?.tempo_maximo_compensacao_minutos ?? null)],
    ["data_corte_lactante", formatarDataExtenso(dataLimiteNascimentoLactente(dataDaProva, idade))],
  ];
}

export function useCamposDoEdital(editalId: string | undefined) {
  const { edital, isLoading: carregandoEdital } = useEdital(editalId);
  const { etapas, isLoading: carregandoCronograma } = useCronograma(editalId);
  const { cargosDoEdital, isLoading: carregandoEditalCargos } = useEditalCargos(editalId);
  const {
    criterios,
    config: configDeInscricao,
    emailDaVistaDeProva,
    intersticioDaVistaHoras,
    isLoading: carregandoInscricao,
  } = useInscricao(editalId);
  const { pcd, cotas, lactantes, isLoading: carregandoAcoes } = useAcoesAfirmativas(editalId);
  // 🔵 2026-12-18 (modelo 1.4): os títulos entram pelas REGRAS — ver `edital-regras.ts`.
  const { config: configDeTitulos, isLoading: carregandoTitulos } = useTitulos(editalId, cargosDoEdital.map((c) => c.id));
  // 🔵 Modelo 1.6: os três tempos e a regra "pode zerar" vêm da regra geral da prova.
  const { dados: dadosDasProvas, isLoading: carregandoProvas } = useProvasDoEdital(editalId);
  const regraDaProva = dadosDasProvas?.regra ?? null;

  // 🔵 Até 2026-12-18 o `isLoading` de `useCargos` estava nesta conta, e faltar nela já tinha
  // sido defeito: `cargos_do_edital` cruzava `edital_cargos` com o catálogo de nomes, e o
  // catálogo atrasado fazia a frase sair com MENOS cargos. Desde então o nome vem da CÓPIA
  // guardada em `edital_cargos` (`cargo_nome`), na mesma consulta — o catálogo saiu daqui, e
  // com ele a corrida. 🔴 Não o traga de volta: o edital não pode mudar porque alguém
  // renomeou um cargo na tela de Cargos.
  const isLoading =
    carregandoEdital ||
    carregandoCronograma ||
    carregandoEditalCargos ||
    carregandoInscricao ||
    carregandoAcoes ||
    // 🔴 Sem isto, as regras dos títulos chegariam "sem resposta" no primeiro frame, e o portão
    // acusaria `regra-nao-declarada` até a consulta voltar — "vazio enquanto carrega".
    carregandoTitulos ||
    // Mesmo motivo: sem isto "Pode zerar uma área?" chegaria sem resposta no primeiro frame.
    carregandoProvas;

  const valores = useMemo(() => {
    if (isLoading || !edital) return undefined;

    const m = new Map<string, string>();
    // 🔴 `por` descarta null, undefined E string vazia. Ausente e vazio são a MESMA coisa
    // aqui de propósito: um "" no mapa resolveria o marcador para nada, deixando um buraco
    // invisível no meio da frase. `[?campo:x]` é feio, e é por isso que funciona.
    const por = (chave: string, valor: string | null) => {
      if (valor) m.set(chave, valor);
    };

    for (const [chave, valor] of paresDoEdital(edital)) por(chave, valor);
    for (const [chave, valor] of paresDaInscricao(criterios, configDeInscricao)) por(chave, valor);
    for (const [chave, valor] of paresDasAcoesAfirmativas(pcd, cotas)) por(chave, valor);
    for (const [chave, valor] of paresDaLactante(lactantes, etapas)) por(chave, valor);
    for (const [chave, valor] of paresDaVista(emailDaVistaDeProva, intersticioDaVistaHoras)) por(chave, valor);
    // 🔵 As respostas Sim/Não que tiram ou deixam artigo (modelo 1.4) — `regra:<nome>`.
    for (const [chave, valor] of paresDasRegras({
      edital, pcd, cotas, lactantes, criterios, configDeInscricao, titulos: configDeTitulos,
      provaObjetiva: regraDaProva,
    })) por(chave, valor);
    for (const [chave, valor] of paresDaProvaObjetiva(regraDaProva)) por(chave, valor);

    // 🔴 Os cargos numa frase — ESCALAR derivado de coleção, não valor por cargo.
    //
    // ⚠️ Ordem ALFABÉTICA, e é escolha forçada: `edital_cargos` não tem coluna `ordem`, e a ordem
    // em que o banco devolve as linhas não é ordem nenhuma. Sem ordenar, a frase de abertura do
    // edital trocaria de forma entre dois carregamentos da mesma tela — o mesmo motivo que fez
    // `ordenarItens` desempatar por `created_at`.
    //
    // 🔴 O nome é a CÓPIA do edital (`cargo_nome`, NOT NULL no banco), nunca o catálogo.
    const nomesDosCargos = cargosDoEdital
      .map((ec) => ec.cargo_nome)
      .sort((a, b) => a.localeCompare(b, "pt-BR"));
    por("cargos_do_edital", juntarComE(nomesDosCargos));

    // ⚠️ A etapa entra pela CHAVE do catálogo. Etapa própria do autor (`chave` nula) não
    // vira campo: ela não tem nome estável para um marcador apontar, e inventar um a
    // partir do `nome_evento` quebraria todo texto no dia em que alguém renomeasse a etapa.
    for (const e of etapas) {
      if (!e.chave) continue;
      por(`cronograma_${e.chave}`, formatarDatasDaEtapa(e) || null);
    }

    return m as ReadonlyMap<string, string>;
  }, [
    isLoading, edital, etapas, cargosDoEdital, criterios, configDeInscricao,
    pcd, cotas, lactantes, emailDaVistaDeProva, intersticioDaVistaHoras, configDeTitulos, regraDaProva,
  ]);

  return { valores, isLoading };
}
