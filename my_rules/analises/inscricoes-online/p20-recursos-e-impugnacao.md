# P20. Recursos e impugnação

**Status:** 📝 planejado (2026-12-31) · **Onda 2 e 3** · **Depende de:** P11, P12, P19

## Tipos
- **Isenção:** sem documento novo.
- **Inscrição:** corrige erro de processamento ou pagamento; aceita comprovante de quitação e protocolos. Não aceita documento que deixou de ser entregue.
- **Cota, PcD e atendimento especial:** no mesmo período do recurso de inscrição, como no edital.
- **Gabarito:** uma questão por recurso, quantos quiser; fundamentação e anexos.
- **Vista da folha:** pedido até 17h do dia, com agendamento pela equipe. A vista é presencial.

## Decisões
- **Impugnação segue por e-mail** (usuário, 31/12). A página do edital mostra endereço e prazo; o sistema não a processa.
- Recurso é individual, com protocolo, e não se edita depois de enviado. Pode ser retirado até o fim do prazo.
- **Gabarito:** a equipe vê os recursos agrupados por prova e questão, julga a questão uma vez, e a resposta vale para todos.
- Anulação ou troca de gabarito é registrada e publicada; o efeito na nota está fora do escopo.
- Ausência na vista agendada encerra o direito, como no edital: marcada pela equipe.
- O agendamento respeita o intervalo mínimo em `regras_vista_prova.intersticio_minimo_horas`.

## Etapas
1. Recurso de pedido e de inscrição (onda 2).
2. Cadastro do gabarito por prova e questão, só para receber recursos (onda 3).
3. Recurso de gabarito, julgamento por questão.
4. Pedido de vista e agenda.

## Verificação
Recurso de isenção com anexo é recusado pela API. Duas pessoas recorrendo da mesma questão recebem a mesma decisão.
