# P23. Integração com os demais módulos

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Depende de:** P11 · Sete subplanos

## Princípios
1. **Um dono por dado.** Quem não é dono lê ou recebe cópia; nunca altera.
2. **A regra de fronteira mora no banco** (gatilho ou RPC), não na tela.
3. **Cópia no momento certo.** O que o candidato aceitou não muda porque alguém editou outro módulo.
4. **Editais por planilha continuam funcionando** exatamente como hoje.
5. Assinatura de RPC existente mudou → atualizar as chamadas em `docs/bateria-*.sql` e no sistema de inscrições (contrato do P35) no mesmo passe.
6. **São dois sites e um banco** (usuário, 01/01/2027). "Inscrições" abaixo é o conjunto de tabelas e regras; o candidato usa o site novo, e a equipe, o módulo `inscricoes` daqui.

## Quem é dono de quê
- **Editais:** regras, cronograma, cargos do edital, taxa.
- **Inscrições:** conta, inscrição, pedidos, boletos, recursos.
- **Candidatos:** a lista de quem faz a prova.
- **Alocação:** sala de cada um.
- **Aplicação de Provas:** prova, unidade, sala, colaborador, ocorrência.
- **Financeiro:** pagamentos a colaboradores.

---

## P23.1 Editais → Inscrições (onda 1)
- **Origem por edital:** campo em `inscricao_editais`: `planilha` (padrão) ou `online`. Só muda enquanto não houver inscrito.
- **Abrir inscrições** é ação com conferência: cargos com taxa, etapas obrigatórias com data, regras de cota e isenção preenchidas, edital publicado.
- **Retrato na abertura:** cargos, taxas, percentuais, critérios e exigências são copiados.
- **Editar o edital depois de aberto:** taxa, cargo e critério passam a ser recusados por gatilho. Datas só pela prorrogação (P12). O resto, por **retificação**: motivo, versão nova, publicação e aviso.
- Excluir edital com inscrição: recusado por `RESTRICT`, com mensagem que diga a causa certa.
- **O candidato não lê as tabelas do Editais** (P6): recebe por função própria, só de edital aberto ou já publicado.
- **Verificação:** mudar taxa após abrir é recusado; edital por planilha segue editável como hoje.

## P23.2 Cargos → Inscrições (onda 1)
- A inscrição aponta para `edital_cargos.id`, nunca para `cargos.id`.
- Nome, escolaridade, conselho e atribuições vêm da cópia no edital (`cargo_nome`, `edital_cargo_atribuicoes`).
- "Puxar do cadastro" num edital com inscrições abertas: recusado.
- Remover cargo do Quadro I com inscrito: recusado por FK. Hoje a prévia da remoção só conta dependentes do edital: incluir inscrições.
- **Verificação:** renomear cargo no catálogo não muda inscrição nem comprovante.

## P23.3 Inscrições → Candidatos (onda 3) 🔴 a mais delicada
**Conflito medido:** `trocar_candidatos_do_edital` apaga e recria a lista inteira, com ids novos. A Alocação aponta para esses ids: a FK recusa a troca se houver sala, e as marcações "fora do automático" somem em cascata.

**Decisões**
- **`candidatos.id` = `inscricoes.id`.** Mesma identidade; reprocessar atualiza, não recria.
- Função `homologar_inscricoes(edital)`: insere ou atualiza os confirmados. Pode rodar de novo sem efeito colateral.
- **Edital `online` recusa a importação por planilha,** e recusa INSERT, UPDATE e DELETE direto em `candidatos`. Regra por gatilho, porque a tela de excluir candidato e a API também gravam ali.
- Cancelar inscrição já homologada: se tem sala, a função diz quem e onde; desfazer é passo consciente.
- **Mapeamento:**
  - `n_inscricao`, `nome`, `cpf`, contatos, endereço e identidade: da inscrição.
  - `cargo_id` do cargo do edital; `cargo` recebe o nome da cópia.
  - `portador_deficiencia`: só se o pedido PcD foi **deferido**.
  - `sala_especial`: texto das opções **deferidas** (P18).
  - `confirmado`: verdadeiro (só entram pagos e isentos).
  - `raca`: código usado hoje pela planilha (conferir a tabela).
  - `data_nascimento` é texto na tabela: gravar no mesmo formato da importação.
  - `concurso_id_origem`: `online`.
