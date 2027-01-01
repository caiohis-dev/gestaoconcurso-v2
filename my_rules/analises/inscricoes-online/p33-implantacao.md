# P33. Implantação

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** P30, P31, P32

## Decisões
- **Liberação por edital:** o módulo pode estar em produção sem nenhum edital `online`. Subir código não abre inscrição.
- **Entregas pequenas,** cada uma em release com tag. Ordem: banco e funções, gestaoconcurso, sistema de inscrições (P35).
- **P6 primeiro,** sozinho: tem valor próprio e reduz o risco dos demais.
- **Piloto** com edital fictício em produção e pagamento real de valor baixo.
- **Ponto de decisão:** 15 dias antes de publicar o edital, conferir a lista abaixo. **Sem plano B** (usuário, 01/01/2027): faltando item, a publicação do edital é adiada até ele se cumprir. Publicar antes obrigaria a retificar.
- Depois da abertura, falha se resolve com pausa e prorrogação. Não há sistema substituto em momento nenhum.
- **Segunda conferência** 15 dias antes de abrir as inscrições: última chance de prorrogar sem candidato no meio.
- 🔵 O sistema atual segue só para o RPA Superior, até ele terminar (final em 30/04/2027).

## Lista para abrir
- [ ] Convênio e homologação da Caixa aprovados
- [ ] Texto validado pelo jurídico
- [ ] Restauração de backup provada
- [ ] Segurança sem falha alta ou crítica
- [ ] Carga com folga
- [ ] Ensaio geral aprovado
- [ ] Alertas testados e plantão nomeado
- [ ] Posto e suporte treinados
- [ ] Dois analistas nomeados
- [ ] Sistema de inscrições em `fevre.online`, gestão em `concurso.fevre.online`, com links de e-mail conferidos

## Etapas
1. Ordem das releases. 2. Piloto. 3. Treinamento (admins: 2 sessões; posto: 1). 4. Abertura assistida, com equipe de plantão. 5. Revisão após 7 dias.

## Ordem sugerida das entregas
P6 → P5 → P35 → P11, P10, P12 → P7, P8 → P9 → P13, P14 → P15 → P16 a P18 (pedir) → P19 a P21 → P23.3 a P23.5.
