import type { WorkLink } from '../types';

export const DEFAULT_CATEGORIES: string[] = [
  'Suporte/TRE-CE',
  'E-mail e agenda',
  'Projetos',
  'Design',
  'Estudos',
  'Ferramentas IA',
];

export const CATEGORY_COLORS: Record<string, string> = {
  'Suporte/TRE-CE': 'var(--cat-comm)',
  'E-mail e agenda': 'var(--cat-mgmt)',
  'Projetos': 'var(--cat-dev)',
  'Design': 'var(--cat-docs)',
  'Estudos': 'var(--cat-obs)',
  'Ferramentas IA': 'var(--cat-ai)',
};

export const DEFAULT_LINKS: WorkLink[] = [
  // Suporte/TRE-CE
  {
    id: 's1',
    title: 'ServiceNow',
    url: 'https://g4fprod.service-now.com/welcome.do',
    category: 'Suporte/TRE-CE',
    tag: 'chamados',
    favorite: true,
  },
  {
    id: 's2',
    title: 'Relação dos Servidores',
    url: 'https://espaco-do-servidor.tre-ce.jus.br/aplicativos-e-sistemas/relacao-de-servidores',
    category: 'Suporte/TRE-CE',
    tag: 'tre-ce',
    favorite: false,
  },
  {
    id: 's3',
    title: 'ARE TRE-CE',
    url: 'https://are.tre-ce.jus.br/my.policy',
    category: 'Suporte/TRE-CE',
    tag: 'acesso',
    favorite: true,
  },
  {
    id: 's4',
    title: 'Senior X (G4F)',
    url: 'https://platform.senior.com.br/login/?redirectTo=https%3A%2F%2Fplatform.senior.com.br%2Fsenior-x%2F%23%2F&tenant=g4f.com.br',
    category: 'Suporte/TRE-CE',
    tag: 'rh/g4f',
    favorite: false,
  },
  {
    id: 's5',
    title: 'ServiceNow ESC G4F',
    url: 'https://g4fcorp.service-now.com/esc',
    category: 'Suporte/TRE-CE',
    tag: 'portal',
    favorite: false,
  },

  // E-mail e agenda
  {
    id: 'e1',
    title: 'Gmail',
    url: 'https://mail.google.com/',
    category: 'E-mail e agenda',
    tag: 'mail',
    favorite: true,
  },
  {
    id: 'e2',
    title: 'Google Calendar',
    url: 'https://calendar.google.com/',
    category: 'E-mail e agenda',
    tag: 'agenda',
    favorite: true,
  },
  {
    id: 'e3',
    title: 'Outlook',
    url: 'https://outlook.live.com/mail/',
    category: 'E-mail e agenda',
    tag: 'mail',
    favorite: false,
  },

  // Projetos
  {
    id: 'p1',
    title: 'GitHub',
    url: 'https://github.com/nesk4w',
    category: 'Projetos',
    tag: 'git',
    favorite: true,
  },
  {
    id: 'p2',
    title: 'Vercel',
    url: 'https://vercel.com/dashboard',
    category: 'Projetos',
    tag: 'deploy',
    favorite: true,
  },

  // Design
  {
    id: 'd1',
    title: 'Figma',
    url: 'https://www.figma.com/',
    category: 'Design',
    tag: 'ui',
    favorite: true,
  },
  {
    id: 'd2',
    title: 'Canva',
    url: 'https://www.canva.com/',
    category: 'Design',
    tag: 'arte',
    favorite: false,
  },

  // Ferramentas IA
  {
    id: 'a1',
    title: 'Antigravity',
    url: 'https://antigravity.google.com/remote',
    category: 'Ferramentas IA',
    tag: 'agent',
    favorite: true,
  },
  {
    id: 'a2',
    title: 'Gemini',
    url: 'https://gemini.google.com/',
    category: 'Ferramentas IA',
    tag: 'ai',
    favorite: true,
  },
  {
    id: 'a3',
    title: 'ChatGPT',
    url: 'https://chatgpt.com/',
    category: 'Ferramentas IA',
    tag: 'ai',
    favorite: false,
  },
  {
    id: 'a4',
    title: 'Copilot',
    url: 'https://copilot.microsoft.com/',
    category: 'Ferramentas IA',
    tag: 'ai',
    favorite: false,
  },
  {
    id: 'a5',
    title: 'Google AI Studio',
    url: 'https://aistudio.google.com/',
    category: 'Ferramentas IA',
    tag: 'studio',
    favorite: false,
  },
  {
    id: 'a6',
    title: 'Suno',
    url: 'https://suno.com/',
    category: 'Ferramentas IA',
    tag: 'audio',
    favorite: false,
  },
];

export const DEFAULT_NOTES = `# Notas do dia
- Checar chamados pendentes no ServiceNow
- Conferir agenda no Google Calendar e e-mails
- Adicionar primeiros links na seção Estudos
`;
