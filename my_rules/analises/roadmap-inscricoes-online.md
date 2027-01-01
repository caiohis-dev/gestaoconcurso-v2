# Roadmap VIVO: Inscrições online e Área do Candidato

> **Documento de acompanhamento.** Criado em 2026-12-31 e atualizado a cada avanço: mude o status do plano, registre a decisão e acrescente uma linha no histórico, tudo no mesmo passe.
>
> **Status geral:** 📝 35 planos escritos (P24 fora do escopo). P6 feito no banco local, fora de produção; os demais não começaram. Decisões revisadas pelo usuário em 2027-01-01. **Próximo passo:** conferir as telas do P6 e decidir quando ele sobe.

**Legenda:** ⏳ não iniciado · 📝 plano escrito, não executado · 🔵 em andamento · 🟢 concluído · 🔴 bloqueado · ❌ fora do escopo

## O que é

Um **sistema apartado**, em diretório próprio, com a mesma aparência e o **mesmo banco** do gestaoconcurso ([P35](./inscricoes-online/p35-sistema-apartado.md)). Nele, qualquer pessoa cria conta, se inscreve, paga o boleto, envia documentos, faz pedidos e recorre. A equipe analisa num módulo do gestaoconcurso. Substitui os envelopes entregues na FEVRE e o sistema de inscrição usado hoje. Vale para o **próximo edital**, não para o RPA Superior.

## O que depende de você

*Lista do usuário, anotada a pedido dele em 2027-01-01.*

1. **Caixa:** pedir ao gerente o convênio, os manuais vigentes e o ambiente de testes. É o que mais pode atrasar; a lista está no [P15](./inscricoes-online/p15-boleto-caixa.md).
2. **Custos:** aprovar cerca de US$ 40 por mês, mais US$ 100 por mês de backup contínuo só no período crítico ([P5](./inscricoes-online/p05-infraestrutura.md)).
3. **Banco em São Paulo:** hoje ele fica nos EUA, e laudos e raça são dados sensíveis. Recomendo mudar, mas isso exige uma parada do sistema e sua autorização.
4. **Jurídico:** validar cópia digital de laudo, assinatura eletrônica, fim do papel e prazos de guarda ([P1](./inscricoes-online/p01-regras-e-responsabilidades.md), [P3](./inscricoes-online/p03-lgpd.md), [P32](./inscricoes-online/p32-contingencia.md)).
5. **Equipe:** indicar pelo menos dois analistas por edital e alguém para dividir o plantão.
6. ~~**Confirmar uma resposta:** entendi "Isso" como "se não ficar pronto, usamos o sistema atual mais uma vez". É isso?~~ 🟢 Respondido em 2027-01-01: **sem plano B** (D8).

## Decisões do usuário (2026-12-31)

- **D1. Substituir** o sistema atual de inscrição, e não integrar com ele. Não temos acesso a ele.
- **D2. Só boleto,** emitido por nós no **padrão da Caixa**. Sem PIX.
- **D3. Notas e classificação ficam fora** deste projeto.
- **D4. Sem entrega em papel** como alternativa ao digital.
- **D5. Próximo edital em fevereiro de 2027.** 🔵 Se é publicação ou abertura, "não importa por agora": os planos seguem dependência, não data.
- **D6. Superadmin e admin analisam** isenção, cotas, laudos e recursos.
- **D7. Impugnação continua por e-mail.**
- **D8. Sem plano B** (respondida em 2027-01-01). Se o sistema não ficar pronto, o edital espera; não se volta ao sistema atual (P33).

## Decisões do usuário (2027-01-01)

- **D9. Sistema de inscrição apartado,** em `~/dev/gestaoinscricao`, com as mesmas cores, estilos e UX, compartilhando o mesmo banco (P35).
- **D10. Cadastro aberto:** qualquer pessoa com internet cria a própria conta (P7).
- **D11. Segundo fator fica para uma próxima versão** (P8). O risco de um admin com a senha roubada expor laudos fica aceito até lá.
- **D12. As demais decisões abaixo estão aprovadas.**
- **D13. O painel da equipe fica no gestaoconcurso** (P19, P35).
- **D14. Endereços:** o sistema de inscrições assume `fevre.online`, e o gestaoconcurso passa para `concurso.fevre.online`. A troca é em três passos (P35).
- **D15. Este projeto é a versão 4,** iniciada em 2027-01-01. A tag `v4.0.0` nasce na primeira subida.

