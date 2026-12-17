# Exportar o edital em `.docx` — decisões a tomar

> Criado em 2026-12-17, **antes** de qualquer código. Preencha a linha **"Sua decisão:"** de cada item.
> Pode responder só com a letra; se marcar "outra", escreva qual. Onde eu tenho recomendação, ela
> vem marcada com ⭐ e o motivo — mas a escolha é sua.
>
> O que já está fixo e **não** se decide aqui (é regra do módulo): o `.docx` é mais uma saída do
> mesmo documento montado que a prévia e o `.md` usam — a numeração já vem calculada e nunca é
> refeita — e ele passa pelo **mesmo portão** de pendências da exportação.

---

## A. Escopo

### A1. Reverter a decisão de 16/11 e ter `.docx`?

Em 16/11 ficou "só Markdown, sem PDF e sem DOCX". O `.docx` foi recusado por exigir um pacote novo.

- a) Sim, ter `.docx` agora.
- b) Não, continuar só com `.md`.

**Sua decisão:**
- a) Sim, ter `.docx` agora.

### A2. Aceitar o pacote novo `docx` no projeto?

Gera o arquivo no próprio navegador, sem servidor. Eu meço licença e tamanho antes de instalar, e
ele só carrega quando alguém clica em exportar. A alternativa é converter no servidor com pandoc,
o que exige um serviço novo rodando lá.

- a) ⭐ Pacote `docx` no navegador — menos peças, nada novo no servidor.
- b) Pandoc no servidor.

**Sua decisão:**

### A3. O PDF continua fora?

- a) ⭐ Sim. Quem precisar de PDF salva do Word — e o Word é onde a diagramação final acontece.
- b) Não, quero PDF também (é outro trabalho, maior: ver a comparação na conversa de 17/12).

**Sua decisão:**
- a) ⭐ Sim. Quem precisar de PDF salva do Word — e o Word é onde a diagramação final acontece.


### A4. O `.md` continua existindo ao lado do `.docx`?

- a) ⭐ Sim, os dois no mesmo diálogo — o `.md` serve para revisão e comparação de versões.
- b) Não, só `.docx`.

**Sua decisão:**
- a) ⭐ Sim, os dois no mesmo diálogo — o `.md` serve para revisão e comparação de versões.

---

## B. Referência visual

### B1. Existe um `.docx` original de algum edital da FEVRE (002, 003 ou 004)?

É a melhor referência possível: eu copio estilos, fontes e margens dele em vez de adivinhar. Sem
ele, eu imito o PDF publicado do 002 — e só tenho a transcrição em texto dele, não o arquivo.

- a) Sim — está em: ______________________ (caminho ou "vou mandar")
- b) Não existe / não tenho acesso.

**Sua decisão:**
- a) Sim — está em: /home/caio-teixeira/dev/gestaoconcurso/my_rules/analises/edital.doc 

### B2. Fonte e tamanho do texto

- a) Arial 11
- b) Times New Roman 12
- c) Igual ao `.docx` de referência (B1)
- d) Outra: ______________________

**Sua decisão:**
Copiar do Edital enviado /home/caio-teixeira/dev/gestaoconcurso/my_rules/analises/edital.doc


### B3. Papel e margens

- a) ⭐ A4, margens de 2,5 cm — padrão de documento oficial.
- b) Igual ao `.docx` de referência (B1).
- c) Outra: ______________________

**Sua decisão:**
Copiar do Edital enviado /home/caio-teixeira/dev/gestaoconcurso/my_rules/analises/edital.doc


### B4. Alinhamento do texto

- a) ⭐ Justificado, como nos publicados.
- b) À esquerda.

**Sua decisão:**
- a) ⭐ Justificado, como nos publicados.
---

## C. Cabeçalho e rodapé de cada página

### C1. Cabeçalho repetido em toda página

O 002 publicado repete em cada página: *"MUNICÍPIO DE VOLTA REDONDA / SECRETARIA MUNICIPAL DE
ADMINISTRAÇÃO / CONCURSO PÚBLICO PARA A SECRETARIA MUNICIPAL DE EDUCAÇÃO / Edital Nº. 002/2026-SMA"*.
O sistema já tem esse cabeçalho montado (é o do preâmbulo, E2).

- a) ⭐ Sim, o cabeçalho institucional em toda página, vindo dos campos do edital.
- b) Só na primeira página.
- c) Nenhum — vocês põem no Word.

