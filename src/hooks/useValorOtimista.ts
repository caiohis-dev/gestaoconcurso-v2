import { useEffect, useRef, useState } from "react";

/**
 * O valor que um controle de liga/desliga MOSTRA enquanto a gravação vai ao banco.
 *
 * 🔴 **Por que existe (2026-12-18).** As chaves do edital mostravam o valor do SERVIDOR: só viravam
 * depois da gravação e da releitura. Nesse intervalo a chave parecia não ter obedecido, e um
 * segundo clique — "não pegou" ou "quero voltar" — gravava o MESMO valor de novo (o `checked`
 * ainda era o antigo). A intenção "ligar e desligar" terminava LIGADA, sem erro nenhum. Provado
 * com teste no padrão das telas: dois cliques, duas gravações de `true`.
 *
 * O que este hook garante:
 *  - o controle mostra o valor pedido NA HORA;
 *  - enquanto grava, `gravando` é true — o controle se bloqueia, e não há segundo clique para
 *    gravar o valor errado;
 *  - se a gravação falhar, o controle VOLTA ao valor do servidor (o hook de dados avisa o erro);
 *  - o valor pedido só sai de cena quando o servidor o confirma (ou muda por outro motivo) — sem
 *    isso o controle piscaria de volta ao antigo entre o fim da gravação e a releitura.
 *
 * `gravar` TEM de devolver uma promessa que rejeita no erro (`mutateAsync`, não `mutate`).
 */
export function useValorOtimista<T>(valorDoServidor: T, gravar: (v: T) => Promise<unknown>) {
  const [pedido, setPedido] = useState<{ valor: T } | null>(null);
  const [gravando, setGravando] = useState(false);
  const servidorNoClique = useRef<T>(valorDoServidor);

  // O servidor confirmou o pedido, ou mudou por outro caminho: o pedido sai de cena.
  useEffect(() => {
    if (pedido && !gravando && (valorDoServidor === pedido.valor || valorDoServidor !== servidorNoClique.current)) {
      setPedido(null);
    }
  }, [valorDoServidor, pedido, gravando]);

  const mudar = async (v: T) => {
    if (gravando) return;
    servidorNoClique.current = valorDoServidor;
    setPedido({ valor: v });
    setGravando(true);
    try {
      await gravar(v);
    } catch {
      // Volta ao servidor. O hook de dados já mostrou o erro traduzido.
      setPedido(null);
    } finally {
      setGravando(false);
    }
  };

  return { valor: pedido ? pedido.valor : valorDoServidor, gravando, mudar };
}
