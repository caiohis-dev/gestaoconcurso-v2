# P14. Área do candidato

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Onde:** sistema de inscrições (P35) · **Depende de:** P35, P7, P11, P13

## Rotas
Em `fevre.online` (P35):
- `/` (pública): editais abertos, prazos, links e "Acesso da equipe e colaboradores" para `concurso.fevre.online`.
- `/edital/:id` (pública): documento, cronograma e listas (P21).
- `/criar-conta`, `/entrar`, `/recuperar-acesso` e `/criar-senha` (públicas).
- `/minhas-inscricoes`.
- `/minhas-inscricoes/:id`: situação, pedidos, documentos, boleto, recursos, prova.
- `/meus-dados`: dados e senha.

## Decisões
- **Aplicação e endereço próprios** (usuário, 01/01/2027), com a mesma aparência do gestaoconcurso. Substitui a decisão anterior, de mesma aplicação e domínio.
- **A tela responde três perguntas no topo:** estou inscrito? falta alguma coisa? até quando?
- **Linguagem de situação,** não de estado interno: "Aguardando pagamento até 16/02", "Documento recebido, em análise".
- **Pendência com ação ao lado.** Nenhum aviso sem dizer o que fazer.
- **Prazo encerrado mostra a data em que encerrou,** em vez de esconder o botão.
- **Nada de resultado antes da publicação** (P11).
- Acessibilidade: WCAG 2.1 AA; é público que inclui pessoas com deficiência visual, motora e auditiva.
- Celulares antigos e conexão ruim: página inicial leve e envio que retoma.
- **Guard próprio e simples:** ou a pessoa entrou, ou não. Não há papéis neste site; superadmin aqui é um candidato como outro. O `RequireAcesso` do gestaoconcurso não muda.

## Etapas
1. Rotas e guard, com teste de cada rota com e sem sessão.
2. RPC `minha_inscricao(id)` que devolve tudo de uma vez, já filtrado pelo que foi publicado.
3. Telas; textos revisados com o usuário.
4. Teste com 3 pessoas de fora, uma delas com leitor de tela.

## Verificação
Trocar o id na URL pelo de outra pessoa responde "não encontrada". Resultado gravado e não publicado não aparece na resposta da API.
