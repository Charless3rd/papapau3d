export type ChangelogCategory = 'Todas' | 'Temas' | 'Combate' | 'Mundo 3D' | 'Sistema';

export interface ChangelogEntry {
  version: string;
  date: string;
  area: Exclude<ChangelogCategory, 'Todas'>;
  title: string;
  details: string;
}

export const CHANGELOG_CATEGORIES: ChangelogCategory[] = [
  'Todas',
  'Temas',
  'Combate',
  'Mundo 3D',
  'Sistema',
];

export const GAME_CHANGELOG: ChangelogEntry[] = [
  {
    version: '2.11.0',
    date: '07/12',
    area: 'Combate',
    title: 'Arremessáveis (C4 [G], Granadas, Fumaça, Mina & Molotov) + 5 Armas',
    details:
      'Nova categoria Arremessáveis na Roda de Armas (9 setores): Bomba Adesiva C4 (detone tudo com G ou botão no HUD como no GTA V!), Granada de Fragmentação, Granada de Fumaça tática, Mina de Proximidade, Coquetel Molotov, Granada PEM e Granada de Cacho — além de 5 armas inéditas: Pistola de Plasma, SMG Vetora, Escopeta Térmica, Rifle Magnético Gauss e Lança-Chamas.',
  },
  {
    version: '2.11.0-T',
    date: '07/12',
    area: 'Temas',
    title: '+6 Temas Globais Mitológicos & Históricos no Admin Abuse',
    details:
      'Novos temas globais completos com pisos procedurais, monumentos 3D e acessórios nos inimigos: Tema Grego (Olimpo), Tema Nórdico (Valhalla), Império Romano, Steampunk a Vapor, Atlântida Abissal e Era Medieval, além dos eventos Guerra de C4 e Chuva de Granadas.',
  },
  {
    version: '2.11.0-U',
    date: '07/12',
    area: 'Sistema',
    title: 'Interface Frosted Glass, +9 Opções em Config & Painéis Reorganizados',
    details:
      'Menu, HUD e modais reformulados em dark glass moderno. Configurações ganhou presets em 1 clique, Assistência de Mira, Corrida Automática, Sensibilidade ADS, Suavidade da Câmera, Escala da HUD, Som de Acerto, Kill Feed e Flash FX. Painéis Admin, Owner e Admin Abuse reorganizados com atalhos rápidos e filtros por categoria.',
  },
  {
    version: '2.10.3',
    date: '03/12',
    area: 'Combate',
    title: 'Câmera Roblox, Mira Sniper com Zoom & Ações Simultâneas',
    details:
      'Em qualquer distância de 3ª pessoa GTA, segurar o botão direito do mouse congela o cursor onde foi clicado enquanto gira a câmera (e agora é possível atirar/dar bote com o botão esquerdo ao mesmo tempo!). Na 1ª pessoa, o botão direito ativa a Mira Avançada com zoom e luneta tática completa com telêmetro e zoom 2x–8.5x no Scroll para snipers. No celular/tablet, todas as habilidades, ZOOM e troca de arma funcionam em multi-toque junto aos analógicos.',
  },
  {
    version: '2.10.2',
    date: '03/12',
    area: 'Sistema',
    title: 'Pause Automático no Modo Solo ao Abrir Menus',
    details:
      'No modo Solo, abrir qualquer menu ou painel (Mochila, Skins, Admin, Owner, Admin Abuse, Configurações ou Menu Mobile) agora pausa automaticamente a partida para você não tomar dano enquanto configura o jogo. A Roda de Armas (TAB) continua funcionando em tempo real sem pausar.',
  },
  {
    version: '2.10.1',
    date: '03/12',
    area: 'Sistema',
    title: 'Menu Mobile Responsivo & Touch no Tablet',
    details:
      'Menu rápido no celular adaptado para caber inteiro na tela (inclusive em modo paisagem) sem corte e sem sobreposição do botão Bote/Mirar. Botões touch agora aparecem automaticamente também em tablets e contam com seletor manual (Auto / Sempre / Ocultar) em Configurações.',
  },
  {
    version: '2.10.0',
    date: '03/12',
    area: 'Sistema',
    title: 'Central Completa de Configurações (25+ Opções)',
    details:
      'Aba de Configurações reformulada com 5 seções (Gráficos, Câmera & Mira, Controles, Áudio e HUD & Sistema): escolha resolução 3D, FPS (Livre/60/30), distância de visão, densidade de partículas, brilho, FOV, sensibilidade mouse/touch, inversão do eixo Y, tremor da câmera, estilo/tamanho/cor da mira, volumes separados de SFX e música, contador de FPS, opacidade da HUD e verificador manual de atualização ao vivo.',
  },
  {
    version: '2.9.0',
    date: '03/12',
    area: 'Sistema',
    title: 'Auto-Update Real APK/EXE & +2 Distâncias GTA',
    details:
      'Corrigido o cache do Service Worker e WebView/Electron para que APK e EXE puxem automaticamente as atualizações do site ao abrir sem travar em versões antigas. Adicionadas mais 2 distâncias estilo GTA: GTA Bem Perto e GTA Panorâmica.',
  },
  {
    version: '2.8.0',
    date: '03/12',
    area: 'Sistema',
    title: 'Câmeras Estilo GTA & 1ª Pessoa com Mira',
    details:
      'Removido o modo Voo Livre (freecam). Agora você pode alternar na tecla V ou no menu entre distâncias estilo GTA (Perto, Média, Longe), 3 modos fixos (Fixa Traseira, Isométrica e Aérea GTA Clássico) e 1ª Pessoa com arma em mãos e mira central de precisão.',
  },
  {
    version: '2.7.0',
    date: '03/12',
    area: 'Mundo 3D',
    title: 'Inimigos & Chefões Temáticos por Evento',
    details:
      'Presas, soldados, drones, veículos e chefões agora mudam de cores e ganham acessórios 3D exclusivos (gorros, coroas, capacetes, chifres e trajes) conforme o evento ou tema ativo.',
  },
  {
    version: '2.6.0',
    date: '03/12',
    area: 'Temas',
    title: '+10 Novos Temas Globais & Changelog',
    details:
      'Adicionados Era dos Dinossauros, Faroeste, Piratas, Apocalipse Zumbi, Reino Doce, Olimpíadas, Invasão Alien, Era do Gelo, Samurai e Egito com pisos, céus e props 3D exclusivos.',
  },
  {
    version: '2.5.0',
    date: '02/12',
    area: 'Temas',
    title: '16 Temas Globais Full-UI & Mundo 3D',
    details:
      'Temas ativados pelo Owner agora transformam menus, HUD, roda de armas, modais, chão procedural, árvores e monumentos 3D em tempo real.',
  },
  {
    version: '2.4.0',
    date: '01/12',
    area: 'Sistema',
    title: 'Admin Abuse & Anúncio Global',
    details:
      'Painel Admin Abuse com eventos sincronizados por sala, ativação instantânea de temas globais e banner de anúncio para salas normais ou especiais.',
  },
  {
    version: '2.3.0',
    date: '30/11',
    area: 'Combate',
    title: '59 Armas Pesadas & Roda GTA V',
    details:
      'Seleção radial rápida no Tab com arsenal completo da Fase 2+, incluindo Railgun, Up-n-Atomizer, Mísseis Guiados e Minigun Owner.',
  },
  {
    version: '2.2.0',
    date: '29/11',
    area: 'Mundo 3D',
    title: 'Campanha 20 Fases & Chefões 3D',
    details:
      'Progressão até 500m com biomas próprios, Corvo dos Lakers #67, Exu Bolinha Supremo e Zeus Olimpo.',
  },
  {
    version: '2.1.0',
    date: '28/11',
    area: 'Mundo 3D',
    title: '600 Skins 3D & Arena Aberta PvP',
    details:
      'Catálogo de 600 skins personalizadas, salas públicas/privadas com chat em bolhas acima da cabeça e ranking persistente.',
  },
];
