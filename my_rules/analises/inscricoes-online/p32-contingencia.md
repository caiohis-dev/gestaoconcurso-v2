# P32. Contingência e incidentes

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** P5, P10, P28

## Regra para o edital (proposta ao jurídico)
Indisponibilidade do sistema por **mais de 2 horas somadas nas últimas 24 horas** de uma etapa prorroga a etapa em 1 dia útil, com aviso no site. Falha do aparelho ou da conexão do candidato não prorroga.
O registro do vigia externo (P28) é a prova da duração.

## Roteiros a escrever (uma página cada)
1. Site fora do ar: um dos dois ou ambos? Ambos ao mesmo tempo apontam para o servidor ou o banco.
2. Banco lento ou parado: conferir a página de situação do Supabase **antes** de mexer.
3. Caixa fora do ar: inscrição continua; boletos em fila; avisar.
4. Erro no cálculo ou no valor do boleto: parar emissão, listar afetados, reemitir.
5. Retorno bancário não chega ou diverge.
6. Publicação errada: substituir a lista e comunicar.
7. Vazamento de dados: conter, preservar provas, avaliar, comunicar. Prazo da ANPD: 3 dias úteis, a confirmar com o jurídico.
8. Conta de admin invadida.
9. Restauração do banco e dos arquivos.
10. Falha grave depois da abertura: pausar, corrigir e prorrogar. Não há sistema substituto (P33).

## Decisões
- **Chave geral por edital:** pausa inscrições, envio de arquivos ou emissão de boleto, cada um separado, com mensagem ao candidato.
- **Perda máxima aceita:** 5 minutos de dados com PITR ligado. **Volta em até 4 horas.** Metas a provar no ensaio.
- Cada roteiro diz quem decide, quem executa e o texto pronto para o público.
- Depois de todo incidente: registro do que houve e o que mudou.

## Etapas
1. Chaves de pausa. 2. Roteiros. 3. Ensaio de restauração cronometrado. 4. Simulado de queda na última hora.

## Verificação
Restauração provada com dados e arquivos; simulado feito por pessoa que não escreveu o roteiro.
