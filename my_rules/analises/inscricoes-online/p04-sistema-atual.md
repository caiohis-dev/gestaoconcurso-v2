# P4. Sistema atual de inscrição

**Status:** 📝 planejado (2026-12-31) · **Onda 0** · **Depende de:** nada

## Situação
Não temos acesso ao sistema atual (usuário, 31/12). Ele será substituído. O levantamento usa só o que é público e o que ele exporta.

## O que a planilha exportada revela (7.416 linhas, concurso 242)
- **Duas identidades:** `N_INSCRICAO` (7.416 distintos) e `ID` da pessoa (7.020). Ou seja, 396 inscrições além da primeira: **uma pessoa, várias inscrições**. O modelo de P11 repete essa divisão.
- `SENHA` existe e vem vazia: **a pessoa já tem conta lá**.
- `CONFIRMADO`: 7.231 sim, 185 não (não pagaram). Só os confirmados entram no nosso sistema.
- Sempre preenchidos: nome, CPF, endereço, CEP, identidade (número, órgão, emissão, UF), e-mail, sexo, nascimento.
- Parciais: celular 6.815, telefone 3.281, complemento 4.273, hora de nascimento 3.089, raça 1.793, deficiência 123.
- Nunca usados: `REGISTRO_ORGAO`, `TIPOPROVA`.
- Órgão emissor é texto livre (200 grafias): no novo, lista fechada.

## Decisões
- **Não migrar contas nem senhas.** Cada pessoa cria conta nova.
- **Não migrar inscrições antigas.** Continuam entrando por planilha.
- **Referência de campos:** as colunas acima, mais os pedidos que hoje são papel.
- 🔵 **Convivência:** o RPA Superior (inscrições 18/01 a 15/02, final em 30/04/2027) roda inteiro no sistema atual. O desligamento só vem depois.
- **Sem plano B** (usuário, 01/01/2027): o sistema atual não volta a ser usado depois do RPA Superior. Se o novo atrasar, atrasa o edital (P33).

## Etapas
1. Navegar pela página pública durante as inscrições do RPA Superior (a partir de 18/01) e registrar campos, mensagens e o boleto gerado.
2. Pedir a quem o mantém: código do beneficiário na Caixa e faixa de Nosso Número em uso (P15).
3. Lista "o que ele faz e o novo precisa fazer", com destino por item.

## Risco
Sem acesso, algum comportamento interno pode passar despercebido (ex.: regra de boleto vencido). O passo 1 reduz, não elimina.
