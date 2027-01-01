# P18. Atendimento especial e jurado

**Status:** 📝 planejado (2026-12-31) · **Onda 1 (pedir) e 2 (decidir)** · **Depende de:** P9, P11, P12, P13

## Atendimento especial
Hoje é texto livre no campo "Outra". Passa a lista, uma ou mais:
ledor · auxílio para marcação · prova ampliada (Arial 20, A3) · intérprete de Libras · uso de aparelho auditivo · tempo adicional (até 60 min) · sala de fácil acesso · lactante · outra (texto).

## Decisões
- **Laudo por opção,** com a exigência escrita ao lado. Lactante não envia laudo: informa a data de nascimento do bebê e o nome da acompanhante; a certidão é levada no dia da prova, como no edital.
- A data de corte da lactante usa o cálculo que já existe no Editais (`regras_lactantes` + data da prova).
- **Dois pedidos distintos** quando a pessoa também é PcD. O sistema oferece reaproveitar o arquivo, mas grava em cada pedido.
- **Pedido tardio:** depois do prazo e até 72 horas antes da prova, com justificativa e laudo, em fila com destaque.
- Deferimento **por opção**, não em bloco: pode dar ledor e negar tempo adicional.
- O texto que vai para a Alocação é montado das opções **deferidas**, sem doença nem CID: *"Ledor; prova ampliada"*. O campo `sala_especial` é lido por quem monta sala.

## Jurado
Marcação na ficha + certidão. Deferido vira informação para o desempate, que está fora do escopo: entregar em relatório exportável.

## Etapas
1. Lista de opções como regra do edital, com exigências.
2. Formulário, análise por opção e resultado.
3. Fila de pedido tardio, que funciona mesmo após a alocação (P23.4).
4. Relatório de logística: quantos ledores, Libras, provas ampliadas, por cargo.

## Verificação
72 h e 1 min antes da prova aceita; 71 h e 59 min recusa. Nada de saúde aparece no texto enviado à Alocação.
