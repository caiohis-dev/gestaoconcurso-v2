# P31. Testes funcionais e ensaio

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Todas as ondas** · **Depende de:** cada plano

## Camadas
- **Regra pura** (Vitest): cálculo do boleto, validade de laudo, prazos, critérios.
- **Tela** (Vitest): formulários, situações, mensagens. O Supabase é simulado: não prova regra de banco.
- **Banco** (`docs/bateria-inscricoes-*.sql`): transições, RLS, prazos, concorrência; sempre com `ROLLBACK` e controle positivo.
- **Edge Functions** (`npm run test:ef`): conta, arquivo, boleto. ⚠️ Conferir antes quais enviam e-mail de verdade.
- **Ponta a ponta** (novo, Playwright): os 6 caminhos principais, em homologação.

Testes de tela do candidato e ponta a ponta moram no repositório novo; baterias SQL e testes de Edge Function, neste (P35).

## Os 6 caminhos
Pagante comum · isento deferido · isento indeferido que paga · PcD com atendimento especial · recurso de inscrição · colaborador que também é candidato.

## Decisões
- **Relógio controlável em homologação** para percorrer o cronograma num dia. Essa porta não existe em produção, e há teste que prova isso.
- **Ensaio geral** com edital fictício e 10 pessoas reais, do anúncio ao local de prova.
- Baterias entram numa lista executável por um comando só: bateria que ninguém roda apodrece (já aconteceu).
- CI: decidir se o Supabase local sobe no GitHub para rodar as baterias.
- Celular Android simples, iPhone, computador do posto e leitor de tela.

## Etapas
1. Esqueleto das baterias junto com o P11.
2. Cenários de cada plano, na mesma entrega.
3. Ponta a ponta. 4. Ensaio geral. 5. Correções e segundo ensaio.

## Pronto para abrir quando
Os 6 caminhos passam duas vezes seguidas e o ensaio geral não deixa falha sem dono.