**Sua decisão:**
- a) ⭐ Sim, o cabeçalho institucional em toda página, vindo dos campos do edital.
### C2. Logotipo no cabeçalho

O sistema só tem o logo da FEVRE (`src/assets/fevre-logo.png`). Brasão do município não existe aqui.

- a) Sem logo.
- b) Logo da FEVRE.
- c) Brasão do município — vou mandar o arquivo.
- d) Outro: ______________________

**Sua decisão:**
- b) Logo da FEVRE.

### C3. Número de página no rodapé

- a) ⭐ "Página X de Y".
- b) Só o número.
- c) Sem número.

**Sua decisão:**
- b) Só o número.
---

## D. Corpo do documento

### D1. Recuo dos níveis (item, subitem, alínea)

- a) ⭐ Recuo crescente por nível — alínea mais para dentro que o subitem.
- b) Tudo na margem, como no texto corrido do publicado.

**Sua decisão:**
- a) ⭐ Recuo crescente por nível — alínea mais para dentro que o subitem. 
Obs: o exemplo enviado em /home/caio-teixeira/dev/gestaoconcurso/my_rules/analises/edital.doc não deve ser usado como referência aqui em nenhum aspecto

### D2. Título de capítulo

Hoje a prévia e o `.md` saem como *"7. DAS INSCRIÇÕES"* (número + título em caixa alta).

- a) ⭐ Igual ao `.md`, em negrito.
- b) Com a palavra: *"CAPÍTULO 7 – DAS INSCRIÇÕES"*.
- c) Outro: ______________________

**Sua decisão:**
- c) Outro: 7 – DAS INSCRIÇÕES (sem a palavra TITULO)

### D3. Capítulo começa em página nova?

- a) Não — segue no fluxo, como nos publicados.
- b) Sim.

**Sua decisão:**
- a) Não — segue no fluxo, como nos publicados.

### D4. Anexos começam em página nova?

- a) ⭐ Sim — cada anexo numa página nova.
- b) Não.

**Sua decisão:**
- a) ⭐ Sim — cada anexo numa página nova.

### D5. As 843 ruas do Anexo de abrangência

É o maior trecho do documento (no 004).

- a) ⭐ Tabela (unidade × logradouro), com o cabeçalho da tabela repetido em cada página.
- b) Lista corrida por unidade, em duas colunas, para ocupar menos páginas.

**Sua decisão:**
- a) ⭐ Tabela (unidade × logradouro), com o cabeçalho da tabela repetido em cada página.

### D6. Quadros (I, II, III…)

- a) ⭐ Tabela na largura da página, cabeçalho repetido quando passar de página, fonte um ponto
  menor que o texto.
- b) Mesma fonte do texto.

**Sua decisão:**
- b) Mesma fonte do texto.

---

## E. Pendências e fecho

### E1. Pendência que alguém CONFIRMOU no portão — como sai no `.docx`?

No `.md` ela sai visível, como citação: *"PENDÊNCIA: …"*. O portão só deixa exportar com cada uma
confirmada pelo nome, mas confirmar não a resolve.

- a) ⭐ Visível, destacada (caixa ou fundo amarelo) — para não ir ao Diário Oficial sem que alguém veja.
- b) Some do arquivo (só o portão a mostra).

**Sua decisão:**
- a) ⭐ Visível, destacada (caixa ou fundo amarelo) — para não ir ao Diário Oficial sem que alguém veja.

### E2. Fecho e assinatura

O modelo já termina com *"Volta Redonda, {data de publicação}."* e os campos de local, data e
assinatura. A pergunta é só de forma:

- a) ⭐ Visível, destacada (caixa ou fundo amarelo) — para não ir ao Diário Oficial sem que alguém veja.
- b) Só o texto, sem linha.
- c) Vocês assinam/inserem no Word.

**Sua decisão:**
- a) ⭐ Visível, destacada (caixa ou fundo amarelo) — para não ir ao Diário Oficial sem que alguém veja.

---

## F. Na tela

### F1. Onde fica o `.docx`

- a) ⭐ No mesmo diálogo de exportar, com a escolha `.md` / `.docx` — um portão só.
- b) Dois botões separados no Studio.

**Sua decisão:**
- b) Dois botões separados no Studio.
---

## Algo que eu não perguntei e você quer?

**Escreva aqui:**
