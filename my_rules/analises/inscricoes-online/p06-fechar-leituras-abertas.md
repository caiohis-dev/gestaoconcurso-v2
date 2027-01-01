# P6. Fechar leituras abertas a qualquer conta logada

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 0** · **Depende de:** nada · 🔴 pré-requisito de P7 e P35

## Medido em 31/12 no banco local
- **38 policies de SELECT com `USING (true)` para `authenticated`.**
- Com uma conta que só tem papel comum: lê 4 editais (rascunho incluído), 388 artigos, 3 provas, 19 vínculos de coordenador, 12 unidades e 57 salas.
- 7 funções `SECURITY DEFINER` executáveis sem checagem de quem chama no próprio corpo: `get_coordenador_colaboradores`, `get_coordenador_prova_ids`, `get_coordenador_prova_unidade_ids`, `is_coordenador_prova`, `hash_password`, `recusa_alocacao_se_finalizada`, `recusa_sala_se_finalizada`. As que recebem `p_user_id` respondem sobre **outra pessoa**.

Hoje são cerca de 50 contas conhecidas. Com candidatos, seriam milhares de desconhecidos.

🔴 **Apartar o sistema de inscrições não dispensa este plano.** O banco e a chave pública são os mesmos: a conta criada lá pode chamar direto a API daqui. E toda conta nova recebe o papel `user` (`handle_new_user`), o mesmo da medição acima.

## Decisões
- Função única `tem_gestao(auth.uid())`: verdadeira para superadmin, admin, coordenador. Construída sobre `has_role`, nunca SELECT em `user_roles` (já quebrou o superadmin 3 vezes).
- As 38 policies trocam `true` por essa função. `bancos` só abre também ao colaborador, se a tela dele ler a tabela direto (conferir).
- **O candidato não lê tabela nenhuma do Editais.** Recebe o que precisa por função própria, só de edital com inscrição configurada (P23.1).
- Funções com `p_user_id`: recusar quando o id não é o de quem chama, salvo admin. `hash_password`: revogar, se ninguém a usar.

## Etapas
1. Mapear quem lê cada tabela em `src/` por papel; atenção ao colaborador sem gestão (`PerfilColaborador` usa RPC, o que ajuda).
2. Migration única + `(select tem_gestao(auth.uid()))` para avaliar uma vez por consulta.
3. Bateria SQL com **controle positivo:** admin, superadmin e coordenador continuam lendo; `user` e `colaborador` leem zero.
4. Teste na tela com os 5 papéis.

## Verificação
Repetir a medição acima: a conta comum deve ver 0 em todas. Teste que falha se surgir policy nova com `true`.

## Pode ir ao ar antes do módulo
Sim, e vale por si. É o melhor primeiro item a executar.