## Decisões minhas, aprovadas em 2027-01-01

As que mais pesam; as demais estão em cada plano.

- **Um e-mail é uma conta só nos dois sistemas,** porque o banco é o mesmo. A senha é criada pelo link enviado ao e-mail, e candidato não é papel (P7).
- **Quem indefere não julga o recurso** (P1, P11).
- **Resultado só aparece ao candidato depois de publicado** (P11, P21).
- **Taxa, cargos e critérios travam quando as inscrições abrem;** depois, só prorrogação ou retificação (P23.1).
- **A inscrição vira candidato com o mesmo identificador,** e a importação por planilha é recusada nesses editais (P23.3).
- **Boleto registrado na hora pelo webservice da Caixa;** a baixa vem do arquivo de retorno, enviado à mão por um admin na primeira versão (P15).
- **A arrecadação fica em Inscrições;** o Financeiro continua isolado (P23.6).
- **Colaborador inscrito no mesmo edital gera aviso,** não bloqueio (P23.5).
- **Sem antivírus na primeira versão,** com o risco registrado e mitigado (P9).
- **O atendente do posto não ganha acesso especial;** o candidato usa a própria conta (P22).
- **Edital só abre com a lista de 10 itens cumprida** (P33).

**Novas, decorrentes de D9 e D10 (revisar):**

- **Só o gestaoconcurso tem migrations e Edge Functions;** o sistema novo conversa por um contrato de funções (P35).
- **A aparência é copiada,** com um script que acusa divergência, e não vira pacote compartilhado (P35).
- **O cadastro é aberto pela nossa função,** e o cadastro direto do Supabase segue desligado: para o candidato não muda nada (P7).

## Achados do levantamento

- 🔴 **`concurso.fevre.online` já aponta para o servidor e hoje mostra o site de uma campanha eleitoral,** hospedado na mesma máquina (medido em 2027-01-01, P35).
- 🔴 **Sem plano B, a Caixa vira o caminho crítico:** sem convênio homologado não há boleto, e sem boleto não há edital (P15).
- 🔴 **Apartar o sistema não aparta o banco.** A conta criada no site novo pode chamar direto a API do gestaoconcurso: o P6 continua obrigatório (P35).
- 🔴 **Toda conta nova ganha o papel `user`** e apareceria na tela de usuários: com milhares de candidatos, ela esconderia a equipe (P23.7).
- 🔴 **Qualquer conta logada lê todos os editais, inclusive rascunho,** 388 artigos, 19 vínculos de coordenador, provas e salas (medido com uma conta comum no banco local). São 38 regras de leitura abertas. É falha de hoje, não só do módulo novo (P6).
- 🔴 **Sem acesso ao sistema atual, não sabemos quais números de boleto ele já usou.** Usar o mesmo código de beneficiário pode colidir (P15).
- 🔴 **A importação de candidatos recria a lista com identificadores novos,** o que quebraria salas já distribuídas (P23.3).
- **Etapas do cronograma sem chave** (isenção preliminar e recurso, no RPA Superior) não são reconhecíveis pelo sistema, e nada impede chave repetida (P12).
- **O sistema atual já separa pessoa de inscrição:** 7.020 pessoas e 7.416 inscrições na planilha de 2026 (P4).
- **O cálculo do boleto foi conferido:** meu script reproduz o exemplo do manual da Caixa dígito a dígito (P15).

## Ondas de entrega

As etapas do edital acontecem em datas diferentes, então a entrega é em ondas:

