# P5. Infraestrutura

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 0** · **Depende de:** aprovação de custo pelo usuário

## Situação
Plano gratuito: 500 MB de banco, 1 GB de arquivos, 5 GB de tráfego, sem backup, instância Nano, que já derrubou o sistema em 2026-09-10. Produção em `us-west-2`. Nenhum bucket de arquivos.

## Conta de volume (base: 7.416 inscrições)
- Arquivos: se 2.000 pessoas enviarem 3 arquivos de 2 MB, são 12 GB. **Não cabe no gratuito; cabe nos 100 GB do Pro.** Os 2.000 são hipótese (houve 1.793 raças preenchidas e 123 PcD).
- E-mails: 5 por inscrição dão cerca de 37 mil no ciclo.

## Decisões
- **Supabase Pro.** Preço de tabela em 31/12/2026: US$ 25/mês, com backup diário guardado por 7 dias.
- **Instância Small (US$ 15/mês, menos US$ 10 de crédito)** no período de inscrições; o P29 confirma se basta.
- **Recuperação por ponto no tempo (PITR), US$ 100/mês, só entre a abertura e a homologação das inscrições.** O backup diário perderia até um dia de inscrições e pagamentos.
- 🔴 **Mudar produção para São Paulo (`sa-east-1`) antes da primeira inscrição.** Motivos: dado sensível no Brasil (P3) e menor demora. A região não se troca: é projeto novo + restauração, com janela de parada. **Só executar com autorização expressa.**
- **Homologação:** segundo projeto (US$ 10/mês), só com dados fictícios, servindo aos dois sites (P35).
- **O sistema de inscrições usa este mesmo banco** (usuário, 01/01/2027): não há segundo projeto de produção a pagar. O tamanho da instância precisa atender os dois sites juntos.
- **Backup dos arquivos à parte:** o backup do banco não inclui o Storage. Cópia diária cifrada para fora do Supabase.
- **E-mail:** o SMTP da Hostinger fica para a equipe; o volume do candidato vai por provedor transacional atrás da `send-email` (P21).

## Etapas
1. Usuário aprova custos e a mudança de região.
2. Criar homologação; aplicar as migrations; dados fictícios.
3. Ensaiar a migração para `sa-east-1` (dump, Auth, secrets, Edge Functions, `SITE_URL`, `SITE_URL_INSCRICOES`, `.env.production` dos dois repositórios, keep-alive) e medir a parada.
4. Executar em janela sem prova nem coordenação ativa.
5. **Restaurar um backup de verdade** e conferir por contagens, como em 16/09.

## Verificação
Login real, e-mail real, 15 contagens iguais, restauração provada.

## Riscos
- Migrar produção é a ação mais perigosa da lista. O projeto antigo fica intacto e parado até o aceite.
- Preços mudam: conferir em supabase.com/pricing no dia.
