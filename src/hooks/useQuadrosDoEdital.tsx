/**
 * O dado dos cinco quadros de um edital, buscado num lugar só.
 *
 * 🔵 **Desde 2026-11-16 (fatia 12) há DOIS consumidores do mesmo dado:** a contagem para o
 * linter (`useLinhasPorFonte`) e o documento montado (`useDocumentoDoEdital`), que a prévia
 * e a exportação desenham. Os dois passam por `useDadosDosQuadros`, para que a regra
 * `quadro-sem-dado` e a tabela desenhada nunca leiam fontes diferentes.
 *
 * ⚠️ **Chamadas de hook explícitas, nunca um laço.** Tentar um helper genérico
 * `contar(tabela)` chamando `useQuery` lá dentro quebra `react-hooks/rules-of-hooks` —
 * já aconteceu nesta v3 e o lint pegou.
 *
 * 🔵 As consultas reaproveitam as chaves de React Query dos hooks que os editores já
 * usam, então abrir a prévia não gera tráfego novo.
 */
import { useAtribuicoesDoEdital } from "@/hooks/useAtribuicoesDoEdital";
import { useMemo } from "react";
import { useEditalCargos } from "@/hooks/useEditalCargos";
import { useCronograma } from "@/hooks/useCronograma";
import { etapasNaTabela } from "@/lib/edital-cronograma";
import { useProvasDoEdital } from "@/hooks/useProvasDoEdital";
import { useTitulos } from "@/hooks/useTitulos";
import { useTerritorialidade, useUnidadesLotacao } from "@/hooks/useTerritorialidade";
import type { QuadroFonte } from "@/lib/edital-itens";
import type { DadosDosQuadros } from "@/lib/edital-documento";

/**
 * 🔴 `undefined` ENQUANTO CARREGA — nunca listas vazias.
 *
 * Lista vazia aqui quer dizer "este edital não tem linha", e é o que faz um quadro sair
 * como pendência. Devolver `[]` durante a carga faria cada quadro se acusar vazio no
 * primeiro frame — a armadilha "vazio enquanto carrega".
 */
export function useDadosDosQuadros(editalId: string | undefined): DadosDosQuadros | undefined {
  const cargosDoEditalQ = useEditalCargos(editalId);
  const { cargosDoEdital } = cargosDoEditalQ;
  const ids = cargosDoEdital.map((c) => c.id);
  const cronogramaQ = useCronograma(editalId);
  const titulosQ = useTitulos(editalId, ids);
  const territorioQ = useTerritorialidade(editalId, ids);
  const unidadesQ = useUnidadesLotacao();
  // 🔵 Modelo 1.5: a cópia das atribuições, para o artigo gerado. `undefined` enquanto carrega.
  const atribuicoesQ = useAtribuicoesDoEdital(editalId);
  // 🔵 Modelo 1.6: o Quadro II sai da Prova Objetiva nova. `undefined` enquanto carrega.
  const provasQ = useProvasDoEdital(editalId);

  const carregando =
    !editalId ||
    cargosDoEditalQ.isLoading ||
    cronogramaQ.isLoading ||
    titulosQ.isLoading ||
    territorioQ.isLoading ||
    unidadesQ.isLoading ||
    atribuicoesQ.isLoading ||
    atribuicoesQ.atribuicoes === undefined ||
    provasQ.dados === undefined;

  return useMemo(() => {
    if (carregando) return undefined;
    return {
      cargosDoEdital,
      // 🔴 O nome que o EDITAL guarda (`cargo_nome`), nunca o catálogo — desde 2026-12-18,
      // renomear um cargo na tela de Cargos não muda o Quadro I de edital nenhum.
      nomesDosCargos: new Map(cargosDoEdital.map((ec) => [ec.cargo_id, ec.cargo_nome])),
      provas: provasQ.dados!,
      titulos: titulosQ.itens,
      distribuicao: territorioQ.distribuicao,
      nomesDasUnidades: new Map(unidadesQ.unidades.map((u) => [u.id, u.nome])),
      etapas: cronogramaQ.etapas,
      atribuicoes: {
        cargos: cargosDoEdital.map((c) => ({ id: c.id, cargo_nome: c.cargo_nome, descricao_sumaria: c.descricao_sumaria })),
        atribuicoes: atribuicoesQ.atribuicoes ?? [],
      },
    };
  }, [
    carregando, cargosDoEdital, provasQ.dados, titulosQ.itens,
    territorioQ.distribuicao, unidadesQ.unidades, cronogramaQ.etapas, atribuicoesQ.atribuicoes,
  ]);
}

/**
 * Quantas linhas cada fonte de quadro tem neste edital — para a regra `quadro-sem-dado`.
 *
 * Um artigo que publica o Quadro I enquanto o Quadro de Cargos está vazio sairia com uma
 * tabela em branco no Diário Oficial — e ninguém veria antes.
 *
 * 🔵 **CORRIGIDO em 2026-11-16.** Devolvia `{ cargos: 0, … }` enquanto carregava, contra a
 * doutrina que o próprio linter declara (*"ausente = ainda não carregado, a regra não roda"*):
 * o painel acusava `quadro-sem-dado` em todos os quadros no primeiro frame. Era só uma
 * piscada até o portão da exportação passar a consultar o linter — e um portão não pode
 * decidir com base num zero que quer dizer "carregando".
 */
export function useLinhasPorFonte(
  editalId: string | undefined,
): Partial<Record<QuadroFonte, number>> | undefined {
  const dados = useDadosDosQuadros(editalId);
  if (!dados) return undefined;
  return {
    cargos: dados.cargosDoEdital.length,
    // 🔵 1.6: a linha do Quadro II é a PROVA.
    disciplinas: dados.provas.provas.length,
    cronograma: etapasNaTabela(dados.etapas).length,
    titulos: dados.titulos.length,
    vagas_por_area: dados.distribuicao.length,
  };
}
