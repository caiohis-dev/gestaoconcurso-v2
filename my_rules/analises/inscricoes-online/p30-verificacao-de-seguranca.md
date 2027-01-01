# P30. Verificação de segurança

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** todos os de A a E da onda 1

## O que existe
Guia e lista de testes em `my_rules/seguranca/` (fora do git). Escritos antes de haver candidato com conta.

## Mudança de cenário
O inimigo passa a ter conta. Até aqui, conta logada era alguém conhecido.

## O que testar
1. **Entre candidatos:** cada tabela, RPC, função e arquivo, com o id de outra pessoa.
2. **De candidato para gestão:** todas as RPCs, tabelas e funções do gestaoconcurso, chamadas **direto na API** com a conta criada no sistema de inscrições. Sites separados não separam o banco (P35).
3. **Fora de hora:** cada escrita depois do prazo; decisão antes da publicação.
4. **Pagamento:** alterar valor; confirmar sem pagar; retorno falso ou repetido; boleto de outro.
5. **Arquivos:** tipo falso, PDF com script, nome malicioso, link reaproveitado, 5 MB × 1000.
6. **Conta:** descobrir CPF cadastrado, tomar CPF, força bruta, sessão após sair.
7. **Injeção:** nome e fundamentação com HTML exibidos à banca, no PDF e no e-mail; planilha exportada com fórmula (`=`, `+`, `@`).
8. **Banca:** decidir o próprio pedido, julgar o próprio indeferimento, abrir laudo sem ser admin. O segundo fator fica para a próxima versão: registrar como risco aceito, e avisar o terceiro que testar.
9. **Segredos:** no pacote publicado, nos logs e no repositório, dos dois sistemas. A senha de SMTP exposta em setembro ainda consta como rotação pendente: resolver antes.

## Decisões
- **Matriz automática:** toda tabela e função nova precisa de linha na matriz ator × recurso. Sem linha, o teste falha.
- `security-review` a cada entrega do módulo.
- **Teste por terceiro** antes da primeira abertura, em homologação, com autorização escrita. Custo a aprovar.
- Falha alta ou crítica aberta **impede a abertura**.

## Etapas
1. Matriz e bateria. 2. Rodada interna. 3. Terceiro. 4. Correção e novo teste.

## Verificação
Relatório sem falha alta ou crítica, assinado por quem testou.
