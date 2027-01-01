# P26. Monitorar banco e serviços

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** P5

## O que existe
`supabase-monitor.js` lê processador e conexões sob demanda. `pg_stat_statements` está instalado (medido no local). O `keep-alive` bate todo dia.

## O que medir e quando avisar
- **Conexões** acima de 70% do limite (60 diretas na Micro, 90 na Small).
- Processador acima de 80% por 5 min; memória; crédito de disco.
- **Travas** acima de 10 s; consulta acima de 2 s; bloqueio mútuo.
- Edge Functions: erros acima de 2%, tempo e estouro de memória.
- Storage, tráfego e usuários ativos: 70% e 90% da cota do plano.
- Auth: falhas de login em alta. Backup do dia feito.

## Decisões
- **Coleta contínua** do endpoint de métricas do projeto, a cada minuto, a partir do servidor; histórico de 90 dias.
- Chave de leitura fora do repositório e com o menor privilégio possível. A de `service_role` não vai para o servidor.
- **Linha de base antes de abrir:** uma semana de uso normal.
- Revisão semanal das 10 consultas mais caras durante o ciclo.
- Painel único com P25 e P27.
- **Separar a origem da carga** (gestão ou inscrições): o banco é um só, e o aviso precisa dizer de onde vem o peso.

## Etapas
1. Conferir quais métricas o plano Pro expõe.
2. Coletor, painel e limites.
3. Consultas prontas de diagnóstico (travas, lentas, tamanho), somente leitura.
4. Roteiro "o banco está lento", com o que fazer e o que **não** fazer: o restart apaga a evidência.

## Verificação
Em homologação, abrir conexões até 70% e ver o aviso.
