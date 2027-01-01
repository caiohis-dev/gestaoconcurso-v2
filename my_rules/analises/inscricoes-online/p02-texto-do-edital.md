# P2. Texto do edital digital

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 0** · **Depende de:** P1, P3

## Objetivo
Nova versão do modelo padrão em `src/lib/edital-modelo/`, coerente com o que o sistema faz.

## O que existe
O modelo é código (um arquivo por capítulo) aplicado por migration e pela RPC `aplicar_edital_modelo`. Editais já criados guardam o próprio texto: o RPA Superior não muda.

## Capítulos que mudam
- `inscricao-e-pagamento`: endereço do sistema de inscrições, `fevre.online` (P35), conta aberta a qualquer pessoa, ficha, boleto na área do candidato. Sai *"O boleto somente estará apto para pagamento 1 (um) dia útil após…"*, porque o registro na Caixa é na hora; entra a orientação de tentar de novo se o banco estiver fora do ar.
- `isencao-taxa`, `vagas-cotas-raciais`, `vagas-pcd`, `condicoes-especiais-prova`, `desempate-e-resultado` (jurado), `comprovante-inscricao`, `recursos-prova-objetiva`: saem envelope, limite por portador, fotocópia, "9h às 16h" e *"Não serão aceitos documentos postados eletronicamente"*.
- `disposicoes-preliminares`: aviso de privacidade mais completo (P3).
- `disposicoes-gerais`: regra de indisponibilidade do sistema (P32); impugnação continua por e-mail.
- `anexos`/cronograma: etapas novas com chave própria (P12).

## Textos novos
Formatos aceitos (PDF, JPG, PNG, até 5 MB por arquivo); protocolo com data e hora; horário oficial de Brasília; o que vale é o envio concluído, não o iniciado; assinatura eletrônica; dois laudos distintos viram **dois pedidos distintos**.

## Etapas
1. Varrer o modelo por "envelope", "fotocópia", "pessoalmente", "impressora", "Correios", "9h" e listar cada artigo.
2. Redigir com o usuário, capítulo a capítulo, como na rodada do edital padrão.
3. Nova versão do modelo + migration + bateria `docs/bateria-edital-modelo.sql`.
4. Validação jurídica antes de aplicar.

## Verificação
Teste que falha se o modelo digital contiver qualquer termo da lista do passo 1. `edital-modelo.test.ts` segue verde.

## Riscos
- O texto promete prazo e canal: publicar antes de o sistema estar pronto obriga a retificar.
- As RPCs e telas citam `limite_envelopes_por_candidato` (`inscricao_config`): vira campo sem uso no modelo digital; não dropar enquanto houver edital antigo.
