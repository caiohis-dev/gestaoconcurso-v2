/**
 * Capítulo `atribuicoes_dos_cargos` — o capítulo 3 do documento.
 *
 * 🔴 **É o primeiro capítulo em que o modelo DIVERGE da fonte, e a razão é o tema inteiro.**
 * O capítulo 3 do Edital 004 tem **28 artigos**, e **todos** são conteúdo específico do cargo:
 * o que um Agente Comunitário de Saúde faz, em 24 incisos. Transcrevê-los faria cada edital
 * novo nascer com as atribuições de ACS — e um edital de magistério publicaria "atuar com
 * adscrição de famílias em base territorial definida". É o defeito do COREN levado à escala do
 * capítulo inteiro.
 *
 * O modelo leva um **molde de 4 artigos**, que o autor duplica por cargo.
 *
 * ── 🔴 MEDIDO: os dois cargos do MESMO documento têm formas DIFERENTES ────────────────
 *
 *     3.1. AGENTE COMUNITÁRIO DE SAÚDE          3.2. ATRIBUIÇÕES DO AGENTE DE COMBATE…
 *          (parágrafo de descrição)                   3.2.1. DESCRIÇÃO SINTÉTICA:
 *          3.1.1. Atribuições:
 *          I. … (24 incisos)
 *
 * Um bloco chama o cargo pelo nome e o outro escreve "ATRIBUIÇÕES DO"; um rotula "Atribuições:"
 * e o outro "DESCRIÇÃO SINTÉTICA:". É o quinto achado de copia-e-cola deste tema, e é o
 * argumento para o molde ser **um só**: o modelo não reproduz a inconsistência, ele a remove.
 *
 * ── 🔵 E aqui o CASO ESPECIAL DOS NUMERAIS ROMANOS se DISSOLVE ────────────────────────
 *
 * O plano previa uma decisão para este capítulo: os 24 incisos entrariam como `prosa` com o
 * numeral romano literal, porque `nivel 2` rende **letra** e não romano. Isso presumia
 * transcrever a lista do 004 — e esta rodada mostra que não se deve.
 *
 * Com a lista virando `{{redigir:}}`, não há 24 romanos a transcrever. O que sobra é a pergunta
 * pelo outro lado: **em que nível o autor escreve a lista dele?** A resposta é `nivel 2`,
 * alínea em **letra**, e a divergência de estilo em relação ao publicado é deliberada:
 *
 * | | |
 * |---|---|
 * | alínea em letra (`a`, `b`, `c`) | **calculada** por `numerarItens`; inserir no meio renumera |
 * | romano (`I`, `II`, `III`) | teria de ser **digitado**, e é o que o módulo existe para matar |
 *
 * ⏳ A dívida fica registrada com gatilho: **se um segundo capítulo precisar de romano, ou se
 * alguma referência passar a apontar para dentro deste, abrir a fatia de estilo de numeração.**
 *
 * ── 🔵 MODELO 1.5 (2026-12-18): o molde virou UM ARTIGO GERADO ──────────────────────────
 *
 * Pedido do usuário: *"ao inserir os cargos, o sistema importe as atribuições no formato que o
 * edital padrão prevê"*. O formato é o do molde acima — nome · descrição · "Atribuições:" ·
 * alíneas —, mas quem o escreve agora é o sistema: o artigo `tipo: "gerado"` vira, na montagem
 * (`src/lib/edital-atribuicoes.ts`), um bloco por cargo do Quadro I, lido da CÓPIA que o edital
 * guarda (descrição e atribuições importadas do cadastro na inclusão do cargo, editáveis no
 * edital). O autor não duplica mais nada à mão.
 *
 * O que caiu com o molde: os três `{{redigir:}}` (o portão agora acusa cargo sem atribuição,
 * pelo nome; a descrição é opcional desde 2026-12-27) e a âncora `atribuicoes_por_cargo`, que nenhum artigo consumia.
 * O que ficou: alínea em LETRA, calculada — a expansão gera artigos de nível 2.
 *
 * ⚠️ Editais que absorveram a 1.0–1.4 seguem com o molde de 4 artigos (decisão do usuário: não
 * tratar editais existentes).
 */
import type { CapituloDoModelo } from "@/lib/edital-modelo/tipos";

export const ATRIBUICOES_DOS_CARGOS: CapituloDoModelo = {
  chave: "atribuicoes_dos_cargos",
  fonte: "Edital 004/2026, capítulo 3 — gerado pelo sistema desde o modelo 1.5 (ver o cabeçalho)",
  artigosEsperados: 1,
  artigosNaFonte: 28,
  porQueDiverge:
    "Os 28 artigos do Edital 004 são atribuições de Agente Comunitário de Saúde; transcritos, " +
    "todo edital novo nasceria com elas. Desde o modelo 1.5 o capítulo é UM artigo gerado, que " +
    "vira um bloco por cargo do Quadro I a partir da cópia que o edital guarda de cada cargo.",
  camposUsados: [],
  ancorasPublicadas: [],
  ancorasConsumidas: [],
  artigos: [
    {
      tipo: "gerado",
      geradoDe: "atribuicoes_dos_cargos",
      // Só a LEGENDA da tela de edição — não sai no documento.
      texto:
        "Gerado pelo sistema: um bloco por cargo do Quadro I, com o nome, a descrição sumária, " +
        "\"Atribuições:\" e uma alínea por atribuição, lidos da cópia que o edital guarda de cada cargo.",
    },
  ],
};
