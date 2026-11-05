// Cursos de exemplo da gestão. Os ids (p1, p2, p3, r1, r2) são os mesmos que a Home do
// professor e a fila da Home do admin já usam, para os links dessas telas abrirem estas páginas.
import { CursoGestao } from './gestao.models';

/** "r2" da fila do admin é o mesmo curso "p2" do painel do professor. */
export const ALIAS_DE_ID: Record<string, string> = { r2: 'p2' };

export const CURSOS_EXEMPLO: CursoGestao[] = [
  {
    id: 'p1',
    titulo: 'Python para Automação',
    descricao:
      'Transforme tarefas manuais em fluxos inteligentes com scripts claros, APIs e automações que você poderá aplicar desde a primeira aula.',
    categoria: 'Tecnologia',
    autorId: null,
    aulas: [
      'Boas-vindas e mapa da jornada',
      'Preparando o ambiente',
      'Seu primeiro script',
      'Arquivos e planilhas',
      'Projeto final',
    ],
    materiais: ['aula_01_introducao.pdf', 'script_automacao.py', 'exercicio_final.zip'],
    status: 'PUBLICADO',
    instrutor: 'Carla Lima',
    matriculaInstrutor: 'F100002',
    unidade: 'DIPES/0210',
    enviadoEm: '2026-08-20T14:00:00.000Z',
    historico: [
      { tipo: 'CRIADO', em: '2026-08-10T13:00:00.000Z', por: 'Carla Lima' },
      { tipo: 'ENVIADO', em: '2026-08-20T14:00:00.000Z', por: 'Carla Lima' },
      { tipo: 'APROVADO', em: '2026-08-25T17:30:00.000Z', por: 'Rafael Costa' },
    ],
    demo: true,
  },
  {
    id: 'p2',
    titulo: 'Introdução ao Novo Sistema de Crédito',
    descricao:
      'Visão geral do fluxo de concessão de crédito no novo sistema, das regras de elegibilidade ao acompanhamento da proposta.',
    categoria: 'Negócios',
    autorId: null,
    aulas: ['Visão geral do fluxo', 'Regras de elegibilidade', 'Acompanhando uma proposta'],
    materiais: ['guia_rapido_credito.pdf'],
    status: 'EM_REVISAO',
    instrutor: 'Carla Lima',
    matriculaInstrutor: 'F100002',
    unidade: 'DICRE/0115',
    enviadoEm: '2026-10-02T12:00:00.000Z',
    historico: [
      { tipo: 'CRIADO', em: '2026-09-28T15:00:00.000Z', por: 'Carla Lima' },
      { tipo: 'ENVIADO', em: '2026-10-02T12:00:00.000Z', por: 'Carla Lima' },
    ],
    demo: true,
  },
  {
    id: 'p3',
    titulo: 'Excel Avançado para Análises',
    descricao: 'Tabelas dinâmicas, funções de busca e painéis para análises do dia a dia.',
    categoria: 'Dados',
    autorId: null,
    aulas: [],
    materiais: [],
    status: 'RASCUNHO',
    instrutor: 'Carla Lima',
    matriculaInstrutor: 'F100002',
    unidade: 'DIPES/0210',
    enviadoEm: null,
    historico: [{ tipo: 'CRIADO', em: '2026-10-05T10:00:00.000Z', por: 'Carla Lima' }],
    demo: true,
  },
  {
    id: 'r1',
    titulo: 'Segurança de Dados e LGPD no Atendimento',
    descricao:
      'Como tratar dados pessoais no contato com clientes, com casos reais de atendimento e boas práticas de segurança.',
    categoria: 'Compliance',
    autorId: 'exemplo-carlos',
    aulas: ['O que é a LGPD', 'Direitos do titular', 'Tratando incidentes'],
    materiais: ['cartilha_lgpd.pdf'],
    status: 'EM_REVISAO',
    instrutor: 'Carlos Lima',
    matriculaInstrutor: 'F987654',
    unidade: 'SECOR/0420',
    enviadoEm: '2026-09-10T11:00:00.000Z',
    historico: [
      { tipo: 'CRIADO', em: '2026-09-02T09:00:00.000Z', por: 'Carlos Lima' },
      { tipo: 'ENVIADO', em: '2026-09-10T11:00:00.000Z', por: 'Carlos Lima' },
    ],
  },
];
