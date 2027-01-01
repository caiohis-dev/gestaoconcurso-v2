# P17. Cota racial e PcD

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1 (pedir) e 2 (decidir)** · **Depende de:** P3, P9, P11, P12, P13

## Cota racial
- Declaração lida e assinada na própria tela, com data automática. Acaba o indeferimento por "assinou e não datou".
- O pedido nasce completo no envio: a análise confere só a regularidade. **Não há banca de heteroidentificação** no edital atual; se passar a existir, é plano novo.
- Declaração falsa: eliminação com contraditório, fora do fluxo automático.

## PcD
1. Candidato marca a opção e envia laudo, identidade e exames (audiometria ou acuidade visual, conforme o caso).
2. Comparece à perícia municipal nos dias do cronograma.
3. Envia o atestado municipal digitalizado.
4. Análise e resultado.
- Campos de desempate: arrimo de família, dependentes, renda. São opcionais e só valem com documento.

## Decisões
- **Irreversível ou reversível** é pergunta obrigatória: só o reversível tem validade (`regras_pcd.validade_meses_laudo_temporario`), contada até o fim das inscrições.
- Pedido incompleto no fim do prazo vira **ampla concorrência**, com aviso claro: é a regra do edital.
- Percentuais e leis vêm de `regras_pcd` e `regras_cotas_raciais`.
- Laudo e atestado são vistos só por admin, com registro de cada abertura. O segundo fator fica para a próxima versão (P8).
- Concorrer às duas cotas: permitido, com dois pedidos; o edital não proíbe. Confirmar no P1.
- PcD **não** implica atendimento especial: a tela pergunta e leva ao P18.

## Etapas
1. Declaração com texto versionado e lei do edital.
2. Formulário PcD em passos, com lembrete da perícia.
3. Análise, publicação e recurso.
4. Envio do resultado ao módulo Candidatos (P23.3).

## Verificação
Laudo reversível fora da validade gera aviso ao candidato antes do envio e à banca. Deferido e não deferido chegam certos à Alocação.