- **Onda 0, antes de publicar o edital:** P1, P2, P3, P4, P5 e P6. O texto publicado obriga o sistema a cumprir o que promete.
- **Onda 1, antes de abrir as inscrições:** P35, P7 a P18 (nos pedidos, basta conseguir enviar), avisos do P21, P22, P23.1, P23.2, P23.6, P23.7 e P25 a P33.
- **Onda 2, antes do primeiro resultado de pedido:** P19, P20 (isenção e inscrição), listas do P21 e a análise de P16 a P18.
- **Onda 3, antes da alocação e da prova:** P23.3, P23.4, P23.5 e o restante de P20 e P21.
- **Contínuo:** P31 (testes) e P34 (documentação).

**Convivência com o RPA Superior:** inscrições de 18/01 a 15/02, prova em 21/03 e resultado final em 30/04/2027, tudo no sistema atual. Ele só pode ser desligado depois.

## Os planos

Índice resumido, com arquivo e objetivo: [00-indice.md](./inscricoes-online/00-indice.md).

O detalhe de cada um está no arquivo do link. A execução segue as ondas acima, e cada plano só começa com a sua aprovação.

## A. Definições (antes de qualquer código)
- 📝 **[P1](./inscricoes-online/p01-regras-e-responsabilidades.md). Regras e responsabilidades:** o que fica digital e o que fica presencial (perícia, prova, posse); quem analisa cada pedido; validação jurídica com a Prefeitura.
- 📝 **[P2](./inscricoes-online/p02-texto-do-edital.md). Texto do edital:** nova versão do modelo padrão, sem envelopes; formatos de arquivo, protocolo, horário-limite, assinatura eletrônica e contingência.
- 📝 **[P3](./inscricoes-online/p03-lgpd.md). LGPD:** base legal, dados mínimos, prazo de guarda e descarte, quem vê laudo e autodeclaração, relatório de impacto, pedidos do titular.
- 📝 **[P4](./inscricoes-online/p04-sistema-atual.md). Sistema atual de inscrição:** será **substituído** (D1). Levantar tudo o que ele faz (ficha, boleto, baixa, planilha) para nada se perder na troca, e definir quando é desligado.

## B. Fundação e segurança
- 📝 **[P5](./inscricoes-online/p05-infraestrutura.md). Infraestrutura:** plano pago do banco, backup automático com restauração testada, ambiente de homologação, armazenamento e e-mail em volume.
- 🔵 **[P6](./inscricoes-online/p06-fechar-leituras-abertas.md). Fechar as leituras abertas a qualquer conta logada:** hoje editais (sem distinguir rascunho), provas, coordenadores e outras tabelas têm leitura liberada a qualquer autenticado (medido no banco local em 2026-12-31). Pré-requisito para dar conta a candidato.
- 📝 **[P7](./inscricoes-online/p07-identidade-do-candidato.md). Identidade do candidato:** cadastro aberto a qualquer pessoa, senha criada pelo e-mail, recuperação de acesso; convivência com a conta de colaborador, inclusive quando a pessoa é os dois.
- 📝 **[P8](./inscricoes-online/p08-protecao-contra-abuso.md). Proteção contra abuso:** limite de tentativas, captcha, robôs, enumeração de CPF, senha forte. Segundo fator na próxima versão (D11).
- 📝 **[P9](./inscricoes-online/p09-arquivos.md). Arquivos:** área privada, tipo e tamanho validados, antivírus, links temporários, registro de cada acesso.
- 📝 **[P10](./inscricoes-online/p10-auditoria.md). Auditoria:** trilha inalterável de quem enviou, viu, decidiu e mudou, com data, hora e protocolo.
- 📝 **[P35](./inscricoes-online/p35-sistema-apartado.md). Sistema apartado:** diretório e endereço próprios, mesma aparência, mesmo banco; quem é dono do quê, contrato entre os dois e ordem de publicação.

