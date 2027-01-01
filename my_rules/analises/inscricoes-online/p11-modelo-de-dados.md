# P11. Modelo de dados e estados

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** P1, P6, P7

## Tabelas (nomes a confirmar na migration)
- `candidato_contas`: a pessoa. `user_id`, CPF, nome, nascimento, contatos, endereço.
- `inscricao_editais`: a configuração por edital. Situação (preparação, aberta, encerrada, arquivada) e o retrato das regras (P23.1).
- `inscricoes`: pessoa + cargo do edital. Guarda **cópia** dos dados pessoais no envio.
- `inscricao_pedidos`: um por tipo (isenção, cota racial, PcD, atendimento especial, jurado).
- `pedido_documentos`: arquivos (P9).
- `boletos` e `boleto_eventos` (P15).
- `recursos`: ligado ao pedido, à inscrição ou à questão.
- `publicacoes`: lote que torna decisões visíveis (P21).
- `inscricao_eventos`: trilha (P10).

## Estados
- **Inscrição:** rascunho → enviada → confirmada (paga ou isenta) → homologada. Saídas: cancelada, não paga.
- **Pedido:** rascunho → enviado → em análise → deferido ou indeferido (preliminar) → [recurso] → definitivo.
- **Boleto:** a registrar → registrado → pago, vencido, baixado ou rejeitado.

## Decisões
- **Transição só por RPC**, com tabela de transições válidas e gatilho que recusa o resto. Nenhum UPDATE direto de nenhum dos dois sites.
- **Decisão existe em dois tempos:** gravada (só a equipe vê) e publicada (o candidato vê). Evita vazamento de resultado antes da hora.
- **Quem indefere não julga o recurso:** CHECK/gatilho compara os dois usuários.
- **Número de inscrição** gerado por edital, em sequência, sem corrida, até 12 caracteres (teto já existente em `candidatos.n_inscricao`).
- **Uma inscrição ativa por pessoa e cargo**; várias por edital são permitidas (o edital permite).
- FK `RESTRICT` sempre; CHECK com nome; formato validado na entrada (aqui o dado é nosso, diferente da planilha, que entra crua).

## Etapas
1. Migrations em ordem: contas, configuração, inscrições, pedidos, documentos, recursos, publicações.
2. RLS por linha (dono) e por gestão (admin) onde houver dado sensível. Migrations só neste repositório (P35).
3. RPCs de transição com códigos de erro próprios (`IN` já é usado no Editais; adotar `IS001…`).
4. Baterias SQL, com controle positivo de cada transição.

## Verificação
Matriz "estado × ação × ator" inteira em bateria; 200 inscrições simultâneas sem número repetido.
