export type AbuseEventTheme =
  | 'night'
  | 'blood'
  | 'emerald'
  | 'sunset'
  | 'arctic'
  | 'neon'
  | 'halloween'
  | 'natal'
  | 'ano_novo'
  | 'pascoa'
  | 'carnaval'
  | 'dia_mortos'
  | 'sao_joao'
  | 'toxic'
  | 'cosmic'
  | 'gold'
  | 'eclipse'
  | 'independencia'
  | 'copa'
  | 'dia_criancas'
  | 'consciencia_negra'
  | 'proclamacao'
  | 'verao_praia'
  | 'sakura_primavera';

export type AbuseParticleMode =
  | 'none'
  | 'snow'
  | 'confetti'
  | 'fire'
  | 'bats'
  | 'toxic'
  | 'stars'
  | 'lightning';

export type AbuseEventCategory =
  | 'Feriados'
  | 'Poderes & Sala'
  | 'Clima & Caos'
  | 'Guerras de Armas'
  | 'Invasões Boss';

export interface ActiveRoomEvent {
  id: string;
  name: string;
  theme: AbuseEventTheme;
  particleMode: AbuseParticleMode;
  freeAdmin: boolean;
  startedAt: number;
  endsAt: number;
  byName: string;
}

export interface AdminAbuseEventDef {
  id: string;
  name: string;
  category: AbuseEventCategory;
  desc: string;
  theme: AbuseEventTheme;
  particleMode: AbuseParticleMode;
  accent: string;
  durationSec: number;
  grantsFreeAdmin?: boolean;
}

export type GlobalThemeId =
  | 'independencia'
  | 'natal'
  | 'halloween'
  | 'ano_novo'
  | 'carnaval'
  | 'pascoa'
  | 'sao_joao'
  | 'copa'
  | 'dia_criancas'
  | 'dia_mortos'
  | 'consciencia_negra'
  | 'proclamacao'
  | 'verao_praia'
  | 'sakura_primavera'
  | 'cyberpunk_futuro'
  | 'eclipse';

export interface GlobalThemeDef {
  id: GlobalThemeId;
  name: string;
  badge: string;
  desc: string;
  theme: AbuseEventTheme;
  particleMode: AbuseParticleMode;
  accent: string;
  moonHex: number;
  floorTintHex: number;
  propsLabel: string;
}

export interface ActiveGlobalThemeState {
  id: GlobalThemeId;
  name: string;
  badge: string;
  theme: AbuseEventTheme;
  particleMode: AbuseParticleMode;
  accent: string;
  activatedAt: number;
  byName: string;
}

