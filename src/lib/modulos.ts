import {
  ClipboardList,
  LayoutDashboard,
  Contact,
  FileText,
  ScrollText,
  Building2,
  Users,
  Upload,
  Briefcase,
  DoorOpen,
  Banknote,
  Award,
  type LucideIcon,
} from 'lucide-react';

/**
 * Registro de módulos — a FONTE DE VERDADE do sistema multi-módulo.
 *
 * O hub (Inicio.tsx), o header (Layout.tsx) e futuras telas leem daqui. Módulo novo
 * = 1 entrada em MODULOS; nunca duplicar a lista de rotas de um módulo em outro lugar.
 *
 * Segurança NÃO mora aqui: este arquivo é UX (o que mostrar/esconder). Quem barra é
 * RLS + as checagens das Edge Functions + os guards de página. Acesso a módulo deriva
 * dos papéis que já existem em user_roles (via useAuth) — sem tabela/enum de módulos.
 */

// Cresce com o sistema. A ordem aqui não importa — quem manda na ordem dos cards é MODULOS.
export type ModuloId =
  | 'cargos'
  | 'editais'
  | 'candidatos'
  | 'alocacao-candidatos'
  | 'aplicacao-provas'
  | 'financeiro';

// Papéis de GESTÃO que podem receber um módulo. A dimensão 'colaborador' fica de fora:
// colaborador sem gestão nunca vê o hub (segue direto para /perfil-colaborador), e
// config geral (Usuários, Meu Cadastro) não é módulo.
//
// ⚠️ 'user' também fica de fora, e é isso que torna o hub VAZIO para quem só tem ele —
// o motivo de `colaboradorSemGestao` (src/lib/papeis.ts) contar `user` como "sem
// gestão" na hora de escolher destino.
//
// 'financeiro' é PARALELO a admin/coordenador, não um degrau que superadmin herda
// aqui (essa herança é decidida por `has_role` no banco e por listar os dois papéis
// na rota — ver `papeisDoUsuario` abaixo e `RequireAcesso`). O módulo Financeiro
// declara `papeis: ['superadmin', 'financeiro']` para cobrir os dois.
export type PapelGestao = 'superadmin' | 'admin' | 'coordenador' | 'financeiro';

// O que o hub/header conhecem de quem está logado — um subconjunto do useAuth, para
// não acoplar o registro ao hook inteiro.
export interface CtxAcesso {
  isAdmin: boolean;        // true também para superadmin (ver useAuth)
  isSuperAdmin: boolean;
  isCoordenador: boolean;
  isFinanceiro: boolean;
}

// Papéis que um link de navegação pode exigir.
// ⚠️ 'colaborador' NÃO é usado por nenhum NavLink hoje — o único que o usava era "Meu
// Cadastro", que saiu do header para o menu do usuário em 2026-08-01 (ver Layout.tsx) e
// não é mais um NavLink. Fica no union por ser um papel de navegação legítimo, não como
// resquício: um item futuro só para colaborador volta a usá-lo sem precisar do tipo mudar.
export type PapelNav = 'superadmin' | 'admin' | 'coordenador' | 'colaborador' | 'financeiro';

// Um item do header. Sem showFor = visível para todos que estão dentro do módulo.
export interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
  showFor?: PapelNav[];
}

export interface Modulo {
  id: ModuloId;
  nome: string;
  descricao: string;             // uma frase para o card do hub
  icone: LucideIcon;
  papeis: PapelGestao[];         // papéis de gestão com acesso
  // Para onde o card do hub leva, por papel (D4). isAdmin cobre superadmin.
  rotaEntrada: (ctx: Pick<CtxAcesso, 'isAdmin' | 'isCoordenador'>) => string;
  // Prefixos de rota que PERTENCEM ao módulo — usados por moduloDaRota (etapa 4).
  // NÃO incluir rotas públicas (/cadastro-publico) nem config geral
  // (/perfil, /perfil-colaborador, /gerenciar-usuarios).
  prefixosRota: string[];
  // Os links que o header mostra quando se está DENTRO deste módulo (etapa 4).
  navLinks: NavLink[];
}