## C. Núcleo do módulo
- 📝 **[P11](./inscricoes-online/p11-modelo-de-dados.md). Modelo de dados e estados:** pessoa, inscrição, pedido, documento, pagamento e recurso, com as transições garantidas no banco.
- 📝 **[P12](./inscricoes-online/p12-motor-de-prazos.md). Motor de prazos:** cada etapa abre e fecha pelo cronograma do edital, na hora do servidor; prorrogação e retificação.
- 📝 **[P13](./inscricoes-online/p13-ficha-de-inscricao.md). Ficha de inscrição:** dados, cargo, declarações, aceite, mais de uma inscrição, comprovante; correção de dados.
- 📝 **[P14](./inscricoes-online/p14-area-do-candidato.md). Área do candidato:** situação, pendências, documentos, prazos, avisos e segunda via; celular e acessibilidade.
- 📝 **[P15](./inscricoes-online/p15-boleto-caixa.md). Pagamento:** **só boleto** (D2); convênio com o banco, emissão, baixa automática, conciliação, pagamento duplo, atrasado ou divergente.

## D. Pedidos, análise e recursos
- 📝 **[P16](./inscricoes-online/p16-isencao.md). Isenção:** critérios, anexos, resultado preliminar, recurso, resultado definitivo e liberação do boleto ao indeferido.
- 📝 **[P17](./inscricoes-online/p17-cotas-e-pcd.md). Cotas raciais e PcD:** autodeclaração, laudos, exames, perícia presencial e resultado.
- 📝 **[P18](./inscricoes-online/p18-atendimento-especial-e-jurado.md). Atendimento especial e jurado:** opções estruturadas, lactante, pedido fora do prazo e comprovante de jurado.
- 📝 **[P19](./inscricoes-online/p19-painel-da-banca.md). Painel da banca:** análise por superadmin e admin (D6), filas, reserva de pedido, justificativa obrigatória e impedimento de analista.
- 📝 **[P20](./inscricoes-online/p20-recursos-e-impugnacao.md). Recursos e impugnação:** inscrição, gabarito (um por questão), pedido de vista da folha. A impugnação segue por e-mail (D7).
- 📝 **[P21](./inscricoes-online/p21-publicacoes-e-comunicacao.md). Publicações e comunicação:** listagens oficiais, local de prova, resultado individual e e-mails com registro de envio.
- 📝 **[P22](./inscricoes-online/p22-atendimento-assistido.md). Atendimento assistido:** posto presencial que ajuda o candidato a usar o sistema digital; canal de suporte. Sem papel (D4), é a única saída de quem não tem internet.

## E. Integração com os demais módulos (plano específico)
- 📝 **[P23](./inscricoes-online/p23-integracao-com-modulos.md). Contrato de integração:** quem é dono de cada dado, em que momento passa ao outro módulo e o que cada um pode alterar. Subplanos:
  - 📝 **P23.1 Editais:** fonte de cronograma, cargos, taxas, cotas e critérios; congelar as regras na abertura e tratar retificação.
  - 📝 **P23.2 Cargos:** usar a cópia do cargo guardada no edital, nunca o catálogo vivo.
  - 📝 **P23.3 Candidatos:** inscrição homologada vira candidato; reprocessar não pode trocar o identificador de quem já tem sala; origem "planilha" ou "inscrição" por edital, com a importação bloqueada na segunda. É a integração mais delicada.
  - 📝 **P23.4 Alocação de Candidatos:** PcD e atendimento especial deferidos alimentam os blocos; mudança depois da alocação; publicação do local de prova.
  - 📝 **P23.5 Aplicação de Provas:** listas de presença, salas e ausência; optar por um cargo no mesmo turno; impedir colaborador inscrito no mesmo edital.
  - 📝 **P23.6 Financeiro:** hoje é isolado por decisão e só paga; definir se a arrecadação fica em Inscrições ou se essa fronteira muda.
  - 📝 **P23.7 Acesso e hub:** papéis, rotas, guardas e cartão do módulo da equipe; candidato nunca chega às telas de gestão nem à lista de usuários.
- ❌ **[P24](./inscricoes-online/p24-notas-e-classificacao.md). Notas e classificação:** **fora do escopo** (D3). A publicação do resultado (P21) e os recursos do gabarito (P20) continuam; de onde vêm as notas exibidas ao candidato se define no P21.

