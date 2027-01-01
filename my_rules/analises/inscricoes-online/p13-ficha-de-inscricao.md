# P13. Ficha de inscrição

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Onde:** sistema de inscrições (P35) · **Depende de:** P35, P7, P8, P11, P12, P23.1, P23.2

## Fluxo
Escolher edital → criar conta ou entrar → dados pessoais → cargo → declarações e pedidos → revisão → aceite → envio → protocolo → boleto ou isenção.

## Decisões
- **Dados pessoais ficam na conta** e são copiados para a inscrição no envio. Corrigir a conta depois não altera inscrição enviada.
- **Campos:** os da planilha atual (P4), menos os nunca usados. UF, órgão emissor, sexo e raça como listas. CEP preenche o endereço, mas aceita digitação se a consulta falhar.
- **Cargo:** só os do edital, com habilitação, vagas, taxa e atribuições vindas da cópia no edital. O candidato confirma que leu os requisitos.
- **Pedidos** são marcados aqui; os documentos podem ser enviados até o prazo de cada etapa.
- **Rascunho automático**, sem ocupar número de inscrição.
- **Depois de enviada:** não troca de cargo (regra do edital): faz nova inscrição. Nome, nascimento e contato podem ser corrigidos até o fim das inscrições, com registro. Se o boleto já existe, nome e CPF travam.
- **Aviso de prova no mesmo turno** quando o segundo cargo colide, se o edital já tiver as provas montadas (`edital_provas`). Avisa, não impede.
- **Aceite** grava a versão do edital, a do aviso de privacidade, data e IP.
- **Assinatura da autodeclaração:** eletrônica, com sessão autenticada, senha digitada de novo e registro na trilha. O nível exigido (Lei 14.063/2020) depende do P1.

## Etapas
1. Regras puras com testes, no repositório novo. A tela só antecipa; quem decide é a RPC.
2. RPC `enviar_inscricao`: valida tudo de novo, gera número, cria pedidos e boleto pendente numa transação.
3. Telas, uma etapa por vez, pensadas primeiro para celular.
4. Comprovante em PDF e e-mail.

## Verificação
Clique duplo no envio gera uma inscrição só; formulário completo pelo teclado e com leitor de tela; envio às 12h00min01s do último dia é recusado.