const aplicacaoProvas: Modulo = {
  id: 'aplicacao-provas',
  nome: 'Aplicação de Provas',
  descricao: 'Cadastro de colaboradores, provas, unidades e a operação do dia da prova.',
  icone: ClipboardList,
  papeis: ['superadmin', 'admin', 'coordenador'],
  // 🔵 Passou a ser `/provas` para TODOS em 2026-09-10 (pedido do usuário). Antes era
  // `isAdmin ? '/dashboard' : '/colaboradores'` — um desvio por papel que existia porque
  // coordenador não alcança `/dashboard` (guard `["admin"]`) e cairia no guard da página.
  // `/provas` é guardada por `["admin", "coordenador"]`, então serve os dois e o desvio
  // deixou de ser necessário. ⚠️ Se um dia a entrada voltar a ser uma rota só-admin, o
  // desvio TEM de voltar junto — senão o card do hub manda o coordenador para um muro.
  rotaEntrada: () => '/provas',
  prefixosRota: [
    '/dashboard',
    '/colaboradores',
    '/provas',
    '/unidades-prova',
    '/salas-prova',
    '/gerenciar-prova',
    '/gerenciar-salas-distribuidas',
    '/gerenciar-colaboradores-prova',
    '/ocorrencias-prova',
    '/funcoes-colaboradores',
    '/documentos-impressao',
    '/painel-dados-colaboradores',
    '/cadastro',
    '/cadastro-lote',
  ],
  navLinks: [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, showFor: ['admin', 'superadmin'] },
    { href: '/colaboradores', label: 'Colaboradores', icon: Contact },
    { href: '/provas', label: 'Provas', icon: FileText, showFor: ['admin', 'superadmin', 'coordenador'] },
    { href: '/unidades-prova', label: 'Unidades de Prova', icon: Building2, showFor: ['admin', 'superadmin'] },
  ],
};

// Cargos é o CATÁLOGO GLOBAL de cargos (tabelas `cargos` e `cargo_apelidos`). Até
// 2026-12-17 era um link dentro de Candidatos, em '/candidatos/cargos'; virou módulo
// próprio a pedido do usuário, e o motivo de fundo é que o catálogo deixou de ser só de
// Candidatos: o Quadro de Cargos do Editais (v3) também lê dele. Só admin, como Editais —
// e é o que a RLS das duas tabelas já exige para escrever (`has_role(admin)`).
// ⚠️ O prefixo '/cargos' é próprio e NÃO pode ficar sob '/candidatos/' (ver lá).
const cargos: Modulo = {
  id: 'cargos',
  nome: 'Cargos',
  descricao: 'O catálogo de cargos, comum a todos os editais e às importações de candidatos.',
  icone: Briefcase,
  papeis: ['superadmin', 'admin'],
  rotaEntrada: () => '/cargos',
  prefixosRota: ['/cargos'],
  navLinks: [
    { href: '/cargos', label: 'Cargos', icon: Briefcase, showFor: ['admin', 'superadmin'] },
    // 🔵 2026-12-17: o cadastro de conselhos de classe (tabela `conselhos_classe`) mora aqui —
    // é o cargo que declara o conselho. Cabe no prefixo '/cargos', então o realce acompanha.
    { href: '/cargos/conselhos', label: 'Conselhos', icon: Award, showFor: ['admin', 'superadmin'] },
  ],
};

// Editais é um módulo à parte (só admin): a base sobre a qual as provas são criadas.
// Aparece como card próprio no hub, não como link dentro de Aplicação de Provas.
const editais: Modulo = {
  id: 'editais',
  nome: 'Editais',
  descricao: 'Cadastro dos editais dos concursos — a base sobre a qual as provas são criadas.',
  icone: ScrollText,
  papeis: ['superadmin', 'admin'],
  rotaEntrada: () => '/editais',
  prefixosRota: ['/editais'],
  navLinks: [
    { href: '/editais', label: 'Editais', icon: ScrollText, showFor: ['admin', 'superadmin'] },
  ],
};

// Candidatos são os INSCRITOS de um edital — pessoas que fazem a prova, não gente que
// trabalha nela. Por isso é módulo próprio e não uma tela de Aplicação de Provas: aquele
// módulo cuida de quem APLICA a prova (fiscais, coordenadores, apoio). Só admin, como
// Editais, e pela mesma razão reforçada: cada linha aqui é CPF, endereço e telefone de um
// cidadão, e a RLS da tabela fecha a leitura em admin.
const candidatos: Modulo = {
  id: 'candidatos',
  nome: 'Candidatos',
  descricao: 'Os inscritos de cada edital, carregados por importação de planilha.',
  icone: Users,
  papeis: ['superadmin', 'admin'],
  rotaEntrada: () => '/candidatos',
  // Um prefixo só: `moduloDaRota` casa por igualdade OU prefixo + '/', então
  // '/candidatos/importar' já entra por aqui sem precisar ser listada.
  // 🔵 Até 2026-12-17 a gestão de cargos morava em '/candidatos/cargos', justamente para
  // caber neste prefixo. Ela virou módulo próprio em '/cargos' (ver `cargos` acima) — e
  // NÃO pode voltar para baixo de '/candidatos/': este prefixo a capturaria e o header
  // mostraria os links de Candidatos dentro do módulo Cargos.
  prefixosRota: ['/candidatos'],
  navLinks: [
    { href: '/candidatos', label: 'Candidatos', icon: Users, showFor: ['admin', 'superadmin'] },
    { href: '/candidatos/importar', label: 'Importar', icon: Upload, showFor: ['admin', 'superadmin'] },
  ],
};