export const GLOBAL_THEME_EVENTS: GlobalThemeDef[] = [
  {
    id: 'independencia',
    name: 'Independência do Brasil',
    badge: '7 DE SETEMBRO',
    desc: 'Bandeiras do Brasil gigantes, arcos verde e amarelo, chuva de confetes e fogos patrióticos no céu!',
    theme: 'independencia',
    particleMode: 'confetti',
    accent: '#22c55e',
    moonHex: 0xfde047,
    floorTintHex: 0xbbf7d0,
    propsLabel: 'Bandeiras do Brasil e Arcos Verde/Amarelo 3D',
  },
  {
    id: 'copa',
    name: 'Copa do Mundo (Hexa)',
    badge: 'COPA HEXA',
    desc: 'Troféus dourados gigantes, bolas de futebol flutuantes, torres de estádio e festa da torcida!',
    theme: 'copa',
    particleMode: 'confetti',
    accent: '#facc15',
    moonHex: 0xfef08a,
    floorTintHex: 0x86efac,
    propsLabel: 'Troféus Dourados, Bolas e Refletores 3D',
  },
  {
    id: 'natal',
    name: 'Natal Nevado',
    badge: 'NATAL',
    desc: 'Árvores de Natal iluminadas, presentes gigantes, chão nevado e nevasca para todos!',
    theme: 'natal',
    particleMode: 'snow',
    accent: '#38bdf8',
    moonHex: 0xe0f2fe,
    floorTintHex: 0xdbeafe,
    propsLabel: 'Árvores de Natal, Presentes e Neve 3D',
  },
  {
    id: 'halloween',
    name: 'Noite de Halloween',
    badge: 'HALLOWEEN',
    desc: 'Abóboras iluminadas, lápides assombradas, caldeirões, lua laranja e neblina sombria!',
    theme: 'halloween',
    particleMode: 'bats',
    accent: '#f97316',
    moonHex: 0xfb923c,
    floorTintHex: 0xd8b4fe,
    propsLabel: 'Abóboras, Lápides e Caldeirões 3D',
  },
  {
    id: 'ano_novo',
    name: 'Virada de Ano Novo',
    badge: 'ANO NOVO',
    desc: 'Céu dourado festivo, pilares de celebração, fogos de artifício no céu e chuva de confetes!',
    theme: 'ano_novo',
    particleMode: 'confetti',
    accent: '#facc15',
    moonHex: 0xfef08a,
    floorTintHex: 0xfef9c3,
    propsLabel: 'Totens Dourados e Fogos 3D',
  },
  {
    id: 'carnaval',
    name: 'Carnaval Neon',
    badge: 'CARNAVAL',
    desc: 'Totens neon coloridos, arcos festivos vibrantes e chuva infinita de confetes pela arena!',
    theme: 'carnaval',
    particleMode: 'confetti',
    accent: '#e879f9',
    moonHex: 0xf0abfc,
    floorTintHex: 0xf5d0fe,
    propsLabel: 'Totens Neon e Confetes 3D',
  },
  {
    id: 'sao_joao',
    name: 'Arraiá de São João',
    badge: 'SÃO JOÃO',
    desc: 'Fogueiras crepitantes, mastros de bandeirinhas coloridas e balões juninos luminosos!',
    theme: 'sao_joao',
    particleMode: 'fire',
    accent: '#fb923c',
    moonHex: 0xfdba74,
    floorTintHex: 0xfed7aa,
    propsLabel: 'Fogueiras, Bandeirinhas e Balões 3D',
  },
  {
    id: 'pascoa',
    name: 'Páscoa Mágica',
    badge: 'PÁSCOA',
    desc: 'Ovos de Páscoa gigantes decorados, clima pastel primaveril e confetes coloridos!',
    theme: 'pascoa',
    particleMode: 'confetti',
    accent: '#f472b6',
    moonHex: 0xfbcfe8,
    floorTintHex: 0xd1fae5,
    propsLabel: 'Ovos Gigantes Pintados 3D',
  },
  {
    id: 'dia_criancas',
    name: 'Dia das Crianças',
    badge: 'CRIANÇAS',
    desc: 'Pirulitos gigantes, blocos coloridos de brinquedo, balões alegres e clima festivo!',
    theme: 'dia_criancas',
    particleMode: 'confetti',
    accent: '#38bdf8',
    moonHex: 0xfde047,
    floorTintHex: 0xe0f2fe,
    propsLabel: 'Pirulitos Gigantes, Blocos e Balões 3D',
  },
  {
    id: 'dia_mortos',
    name: 'Dia dos Mortos',
    badge: 'DIA DOS MORTOS',
    desc: 'Altares iluminados com velas, flores douradas, totens místicos e neblina violeta!',
    theme: 'dia_mortos',
    particleMode: 'fire',
    accent: '#c084fc',
    moonHex: 0xe879f9,
    floorTintHex: 0xf3e8ff,
    propsLabel: 'Altares, Velas e Totens Místicos 3D',
  },
  {
    id: 'consciencia_negra',
    name: 'Consciência Negra',
    badge: '20 DE NOVEMBRO',
    desc: 'Tambores ancestrais, tochas douradas e escudos luminosos sob céu âmbar ritualístico!',
    theme: 'consciencia_negra',
    particleMode: 'fire',
    accent: '#f59e0b',
    moonHex: 0xfbbf24,
    floorTintHex: 0xfef3c7,
    propsLabel: 'Tambores, Tochas e Escudos Dourados 3D',
  },
  {
    id: 'proclamacao',
    name: 'Proclamação da República',
    badge: '15 DE NOVEMBRO',
    desc: 'Monumentos cívicos com colunas clássicas, chamas eternas e céu azul-celeste estrelado!',
    theme: 'proclamacao',
    particleMode: 'stars',
    accent: '#60a5fa',
    moonHex: 0xfef08a,
    floorTintHex: 0xdbeafe,
    propsLabel: 'Monumentos Cívicos e Chamas Eternas 3D',
  },
  {
    id: 'verao_praia',
    name: 'Verão & Praia Tropical',
    badge: 'VERÃO',
    desc: 'Coqueiros tropicais, guarda-sóis gigantes, bolas de praia e sol radiante por toda a arena!',
    theme: 'verao_praia',
    particleMode: 'stars',
    accent: '#fbbf24',
    moonHex: 0xfef08a,
    floorTintHex: 0xfef3c7,
    propsLabel: 'Coqueiros, Guarda-Sóis e Bolas de Praia 3D',
  },
  {
    id: 'sakura_primavera',
    name: 'Primavera & Sakura',
    badge: 'PRIMAVERA',
    desc: 'Cerejeiras floridas em rosa vibrante, lanternas orientais flutuantes e pétalas no ar!',
    theme: 'sakura_primavera',
    particleMode: 'confetti',
    accent: '#f472b6',
    moonHex: 0xfbcfe8,
    floorTintHex: 0xfce7f3,
    propsLabel: 'Cerejeiras Floridas e Lanternas 3D',
  },
  {
    id: 'cyberpunk_futuro',
    name: 'Futuro Cyber 2099',
    badge: 'CYBER 2099',
    desc: 'Torres holográficas neon, anéis de energia giratórios e tempestade elétrica futurista!',
    theme: 'neon',
    particleMode: 'lightning',
    accent: '#22d3ee',
    moonHex: 0x38bdf8,
    floorTintHex: 0xcffafe,
    propsLabel: 'Torres Holográficas e Anéis Neon 3D',
  },
  {
    id: 'eclipse',
    name: 'Eclipse Sombrio',
    badge: 'ECLIPSE',
    desc: 'Lua de sangue escarlate, obeliscos rituais com cristais flutuantes e trevas intensas!',
    theme: 'eclipse',
    particleMode: 'bats',
    accent: '#ef4444',
    moonHex: 0xef4444,
    floorTintHex: 0x94a3b8,
    propsLabel: 'Obeliscos e Cristais Rubis 3D',
  },
];

