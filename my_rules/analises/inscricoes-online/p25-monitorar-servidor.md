# P25. Monitorar o servidor do site

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** nada

## O que existe
Ubuntu + nginx servindo arquivos estáticos. Passará a servir dois sites (P35): as medidas abaixo valem para cada um, com log separado. Em `monitoramento/` (fora do git) há `hostinger-cpu.js` e `hostinger-logs.js`, que leem por SSH **sob demanda**: não guardam histórico nem avisam.

## O que medir e quando avisar
- Processador acima de 80% por 5 min; memória acima de 85%; disco acima de 80%.
- Respostas 5xx acima de 1% em 5 min; 429 em alta.
- Tempo de resposta: 95% abaixo de 500 ms.
- Certificado e domínio com menos de 20 dias.
- Reinício do servidor, nginx parado, atualização de segurança pendente.

## Decisões
- **Agente no próprio servidor** (Netdata ou equivalente leve), com painel acessível só por túnel SSH. Escolher após medir a memória livre.
- **Aviso sai por canal externo** (P28): servidor caído não avisa que caiu.
- Log do nginx com tempo de resposta, rotação e 30 dias. IP em log é dado pessoal: entra no P3.
- O risco aqui é baixo: o servidor só entrega arquivos. O gargalo provável é o banco (P26).
- Configuração no repo `configura_server_gestaoconcurso`, em script próprio, como os demais.

## Etapas
1. Medir a máquina hoje (recursos e folga).
2. Script do agente, limites e formato de log.
3. Conferir fail2ban e atualizações automáticas.
4. Provocar cada alerta uma vez.

## Verificação
Parar o nginx em janela combinada: o aviso chega em até 5 minutos.