// A alocação distribui os INSCRITOS (candidatos) nas salas de uma prova — cruza os dois
// módulos, mas é módulo próprio porque tem ciclo de vida seu (distribuir, ajustar à mão,
// desfazer). Só admin, pela mesma razão de Candidatos: a alocação só faz sentido junto
// do nome do inscrito, e a RLS de `candidatos` e de `candidatos_alocacao` fecha em admin.
const alocacaoCandidatos: Modulo = {
  id: 'alocacao-candidatos',
  nome: 'Alocação de Candidatos',
  descricao: 'A distribuição dos inscritos de um edital nas salas de cada prova.',
  icone: DoorOpen,
  papeis: ['superadmin', 'admin'],
  rotaEntrada: () => '/alocacao-candidatos',
  // Um prefixo só: `/alocacao-candidatos/:provaId` entra pela regra prefixo + '/'.
  prefixosRota: ['/alocacao-candidatos'],
  navLinks: [
    { href: '/alocacao-candidatos', label: 'Alocação', icon: DoorOpen, showFor: ['admin', 'superadmin'] },
  ],
};

// Financeiro NÃO se comunica com dado nenhum do resto do sistema — a única superfície
// compartilhada é Auth/user_roles. Por isso é superadmin + financeiro, e NÃO admin: é
// a assimetria D1 do roadmap (my_rules/analises/roadmap-modulo-financeiro.yaml),
// diferente de todos os módulos acima (que são superadmin+admin, ou +coordenador).
const financeiro: Modulo = {
  id: 'financeiro',
  nome: 'Financeiro',
  descricao: 'Geração de remessas de pagamento (CNAB 240 / PIX).',
  icone: Banknote,
  papeis: ['superadmin', 'financeiro'],
  rotaEntrada: () => '/financeiro',
  prefixosRota: ['/financeiro'],
  navLinks: [
    { href: '/financeiro', label: 'Financeiro', icon: Banknote, showFor: ['superadmin', 'financeiro'] },
  ],
};

// ⭐ A ORDEM DESTE ARRAY É A ORDEM DOS CARDS NO HUB (e o número de cada card é a posição
// na lista já filtrada por papel). Decisão do usuário em 2026-12-17: segue o fluxo do
// trabalho — o catálogo de cargos, o edital que os usa, os inscritos, a alocação deles,
// a aplicação da prova e, por fim, o pagamento. Até essa data Aplicação de Provas vinha
// primeiro (era o módulo original).
export const MODULOS: Modulo[] = [
  cargos,
  editais,
  candidatos,
  alocacaoCandidatos,
  aplicacaoProvas,
  financeiro,
];

// Papéis de gestão que o usuário efetivamente tem. superadmin ⊇ admin, então um
// módulo restrito a ['admin'] continua visível para o superadmin.
//
// ⚠️ superadmin NÃO ganha 'financeiro' aqui — ao contrário de admin, que superadmin
// sempre herda. O card do Financeiro aparece para o superadmin porque o módulo lista
// 'superadmin' em `papeis` (acima), não porque esta função lhe atribui o papel.
function papeisDoUsuario(ctx: CtxAcesso): PapelGestao[] {
  const papeis: PapelGestao[] = [];
  if (ctx.isSuperAdmin) papeis.push('superadmin', 'admin');
  else if (ctx.isAdmin) papeis.push('admin');
  if (ctx.isCoordenador) papeis.push('coordenador');
  if (ctx.isFinanceiro) papeis.push('financeiro');
  return papeis;
}

/** Os módulos que o usuário pode ver no hub, na ordem de MODULOS. */
export function modulosDoUsuario(ctx: CtxAcesso): Modulo[] {
  const meus = papeisDoUsuario(ctx);
  return MODULOS.filter((m) => m.papeis.some((p) => meus.includes(p)));
}

/**
 * A que módulo pertence uma rota — usado pelo header para saber "estou dentro de qual
 * módulo?". Matching por IGUALDADE EXATA ou prefixo seguido de '/', nunca startsWith
 * cru: assim '/cadastro' não captura '/cadastro-publico' (que nem é do módulo) nem
 * '/cadastro-lote'. Retorna null fora de qualquer módulo (hub, config geral, público).
 */
export function moduloDaRota(pathname: string): Modulo | null {
  return (
    MODULOS.find((m) =>
      m.prefixosRota.some(
        (prefixo) => pathname === prefixo || pathname.startsWith(prefixo + '/'),
      ),
    ) ?? null
  );
}
