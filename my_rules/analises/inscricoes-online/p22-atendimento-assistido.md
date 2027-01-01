# P22. Atendimento assistido e suporte

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** P7, P13, P14

## Por que existe
Sem papel, quem não tem internet, celular ou prática digital precisa de um lugar. O edital atual já oferece a Subprefeitura do Retiro.

## Decisões
- **No posto, o candidato usa a própria conta.** O atendente orienta e digitaliza; não tem acesso privilegiado, nem papel novo.
- Computador em modo visitante, com encerramento de sessão ao final e sem senha salva. A saída por inatividade, que o gestaoconcurso já tem, precisa existir também no sistema novo.
- **Quem não tem e-mail:** o posto ajuda a criar um. Não se cria conta sem e-mail, porque a prova de posse depende dele.
- O posto precisa de leitor de documentos ou câmera, e impressora para o boleto.
- **Suporte:** e-mail e telefone nas telas, com horário. O admin localiza a inscrição por número ou CPF e vê a situação.
- **O admin não preenche nem envia em nome do candidato.** Exceção só para CPF tomado (P7) e correção de dado com documento, ambas registradas.
- Ajuda escrita: 10 perguntas, passo a passo com imagens e vídeo curto com legenda.

## Etapas
1. Definir com a Prefeitura locais, horários e responsáveis; entram no edital por `edital_canais_atendimento`.
2. Tela de consulta para suporte, sem laudos, no gestaoconcurso.
3. Material de ajuda e treinamento do posto.
4. Conferir se os limites por IP (P8) aguentam um posto cheio.

## Verificação
Ensaio no posto real: 10 inscrições seguidas do mesmo IP sem bloqueio.
