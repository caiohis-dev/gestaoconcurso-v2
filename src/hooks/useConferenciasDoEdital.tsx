/**
 * O dado das DEZ conferências de painel, para o portão da exportação.
 *
 * 🔴 **`undefined` enquanto QUALQUER parte carrega.** Uma lista vazia aqui não é neutra:
 * `conferirInscricao` com zero canais, ou a matriz com zero disciplinas, produziria avisos
 * (ou deixaria de produzi-los) sobre um edital que não é este — "vazio enquanto carrega", o
 * padrão de defeito que mais se repetiu no repo.
 *
 * ⚠️ As consultas dependentes (`useTitulos`, `useTerritorialidade`)
 * recebem os ids dos cargos do edital; com a lista ainda vazia elas não buscam nada e dizem
 * "não carregando". Por isso a carga de `useEditalCargos` está na conta — é a guarda delas.
 *
 * As consultas são as mesmas dos painéis (mesmas chaves de React Query): numa tela aberta,
 * isto não gera tráfego novo. E por estarem montadas aqui, `useConsultasComErro` as enxerga.
 */
import { useMemo } from "react";
import { useEditalCargos } from "@/hooks/useEditalCargos";
import { useConselhos } from "@/hooks/useConselhos";
import { useCronograma } from "@/hooks/useCronograma";
import { useProvasDoEdital } from "@/hooks/useProvasDoEdital";
import { useTitulos } from "@/hooks/useTitulos";
import { useTerritorialidade } from "@/hooks/useTerritorialidade";
import { useInvestidura } from "@/hooks/useInvestidura";
import { useInscricao } from "@/hooks/useInscricao";
import { useDesempate } from "@/hooks/useDesempate";
import { useAcoesAfirmativas } from "@/hooks/useAcoesAfirmativas";
import { useConteudoProgramatico } from "@/hooks/useConteudoProgramatico";
import type { DadosDasConferencias } from "@/lib/edital-conferencias";

export function useDadosDasConferencias(editalId: string | undefined): DadosDasConferencias | undefined {
  const editalCargos = useEditalCargos(editalId);
  const ids = editalCargos.cargosDoEdital.map((c) => c.id);
  // 🔴 SEM o catálogo de cargos desde 2026-12-18: o edital lê a cópia que guarda em
  // `edital_cargos` (nome, escolaridade, conselho), nunca `cargos`. Ver `edital-conferencias.ts`.
  const cadastroDeConselhos = useConselhos();
  const cronograma = useCronograma(editalId);
  // 🔵 1.6: o capítulo da prova é conferido pelas tabelas novas. `dados` undefined = carregando.
  const provas = useProvasDoEdital(editalId);
  const titulos = useTitulos(editalId, ids);
  const territorio = useTerritorialidade(editalId, ids);
  const investidura = useInvestidura(editalId);
  const inscricao = useInscricao(editalId);
  const desempate = useDesempate(editalId);
  const acoes = useAcoesAfirmativas(editalId);
  const conteudo = useConteudoProgramatico(editalId);

  const carregando =
    !editalId ||
    editalCargos.isLoading ||
    cadastroDeConselhos.isLoading ||
    cronograma.isLoading ||
    titulos.isLoading ||
    territorio.isLoading ||
    investidura.isLoading ||
    inscricao.isLoading ||
    desempate.isLoading ||
    acoes.isLoading ||
    conteudo.isLoading ||
    provas.dados === undefined;

  return useMemo(
    () =>
      carregando
        ? undefined
        : {
            cargosDoEdital: editalCargos.cargosDoEdital,
            etapas: cronograma.etapas,
            provas: provas.dados!,
            titulos: { config: titulos.config, itens: titulos.itens },
            distribuicao: territorio.distribuicao,
            documentosDeInvestidura: investidura.documentos,
            conselhos: cadastroDeConselhos.conselhos,
            inscricao: {
              criterios: inscricao.criterios,
              canais: inscricao.canais,
              emailDaVistaDeProva: inscricao.emailDaVistaDeProva,
            },
            criteriosDeDesempate: desempate.criterios,
            acoes: { pcd: acoes.pcd, cotas: acoes.cotas, lactantes: acoes.lactantes },
            ementas: conteudo.ementas,
          },
    [
      carregando,
      editalCargos.cargosDoEdital,
      cronograma.etapas,
      titulos.config,
      titulos.itens,
      territorio.distribuicao,
      investidura.documentos,
      cadastroDeConselhos.conselhos,
      inscricao.criterios,
      inscricao.canais,
      inscricao.emailDaVistaDeProva,
      desempate.criterios,
      acoes.pcd,
      acoes.cotas,
      acoes.lactantes,
      conteudo.ementas,
      provas.dados,
    ],
  );
}
