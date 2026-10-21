import { CursoApi } from './catalogo.models';

/**
 * Cursos de exemplo, usados SÓ quando USE_MOCK_API = true (ver
 * core/api.config.ts). São os mesmos cursos que aparecem no wireframe
 * do Figma, mais alguns para dar variedade aos filtros do FE-6.
 *
 * Os dados estão no formato do BACK-END (CursoApi), de propósito: assim
 * o mock passa pelo mesmo caminho de conversão que os dados reais, e o
 * dia que alguém trocar USE_MOCK_API para false nada na tela muda.
 */
export const CURSOS_MOCK: CursoApi[] = [
  {
    id: 'm1',
    titulo: 'Python para Automação',
    descricao:
      'Transforme tarefas manuais em fluxos inteligentes com scripts claros, APIs e automações que você poderá aplicar desde a primeira aula.',
    autorId: 'a1',
    aulas: ['Boas-vindas', 'Instalando Python e VS Code', 'Primeiro script', 'Arquivos e planilhas', 'Projeto final'],
    categoria: 'Tecnologia',
    avaliacaoMedia: 4.5,
  },
  {
    id: 'm2',
    titulo: 'LGPD no Atendimento',
    descricao: 'Boas práticas de proteção de dados pessoais no contato diário com clientes.',
    autorId: 'a2',
    aulas: ['O que é a LGPD', 'Dados pessoais e sensíveis', 'Direitos do titular', 'Casos práticos'],
    categoria: 'Compliance',
    avaliacaoMedia: 4.7,
  },
  {
    id: 'm3',
    titulo: 'Gestão Ágil de Projetos',
    descricao: 'Scrum, Kanban e rituais ágeis aplicados à rotina de equipes de tecnologia e negócios.',
    autorId: 'a3',
    aulas: ['Fundamentos ágeis', 'Scrum na prática', 'Kanban', 'Métricas'],
    categoria: 'Gestão',
    avaliacaoMedia: 4.5,
  },
  {
    id: 'm4',
    titulo: 'Análise de Dados com Power BI',
    descricao: 'Do dado bruto ao painel executivo: modelagem, medidas DAX e visualizações que contam histórias.',
    autorId: 'a1',
    aulas: ['Conectando fontes', 'Modelagem', 'Medidas DAX', 'Dashboards', 'Publicação'],
    categoria: 'Dados',
    avaliacaoMedia: 4.8,
  },
  {
    id: 'm5',
    titulo: 'Segurança Cibernética Básica',
    descricao: 'Reconheça golpes, proteja credenciais e adote hábitos seguros no ambiente corporativo.',
    autorId: 'a4',
    aulas: ['Panorama de ameaças', 'Phishing', 'Senhas e MFA'],
    categoria: 'Tecnologia',
    avaliacaoMedia: 4.1,
  },
  {
    id: 'm6',
    titulo: 'Marketing Digital Avançado',
    descricao: 'Funil, mídia paga, SEO e métricas para planejar campanhas com retorno mensurável.',
    autorId: 'a5',
    aulas: ['Funil de vendas', 'Mídia paga', 'SEO', 'Métricas e ROI', 'Planejamento'],
    categoria: 'Marketing',
    avaliacaoMedia: 3.9,
  },
  {
    // Curso novo, ainda sem nota: serve para testar o caso "sem avaliação".
    id: 'm7',
    titulo: 'Introdução ao Novo Sistema de Crédito',
    descricao: 'Visão geral do fluxo de concessão de crédito e das telas do novo sistema.',
    autorId: 'a2',
    aulas: ['Visão geral', 'Fluxo de concessão'],
    categoria: 'Negócios',
    avaliacaoMedia: null,
  },
  {
    id: 'm8',
    titulo: 'Excel Avançado para Análises',
    descricao: 'Tabelas dinâmicas, funções de busca e automações para análises mais rápidas.',
    autorId: 'a3',
    aulas: ['Tabelas dinâmicas', 'PROCX e funções de busca', 'Power Query', 'Macros'],
    categoria: 'Dados',
    avaliacaoMedia: 4.3,
  },
];