## F. Monitoramento e capacidade
- 📝 **[P25](./inscricoes-online/p25-monitorar-servidor.md). Servidor do site:** processador, memória, disco, rede, erros e tempo de resposta do nginx, validade do certificado e do domínio.
- 📝 **[P26](./inscricoes-online/p26-monitorar-banco-e-servicos.md). Banco e serviços:** processador, memória, conexões, disco, consultas lentas, travas, armazenamento, tráfego, funções e cotas do plano.
- 📝 **[P27](./inscricoes-online/p27-monitorar-fluxo.md). Fluxo de negócio:** inscrições por hora, falhas de envio, boletos sem retorno, e-mails recusados, filas paradas e divergência entre módulos.
- 📝 **[P28](./inscricoes-online/p28-alertas.md). Alertas:** verificação externa de disponibilidade, limites, canal de aviso, plantão nas datas críticas e página de situação.
- 📝 **[P29](./inscricoes-online/p29-teste-de-carga.md). Teste de carga:** abertura, última hora de inscrição, prazo do boleto e divulgação de resultado; só em homologação. Retoma o roadmap de monitoramento já iniciado.

## G. Garantia, entrada no ar e operação
- 📝 **[P30](./inscricoes-online/p30-verificacao-de-seguranca.md). Verificação de segurança:** testes de permissão entre candidatos, revisão das funções, teste de invasão e correções antes da abertura.
- 📝 **[P31](./inscricoes-online/p31-testes-funcionais.md). Testes funcionais:** baterias no banco, testes de tela e ensaio completo com edital fictício.
- 📝 **[P32](./inscricoes-online/p32-contingencia.md). Contingência e incidentes:** queda na última hora, banco ou boleto fora do ar, vazamento de dados, restauração e critério de prorrogação.
- 📝 **[P33](./inscricoes-online/p33-implantacao.md). Implantação gradual:** piloto pequeno, liberação por edital, pausa e prorrogação se algo falhar e treinamento da equipe.
- 📝 **[P34](./inscricoes-online/p34-documentacao-e-encerramento.md). Documentação e encerramento:** contrato do módulo, manual da banca, ajuda ao candidato, arquivamento e descarte após a validade.

## Para a próxima versão

- **Segundo fator (TOTP)** para superadmin e admin (D11; desenho no P8).
- Antivírus nos anexos (P9) e baixa automática do retorno da Caixa (P15).
- Login gov.br (P7) e consulta automática ao CadÚnico (P16).

## Histórico

- **2026-12-31:** documento criado com 34 planos; D1 a D5 decididas; P24 sai do escopo. Base: leitura do edital RPA Superior (backup de 27/12 e scripts posteriores) e das docs dos módulos.
- **2026-12-31, mais tarde:** respondidas as perguntas abertas (D6 a D8; a data deixou de condicionar). Escritos os 34 planos em `inscricoes-online/`, com medições no banco local, leitura da planilha do concurso 242 e dos manuais oficiais da Caixa. Nada foi implementado nem executado em produção.
- **2027-01-01, onde paramos:** planos escritos e aguardando a revisão do usuário. Em aberto: as 6 pendências de "Só você pode resolver" e a autorização para começar pelo P6, no banco local.
- **2027-01-01, mais tarde:** o usuário aprovou as decisões, com três mudanças (D9 a D11). Criado o P35; P7 reescrito; ajustados P2, P3, P5, P6, P8, P9, P11, P13, P14, P17, P19, P21 a P23, P25, P26 e P28 a P34. Só documentos: nada implementado.
- **2027-01-01, terceira rodada:** decididos D8 (sem plano B), D13 e D14, e o diretório `~/dev/gestaoinscricao`. Ajustados P2, P4, P14, P19, P32, P33 e P35. A lista "O que depende de você" foi anotada a pedido do usuário.
- **2027-01-01, início da versão 4** (D15). Planos versionados no git; índice resumido em `inscricoes-online/00-indice.md`. Próximo: P6.
- **2027-01-01, P6 executado no local:** 38 leituras fechadas, na branch `db/fechar-leituras-abertas`. Produção segue com a falha até a subida.
