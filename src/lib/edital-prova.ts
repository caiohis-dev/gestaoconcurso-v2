/**
 * A matriz da prova objetiva — composição, nota de corte e regras de sala.
 *
 * 🔴 **A soma das disciplinas TEM de fechar com o total declarado.** É a única validação
 * que o material de referência marca como bloqueante, e com razão: prova publicada com
 * soma errada é errata garantida.
 *
 * ⚠️ Ela não é CHECK no banco, e isso é escolha: não dá para expressar agregação de outra
 * tabela numa CHECK, e um trigger recusaria a digitação no meio do caminho — quem monta a
 * matriz preenche uma disciplina por vez, e o estado intermediário é legítimo. Grava-se
 * sempre; quem barra a PUBLICAÇÃO é o linter.
 *
 * Composições reais, que são o controle positivo dos testes:
 *
 * | edital | total | composição |
 * |---|---|---|
 * | 002 Docente I | 50 | 10 Português + 15 Pedagógicos + 25 Específicos |
 * | 003 Enfermeiro | 70 | 10 Português + 10 Legislação SUS + 50 Específicos |
 * | 004 ACS | 50 | 10 Português + 10 Matemática + 30 Específicos |
 */

export interface Disciplina {
  nome_disciplina: string;
  quantidade_questoes: number;
  peso_por_questao: number;
}

export interface ConfigProva {
  total_questoes: number | null;
  duracao_minutos: number | null;
  tempo_minimo_permanencia_minutos: number | null;
  tempo_minimo_levar_caderno_minutos: number | null;
  nota_corte_percentual: number | null;
  permite_zerar_disciplina: boolean | null;
}

export interface AvisoProva {
  severidade: "erro" | "aviso";
  regra: string;
  mensagem: string;
}

export const somaDasQuestoes = (ds: readonly Disciplina[]) =>
  ds.reduce((t, d) => t + (d.quantidade_questoes || 0), 0);

/**
 * O mínimo de acertos para aprovação, a partir do total e do percentual de corte.
 *
 * 🔴 ARREDONDA PARA CIMA — decisão do usuário em 2026-12-17 (M13). O edital diz *"atingir o
 * mínimo de X%"*: quem acerta menos que X% do total não atingiu, então o número impresso tem
 * de ser o primeiro inteiro que chega lá. Até 17/12 era `Math.round`, que imprimia 13 para
 * 40% de 33 — e 13 acertos são 39,4%, abaixo do mínimo que o próprio edital declara. Os três
 * editais reais (50% de 50 e de 70) são exatos e não distinguem as duas regras.
 *
 * O teto direto em ponto flutuante foi MEDIDO contra a conta em inteiros (centésimos): total de
 * 1 a 200 × percentual de 0,01 a 100 com duas casas, o domínio da coluna `numeric(5,2)` — 2
 * milhões de pares, nenhuma diferença. Não há resíduo de representação a contornar aqui.
 */
export function minimoParaAprovacao(total: number | null, percentual: number | null): number | null {
  if (!total || !percentual) return null;
  return Math.ceil((total * percentual) / 100);
}

export function conferirProva(entrada: {
  config: ConfigProva | null;
  disciplinas: readonly Disciplina[];
}): AvisoProva[] {
  const { config, disciplinas } = entrada;
  const avisos: AvisoProva[] = [];

  // 🔴 M13 (2026-12-17): o quadro da prova NÃO imprime peso, e o modelo diz "valendo 1 (um)
  // ponto cada uma" — decisão do usuário, como nos três publicados. Uma disciplina com outro
  // peso sairia no documento valendo 1, e o mínimo em QUESTÕES deixaria de ser a pontuação
  // mínima. A tela não edita o peso; este aviso é para o que entrar por outro caminho.
  const comPeso = disciplinas.filter((x) => x.peso_por_questao !== 1);
  if (comPeso.length > 0) {
    avisos.push({
      severidade: "erro",
      regra: "peso-diferente-de-um",
      mensagem:
        `${comPeso.map((x) => `${x.nome_disciplina} vale ${x.peso_por_questao} por questão`).join("; ")}. ` +
        "O documento não imprime peso e diz que cada questão vale 1 ponto — o mínimo para aprovação sairia errado.",
    });
  }

  if (!config) return avisos;

  const soma = somaDasQuestoes(disciplinas);

  if (config.total_questoes !== null && disciplinas.length > 0 && soma !== config.total_questoes) {
    avisos.push({
      severidade: "erro",
      regra: "soma-de-questoes-nao-fecha",
      mensagem: `As disciplinas somam ${soma} questões e o total declarado é ${config.total_questoes}. Prova publicada com soma errada é errata garantida.`,
    });
  }

  if (config.total_questoes !== null && disciplinas.length === 0) {
    avisos.push({
      severidade: "erro",
      regra: "prova-sem-disciplinas",
      mensagem: `A prova declara ${config.total_questoes} questões e nenhuma disciplina foi definida.`,
    });
  }

  // 🔴 A regra do caderno é sobre COMPORTAMENTO no dia da prova, e o banco só barra o
  // caso impossível (levar depois do fim). Levar o caderno no mesmo instante em que a
  // prova acaba é permitido pelo banco e inútil na prática — daí o aviso.
  const { duracao_minutos: dur, tempo_minimo_levar_caderno_minutos: cad } = config;
  if (dur !== null && cad !== null && cad === dur) {
    avisos.push({
      severidade: "aviso",
      regra: "caderno-so-no-fim",
      mensagem: `O candidato só poderia levar o caderno aos ${cad} minutos, que é exatamente o fim da prova. Nos editais de referência são 120 minutos numa prova de 180.`,
    });
  }

  if (config.permite_zerar_disciplina === true) {
    avisos.push({
      severidade: "aviso",
      regra: "permite-zerar-disciplina",
      mensagem:
        "Este edital aprova candidato que zere uma disciplina. Os três editais de referência (002, 003 e 004) exigem 'sem contudo zerar em qualquer uma das áreas'.",
    });
  }

  return avisos;
}
