# P9. Arquivos do candidato

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** P5, P7, P10, P11

## Situação
O sistema não guarda arquivo nenhum hoje (0 buckets).

## Decisões
- **Bucket privado `inscricoes`**, sem policy de leitura para ninguém. Tudo passa por Edge Function.
- **Envio:** a função confere dono, pedido e prazo (P12) e devolve URL assinada para um caminho sorteado (`edital/inscricao/uuid`). O nome original vai para a tabela, nunca para o caminho.
- **Conclusão obrigatória:** outra função confere tamanho, assinatura do arquivo (bytes iniciais) e SHA-256; só então o documento existe. Envio pela metade não conta.
- **PDF, JPG e PNG; 5 MB por arquivo; 10 por pedido.** Foto do celular é reduzida no aparelho antes de subir.
- **Leitura:** link de 60 segundos, emitido por função que **grava quem abriu antes de responder**.
- **Exibição isolada:** nunca abrir PDF do candidato na origem de nenhum dos dois sites; download forçado ou visualizador que não executa scripts.
- **Substituir não apaga:** gera versão nova; a antiga fica marcada até o prazo fechar. Depois do prazo, nada muda.
- **Antivírus fica fora da primeira versão.** Mitigação: só três formatos, conferência de conteúdo e exibição isolada. Risco registrado, a rever no P30.

## Etapas
1. Migration do bucket e de `pedido_documentos`.
2. Funções `documento-iniciar`, `documento-concluir`, `documento-abrir`.
3. Componente de envio com progresso, nova tentativa e câmera, no sistema de inscrições; visualizador da equipe, no gestaoconcurso.
4. Limpeza diária de envios não concluídos há mais de 24 h.

## Verificação
HTML renomeado para `.pdf` é recusado; link vencido não abre; candidato B não abre arquivo de A; admin que abre aparece na trilha.

## Riscos
Edge Function tem limite de memória: por isso o arquivo sobe direto ao Storage e a função lê só o necessário. Medir o SHA-256 de 5 MB.
