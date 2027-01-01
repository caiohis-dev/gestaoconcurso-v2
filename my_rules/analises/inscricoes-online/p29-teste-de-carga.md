# P29. Teste de carga

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** P5, P13, P15, P26

## Base da estimativa
7.416 inscrições em 2026. Num mês, são cerca de 250 por dia. **Hipóteses:** 20% no último dia (1.500) e metade disso nas 2 últimas horas, ou 6 por minuto. Resultado publicado: 3 mil pessoas consultando em 10 minutos.

## Metas
- 60 inscrições completas por minuto por 30 min (10 vezes o pico estimado).
- 500 pessoas navegando ao mesmo tempo.
- 95% das leituras abaixo de 1 s e dos envios abaixo de 3 s; erros abaixo de 0,5%.
- **Nenhum número repetido, nenhum pedido perdido.**

## Decisões
- **Só em homologação**, com dados fictícios e a mesma instância de produção. Nunca em produção: já houve queda que só o restart resolveu.
- Caixa e e-mail **simulados**, com demora e falha de propósito. Não testar carga contra a Caixa.
- Aproveitar o Artillery já instalado em `monitoramento/`; o roadmap antigo mira telas de colaborador que mudaram: escrever cenários novos.
- Rodadas curtas, de cerca de 1 minuto por degrau, e uma longa de 30 minutos.
- Captcha com chave de teste.

## Cenários
Abertura · última hora · 200 arquivos de 5 MB juntos · publicação de resultado · painel da banca com 8 mil pedidos · equipe trabalhando no gestaoconcurso durante o pico de inscrições (banco compartilhado) · homologação de 8 mil inscritos · um posto com 20 pessoas no mesmo IP.

## Etapas
1. Gerador de 8 mil inscritos fictícios.
2. Cenários e degraus.
3. Corrigir o gargalo e repetir.
4. Fixar o tamanho da instância e os limites de alerta.

## Verificação
Relatório com o ponto de ruptura e a folga em relação ao pico.
