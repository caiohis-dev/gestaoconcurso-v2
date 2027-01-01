# P34. Documentação e encerramento

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Contínuo** · **Depende de:** cada plano

## Documentação
- `estrutura/modulos/inscricoes/00-modulo.md` nasce na primeira entrega e cresce com cada uma.
- Atualizar no mesmo passe: Candidatos (*"nunca se cadastra à mão"* e *"não tem conta"* deixam de valer para edital online), Editais, Cargos, Alocação, `auth-e-permissoes.md`, `integracoes-externas.md`, `invariantes.md`, `banco-producao.md`, `hospedagem-e-deploy.md`, `CLAUDE.md`.
- O sistema novo tem `CLAUDE.md` e README próprios, curtos; planos, contrato e regras de banco ficam **só aqui**, para não haver duas versões (P35).
- **Manual da banca:** analisar, publicar, conciliar, prorrogar, retificar.
- **Ajuda ao candidato** e roteiros do posto (P22).
- Plano concluído vai para `analises/concluidos/`.

## Encerramento de um edital
1. Todas as etapas publicadas e recursos julgados.
2. Conciliação fechada: cada boleto pago tem inscrição ou devolução decidida.
3. Exportar o dossiê: inscrições, decisões, publicações e trilha, com soma de verificação.
4. Situação `encerrada`: só leitura.
5. Ao fim da validade: descarte dos documentos sensíveis (P3), com relatório.

## Decisões
- **O descarte é ação consciente,** de superadmin, com a senha digitada de novo, lista prévia e carência de 30 dias. Nunca automático.
- Trava por processo judicial ou recurso em aberto: impede o descarte daquele inscrito.
- Dado agregado, sem pessoa, permanece.
- Reduzir plano, PITR e instância quando não houver edital aberto.

## Verificação
Ensaiar o descarte em homologação: os arquivos somem do Storage **e** das cópias de segurança no prazo delas; a trilha registra e permanece.
