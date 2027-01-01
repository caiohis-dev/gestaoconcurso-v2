# P19. Painel da banca

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 2** · **Onde:** gestaoconcurso (decisão do usuário, 01/01/2027) · **Depende de:** P8, P10, P11, P16 a P18

## Decisões
- **Superadmin e admin analisam** (usuário, 31/12). Mesmo acesso para os dois.
- **Rotas do módulo:** `/inscricoes-gestao`, com guarda `admin`. Nome no hub: **Inscrições**.
- **Filas por tipo de pedido,** ordenadas por prazo do resultado, com contagem do que falta.
- **Pegar para analisar:** reserva de 30 minutos, no banco, para dois admins não decidirem o mesmo pedido.
- **Tela de análise:** documento à esquerda, regra do edital e dados à direita, decisão embaixo.
- **Motivo obrigatório** no indeferimento.
- **Mudar decisão** é possível até a publicação; depois, só por recurso ou por revisão de ofício, com motivo.
- **Recurso** some da fila de quem indeferiu.
- **Impedimento:** o analista não decide pedido próprio (mesmo CPF) nem daquele que declarar impedimento.
- **Não há decisão em massa** para indeferir. Deferir em lote, só cota racial completa.
- Conferência antes de publicar: pendentes, sem motivo, recurso sem julgador.

## Etapas
1. Entrada em `src/lib/modulos.ts`, rotas e guards.
2. RPCs `pegar_pedido`, `decidir_pedido`, `julgar_recurso`.
3. Telas de fila e análise, visualizador isolado (P9).
4. Painel geral do edital: inscritos, pagos, isentos, pendências, por cargo.

## Verificação
Dois admins no mesmo pedido: o segundo recebe aviso com o nome do primeiro. Quem indeferiu tenta julgar por API: recusado. Listagens lidas em páginas (o limite de 1000 linhas corta calado).

## Risco
Só 2 papéis e poucas pessoas: se um único admin estiver disponível, o recurso não anda. Garantir ao menos dois analistas nomeados por edital.