- **Cota racial não tem campo em `candidatos`.** Fica em Inscrições e sai em relatório para a classificação.
- `contar_candidatos_por_edital` segue como fonte única do número de inscritos; antes da homologação, a tela diz "inscrições em andamento".
- A regra que tranca renomear cargo com inscrito continua valendo.
- **Verificação:** homologar duas vezes mantém ids e salas; importar planilha é recusado com mensagem clara; edital por planilha importa como antes (`bateria-troca-total-candidatos.sql`).

## P23.4 Inscrições ↔ Alocação de Candidatos (onda 3)
- Os três blocos (comuns, PcD, sala especial) já nascem de `portador_deficiencia` e `sala_especial`: com o P23.3 certo, **a Alocação não muda**.
- 🔴 Pedido tardio deferido (até 72 h antes) muda o bloco de quem já tem sala. A função atualiza o texto e **gera pendência** na tela de especiais; não tira ninguém da sala sozinha.
- **Local de prova ao candidato:** só depois de publicar (P21). Função devolve unidade, endereço, sala e horário apenas do próprio.
- Mudança de sala após a publicação: avisa por e-mail e registra.
- Conferência antes de publicar: ninguém homologado sem sala.
- **Verificação:** alocado e não publicado não aparece na API do candidato.

## P23.5 Inscrições ↔ Aplicação de Provas (onda 3)
- Listas de presença e documentos leem `candidatos`: conferir que o texto de `sala_especial` cabe no leiaute.
- **Colaborador inscrito no mesmo edital:** comparar CPF ao alocar o colaborador e ao homologar a inscrição. **Aviso com lista, não bloqueio**, porque nenhuma regra escrita o proíbe hoje. Vira bloqueio se o usuário quiser.
- **Dois cargos no mesmo turno:** a escolha é na entrada da prova. O sistema entrega a relação dos casos; registrar a opção é papel, como hoje.
- Presença e ausência não são gravadas por candidato no sistema: fora desta versão.
- **Verificação:** colaborador inscrito aparece no aviso com e sem máscara no CPF.

## P23.6 Inscrições × Financeiro (onda 1)
- **A arrecadação fica em Inscrições.** O Financeiro segue isolado, por decisão já escrita na doc dele.
- Reaproveitar **ideias**, não tabelas, do leitor de arquivo bancário; Itaú de pagamento e Caixa de cobrança são leiautes diferentes.
- Relatório de arrecadação por edital, exportável, para superadmin e admin. O papel `financeiro` não ganha acesso; pode ser revisto.
- **Verificação:** usuário só `financeiro` não vê boleto nem inscrito.

## P23.7 Acesso, hub e navegação (onda 1)
- Módulo `inscricoes` em `modulos.ts`, para superadmin e admin, entre Editais e Candidatos.
- A área do candidato **não existe neste site**: está no sistema apartado (P35).
- Quem é gestor e candidato entra em cada site separadamente, com o mesmo e-mail e senha.
- **Candidato que entrar aqui** não tem módulo nenhum: vê uma tela simples com o link do sistema de inscrições, no lugar do estado vazio de hoje.
- 🔴 **Toda conta nova ganha o papel `user`** e apareceria na tela de usuários. Ela precisa excluir, no banco, quem é só candidato, senão milhares de linhas escondem a equipe (e o corte de 1000 linhas é calado).
- `guards.test.tsx` ganha as rotas novas da equipe e o ator "candidato", barrado em todas.
- Documento do módulo em `estrutura/modulos/inscricoes/00-modulo.md` e matriz em `auth-e-permissoes.md`, junto com o código.
- **Verificação:** candidato que digita `/candidatos` cai na tela com o link, sem piscar a gestão; a lista de usuários não muda com 8 mil contas de candidato.

---

## Ordem
P23.7 e P23.1 → P23.2 e P23.6 → P23.3 → P23.4 → P23.5.

## Bateria de ponta a ponta
Edital fictício: abre, 50 inscrições, paga 40, isenta 5, defere 3 PcD e 2 especiais, homologa 45, aloca, publica local, defere pedido tardio, homologa de novo. Nenhum id muda e nenhuma sala se perde.