export const ADMIN_ABUSE_CATEGORIES: AbuseEventCategory[] = [
  'Feriados',
  'Poderes & Sala',
  'Clima & Caos',
  'Guerras de Armas',
  'Invasões Boss',
];

export const ADMIN_ABUSE_EVENTS: AdminAbuseEventDef[] = [
  // 1. Feriados & Datas Especiais (9)
  {
    id: 'ev_halloween',
    name: 'Noite de Halloween',
    category: 'Feriados',
    desc: 'Céu roxo-abóbora sombrio, Vampiro PvP ativo, névoa densa e chuva de relíquias!',
    theme: 'halloween',
    particleMode: 'bats',
    accent: '#f97316',
    durationSec: 180,
  },
  {
    id: 'ev_natal',
    name: 'Natal Nevado',
    category: 'Feriados',
    desc: 'Nevasca natalina por toda a arena, presentes (+14 caixas) e bênção de +20m!',
    theme: 'natal',
    particleMode: 'snow',
    accent: '#38bdf8',
    durationSec: 180,
  },
  {
    id: 'ev_ano_novo',
    name: 'Virada de Ano Novo',
    category: 'Feriados',
    desc: 'Céu dourado com fogos de artifício, Lança-Fogos em todos e +30m!',
    theme: 'ano_novo',
    particleMode: 'confetti',
    accent: '#facc15',
    durationSec: 150,
  },
  {
    id: 'ev_pascoa',
    name: 'Caça aos Ovos de Páscoa',
    category: 'Feriados',
    desc: 'Clima pastel vibrante, gravidade leve e 24 caixas de ovos e doces na arena!',
    theme: 'pascoa',
    particleMode: 'confetti',
    accent: '#f472b6',
    durationSec: 150,
  },
  {
    id: 'ev_carnaval',
    name: 'Carnaval da Arena',
    category: 'Feriados',
    desc: 'Velocidade Turbo 2x, chuva de confetes neon e armas sorteadas para todos!',
    theme: 'carnaval',
    particleMode: 'confetti',
    accent: '#e879f9',
    durationSec: 150,
  },
  {
    id: 'ev_dia_mortos',
    name: 'Dia dos Mortos',
    category: 'Feriados',
    desc: 'Neblina mística magenta/dourada, dano 2.5x, Vampiro PvP e chuva de relíquias!',
    theme: 'dia_mortos',
    particleMode: 'fire',
    accent: '#c084fc',
    durationSec: 180,
  },
  {
    id: 'ev_sao_joao',
    name: 'Arraiá de São João',
    category: 'Feriados',
    desc: 'Fogueiras e faíscas pelo mapa, Lança-Fogos para todos e cura geral!',
    theme: 'sao_joao',
    particleMode: 'fire',
    accent: '#fb923c',
    durationSec: 150,
  },
  {
    id: 'ev_sexta_13',
    name: 'Sexta-Feira 13',
    category: 'Feriados',
    desc: 'Escuridão total de eclipse, dano 5x brutal e Exu Bolinha invade a sala!',
    theme: 'eclipse',
    particleMode: 'bats',
    accent: '#ef4444',
    durationSec: 180,
  },
  {
    id: 'ev_cyber_semana',
    name: 'Festival Cyber Neon',
    category: 'Feriados',
    desc: 'Luzes futuristas neon, Canhão Elétrico na mão de todos e Arena Turbo!',
    theme: 'neon',
    particleMode: 'stars',
    accent: '#22d3ee',
    durationSec: 150,
  },

  // 2. Poderes & Regras da Sala (9)
  {
    id: 'ev_free_admin',
    name: 'FREE ADMIN NA SALA (2 min)',
    category: 'Poderes & Sala',
    desc: 'Libera o Painel Admin comum (70 opções) temporariamente para todos na sala!',
    theme: 'gold',
    particleMode: 'confetti',
    accent: '#f43f5e',
    durationSec: 120,
    grantsFreeAdmin: true,
  },
  {
    id: 'ev_free_minigun',
    name: 'Chuva de Miniguns Owner',
    category: 'Poderes & Sala',
    desc: 'Empresta a Minigun Owner exclusiva de 5 canos para todo mundo na sala!',
    theme: 'gold',
    particleMode: 'stars',
    accent: '#fbbf24',
    durationSec: 120,
  },
  {
    id: 'ev_god_bless',
    name: 'Bênção Suprema (+100m + Escudo)',
    category: 'Poderes & Sala',
    desc: 'Cura 100%, revive caídos, dá escudo +100m de tamanho para todos!',
    theme: 'emerald',
    particleMode: 'stars',
    accent: '#34d399',
    durationSec: 120,
  },
  {
    id: 'ev_truce_party',
    name: 'Festa da Paz (Sem PvP + Loot)',
    category: 'Poderes & Sala',
    desc: 'Desliga PvP, solta 24 caixas de suprimentos e cura toda a arena!',
    theme: 'pascoa',
    particleMode: 'confetti',
    accent: '#38bdf8',
    durationSec: 120,
  },
  {
    id: 'ev_colossus_war',
    name: 'Guerra de Colossos (300m)',
    category: 'Poderes & Sala',
    desc: 'Eleva todos da arena para no mínimo 300m de altura em batalha titânica!',
    theme: 'cosmic',
    particleMode: 'fire',
    accent: '#a855f7',
    durationSec: 120,
  },
  {
    id: 'ev_tiny_arena',
    name: 'Arena Miniatura (1.5m)',
    category: 'Poderes & Sala',
    desc: 'Encolhe todos os não-owners para 1.5m e ativa Turbo 2x divertido!',
    theme: 'sunset',
    particleMode: 'confetti',
    accent: '#fb7185',
    durationSec: 90,
  },
  {
    id: 'ev_hyper_evolucao',
    name: 'Turbo Evolução (+50m + Curas)',
    category: 'Poderes & Sala',
    desc: 'Dá +50m para todos e joga 18 hambúrgueres gigantes pelo mapa!',
    theme: 'emerald',
    particleMode: 'stars',
    accent: '#4ade80',
    durationSec: 120,
  },
  {
    id: 'ev_fast_respawn_brawl',
    name: 'Mata-Mata Frenético',
    category: 'Poderes & Sala',
    desc: 'PvP ligado, Respawn instantâneo, Turbo 2x e Dano 2.5x!',
    theme: 'blood',
    particleMode: 'fire',
    accent: '#f87171',
    durationSec: 120,
  },
  {
    id: 'ev_zero_gravity_relics',
    name: 'Chuva Dourada de Relíquias',
    category: 'Poderes & Sala',
    desc: 'Espalha 20 Relíquias raras (Presas e Coroas) em gravidade lunar!',
    theme: 'gold',
    particleMode: 'stars',
    accent: '#fde047',
    durationSec: 120,
  },

  // 3. Clima & Cataclismos (8)
  {
    id: 'ev_blood_moon',
    name: 'Lua de Sangue (5x Dano)',
    category: 'Clima & Caos',
    desc: 'Céu escarlate, Vampiro PvP e dano multiplicado por 5x na arena!',
    theme: 'blood',
    particleMode: 'fire',
    accent: '#dc2626',
    durationSec: 150,
  },
  {
    id: 'ev_blizzard',
    name: 'Tempestade Glacial',
    category: 'Clima & Caos',
    desc: 'Nevasca pesada ártica congelando rivais por 4s e gravidade lunar!',
    theme: 'arctic',
    particleMode: 'snow',
    accent: '#67e8f9',
    durationSec: 120,
  },
  {
    id: 'ev_meteor_apocalypse',
    name: 'Apocalipse de Meteoros',
    category: 'Clima & Caos',
    desc: 'Dispara chuva massiva de meteoros flamejantes em toda a arena!',
    theme: 'blood',
    particleMode: 'fire',
    accent: '#f97316',
    durationSec: 120,
  },
  {
    id: 'ev_nuke_party',
    name: 'Alerta Nuclear Global',
    category: 'Clima & Caos',
    desc: 'Explosão nuclear varrendo a arena com tremor e dano 10x!',
    theme: 'toxic',
    particleMode: 'toxic',
    accent: '#a3e635',
    durationSec: 90,
  },
  {
    id: 'ev_lunar_gravity',
    name: 'Órbita Espacial (Gravidade Zero)',
    category: 'Clima & Caos',
    desc: 'Ativa céu cósmico, baixa gravidade, velocidade turbo e estrelas cadentes!',
    theme: 'cosmic',
    particleMode: 'stars',
    accent: '#818cf8',
    durationSec: 150,
  },
  {
    id: 'ev_lightning_storm',
    name: 'Tempestade de Raios',
    category: 'Clima & Caos',
    desc: 'Fulmina rivais com raios celestes e libera tempestade elétrica!',
    theme: 'neon',
    particleMode: 'lightning',
    accent: '#38bdf8',
    durationSec: 120,
  },
  {
    id: 'ev_toxic_outbreak',
    name: 'Surto Tóxico Radiativo',
    category: 'Clima & Caos',
    desc: 'Neblina verde tóxica, chuva radioativa e dano 2.5x!',
    theme: 'toxic',
    particleMode: 'toxic',
    accent: '#84cc16',
    durationSec: 120,
  },
  {
    id: 'ev_eclipse_total',
    name: 'Eclipse Total Sombrio',
    category: 'Clima & Caos',
    desc: 'Escuridão dramática, camuflagem em todos e batalha furtiva!',
    theme: 'eclipse',
    particleMode: 'stars',
    accent: '#6366f1',
    durationSec: 120,
  },

  // 4. Guerras de Armas (6)
  {
    id: 'ev_war_atomizer',
    name: 'Guerra Up-n-Atomizer',
    category: 'Guerras de Armas',
    desc: 'Todos equipam a pistola de pulso gravitacional + gravidade lunar!',
    theme: 'neon',
    particleMode: 'lightning',
    accent: '#c084fc',
    durationSec: 120,
  },
  {
    id: 'ev_war_rpg',
    name: 'Caos de Lança-Foguetes',
    category: 'Guerras de Armas',
    desc: 'Sala inteira com RPG explosivo, dano 2.5x e respawn rápido!',
    theme: 'sunset',
    particleMode: 'fire',
    accent: '#f97316',
    durationSec: 120,
  },
  {
    id: 'ev_war_railgun',
    name: 'Duelo Canhão Elétrico',
    category: 'Guerras de Armas',
    desc: 'Disparos PEM perfurantes de alta potência para todos!',
    theme: 'cosmic',
    particleMode: 'lightning',
    accent: '#38bdf8',
    durationSec: 120,
  },
  {
    id: 'ev_war_homing',
    name: 'Chuva de Mísseis Guiados',
    category: 'Guerras de Armas',
    desc: 'Mísseis teleguiados nas mãos de todos na arena!',
    theme: 'blood',
    particleMode: 'fire',
    accent: '#ef4444',
    durationSec: 120,
  },
  {
    id: 'ev_war_sniper',
    name: 'Sniper Pesada One-Shot',
    category: 'Guerras de Armas',
    desc: 'Sniper Pesada Mk II + Dano 5x em clima cristalino de crepúsculo!',
    theme: 'sunset',
    particleMode: 'none',
    accent: '#fbbf24',
    durationSec: 120,
  },
  {
    id: 'ev_war_random',
    name: 'Roleta Maluca de Armas',
    category: 'Guerras de Armas',
    desc: 'Sorteia armas pesadas diferentes para cada jogador com confetes!',
    theme: 'carnaval',
    particleMode: 'confetti',
    accent: '#f472b6',
    durationSec: 120,
  },

  // 5. Invasões de Boss Sincronizados (7)
  {
    id: 'ev_boss_lakers',
    name: 'Invasão: Corvo Lakers #67',
    category: 'Invasões Boss',
    desc: 'Spawna o Corvo dos Lakers #67 sincronizado para todos derrotarem juntos!',
    theme: 'cosmic',
    particleMode: 'stars',
    accent: '#a855f7',
    durationSec: 180,
  },
  {
    id: 'ev_boss_exu',
    name: 'Invasão: Exu Bolinha',
    category: 'Invasões Boss',
    desc: 'O Chefão Final Exu Bolinha invade a sala para todos enfrentarem!',
    theme: 'blood',
    particleMode: 'fire',
    accent: '#ef4444',
    durationSec: 180,
  },
  {
    id: 'ev_boss_kaiju',
    name: 'Invasão: Kaiju Colossal',
    category: 'Invasões Boss',
    desc: 'Um Kaiju gigante aparece para toda a sala caçar em equipe!',
    theme: 'neon',
    particleMode: 'lightning',
    accent: '#c084fc',
    durationSec: 180,
  },
  {
    id: 'ev_boss_magma',
    name: 'Invasão: Titã de Magma',
    category: 'Invasões Boss',
    desc: 'Erupção vulcânica invocando o Titã de Magma global!',
    theme: 'sao_joao',
    particleMode: 'fire',
    accent: '#f97316',
    durationSec: 180,
  },
  {
    id: 'ev_boss_exu_omega',
    name: 'Invasão: Exu Supremo Omega',
    category: 'Invasões Boss',
    desc: 'Versão apocalíptica do Exu Supremo para raid em grupo!',
    theme: 'eclipse',
    particleMode: 'bats',
    accent: '#dc2626',
    durationSec: 210,
  },
  {
    id: 'ev_boss_zeus',
    name: 'Invasão Final: Zeus Olimpo',
    category: 'Invasões Boss',
    desc: 'O Deus Supremo Zeus desce dos céus com raios divinos na arena!',
    theme: 'gold',
    particleMode: 'lightning',
    accent: '#fef08a',
    durationSec: 240,
  },
  {
    id: 'ev_stop_events',
    name: 'Encerrar Eventos & Restaurar',
    category: 'Poderes & Sala',
    desc: 'Desativa evento ativo, encerra Free Admin, restaura clima e regras padrão.',
    theme: 'night',
    particleMode: 'none',
    accent: '#94a3b8',
    durationSec: 0,
  },
];
