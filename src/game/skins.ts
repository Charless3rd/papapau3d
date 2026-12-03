export type SkinId = string;

export type SkinCategory = 'papa' | 'terno' | 'chefes' | 'militar' | 'cosmico';

export type SkinArchetype =
  | 'monster'
  | 'horned'
  | 'cyber'
  | 'suit'
  | 'fedora'
  | 'cape_skull'
  | 'blonde_boss'
  | 'crow'
  | 'general'
  | 'zeus'
  | 'king'
  | 'angel';

export type SkinHatStyle =
  | 'none'
  | 'fedora'
  | 'panama'
  | 'top_hat'
  | 'straw_hat'
  | 'wizard_hat'
  | 'cowboy_hat'
  | 'viking_helm'
  | 'samurai_helm'
  | 'cap'
  | 'beret';

export type SkinEyewear = 'none' | 'shades' | 'gold_shades' | 'neon_visor' | 'monocle';

export type SkinBackAccessory = 'none' | 'cape' | 'wings' | 'jetpack' | 'scarf' | 'spikes_back';

export type SkinHeadgearExtra = 'none' | 'horns' | 'crown' | 'halo' | 'antenna' | 'laurel';

export type SkinPattern = 'solid' | 'striped' | 'neon_trim' | 'camo';

export type SkinFacialHair = 'none' | 'mustache' | 'goatee' | 'full_beard';

export type SkinBodyVariant =
  | 'papa'
  | 'suit'
  | 'tuxedo_open'
  | 'crow_lakers'
  | 'olympian_robe'
  | 'general_pods'
  | 'kaiju'
  | 'titan_core'
  | 'cosmic_emperor'
  | 'beast_alpha'
  | 'cyber_armor'
  | 'royal_armor'
  | 'astral_robe'
  | 'demon_armor'
  | 'kratos';

export interface SkinDef {
  id: SkinId;
  name: string;
  category: SkinCategory;
  archetype: SkinArchetype;
  desc: string;
  primaryCss: string;
  secondaryCss: string;
  accentCss: string;
  eyeCss: string;
  shirtCss?: string;
  hatStyle?: SkinHatStyle;
  eyewear?: SkinEyewear;
  backAccessory?: SkinBackAccessory;
  headgearExtra?: SkinHeadgearExtra;
  pattern?: SkinPattern;
  facialHair?: SkinFacialHair;
  bodyVariant?: SkinBodyVariant;
  hasCane?: boolean;
  ownerOnly?: boolean;
}

const BASE_SKIN_CATALOG: SkinDef[] = [
  // === 1. PALETAS PAPA-PAU & FERAS (40) ===
  { id: 'papa_pau', name: 'Papa-Pau Clássico', category: 'papa', archetype: 'monster', desc: 'A forma original da criatura: pele cinza, olhões brilhantes, lábios rubros e tanga rasgada.', primaryCss: '#8e9093', secondaryCss: '#0b0b0e', accentCss: '#bef264', eyeCss: '#fef08a', bodyVariant: 'papa' },
  { id: 'papa_crimson', name: 'Papa-Pau Carmesim', category: 'papa', archetype: 'monster', desc: 'Paleta sangue-escarlate e olhos em brasa infernal.', primaryCss: '#991b1b', secondaryCss: '#270909', accentCss: '#ef4444', eyeCss: '#fca5a5', backAccessory: 'spikes_back', bodyVariant: 'papa' },
  { id: 'papa_gold', name: 'Papa-Pau Dourado', category: 'papa', archetype: 'monster', desc: 'Paleta ouro maciço imperial com brilho solar intenso.', primaryCss: '#eab308', secondaryCss: '#713f12', accentCss: '#fde047', eyeCss: '#fef08a', headgearExtra: 'laurel', bodyVariant: 'papa' },
  { id: 'papa_cyber', name: 'Papa-Pau Cibernético', category: 'papa', archetype: 'cyber', desc: 'Armadura grafite, núcleo de plasma e circuitos neon azul-ciano.', primaryCss: '#334155', secondaryCss: '#0f172a', accentCss: '#22d3ee', eyeCss: '#38bdf8', eyewear: 'neon_visor', bodyVariant: 'cyber_armor' },
  { id: 'papa_toxic', name: 'Papa-Pau Radioativo', category: 'papa', archetype: 'monster', desc: 'Pele mutante verde-neon com aura roxa abissal.', primaryCss: '#65a30d', secondaryCss: '#3b0764', accentCss: '#a3e635', eyeCss: '#d9f99d', pattern: 'neon_trim', bodyVariant: 'papa' },
  { id: 'papa_obsidian', name: 'Papa-Pau Obsidiana', category: 'papa', archetype: 'horned', desc: 'Armadura de rocha vulcânica negra cortada por veios de lava.', primaryCss: '#18181b', secondaryCss: '#09090b', accentCss: '#f97316', eyeCss: '#fb923c', backAccessory: 'spikes_back', bodyVariant: 'demon_armor' },
  { id: 'papa_glacier', name: 'Papa-Pau Glacial', category: 'papa', archetype: 'monster', desc: 'Criatura ártica de gelo translúcido e olhar ciano.', primaryCss: '#67e8f9', secondaryCss: '#0e7490', accentCss: '#ecfeff', eyeCss: '#a5f3fc', backAccessory: 'cape', bodyVariant: 'papa' },
  { id: 'papa_magma', name: 'Papa-Pau Magma', category: 'papa', archetype: 'horned', desc: 'Núcleo vulcânico aceso e chifres fundidos em lava.', primaryCss: '#c2410c', secondaryCss: '#431407', accentCss: '#fbbf24', eyeCss: '#fef08a', pattern: 'neon_trim', bodyVariant: 'titan_core' },
  { id: 'papa_shadow', name: 'Papa-Pau Sombrio', category: 'papa', archetype: 'monster', desc: 'Furtivo como a meia-noite com cachecol sombrio e olhos violetas.', primaryCss: '#1e1b4b', secondaryCss: '#020617', accentCss: '#a855f7', eyeCss: '#d8b4fe', backAccessory: 'scarf', bodyVariant: 'papa' },
  { id: 'papa_emerald', name: 'Papa-Pau Esmeralda', category: 'papa', archetype: 'monster', desc: 'Couro jade da mata fechada com listras tribais.', primaryCss: '#059669', secondaryCss: '#064e3b', accentCss: '#34d399', eyeCss: '#6ee7b7', pattern: 'striped', bodyVariant: 'papa' },
  { id: 'papa_amethyst', name: 'Papa-Pau Ametista', category: 'papa', archetype: 'horned', desc: 'Cristal púrpura bruto com asas prismáticas.', primaryCss: '#7e22ce', secondaryCss: '#3b0764', accentCss: '#e879f9', eyeCss: '#f5d0fe', backAccessory: 'wings', bodyVariant: 'demon_armor' },
  { id: 'papa_bone', name: 'Papa-Pau Fóssil', category: 'papa', archetype: 'cape_skull', desc: 'Restos pré-históricos de ossada branca e órbitas frias.', primaryCss: '#e2e8f0', secondaryCss: '#334155', accentCss: '#94a3b8', eyeCss: '#38bdf8', hatStyle: 'none' },
  { id: 'papa_bloodmoon', name: 'Lua de Sangue', category: 'papa', archetype: 'horned', desc: 'Desperto no eclipse vermelho com manto sangrento.', primaryCss: '#450a0a', secondaryCss: '#1c0404', accentCss: '#f43f5e', eyeCss: '#fda4af', backAccessory: 'cape', bodyVariant: 'demon_armor' },
  { id: 'papa_swamp', name: 'Monstro do Pântano', category: 'papa', archetype: 'monster', desc: 'Lodo verde-musgo e camuflagem de cipós.', primaryCss: '#3f6212', secondaryCss: '#1a2e05', accentCss: '#84cc16', eyeCss: '#bef264', pattern: 'camo', bodyVariant: 'papa' },
  { id: 'papa_sand', name: 'Fera do Deserto', category: 'papa', archetype: 'horned', desc: 'Predador das dunas douradas com chapéu de caçador.', primaryCss: '#d97706', secondaryCss: '#78350f', accentCss: '#fde68a', eyeCss: '#fef3c7', hatStyle: 'cowboy_hat', bodyVariant: 'demon_armor' },
  { id: 'papa_albino', name: 'Papa-Pau Albino', category: 'papa', archetype: 'monster', desc: 'Lenda rara de pele alva e asas pálidas.', primaryCss: '#f8fafc', secondaryCss: '#475569', accentCss: '#ef4444', eyeCss: '#f87171', backAccessory: 'wings', bodyVariant: 'papa' },
  { id: 'papa_oni', name: 'Papa-Pau Oni', category: 'papa', archetype: 'horned', desc: 'Demônio folclórico escarlate com elmo e armadura samurai.', primaryCss: '#dc2626', secondaryCss: '#18181b', accentCss: '#facc15', eyeCss: '#fef08a', hatStyle: 'samurai_helm', bodyVariant: 'demon_armor' },
  { id: 'papa_demon', name: 'Demônio Ancestral', category: 'papa', archetype: 'horned', desc: 'Asas da noite, couraça negra e chifres do submundo.', primaryCss: '#27272a', secondaryCss: '#7f1d1d', accentCss: '#dc2626', eyeCss: '#ef4444', backAccessory: 'wings', bodyVariant: 'demon_armor' },
  { id: 'papa_abyss', name: 'Horror do Abismo', category: 'papa', archetype: 'monster', desc: 'Criatura oceânica profunda com espinhos dorsais neon.', primaryCss: '#0f172a', secondaryCss: '#082f49', accentCss: '#2dd4bf', eyeCss: '#5eead4', backAccessory: 'spikes_back', pattern: 'neon_trim', bodyVariant: 'kaiju' },
  { id: 'papa_kaiju', name: 'Kaiju Primordial', category: 'papa', archetype: 'horned', desc: 'Escamas atômicas irradiando energia azul-cobalto.', primaryCss: '#1e293b', secondaryCss: '#09090b', accentCss: '#38bdf8', eyeCss: '#7dd3fc', backAccessory: 'spikes_back', bodyVariant: 'kaiju' },
  { id: 'papa_tigre', name: 'Fera Tigre Listrado', category: 'papa', archetype: 'monster', desc: 'Listras alaranjadas de tigre caçador na mata.', primaryCss: '#ea580c', secondaryCss: '#18181b', accentCss: '#fbbf24', eyeCss: '#fef08a', pattern: 'striped', bodyVariant: 'papa' },
  { id: 'papa_zebra', name: 'Papa-Pau Zebra', category: 'papa', archetype: 'monster', desc: 'Padrão branco e preto listrado da savana.', primaryCss: '#f8fafc', secondaryCss: '#09090b', accentCss: '#e2e8f0', eyeCss: '#38bdf8', pattern: 'striped', bodyVariant: 'papa' },
  { id: 'papa_lobisomem', name: 'Lobisomem da Serra', category: 'papa', archetype: 'horned', desc: 'Focinho lupino, pelagem marrom-cinza e juba selvagem.', primaryCss: '#57534e', secondaryCss: '#292524', accentCss: '#f59e0b', eyeCss: '#fde047', facialHair: 'full_beard', bodyVariant: 'beast_alpha' },
  { id: 'papa_vampiro_fera', name: 'Morcego Noturno', category: 'papa', archetype: 'monster', desc: 'Asas roxas de morcego e olhar carmesim.', primaryCss: '#3b0764', secondaryCss: '#09090b', accentCss: '#f43f5e', eyeCss: '#fda4af', backAccessory: 'wings', bodyVariant: 'papa' },
  { id: 'papa_ciclope', name: 'Ciclope Titânico', category: 'papa', archetype: 'horned', desc: 'Visor único flamejante e ombros blindados maciços.', primaryCss: '#78350f', secondaryCss: '#451a03', accentCss: '#f97316', eyeCss: '#fde047', eyewear: 'neon_visor', bodyVariant: 'titan_core' },
  { id: 'papa_gargula', name: 'Gárgula de Pedra', category: 'papa', archetype: 'horned', desc: 'Estátua viva de catedral com asas de basalto.', primaryCss: '#64748b', secondaryCss: '#1e293b', accentCss: '#cbd5e1', eyeCss: '#22d3ee', backAccessory: 'wings', bodyVariant: 'demon_armor' },
  { id: 'papa_palhaco', name: 'Palhaço Macabro', category: 'papa', archetype: 'monster', desc: 'Pintura circense colorida com cartola torta e cachecol.', primaryCss: '#f8fafc', secondaryCss: '#dc2626', accentCss: '#facc15', eyeCss: '#a855f7', hatStyle: 'top_hat', backAccessory: 'scarf', bodyVariant: 'papa' },
  { id: 'papa_mumia', name: 'Múmia Enfaixada', category: 'papa', archetype: 'monster', desc: 'Bandagens antigas listradas com olhos esmeralda.', primaryCss: '#fef3c7', secondaryCss: '#78350f', accentCss: '#10b981', eyeCss: '#34d399', pattern: 'striped', bodyVariant: 'papa' },
  { id: 'papa_zumbi', name: 'Zumbi do Cemitério', category: 'papa', archetype: 'monster', desc: 'Pele esverdeada pálida e espinhos expostos.', primaryCss: '#4d7c0f', secondaryCss: '#3f3f46', accentCss: '#bef264', eyeCss: '#ef4444', backAccessory: 'spikes_back', bodyVariant: 'papa' },
  { id: 'papa_wendigo', name: 'Wendigo Congelado', category: 'papa', archetype: 'horned', desc: 'Focinho e galhadas longas de cervo glacial.', primaryCss: '#cbd5e1', secondaryCss: '#1e293b', accentCss: '#38bdf8', eyeCss: '#e0f2fe', backAccessory: 'cape', bodyVariant: 'beast_alpha' },
  { id: 'papa_krampus', name: 'Krampus Natalino', category: 'papa', archetype: 'horned', desc: 'Pelagem vermelha de inverno com barba branca e chifres.', primaryCss: '#991b1b', secondaryCss: '#f8fafc', accentCss: '#22c55e', eyeCss: '#fde047', facialHair: 'full_beard', bodyVariant: 'beast_alpha' },
  { id: 'papa_viking_fera', name: 'Berseker Nórdico', category: 'papa', archetype: 'monster', desc: 'Elmo viking de aço com barba ruiva e tanga de guerra.', primaryCss: '#b45309', secondaryCss: '#334155', accentCss: '#f59e0b', eyeCss: '#38bdf8', hatStyle: 'viking_helm', facialHair: 'full_beard', bodyVariant: 'papa' },
  { id: 'papa_panda', name: 'Urso Panda Feroz', category: 'papa', archetype: 'monster', desc: 'Pelagem preta e branca com chapéu de palha oriental.', primaryCss: '#f8fafc', secondaryCss: '#09090b', accentCss: '#22c55e', eyeCss: '#10b981', hatStyle: 'straw_hat', pattern: 'striped', bodyVariant: 'papa' },
  { id: 'papa_slime', name: 'Geleia Tóxica Ciano', category: 'papa', archetype: 'monster', desc: 'Massa gelatinosa translúcida com brilho neon.', primaryCss: '#06b6d4', secondaryCss: '#164e63', accentCss: '#67e8f9', eyeCss: '#ecfeff', pattern: 'neon_trim', bodyVariant: 'papa' },
  { id: 'papa_lava_slime', name: 'Besta de Enxofre', category: 'papa', archetype: 'horned', desc: 'Couraça amarelo-enxofre rachada por fumaça negra.', primaryCss: '#ca8a04', secondaryCss: '#18181b', accentCss: '#fb923c', eyeCss: '#ef4444', pattern: 'camo', bodyVariant: 'titan_core' },
  { id: 'papa_chameleon', name: 'Camaleão Camuflado', category: 'papa', archetype: 'monster', desc: 'Escamas camufladas verde-turquesa da selva.', primaryCss: '#0d9488', secondaryCss: '#134e4a', accentCss: '#a3e635', eyeCss: '#fde047', pattern: 'camo', bodyVariant: 'papa' },
  { id: 'papa_scarab', name: 'Escaravelho Dourado', category: 'papa', archetype: 'horned', desc: 'Carapaça metálica azul-esverdeada com asas de besouro.', primaryCss: '#1d4ed8', secondaryCss: '#0f172a', accentCss: '#fbbf24', eyeCss: '#fde047', backAccessory: 'wings', bodyVariant: 'demon_armor' },
  { id: 'papa_steampunk', name: 'Autômato Steampunk', category: 'papa', archetype: 'cyber', desc: 'Latão polido, cartola com engrenagens, monóculo e jetpack.', primaryCss: '#b45309', secondaryCss: '#451a03', accentCss: '#f59e0b', eyeCss: '#38bdf8', hatStyle: 'top_hat', eyewear: 'monocle', backAccessory: 'jetpack', bodyVariant: 'cyber_armor' },
  { id: 'papa_cauboi_fera', name: 'Forasteiro Fera', category: 'papa', archetype: 'monster', desc: 'Papa-Pau pistoleiro de chapéu cowboy, lenço e bigode.', primaryCss: '#7c2d12', secondaryCss: '#292524', accentCss: '#f59e0b', eyeCss: '#fde047', hatStyle: 'cowboy_hat', backAccessory: 'scarf', facialHair: 'mustache', bodyVariant: 'papa' },
  { id: 'papa_bruxo_mata', name: 'Xamã da Floresta', category: 'papa', archetype: 'monster', desc: 'Chapéu pontudo de folhas místicas e manto sombrio.', primaryCss: '#14532d', secondaryCss: '#052e16', accentCss: '#c084fc', eyeCss: '#e879f9', hatStyle: 'wizard_hat', backAccessory: 'cape', bodyVariant: 'papa' },

  // === 2. TERNO, MALANDRAGEM & EXUS (40) ===
  { id: 'suit_black', name: 'Homem de Terno Preto', category: 'terno', archetype: 'suit', desc: 'Agente de terno preto, camisa branca, gravata rubra e óculos escuros.', primaryCss: '#d4a373', secondaryCss: '#09090b', accentCss: '#dc2626', eyeCss: '#18181b', shirtCss: '#f8fafc', eyewear: 'shades' },
  { id: 'suit_white', name: 'Homem de Terno Branco', category: 'terno', archetype: 'suit', desc: 'Terno branco impecável, camisa preta, gravata ouro e óculos.', primaryCss: '#e2b68c', secondaryCss: '#f8fafc', accentCss: '#f59e0b', eyeCss: '#18181b', shirtCss: '#18181b', eyewear: 'shades', facialHair: 'goatee' },
  { id: 'exu_bolinha', name: 'Exu Bolinha', category: 'terno', archetype: 'fedora', desc: 'Terno preto com botões dourados, fedora de faixa vermelha, cavanhaque, olhos de ouro e bengala.', primaryCss: '#4a2c18', secondaryCss: '#0c0c0e', accentCss: '#dc2626', eyeCss: '#facc15', shirtCss: '#f8fafc', hatStyle: 'fedora', backAccessory: 'none', facialHair: 'mustache', hasCane: true },
  { id: 'exu_caveira', name: 'Exu Caveira', category: 'terno', archetype: 'cape_skull', desc: 'Crânio de osso branco, capa e cartola roxa com olhos rubros.', primaryCss: '#e5e7eb', secondaryCss: '#111827', accentCss: '#9333ea', eyeCss: '#ef4444', shirtCss: '#4c1d95', hatStyle: 'top_hat', backAccessory: 'cape' },
  { id: 'ze_pilintra', name: 'Zé Pilintra', category: 'terno', archetype: 'fedora', desc: 'Terno branco clássico, chapéu panamá com fita vermelha, bigode fino e gravata.', primaryCss: '#5c3a21', secondaryCss: '#f8fafc', accentCss: '#e11d48', eyeCss: '#fef08a', shirtCss: '#dc2626', hatStyle: 'panama', eyewear: 'none', backAccessory: 'none', facialHair: 'mustache', hasCane: true },
  { id: 'malandro_lapa', name: 'Malandro da Lapa', category: 'terno', archetype: 'fedora', desc: 'Blazer listrado azul-marinho, chapéu palheta de palha, lenço bordô, óculos dourados e cavanhaque.', primaryCss: '#8d5524', secondaryCss: '#1e293b', accentCss: '#f43f5e', eyeCss: '#fde047', shirtCss: '#fde68a', hatStyle: 'straw_hat', eyewear: 'gold_shades', backAccessory: 'scarf', pattern: 'striped', facialHair: 'goatee' },
  { id: 'suit_navy', name: 'Executivo Azul-Marinho', category: 'terno', archetype: 'suit', desc: 'Corte italiano azul-marinho com gravata ciano metálica e monóculo.', primaryCss: '#d4a373', secondaryCss: '#1e3a8a', accentCss: '#38bdf8', eyeCss: '#0ea5e9', shirtCss: '#f8fafc', eyewear: 'monocle' },
  { id: 'suit_crimson', name: 'Mafioso Rubro', category: 'terno', archetype: 'suit', desc: 'Terno vinho listrado de chefe da máfia e lenço dourado.', primaryCss: '#d4a373', secondaryCss: '#7f1d1d', accentCss: '#facc15', eyeCss: '#18181b', shirtCss: '#09090b', pattern: 'striped', eyewear: 'gold_shades', facialHair: 'mustache' },
  { id: 'suit_emerald', name: 'Agente Esmeralda', category: 'terno', archetype: 'suit', desc: 'Terno verde-floresta com boina tática e visor neon.', primaryCss: '#c6956c', secondaryCss: '#064e3b', accentCss: '#34d399', eyeCss: '#34d399', shirtCss: '#f8fafc', hatStyle: 'beret', eyewear: 'neon_visor' },
  { id: 'suit_gold', name: 'Magnata Dourado', category: 'terno', archetype: 'suit', desc: 'Smoking banhado a ouro com cartola de luxo.', primaryCss: '#e8be96', secondaryCss: '#ca8a04', accentCss: '#fef08a', eyeCss: '#18181b', shirtCss: '#09090b', hatStyle: 'top_hat', eyewear: 'gold_shades' },
  { id: 'suit_purple', name: 'Padrinho Púrpura', category: 'terno', archetype: 'suit', desc: 'Veludo roxo real com chapéu fedora e gravata violeta.', primaryCss: '#d4a373', secondaryCss: '#581c87', accentCss: '#e879f9', eyeCss: '#f5d0fe', shirtCss: '#f8fafc', hatStyle: 'fedora', eyewear: 'shades' },
  { id: 'exu_tranca', name: 'Tranca-Ruas das Almas', category: 'terno', archetype: 'fedora', desc: 'Capa longa negra, cartola alta, bengala e olhos laranja em brasa.', primaryCss: '#4a2c18', secondaryCss: '#09090b', accentCss: '#f97316', eyeCss: '#fb923c', shirtCss: '#18181b', hatStyle: 'top_hat', backAccessory: 'cape', facialHair: 'full_beard', hasCane: true },
  { id: 'exu_veludo', name: 'Exu Veludo Carmesim', category: 'terno', archetype: 'fedora', desc: 'Terno de veludo vinho com boina bordô e lenço no pescoço.', primaryCss: '#52311d', secondaryCss: '#450a0a', accentCss: '#ef4444', eyeCss: '#fde047', shirtCss: '#f8fafc', hatStyle: 'beret', backAccessory: 'scarf' },
  { id: 'exu_meianoite', name: 'Exu Meia-Noite', category: 'terno', archetype: 'fedora', desc: 'Sobretudo azul-noite listrado com fita prateada lunar.', primaryCss: '#4a2c18', secondaryCss: '#0f172a', accentCss: '#94a3b8', eyeCss: '#38bdf8', shirtCss: '#e2e8f0', hatStyle: 'fedora', pattern: 'striped' },
  { id: 'exu_ouro', name: 'Exu Capa de Ouro', category: 'terno', archetype: 'fedora', desc: 'Traje preto de gala com bordados, bengala e capa dourada.', primaryCss: '#5c3a21', secondaryCss: '#18181b', accentCss: '#facc15', eyeCss: '#fef08a', shirtCss: '#fef3c7', hatStyle: 'fedora', backAccessory: 'cape', eyewear: 'gold_shades', hasCane: true },
  { id: 'exu_brasa', name: 'Exu das Brasas', category: 'terno', archetype: 'cape_skull', desc: 'Crânio cinzento envolvido em chamas alaranjadas e chifres.', primaryCss: '#d6d3d1', secondaryCss: '#1c1917', accentCss: '#f97316', eyeCss: '#fbbf24', shirtCss: '#7c2d12', headgearExtra: 'horns' },
  { id: 'john_tuxedo', name: 'Assassino de Smoking', category: 'terno', archetype: 'suit', desc: 'Smoking grafite à prova de balas e barba cerrada.', primaryCss: '#e8be96', secondaryCss: '#18181b', accentCss: '#38bdf8', eyeCss: '#18181b', shirtCss: '#09090b', facialHair: 'full_beard', eyewear: 'none' },
  { id: 'detective_noir', name: 'Detetive Noir', category: 'terno', archetype: 'fedora', desc: 'Sobretudo cáqui e chapéu clássico dos anos 40.', primaryCss: '#e2b68c', secondaryCss: '#57534e', accentCss: '#f59e0b', eyeCss: '#1e293b', shirtCss: '#e7e5e4', hatStyle: 'fedora', eyewear: 'none', facialHair: 'none' },
  { id: 'banker_cyber', name: 'Banqueiro Neon', category: 'terno', archetype: 'suit', desc: 'Terno escuro com lapela neon ciano e visor digital.', primaryCss: '#d4a373', secondaryCss: '#0f172a', accentCss: '#22d3ee', eyeCss: '#06b6d4', shirtCss: '#020617', eyewear: 'neon_visor', pattern: 'neon_trim' },
  { id: 'cartola_baron', name: 'Barão da Cartola', category: 'terno', archetype: 'fedora', desc: 'Aristocrata vitoriano com cartola, monóculo, bengala e bigode.', primaryCss: '#e8be96', secondaryCss: '#27272a', accentCss: '#a855f7', eyeCss: '#c084fc', shirtCss: '#f8fafc', hatStyle: 'top_hat', eyewear: 'monocle', facialHair: 'mustache', hasCane: true },
  { id: 'exu_tiriri', name: 'Exu Tiriri da Estrada', category: 'terno', archetype: 'fedora', desc: 'Terno cinza-chumbo, chapéu cowboy e lenço escarlate.', primaryCss: '#6b4226', secondaryCss: '#3f3f46', accentCss: '#dc2626', eyeCss: '#fde047', shirtCss: '#f1f5f9', hatStyle: 'cowboy_hat', backAccessory: 'scarf' },
  { id: 'exu_marabo', name: 'Exu Marabô Elegante', category: 'terno', archetype: 'suit', desc: 'Smoking bordô de gala com cartola negra, bengala e monóculo.', primaryCss: '#7c4a2d', secondaryCss: '#500724', accentCss: '#fbbf24', eyeCss: '#facc15', shirtCss: '#f8fafc', hatStyle: 'top_hat', eyewear: 'monocle', hasCane: true },
  { id: 'exu_mangueira', name: 'Exu Mangueira Verde', category: 'terno', archetype: 'fedora', desc: 'Paletó verde-esmeralda com chapéu panamá e faixa rosa.', primaryCss: '#5c3a21', secondaryCss: '#065f46', accentCss: '#f472b6', eyeCss: '#a7f3d0', shirtCss: '#ecfdf5', hatStyle: 'panama' },
  { id: 'exu_giramundo', name: 'Exu Gira-Mundo', category: 'terno', archetype: 'cape_skull', desc: 'Caveira mística com asas negras e brilho turquesa.', primaryCss: '#cbd5e1', secondaryCss: '#0f172a', accentCss: '#2dd4bf', eyeCss: '#5eead4', shirtCss: '#134e4a', backAccessory: 'wings', hatStyle: 'fedora' },
  { id: 'exu_setecapas', name: 'Exu Sete Capas', category: 'terno', archetype: 'fedora', desc: 'Terno púrpura profundo com grande capa negra.', primaryCss: '#4a2c18', secondaryCss: '#3b0764', accentCss: '#c084fc', eyeCss: '#f472b6', shirtCss: '#09090b', hatStyle: 'fedora', backAccessory: 'cape' },
  { id: 'exu_pimenta', name: 'Exu Pimenta Braba', category: 'terno', archetype: 'fedora', desc: 'Jaqueta vermelha vibrante, chapéu de palha e cavanhaque.', primaryCss: '#713f12', secondaryCss: '#b91c1c', accentCss: '#facc15', eyeCss: '#fef08a', shirtCss: '#18181b', hatStyle: 'straw_hat', facialHair: 'goatee' },
  { id: 'mordomo_real', name: 'Mordomo Real', category: 'terno', archetype: 'suit', desc: 'Fraque grafite formal com monóculo dourado e bigode.', primaryCss: '#f1c29b', secondaryCss: '#1e293b', accentCss: '#e2e8f0', eyeCss: '#334155', shirtCss: '#ffffff', eyewear: 'monocle', facialHair: 'mustache' },
  { id: 'bicheiro_copa', name: 'Barão de Copacabana', category: 'terno', archetype: 'suit', desc: 'Camisa aberta ciano sob paletó bege, corrente e óculos de ouro.', primaryCss: '#d4a373', secondaryCss: '#d6d3d1', accentCss: '#06b6d4', eyeCss: '#18181b', shirtCss: '#0ea5e9', eyewear: 'gold_shades', hatStyle: 'panama', bodyVariant: 'tuxedo_open' },
  { id: 'sambista_ouro', name: 'Mestre-Sala Dourado', category: 'terno', archetype: 'fedora', desc: 'Terno listrado dourado e branco com cartola festiva.', primaryCss: '#6b4226', secondaryCss: '#ca8a04', accentCss: '#f8fafc', eyeCss: '#fef08a', shirtCss: '#f8fafc', hatStyle: 'top_hat', pattern: 'striped' },
  { id: 'coronel_fazenda', name: 'Coronel do Sertão', category: 'terno', archetype: 'fedora', desc: 'Terno de linho marrom claro, chapéu cowboy e bigodão.', primaryCss: '#d4a373', secondaryCss: '#78350f', accentCss: '#fbbf24', eyeCss: '#18181b', shirtCss: '#fef3c7', hatStyle: 'cowboy_hat', facialHair: 'mustache' },
  { id: 'advogado_diabo', name: 'Advogado Sombrio', category: 'terno', archetype: 'suit', desc: 'Terno preto impecável com chifres rubros discretos.', primaryCss: '#e8be96', secondaryCss: '#09090b', accentCss: '#ef4444', eyeCss: '#dc2626', shirtCss: '#f8fafc', headgearExtra: 'horns', eyewear: 'shades' },
  { id: 'espiao_branco', name: 'Espião do Ártico', category: 'terno', archetype: 'suit', desc: 'Smoking branco nevado com visor azul de espionagem.', primaryCss: '#f1c29b', secondaryCss: '#e2e8f0', accentCss: '#38bdf8', eyeCss: '#0284c7', shirtCss: '#0f172a', eyewear: 'neon_visor' },
  { id: 'ilusionista_magico', name: 'Mágico Ilusionista', category: 'terno', archetype: 'fedora', desc: 'Cartola clássica, capa estrelada e bengala.', primaryCss: '#e8be96', secondaryCss: '#1e1b4b', accentCss: '#ec4899', eyeCss: '#f472b6', shirtCss: '#f8fafc', hatStyle: 'top_hat', backAccessory: 'cape', hasCane: true },
  { id: 'gangster_chicago', name: 'Gângster Anos 30', category: 'terno', archetype: 'fedora', desc: 'Terno risca de giz chumbo e chapéu fedora inclinado.', primaryCss: '#e2b68c', secondaryCss: '#334155', accentCss: '#f8fafc', eyeCss: '#18181b', shirtCss: '#09090b', hatStyle: 'fedora', pattern: 'striped', eyewear: 'shades' },
  { id: 'juiz_supremo', name: 'Juiz da Corte', category: 'terno', archetype: 'suit', desc: 'Toga preta solene com colarinho branco e barba.', primaryCss: '#d4a373', secondaryCss: '#09090b', accentCss: '#eab308', eyeCss: '#1e293b', shirtCss: '#f8fafc', facialHair: 'full_beard', backAccessory: 'cape' },
  { id: 'dandy_rosa', name: 'Dândi Neon Rosa', category: 'terno', archetype: 'suit', desc: 'Smoking magenta chamativo com chapéu panamá preto.', primaryCss: '#e8be96', secondaryCss: '#be185d', accentCss: '#f9a8d4', eyeCss: '#18181b', shirtCss: '#09090b', hatStyle: 'panama', eyewear: 'gold_shades' },
  { id: 'chefe_yakuza', name: 'Chefe Yakuza', category: 'terno', archetype: 'suit', desc: 'Terno cinza-prata, óculos escuros e cavanhaque.', primaryCss: '#f1c29b', secondaryCss: '#475569', accentCss: '#f43f5e', eyeCss: '#09090b', shirtCss: '#09090b', eyewear: 'shades', facialHair: 'goatee' },
  { id: 'exu_ventania', name: 'Exu da Ventania', category: 'terno', archetype: 'fedora', desc: 'Capa turquesa esvoaçante e chapéu fedora prateado.', primaryCss: '#52311d', secondaryCss: '#155e75', accentCss: '#22d3ee', eyeCss: '#a5f3fc', shirtCss: '#f8fafc', hatStyle: 'fedora', backAccessory: 'cape' },
  { id: 'exu_encruzilhada', name: 'Guardião da Encruzilhada', category: 'terno', archetype: 'cape_skull', desc: 'Crânio dourado com cartola preta e capa rubra.', primaryCss: '#fde047', secondaryCss: '#09090b', accentCss: '#dc2626', eyeCss: '#ef4444', shirtCss: '#450a0a', hatStyle: 'top_hat', backAccessory: 'cape' },
  { id: 'agent_gold_stripe', name: 'Agente Elite 007', category: 'terno', archetype: 'suit', desc: 'Smoking azul-noite com listra dourada e visor tático.', primaryCss: '#e8be96', secondaryCss: '#020617', accentCss: '#facc15', eyeCss: '#38bdf8', shirtCss: '#f8fafc', pattern: 'neon_trim', eyewear: 'neon_visor' },

  // === 3. CHEFES, LENDAS & DEUSES (40) ===
  { id: 'el_rubio', name: 'El Rubio (Cayo Perico)', category: 'chefes', archetype: 'blonde_boss', desc: 'Barão de Cayo Perico: blazer branco, camisa azul aberta sem gravata, corrente de ouro e aviadores.', primaryCss: '#e8be96', secondaryCss: '#f8fafc', accentCss: '#facc15', eyeCss: '#fde047', shirtCss: '#0ea5e9', eyewear: 'gold_shades', facialHair: 'mustache', bodyVariant: 'tuxedo_open' },
  { id: 'corvo_67', name: 'Corvo dos Lakers #67', category: 'chefes', archetype: 'crow', desc: 'Fiel ao boss: plumagem negra, regata Lakers #67 roxa e dourada, bico curvo e asas.', primaryCss: '#111116', secondaryCss: '#581c87', accentCss: '#facc15', eyeCss: '#facc15', shirtCss: '#facc15', backAccessory: 'wings', bodyVariant: 'crow_lakers' },
  { id: 'zeus_olimpo', name: 'Zeus, Rei do Olimpo', category: 'chefes', archetype: 'zeus', desc: 'Fiel ao boss: manto branco olímpico, faixa e ombreiras de ouro, barba branca, coroa e halo de raios.', primaryCss: '#f1c29b', secondaryCss: '#f8fafc', accentCss: '#facc15', eyeCss: '#38bdf8', shirtCss: '#38bdf8', headgearExtra: 'crown', backAccessory: 'none', facialHair: 'full_beard', bodyVariant: 'olympian_robe' },
  { id: 'general_guerra', name: 'General Comandante', category: 'chefes', archetype: 'general', desc: 'Fiel ao boss: sobretudo verde-oliva, cinto militar, dragonas, medalhas e lançadores nos ombros.', primaryCss: '#d4a373', secondaryCss: '#365314', accentCss: '#facc15', eyeCss: '#18181b', shirtCss: '#1a2e05', pattern: 'camo', bodyVariant: 'general_pods' },
  { id: 'kaiju_rei', name: 'Rei Kaiju Godzilla', category: 'chefes', archetype: 'horned', desc: 'Fiel ao boss: focinho reptiliano, placas peitorais, cauda e espinhos dorsais azul-atômico.', primaryCss: '#1e293b', secondaryCss: '#334155', accentCss: '#38bdf8', eyeCss: '#38bdf8', backAccessory: 'spikes_back', headgearExtra: 'none', bodyVariant: 'kaiju' },
  { id: 'leviata_rei', name: 'Leviatã Abissal', category: 'chefes', archetype: 'king', desc: 'Soberano dos mares de Atlântida com placas reptilianas, barbatanas dorsais e coroa turquesa.', primaryCss: '#0d9488', secondaryCss: '#134e4a', accentCss: '#2dd4bf', eyeCss: '#99f6e4', backAccessory: 'spikes_back', bodyVariant: 'kaiju' },
  { id: 'esfinge_farao', name: 'Esfinge Quântica', category: 'chefes', archetype: 'king', desc: 'Guardião cibernético das pirâmides de ouro e néon.', primaryCss: '#ca8a04', secondaryCss: '#1e1b4b', accentCss: '#fbbf24', eyeCss: '#22d3ee', eyewear: 'neon_visor', bodyVariant: 'royal_armor' },
  { id: 'poseidon_mar', name: 'Poseidon dos Mares', category: 'chefes', archetype: 'zeus', desc: 'Senhor dos oceanos com barba branca, ombreiras e manto marinho.', primaryCss: '#d4a373', secondaryCss: '#0e7490', accentCss: '#2dd4bf', eyeCss: '#67e8f9', shirtCss: '#164e63', facialHair: 'full_beard', bodyVariant: 'olympian_robe' },
  { id: 'hades_submundo', name: 'Hades do Submundo', category: 'chefes', archetype: 'king', desc: 'Rei das trevas em armadura negra, capa e chamas azuis.', primaryCss: '#94a3b8', secondaryCss: '#09090b', accentCss: '#38bdf8', eyeCss: '#0ea5e9', backAccessory: 'cape', headgearExtra: 'horns', bodyVariant: 'royal_armor' },
  { id: 'ares_guerra', name: 'Ares Deus da Guerra', category: 'chefes', archetype: 'horned', desc: 'Armadura espartana escarlate com elmo e capa rubra.', primaryCss: '#7f1d1d', secondaryCss: '#450a0a', accentCss: '#facc15', eyeCss: '#ef4444', hatStyle: 'viking_helm', backAccessory: 'cape', bodyVariant: 'royal_armor' },
  { id: 'apolo_sol', name: 'Apolo Solar', category: 'chefes', archetype: 'zeus', desc: 'Divindade da luz com manto solar, louros dourados e asas de fogo.', primaryCss: '#f1c29b', secondaryCss: '#f59e0b', accentCss: '#fef08a', eyeCss: '#fde047', shirtCss: '#fef9c3', headgearExtra: 'laurel', backAccessory: 'wings', bodyVariant: 'olympian_robe' },
  { id: 'anubis_cyber', name: 'Anúbis Sombrio', category: 'chefes', archetype: 'horned', desc: 'Focinho de chacal egípcio negro com ornamentos de ouro puro.', primaryCss: '#18181b', secondaryCss: '#09090b', accentCss: '#facc15', eyeCss: '#fbbf24', pattern: 'neon_trim', bodyVariant: 'beast_alpha' },
  { id: 'odin_nordico', name: 'Odin Pai de Todos', category: 'chefes', archetype: 'zeus', desc: 'Soberano de Asgard com elmo viking, manto azul-real e barba.', primaryCss: '#e2b68c', secondaryCss: '#1e3a8a', accentCss: '#facc15', eyeCss: '#60a5fa', shirtCss: '#0f172a', hatStyle: 'viking_helm', backAccessory: 'cape', bodyVariant: 'olympian_robe' },
  { id: 'thor_trovao', name: 'Thor do Trovão', category: 'chefes', archetype: 'blonde_boss', desc: 'Guerreiro nórdico com capa rubra, barba e olhos elétricos.', primaryCss: '#f1c29b', secondaryCss: '#991b1b', accentCss: '#38bdf8', eyeCss: '#7dd3fc', shirtCss: '#334155', backAccessory: 'cape', facialHair: 'full_beard', bodyVariant: 'royal_armor' },
  { id: 'dracula_conde', name: 'Conde Drácula', category: 'chefes', archetype: 'cape_skull', desc: 'Lorde vampiro de smoking escuro, capa carmesim e olhos rubros.', primaryCss: '#e2e8f0', secondaryCss: '#09090b', accentCss: '#dc2626', eyeCss: '#ef4444', shirtCss: '#7f1d1d', hatStyle: 'none', backAccessory: 'cape' },
  { id: 'pirata_barba', name: 'Capitão Barba-Negra', category: 'chefes', archetype: 'fedora', desc: 'Corsário temido com chapéu tricórnio, lenço e barba.', primaryCss: '#c6956c', secondaryCss: '#27272a', accentCss: '#f59e0b', eyeCss: '#fde047', shirtCss: '#7f1d1d', hatStyle: 'cowboy_hat', facialHair: 'full_beard' },
  { id: 'imperador_roma', name: 'César Imperial', category: 'chefes', archetype: 'king', desc: 'Toga púrpura romana e coroa de louros dourada.', primaryCss: '#e8be96', secondaryCss: '#6b21a8', accentCss: '#facc15', eyeCss: '#fef08a', headgearExtra: 'laurel', backAccessory: 'cape', bodyVariant: 'olympian_robe' },
  { id: 'rei_mago', name: 'Arquimago Real', category: 'chefes', archetype: 'king', desc: 'Manto arcano safira e chapéu pontudo de feiticeiro.', primaryCss: '#cbd5e1', secondaryCss: '#1d4ed8', accentCss: '#a855f7', eyeCss: '#c084fc', hatStyle: 'wizard_hat', facialHair: 'full_beard', bodyVariant: 'astral_robe' },
  { id: 'farao_ouro', name: 'Faraó Tutancâmon', category: 'chefes', archetype: 'king', desc: 'Armadura funerária dourada com listras azul-lápis.', primaryCss: '#facc15', secondaryCss: '#1e40af', accentCss: '#22d3ee', eyeCss: '#38bdf8', pattern: 'striped', bodyVariant: 'royal_armor' },
  { id: 'exu_omega', name: 'Exu Supremo Omega', category: 'chefes', archetype: 'fedora', desc: 'Forma suprema da Fortaleza do Caos com chapéu, chifres, asas e capa rubra.', primaryCss: '#18181b', secondaryCss: '#7f1d1d', accentCss: '#ef4444', eyeCss: '#fca5a5', shirtCss: '#09090b', headgearExtra: 'horns', backAccessory: 'wings', hasCane: true },
  { id: 'corvo_dourado', name: 'Corvo Imperial Ouro', category: 'chefes', archetype: 'crow', desc: 'Variante dourada real do Corvo com asas e coroa de campeão.', primaryCss: '#ca8a04', secondaryCss: '#18181b', accentCss: '#fef08a', eyeCss: '#38bdf8', shirtCss: '#18181b', headgearExtra: 'crown', backAccessory: 'wings', bodyVariant: 'crow_lakers' },
  { id: 'corvo_cibernetico', name: 'Corvo Neon Cyber', category: 'chefes', archetype: 'crow', desc: 'Corvo futurista preto e ciano com asas e visor laser.', primaryCss: '#0f172a', secondaryCss: '#22d3ee', accentCss: '#38bdf8', eyeCss: '#67e8f9', shirtCss: '#020617', eyewear: 'neon_visor', backAccessory: 'wings', bodyVariant: 'crow_lakers' },
  { id: 'atena_sabedoria', name: 'Atena Olímpica', category: 'chefes', archetype: 'angel', desc: 'Deusa guerreira de armadura prata, auréola e louros.', primaryCss: '#f1c29b', secondaryCss: '#e2e8f0', accentCss: '#facc15', eyeCss: '#38bdf8', headgearExtra: 'laurel', backAccessory: 'wings', bodyVariant: 'astral_robe' },
  { id: 'kratos_espartano', name: 'Campeão Espartano', category: 'chefes', archetype: 'monster', desc: 'Pele cinza-cinzas com faixa rubra e barba de guerra.', primaryCss: '#e2e8f0', secondaryCss: '#991b1b', accentCss: '#ef4444', eyeCss: '#fbbf24', pattern: 'striped', facialHair: 'full_beard', bodyVariant: 'papa' },
  { id: 'loki_trapaceiro', name: 'Loki das Ilusões', category: 'chefes', archetype: 'horned', desc: 'Chifres curvos dourados, armadura esmeralda e capa.', primaryCss: '#e8be96', secondaryCss: '#065f46', accentCss: '#facc15', eyeCss: '#34d399', backAccessory: 'cape', headgearExtra: 'horns', bodyVariant: 'royal_armor' },
  { id: 'ra_sol_egito', name: 'Rá Deus do Sol', category: 'chefes', archetype: 'crow', desc: 'Bico de falcão solar dourado com auréola flamejante e asas.', primaryCss: '#b45309', secondaryCss: '#fef08a', accentCss: '#f97316', eyeCss: '#fef9c3', shirtCss: '#f59e0b', headgearExtra: 'halo', backAccessory: 'wings', bodyVariant: 'crow_lakers' },
  { id: 'shogun_carmim', name: 'Shogun Carmesim', category: 'chefes', archetype: 'king', desc: 'Elmo kabuto samurai dourado com armadura vermelha.', primaryCss: '#7f1d1d', secondaryCss: '#18181b', accentCss: '#facc15', eyeCss: '#fde047', hatStyle: 'samurai_helm', facialHair: 'mustache', bodyVariant: 'royal_armor' },
  { id: 'rei_artur', name: 'Rei Artur Pendragon', category: 'chefes', archetype: 'king', desc: 'Armadura prateada real com capa azul e coroa.', primaryCss: '#cbd5e1', secondaryCss: '#1d4ed8', accentCss: '#fde047', eyeCss: '#60a5fa', backAccessory: 'cape', facialHair: 'goatee', bodyVariant: 'royal_armor' },
  { id: 'genghis_khan', name: 'Khan das Estepes', category: 'chefes', archetype: 'general', desc: 'Armadura de bronze e pele com bigode longo.', primaryCss: '#d4a373', secondaryCss: '#78350f', accentCss: '#f59e0b', eyeCss: '#18181b', shirtCss: '#451a03', hatStyle: 'viking_helm', facialHair: 'mustache', bodyVariant: 'royal_armor' },
  { id: 'cleopatra_ouro', name: 'Rainha do Nilo', category: 'chefes', archetype: 'king', desc: 'Adornos de ouro e lápis-lazúli com asas reais.', primaryCss: '#d4a373', secondaryCss: '#1e3a8a', accentCss: '#facc15', eyeCss: '#22d3ee', backAccessory: 'wings', bodyVariant: 'royal_armor' },
  { id: 'el_rubio_ouro', name: 'El Rubio Festa VIP', category: 'chefes', archetype: 'blonde_boss', desc: 'Versão festa em Cayo Perico: blazer dourado e camisa aberta neon.', primaryCss: '#e8be96', secondaryCss: '#eab308', accentCss: '#ec4899', eyeCss: '#f472b6', shirtCss: '#06b6d4', eyewear: 'neon_visor', bodyVariant: 'tuxedo_open' },
  { id: 'pablo_patron', name: 'El Patrón Tropical', category: 'chefes', archetype: 'suit', desc: 'Camisa florida colorida aberta, chapéu panamá e bigode.', primaryCss: '#c6956c', secondaryCss: '#f8fafc', accentCss: '#10b981', eyeCss: '#18181b', shirtCss: '#f43f5e', hatStyle: 'panama', facialHair: 'mustache', bodyVariant: 'tuxedo_open' },
  { id: 'rei_goblin', name: 'Rei Goblin da Mina', category: 'chefes', archetype: 'king', desc: 'Goblin coroado de pele verde-oliva e armadura enferrujada.', primaryCss: '#65a30d', secondaryCss: '#713f12', accentCss: '#fbbf24', eyeCss: '#ef4444', backAccessory: 'cape', bodyVariant: 'royal_armor' },
  { id: 'medusa_gorgona', name: 'Górgona Esmeralda', category: 'chefes', archetype: 'horned', desc: 'Serpentes de jade, cauda escamada e olhar petrificante dourado.', primaryCss: '#10b981', secondaryCss: '#064e3b', accentCss: '#fde047', eyeCss: '#fef08a', pattern: 'striped', bodyVariant: 'kaiju' },
  { id: 'titan_magma_rei', name: 'Titã de Magma', category: 'chefes', archetype: 'horned', desc: 'Fiel ao boss: corpo de basalto negro, núcleo peitoral incandescente e punhos de lava.', primaryCss: '#2c1410', secondaryCss: '#09090b', accentCss: '#f97316', eyeCss: '#fbbf24', headgearExtra: 'crown', backAccessory: 'spikes_back', bodyVariant: 'titan_core' },
  { id: 'senhor_tempo', name: 'Cronos Senhor do Tempo', category: 'chefes', archetype: 'zeus', desc: 'Barba prateada, manto violeta e engrenagem cósmica.', primaryCss: '#cbd5e1', secondaryCss: '#4c1d95', accentCss: '#38bdf8', eyeCss: '#a5f3fc', shirtCss: '#1e1b4b', headgearExtra: 'halo', bodyVariant: 'olympian_robe' },
  { id: 'merlin_arcano', name: 'Mago Merlin Supremo', category: 'chefes', archetype: 'zeus', desc: 'Chapéu azul estrelado, barba longa e manto místico.', primaryCss: '#e2b68c', secondaryCss: '#1e3a8a', accentCss: '#c084fc', eyeCss: '#a855f7', shirtCss: '#312e81', hatStyle: 'wizard_hat', bodyVariant: 'olympian_robe' },
  { id: 'xerxes_ouro', name: 'Xerxes Imortal', category: 'chefes', archetype: 'king', desc: 'Armadura e correntes de ouro maciço sobre pele bronzeada.', primaryCss: '#b45309', secondaryCss: '#09090b', accentCss: '#fde047', eyeCss: '#fef08a', eyewear: 'gold_shades', headgearExtra: 'crown', bodyVariant: 'royal_armor' },
  { id: 'rei_pirata_fantasma', name: 'Corsário Fantasma', category: 'chefes', archetype: 'cape_skull', desc: 'Caveira espectral turquesa com chapéu pirata.', primaryCss: '#5eead4', secondaryCss: '#0f172a', accentCss: '#2dd4bf', eyeCss: '#ecfeff', shirtCss: '#134e4a', hatStyle: 'cowboy_hat' },
  { id: 'imperador_dragao', name: 'Imperador Dragão', category: 'chefes', archetype: 'horned', desc: 'Escamas escarlates dracônicas, placas dorsais e asas douradas.', primaryCss: '#b91c1c', secondaryCss: '#713f12', accentCss: '#facc15', eyeCss: '#fef08a', backAccessory: 'wings', headgearExtra: 'crown', bodyVariant: 'kaiju' },

  // === 4. MILITAR, TÁTICO & CYBER (40) ===
  { id: 'spec_ops', name: 'Operações Especiais', category: 'militar', archetype: 'general', desc: 'Farda noturna preta com visor tático verde-neon.', primaryCss: '#c6956c', secondaryCss: '#09090b', accentCss: '#22c55e', eyeCss: '#4ade80', shirtCss: '#18181b', eyewear: 'neon_visor', bodyVariant: 'general_pods' },
  { id: 'desert_camo', name: 'Comando do Deserto', category: 'militar', archetype: 'general', desc: 'Uniforme areia camuflado de missões áridas.', primaryCss: '#d4a373', secondaryCss: '#a16207', accentCss: '#fde047', eyeCss: '#18181b', shirtCss: '#78350f', pattern: 'camo' },
  { id: 'arctic_trooper', name: 'Patrulha Ártica', category: 'militar', archetype: 'general', desc: 'Camuflagem branca polar com visor azul-gelo.', primaryCss: '#e2e8f0', secondaryCss: '#f1f5f9', accentCss: '#38bdf8', eyeCss: '#0284c7', shirtCss: '#475569', eyewear: 'neon_visor', pattern: 'camo' },
  { id: 'sniper_ghillie', name: 'Sniper da Selva', category: 'militar', archetype: 'general', desc: 'Farda camuflada verde-musgo e boina de atirador.', primaryCss: '#c6956c', secondaryCss: '#14532d', accentCss: '#a3e635', eyeCss: '#22c55e', shirtCss: '#052e16', hatStyle: 'beret', pattern: 'camo' },
  { id: 'general_ferro', name: 'Marechal de Ferro', category: 'militar', archetype: 'general', desc: 'Uniforme aço-grafite com lançadores, dragonas douradas e monóculo.', primaryCss: '#d4a373', secondaryCss: '#334155', accentCss: '#f59e0b', eyeCss: '#1e293b', shirtCss: '#0f172a', eyewear: 'monocle', facialHair: 'mustache', bodyVariant: 'general_pods' },
  { id: 'general_aereo', name: 'Comandante Aéreo', category: 'militar', archetype: 'general', desc: 'Farda azul da aeronáutica com jetpack e asas de prata.', primaryCss: '#e8be96', secondaryCss: '#1e3a8a', accentCss: '#e2e8f0', eyeCss: '#38bdf8', shirtCss: '#f8fafc', backAccessory: 'jetpack' },
  { id: 'piloto_caca', name: 'Piloto de Caça', category: 'militar', archetype: 'cyber', desc: 'Macacão de voo supersônico com visor dourado e jetpack.', primaryCss: '#1e293b', secondaryCss: '#14532d', accentCss: '#facc15', eyeCss: '#fde047', eyewear: 'gold_shades', backAccessory: 'jetpack' },
  { id: 'swat_tatico', name: 'Choque Tático', category: 'militar', archetype: 'general', desc: 'Colete blindado azul-escuro e capacete de assalto.', primaryCss: '#cbd5e1', secondaryCss: '#0f172a', accentCss: '#38bdf8', eyeCss: '#38bdf8', shirtCss: '#1e293b', hatStyle: 'cap', eyewear: 'neon_visor' },
  { id: 'cyber_ninja', name: 'Ninja Cibernético', category: 'militar', archetype: 'cyber', desc: 'Exoesqueleto furtivo com cachecol neon violeta.', primaryCss: '#0f172a', secondaryCss: '#020617', accentCss: '#c084fc', eyeCss: '#e879f9', backAccessory: 'scarf', eyewear: 'neon_visor' },
  { id: 'cyber_samurai', name: 'Samurai Neon Tóquio', category: 'militar', archetype: 'horned', desc: 'Armadura futurista rosa-neon com elmo samurai.', primaryCss: '#1e1b4b', secondaryCss: '#09090b', accentCss: '#f472b6', eyeCss: '#f9a8d4', hatStyle: 'samurai_helm', pattern: 'neon_trim' },
  { id: 'mecha_titaniun', name: 'Mecha Titânio', category: 'militar', archetype: 'cyber', desc: 'Chassi metálico prateado com antena e reator azul.', primaryCss: '#94a3b8', secondaryCss: '#334155', accentCss: '#38bdf8', eyeCss: '#7dd3fc', headgearExtra: 'antenna' },
  { id: 'mecha_crimson', name: 'Mecha Carmesim', category: 'militar', archetype: 'cyber', desc: 'Unidade de combate pesada vermelha com propulsores.', primaryCss: '#dc2626', secondaryCss: '#18181b', accentCss: '#facc15', eyeCss: '#fef08a', backAccessory: 'jetpack' },
  { id: 'android_x', name: 'Androide MK-X', category: 'militar', archetype: 'cyber', desc: 'Sintéto de última geração em fibra de carbono e visor.', primaryCss: '#e2e8f0', secondaryCss: '#0f172a', accentCss: '#22d3ee', eyeCss: '#22d3ee', eyewear: 'neon_visor', headgearExtra: 'antenna' },
  { id: 'synth_wave', name: 'Synthwave 80s', category: 'militar', archetype: 'cyber', desc: 'Grade retrô magenta e ciano com óculos escuros.', primaryCss: '#4c1d95', secondaryCss: '#1e1b4b', accentCss: '#f472b6', eyeCss: '#22d3ee', eyewear: 'shades', pattern: 'striped' },
  { id: 'tron_azul', name: 'Corredor Laser Azul', category: 'militar', archetype: 'cyber', desc: 'Traje digital preto riscado por luz azul pura.', primaryCss: '#09090b', secondaryCss: '#020617', accentCss: '#0ea5e9', eyeCss: '#38bdf8', pattern: 'neon_trim', eyewear: 'neon_visor' },
  { id: 'hacker_zero', name: 'Hacker Matriz', category: 'militar', archetype: 'cyber', desc: 'Código verde-binário correndo pelo capuz e visor.', primaryCss: '#052e16', secondaryCss: '#09090b', accentCss: '#22c55e', eyeCss: '#4ade80', hatStyle: 'cap', eyewear: 'neon_visor' },
  { id: 'riot_juggernaut', name: 'Juggernaut Blindado', category: 'militar', archetype: 'cyber', desc: 'Placa de aço reforçada com espinhos de impacto.', primaryCss: '#475569', secondaryCss: '#1e293b', accentCss: '#f97316', eyeCss: '#fb923c', backAccessory: 'spikes_back' },
  { id: 'biohazard_unit', name: 'Unidade Biohazard', category: 'militar', archetype: 'cyber', desc: 'Traje de contenção amarelo com listras de perigo.', primaryCss: '#eab308', secondaryCss: '#18181b', accentCss: '#84cc16', eyeCss: '#bef264', pattern: 'striped', eyewear: 'neon_visor' },
  { id: 'astronauta_lunar', name: 'Sentinela Lunar', category: 'militar', archetype: 'cyber', desc: 'Traje espacial branco pressurizado com jetpack orbital.', primaryCss: '#f8fafc', secondaryCss: '#334155', accentCss: '#f59e0b', eyeCss: '#fde047', backAccessory: 'jetpack', eyewear: 'gold_shades' },
  { id: 'marine_marte', name: 'Fuzileiro de Marte', category: 'militar', archetype: 'cyber', desc: 'Blindagem marciana com antena tática e camuflagem rubra.', primaryCss: '#9f1239', secondaryCss: '#27272a', accentCss: '#fb7185', eyeCss: '#fecdd3', pattern: 'camo', headgearExtra: 'antenna' },
  { id: 'boina_vermelha', name: 'Paraquedista Boina Rubra', category: 'militar', archetype: 'general', desc: 'Boina vermelha de elite com farda verde-oliva.', primaryCss: '#d4a373', secondaryCss: '#14532d', accentCss: '#ef4444', eyeCss: '#18181b', shirtCss: '#3f6212', hatStyle: 'beret' },
  { id: 'capitao_marinha', name: 'Almirante da Frota', category: 'militar', archetype: 'general', desc: 'Uniforme branco impecável da marinha com estrelas de ouro.', primaryCss: '#e8be96', secondaryCss: '#f8fafc', accentCss: '#1d4ed8', eyeCss: '#1e3a8a', shirtCss: '#1e3a8a', facialHair: 'full_beard' },
  { id: 'bope_urbano', name: 'Caveira Tática Urbana', category: 'militar', archetype: 'cape_skull', desc: 'Farda preta tática com boina negra e visor.', primaryCss: '#e2e8f0', secondaryCss: '#09090b', accentCss: '#94a3b8', eyeCss: '#38bdf8', shirtCss: '#18181b', hatStyle: 'beret', backAccessory: 'none' },
  { id: 'engenheiro_combate', name: 'Engenheiro de Batalha', category: 'militar', archetype: 'cyber', desc: 'Armadura laranja de construção pesada com antena.', primaryCss: '#ea580c', secondaryCss: '#27272a', accentCss: '#fde047', eyeCss: '#fef08a', hatStyle: 'cap', headgearExtra: 'antenna' },
  { id: 'drone_operador', name: 'Operador de Drones', category: 'militar', archetype: 'cyber', desc: 'Visor holográfico duplo e mochila propulsora leve.', primaryCss: '#334155', secondaryCss: '#0f172a', accentCss: '#34d399', eyeCss: '#6ee7b7', eyewear: 'neon_visor', backAccessory: 'jetpack' },
  { id: 'cyber_samurai_gold', name: 'Ronin Dourado Cyber', category: 'militar', archetype: 'cyber', desc: 'Elmo samurai negro com lâminas neon douradas.', primaryCss: '#09090b', secondaryCss: '#27272a', accentCss: '#facc15', eyeCss: '#fde047', hatStyle: 'samurai_helm', pattern: 'neon_trim' },
  { id: 'mecha_jade', name: 'Mecha Jade Orbital', category: 'militar', archetype: 'cyber', desc: 'Unidade blindada verde-esmeralda com asas mecânicas.', primaryCss: '#059669', secondaryCss: '#064e3b', accentCss: '#6ee7b7', eyeCss: '#a7f3d0', backAccessory: 'wings' },
  { id: 'mecha_branco', name: 'Gundam Branco Elite', category: 'militar', archetype: 'cyber', desc: 'Chassi branco espacial com detalhes azul-royal e v-fin.', primaryCss: '#f8fafc', secondaryCss: '#1d4ed8', accentCss: '#ef4444', eyeCss: '#facc15', headgearExtra: 'horns', backAccessory: 'jetpack' },
  { id: 'cyber_punk_pink', name: 'Mercenário Night City', category: 'militar', archetype: 'cyber', desc: 'Jaqueta neon rosa e azul com óculos futuristas.', primaryCss: '#e8be96', secondaryCss: '#18181b', accentCss: '#ec4899', eyeCss: '#22d3ee', eyewear: 'neon_visor', backAccessory: 'scarf' },
  { id: 'soldado_urbano', name: 'Infantaria Camuflada', category: 'militar', archetype: 'general', desc: 'Camuflagem cinza urbana e capacete de combate.', primaryCss: '#d4a373', secondaryCss: '#475569', accentCss: '#94a3b8', eyeCss: '#18181b', shirtCss: '#1e293b', pattern: 'camo' },
  { id: 'general_carmim', name: 'Comissário Escarlate', category: 'militar', archetype: 'general', desc: 'Sobretudo militar vermelho-escuro com quepe, lançadores e capa.', primaryCss: '#e2b68c', secondaryCss: '#7f1d1d', accentCss: '#facc15', eyeCss: '#18181b', shirtCss: '#09090b', backAccessory: 'cape', bodyVariant: 'general_pods' },
  { id: 'robo_retro', name: 'Robô Retrô Lataria', category: 'militar', archetype: 'cyber', desc: 'Lataria azul-celeste clássica com antena de mola.', primaryCss: '#38bdf8', secondaryCss: '#475569', accentCss: '#f43f5e', eyeCss: '#fde047', headgearExtra: 'antenna', pattern: 'striped' },
  { id: 'cyber_escorpiao', name: 'Escorpião Amarelo MK2', category: 'militar', archetype: 'cyber', desc: 'Exoesqueleto amarelo-níon com espinhos metálicos.', primaryCss: '#eab308', secondaryCss: '#09090b', accentCss: '#facc15', eyeCss: '#ef4444', backAccessory: 'spikes_back' },
  { id: 'cyborg_titan', name: 'Ciborgue Titã Ferro', category: 'militar', archetype: 'cyber', desc: 'Metade humano, metade aço cromado com olho vermelho.', primaryCss: '#94a3b8', secondaryCss: '#0f172a', accentCss: '#ef4444', eyeCss: '#f87171', eyewear: 'monocle', pattern: 'neon_trim' },
  { id: 'piloto_rally', name: 'Piloto Turbo Rally', category: 'militar', archetype: 'suit', desc: 'Macacão azul listrado com boné de corrida e óculos.', primaryCss: '#e8be96', secondaryCss: '#0284c7', accentCss: '#facc15', eyeCss: '#18181b', shirtCss: '#f8fafc', hatStyle: 'cap', pattern: 'striped', eyewear: 'shades' },
  { id: 'medico_campo', name: 'Médico de Campo', category: 'militar', archetype: 'general', desc: 'Uniforme branco-cinza com faixa médica vermelha.', primaryCss: '#d4a373', secondaryCss: '#cbd5e1', accentCss: '#ef4444', eyeCss: '#18181b', shirtCss: '#f8fafc', hatStyle: 'beret' },
  { id: 'tanque_pesado', name: 'Blindado Pesado', category: 'militar', archetype: 'cyber', desc: 'Chassi verde-exército com blindagem dupla.', primaryCss: '#365314', secondaryCss: '#1a2e05', accentCss: '#fb923c', eyeCss: '#fde047', pattern: 'camo', backAccessory: 'jetpack' },
  { id: 'ninja_branco', name: 'Ninja Neve Branca', category: 'militar', archetype: 'cyber', desc: 'Traje shinobi branco com cachecol vermelho.', primaryCss: '#f1f5f9', secondaryCss: '#cbd5e1', accentCss: '#dc2626', eyeCss: '#ef4444', backAccessory: 'scarf' },
  { id: 'agente_laser_verde', name: 'Sentinel Verde Neon', category: 'militar', archetype: 'cyber', desc: 'Armadura preta com faixas esmeralda incandescentes.', primaryCss: '#09090b', secondaryCss: '#052e16', accentCss: '#10b981', eyeCss: '#34d399', pattern: 'neon_trim', eyewear: 'neon_visor' },
  { id: 'gladiador_cyber', name: 'Gladiador Holográfico', category: 'militar', archetype: 'cyber', desc: 'Elmo com crista neon azul e capa energética.', primaryCss: '#1e293b', secondaryCss: '#020617', accentCss: '#38bdf8', eyeCss: '#7dd3fc', hatStyle: 'viking_helm', backAccessory: 'cape' },

  // === 5. CÓSMICO, ELEMENTAL & MÍSTICO (40) ===
  { id: 'fenix_chama', name: 'Fênix Flamejante', category: 'cosmico', archetype: 'angel', desc: 'Asas e aura renascidas do fogo dourado imortal.', primaryCss: '#ea580c', secondaryCss: '#7c2d12', accentCss: '#fde047', eyeCss: '#fef08a', backAccessory: 'wings' },
  { id: 'avatar_pulsar', name: 'Avatar Pulsar', category: 'cosmico', archetype: 'angel', desc: 'Fiel ao boss: armadura estelar azul-cobalto, núcleo de plasma e anel cósmico em órbita.', primaryCss: '#0284c7', secondaryCss: '#082f49', accentCss: '#38bdf8', eyeCss: '#bae6fd', headgearExtra: 'halo', bodyVariant: 'cosmic_emperor' },
  { id: 'estrela_neutrons', name: 'Núcleo de Nêutrons', category: 'cosmico', archetype: 'cyber', desc: 'Densidade estelar branca irradiando plasma azul.', primaryCss: '#e0f2fe', secondaryCss: '#0369a1', accentCss: '#22d3ee', eyeCss: '#ffffff', pattern: 'neon_trim', bodyVariant: 'cosmic_emperor' },
  { id: 'vortice_vazio', name: 'Guardião do Vórtice', category: 'cosmico', archetype: 'angel', desc: 'Entidade dimensional tecida com matéria escura e anel orbital.', primaryCss: '#312e81', secondaryCss: '#09090b', accentCss: '#a78bfa', eyeCss: '#ddd6fe', backAccessory: 'cape', bodyVariant: 'cosmic_emperor' },
  { id: 'sol_dyson', name: 'Titã da Forja Solar', category: 'cosmico', archetype: 'king', desc: 'Forjado nos Anéis de Dyson com núcleo solar e coroa incandescente.', primaryCss: '#f59e0b', secondaryCss: '#451a03', accentCss: '#fef08a', eyeCss: '#ffffff', headgearExtra: 'crown', bodyVariant: 'titan_core' },
  { id: 'galaxia_nebula', name: 'Nebulosa Cósmica', category: 'cosmico', archetype: 'angel', desc: 'Poeira estelar magenta e violeta com asas cósmicas.', primaryCss: '#701a75', secondaryCss: '#1e1b4b', accentCss: '#f472b6', eyeCss: '#f0abfc', backAccessory: 'wings' },
  { id: 'buraco_negro', name: 'Singularidade Negra', category: 'cosmico', archetype: 'angel', desc: 'Horizonte de eventos negro cercado por halo âmbar.', primaryCss: '#09090b', secondaryCss: '#000000', accentCss: '#f97316', eyeCss: '#fb923c', headgearExtra: 'halo', bodyVariant: 'cosmic_emperor' },
  { id: 'aurora_boreal', name: 'Aurora Boreal', category: 'cosmico', archetype: 'angel', desc: 'Ondas celestes verde-esmeralda e turquesa polares.', primaryCss: '#0d9488', secondaryCss: '#1e1b4b', accentCss: '#34d399', eyeCss: '#a7f3d0', pattern: 'striped' },
  { id: 'cristal_quartzo', name: 'Golem de Quartzo', category: 'cosmico', archetype: 'horned', desc: 'Corpo prismático rosa-cristal do Cânion de Cristal.', primaryCss: '#d946ef', secondaryCss: '#4a044e', accentCss: '#f5d0fe', eyeCss: '#ffffff', backAccessory: 'spikes_back', bodyVariant: 'titan_core' },
  { id: 'rubi_imperial', name: 'Colosso de Rubi', category: 'cosmico', archetype: 'horned', desc: 'Gema vermelha lapidada com núcleo carmesim.', primaryCss: '#e11d48', secondaryCss: '#4c0519', accentCss: '#fda4af', eyeCss: '#fecdd3', headgearExtra: 'crown', bodyVariant: 'titan_core' },
  { id: 'safira_celeste', name: 'Guardião de Safira', category: 'cosmico', archetype: 'king', desc: 'Cristal azul-real coroado com platina e asas.', primaryCss: '#2563eb', secondaryCss: '#172554', accentCss: '#93c5fd', eyeCss: '#dbeafe', backAccessory: 'wings', bodyVariant: 'titan_core' },
  { id: 'diamante_puro', name: 'Prisma de Diamante', category: 'cosmico', archetype: 'angel', desc: 'Reflexo cristalino puro quase indestrutível.', primaryCss: '#f1f5f9', secondaryCss: '#64748b', accentCss: '#67e8f9', eyeCss: '#ffffff', headgearExtra: 'halo' },
  { id: 'anjo_guardiao', name: 'Serafim Dourado', category: 'cosmico', archetype: 'angel', desc: 'Auréola celestial de ouro e grandes asas brancas.', primaryCss: '#fef9c3', secondaryCss: '#f8fafc', accentCss: '#facc15', eyeCss: '#fde047', backAccessory: 'wings', headgearExtra: 'halo' },
  { id: 'anjo_caido', name: 'Arcanjo Caído', category: 'cosmico', archetype: 'angel', desc: 'Asas negras carmesim e armadura de obsidiana.', primaryCss: '#18181b', secondaryCss: '#450a0a', accentCss: '#ef4444', eyeCss: '#f87171', backAccessory: 'wings', headgearExtra: 'horns', bodyVariant: 'demon_armor' },
  { id: 'tempestade_azul', name: 'Senhor da Tempestade', category: 'cosmico', archetype: 'zeus', desc: 'Nuvens carregadas e descargas elétricas contínuas.', primaryCss: '#334155', secondaryCss: '#0f172a', accentCss: '#38bdf8', eyeCss: '#bae6fd', shirtCss: '#0284c7', facialHair: 'full_beard', bodyVariant: 'olympian_robe' },
  { id: 'terremoto_rocha', name: 'Titã de Granito', category: 'cosmico', archetype: 'horned', desc: 'Pele de pedra maciça com núcleo âmbar rachado.', primaryCss: '#57534e', secondaryCss: '#292524', accentCss: '#f59e0b', eyeCss: '#fbbf24', backAccessory: 'spikes_back', bodyVariant: 'titan_core' },
  { id: 'eclipse_total', name: 'Eclipse Total', category: 'cosmico', archetype: 'angel', desc: 'Disco solar escuro cercado por coroa luminosa.', primaryCss: '#09090b', secondaryCss: '#18181b', accentCss: '#fde047', eyeCss: '#fef08a', backAccessory: 'cape', headgearExtra: 'halo', bodyVariant: 'cosmic_emperor' },
  { id: 'cometa_gelo', name: 'Cometa Glacial', category: 'cosmico', archetype: 'monster', desc: 'Rastro azul congelante cruzando o cinturão espacial.', primaryCss: '#0ea5e9', secondaryCss: '#0c4a6e', accentCss: '#e0f2fe', eyeCss: '#ffffff', pattern: 'neon_trim', bodyVariant: 'papa' },
  { id: 'supernova_rei', name: 'Rei Supernova', category: 'cosmico', archetype: 'king', desc: 'Explosão estelar dourada em forma de monarca cósmico.', primaryCss: '#f97316', secondaryCss: '#7c2d12', accentCss: '#fef08a', eyeCss: '#ffffff', backAccessory: 'cape', headgearExtra: 'crown', bodyVariant: 'cosmic_emperor' },
  { id: 'eterno_supremo', name: 'Papa-Pau Eterno', category: 'cosmico', archetype: 'angel', desc: 'Forma transcendente de quem conquistou as 20 fases.', primaryCss: '#fde047', secondaryCss: '#1e1b4b', accentCss: '#22d3ee', eyeCss: '#ffffff', backAccessory: 'wings', headgearExtra: 'crown', bodyVariant: 'cosmic_emperor' },
  { id: 'espirito_jade', name: 'Espírito de Jade', category: 'cosmico', archetype: 'angel', desc: 'Essência verde-esmeralda translúcida com auréola.', primaryCss: '#10b981', secondaryCss: '#022c22', accentCss: '#a7f3d0', eyeCss: '#ecfdf5', headgearExtra: 'halo' },
  { id: 'orion_constelacao', name: 'Cavaleiro de Órion', category: 'cosmico', archetype: 'king', desc: 'Armadura azul-estrelar com capa constelada.', primaryCss: '#1d4ed8', secondaryCss: '#09090b', accentCss: '#fde047', eyeCss: '#fef08a', backAccessory: 'cape' },
  { id: 'mago_fogo', name: 'Piromante Astral', category: 'cosmico', archetype: 'monster', desc: 'Chapéu pontudo flamejante e aura de brasas.', primaryCss: '#dc2626', secondaryCss: '#450a0a', accentCss: '#fbbf24', eyeCss: '#fef08a', hatStyle: 'wizard_hat', backAccessory: 'cape', bodyVariant: 'papa' },
  { id: 'mago_gelo', name: 'Criomante Polar', category: 'cosmico', archetype: 'monster', desc: 'Chapéu de mago branco-neve com cristais azuis.', primaryCss: '#bae6fd', secondaryCss: '#0369a1', accentCss: '#38bdf8', eyeCss: '#ffffff', hatStyle: 'wizard_hat', backAccessory: 'scarf', bodyVariant: 'papa' },
  { id: 'druida_gaia', name: 'Guardião de Gaia', category: 'cosmico', archetype: 'horned', desc: 'Fera da floresta com galhadas naturais e louros.', primaryCss: '#15803d', secondaryCss: '#3f2e21', accentCss: '#84cc16', eyeCss: '#bef264', headgearExtra: 'laurel', bodyVariant: 'beast_alpha' },
  { id: 'valquiria_alvor', name: 'Valquíria da Alvorada', category: 'cosmico', archetype: 'angel', desc: 'Elmo nórdico alado dourado e asas radiantes.', primaryCss: '#f8fafc', secondaryCss: '#ca8a04', accentCss: '#fde047', eyeCss: '#38bdf8', hatStyle: 'viking_helm', backAccessory: 'wings' },
  { id: 'espectro_violeta', name: 'Espectro Violeta', category: 'cosmico', archetype: 'angel', desc: 'Fantasma cósmico lilás sem rosto visível.', primaryCss: '#6d28d9', secondaryCss: '#2e1065', accentCss: '#e879f9', eyeCss: '#f5d0fe', eyewear: 'neon_visor' },
  { id: 'plasma_arcoiris', name: 'Prisma Cromático', category: 'cosmico', archetype: 'cyber', desc: 'Núcleo neon rosa-ciano-ouro em alta frequência.', primaryCss: '#ec4899', secondaryCss: '#0284c7', accentCss: '#fde047', eyeCss: '#ffffff', pattern: 'striped', headgearExtra: 'halo' },
  { id: 'meteoro_ferro', name: 'Colosso Meteoro', category: 'cosmico', archetype: 'horned', desc: 'Ferro sideral incandescente da chuva de meteoros.', primaryCss: '#3f3f46', secondaryCss: '#7c2d12', accentCss: '#fb923c', eyeCss: '#fde047', pattern: 'camo', bodyVariant: 'titan_core' },
  { id: 'neptuno_profundo', name: 'Titã de Netuno', category: 'cosmico', archetype: 'king', desc: 'Azul profundo gasoso com anéis orbitais de gelo.', primaryCss: '#1e3a8a', secondaryCss: '#09090b', accentCss: '#67e8f9', eyeCss: '#a5f3fc', headgearExtra: 'halo', bodyVariant: 'cosmic_emperor' },
  { id: 'saturno_aneis', name: 'Senhor de Saturno', category: 'cosmico', archetype: 'angel', desc: 'Dourado-arenoso com auréola dupla planetária.', primaryCss: '#d97706', secondaryCss: '#451a03', accentCss: '#fef08a', eyeCss: '#fde68a', headgearExtra: 'halo', pattern: 'striped' },
  { id: 'super_lua', name: 'Avatar Lunar Prata', category: 'cosmico', archetype: 'angel', desc: 'Brilho lunar prateado com capa estrelada.', primaryCss: '#e2e8f0', secondaryCss: '#1e293b', accentCss: '#93c5fd', eyeCss: '#ffffff', backAccessory: 'cape', headgearExtra: 'halo' },
  { id: 'sol_negro', name: 'Sol Negro Abissal', category: 'cosmico', archetype: 'horned', desc: 'Chifres carmesim sobre armadura negra de eclipse.', primaryCss: '#020617', secondaryCss: '#450a0a', accentCss: '#f43f5e', eyeCss: '#fb7185', backAccessory: 'wings', bodyVariant: 'demon_armor' },
  { id: 'relampago_vivo', name: 'Raio Vivo Elétrico', category: 'cosmico', archetype: 'cyber', desc: 'Energia elétrica pura amarelo-azul em ziguezague.', primaryCss: '#facc15', secondaryCss: '#1e3a8a', accentCss: '#38bdf8', eyeCss: '#ffffff', pattern: 'neon_trim', backAccessory: 'spikes_back' },
  { id: 'jade_dragao', name: 'Dragão Celestial Jade', category: 'cosmico', archetype: 'horned', desc: 'Escamas e asas orientais verde-turquesa com focinho dracônico.', primaryCss: '#059669', secondaryCss: '#064e3b', accentCss: '#fde047', eyeCss: '#fef08a', backAccessory: 'wings', facialHair: 'mustache', bodyVariant: 'kaiju' },
  { id: 'obsidian_angel', name: 'Querubim de Obsidiana', category: 'cosmico', archetype: 'angel', desc: 'Asas cinza-basalto com auréola púrpura.', primaryCss: '#27272a', secondaryCss: '#09090b', accentCss: '#a855f7', eyeCss: '#d8b4fe', backAccessory: 'wings', headgearExtra: 'halo' },
  { id: 'nova_esmeralda', name: 'Estrela Esmeralda', category: 'cosmico', archetype: 'king', desc: 'Coroa verde brilhante e capa cintilante.', primaryCss: '#22c55e', secondaryCss: '#14532d', accentCss: '#bef264', eyeCss: '#ffffff', backAccessory: 'cape' },
  { id: 'quantum_monarch', name: 'Monarca Quântico', category: 'cosmico', archetype: 'king', desc: 'Coroa digital ciano-roxa com visor dimensional.', primaryCss: '#4f46e5', secondaryCss: '#0f172a', accentCss: '#22d3ee', eyeCss: '#67e8f9', eyewear: 'neon_visor', headgearExtra: 'crown', bodyVariant: 'cosmic_emperor' },
  { id: 'cosmos_fenix_azul', name: 'Fênix Estelar Azul', category: 'cosmico', archetype: 'angel', desc: 'Chamas azuis geladas renascidas entre estrelas.', primaryCss: '#0284c7', secondaryCss: '#0f172a', accentCss: '#7dd3fc', eyeCss: '#e0f2fe', backAccessory: 'wings' },
  { id: 'omega_alfa', name: 'Entidade Alfa-Ômega', category: 'cosmico', archetype: 'zeus', desc: 'Forma final dourada e violeta com coroa, halo cósmico e asas.', primaryCss: '#fef3c7', secondaryCss: '#3b0764', accentCss: '#facc15', eyeCss: '#22d3ee', shirtCss: '#1e1b4b', backAccessory: 'wings', headgearExtra: 'crown', bodyVariant: 'cosmic_emperor' },
];

export const KRATOS_SKIN_ID = 'kratos_deus_guerra';

const OWNER_EXCLUSIVE_SKINS: SkinDef[] = [
  {
    id: KRATOS_SKIN_ID,
    name: 'Kratos — Fantasma de Esparta',
    category: 'chefes',
    archetype: 'monster',
    desc: 'EXCLUSIVA OWNER: Cinzas espartanas, tatuagem escarlate, ombreira de guerra, Velocino de Ouro e Arsenal Ragnarök (Leviatã, Lâminas do Caos, Lança Draupnir e Lâmina do Olimpo) evoluíveis na Mochila.',
    primaryCss: '#e5e7eb',
    secondaryCss: '#292524',
    accentCss: '#b91c1c',
    eyeCss: '#fde047',
    shirtCss: '#ca8a04',
    facialHair: 'full_beard',
    bodyVariant: 'kratos',
    ownerOnly: true,
  },
];

interface ExpansionSpec {
  idPrefix: string;
  namePrefix: string;
  category: SkinCategory;
  archetype: SkinArchetype;
  bodyVariant: SkinBodyVariant;
  desc: string;
  hatStyle?: SkinHatStyle;
  eyewear?: SkinEyewear;
  backAccessory?: SkinBackAccessory;
  headgearExtra?: SkinHeadgearExtra;
  pattern?: SkinPattern;
  facialHair?: SkinFacialHair;
  hasCane?: boolean;
  humanSkin?: string;
}

interface ExpansionPalette {
  idSuffix: string;
  label: string;
  primaryCss: string;
  secondaryCss: string;
  accentCss: string;
  eyeCss: string;
  shirtCss?: string;
}

// 25 arquétipos distintos × 16 paletas = 400 skins restauradas (600 skins regulares no total!)
const EXPANSION_SPECS: ExpansionSpec[] = [
  { idPrefix: 'exp_viking', namePrefix: 'Guerreiro Viking', category: 'papa', archetype: 'horned', bodyVariant: 'royal_armor', desc: 'Armadura nórdica pesada, elmo com chifres e barba fechada.', hatStyle: 'viking_helm', facialHair: 'full_beard', backAccessory: 'cape', humanSkin: '#e2b68c' },
  { idPrefix: 'exp_samurai', namePrefix: 'Samurai Shogun', category: 'chefes', archetype: 'horned', bodyVariant: 'royal_armor', desc: 'Armadura feudal laminada e elmo kabuto completo.', hatStyle: 'samurai_helm', facialHair: 'mustache', humanSkin: '#e8be96' },
  { idPrefix: 'exp_cowboy', namePrefix: 'Pistoleiro do Oeste', category: 'terno', archetype: 'fedora', bodyVariant: 'suit', desc: 'Sobretudo de couro, chapéu cowboy, lenço e bigode.', hatStyle: 'cowboy_hat', backAccessory: 'scarf', facialHair: 'mustache', humanSkin: '#d4a373' },
  { idPrefix: 'exp_bruxo', namePrefix: 'Mago Arcano', category: 'cosmico', archetype: 'angel', bodyVariant: 'astral_robe', desc: 'Túnica mística estelar, chapéu pontudo e capa longa.', hatStyle: 'wizard_hat', backAccessory: 'cape', facialHair: 'full_beard', humanSkin: '#cbd5e1' },
  { idPrefix: 'exp_pirata', namePrefix: 'Corsário dos Mares', category: 'terno', archetype: 'fedora', bodyVariant: 'tuxedo_open', desc: 'Casaco de capitão aberto com lenço e barba.', hatStyle: 'cowboy_hat', backAccessory: 'scarf', facialHair: 'goatee', humanSkin: '#c6956c' },
  { idPrefix: 'exp_cyber_ninja', namePrefix: 'Shinobi Cyber', category: 'militar', archetype: 'cyber', bodyVariant: 'cyber_armor', desc: 'Exoesqueleto furtivo de carbono, visor digital e cachecol.', eyewear: 'neon_visor', backAccessory: 'scarf', pattern: 'neon_trim' },
  { idPrefix: 'exp_paladino', namePrefix: 'Paladino Real', category: 'chefes', archetype: 'king', bodyVariant: 'royal_armor', desc: 'Couraça templária real com coroa e capa sagrada.', headgearExtra: 'crown', backAccessory: 'cape', facialHair: 'goatee', humanSkin: '#e8be96' },
  { idPrefix: 'exp_anjo', namePrefix: 'Querubim Alado', category: 'cosmico', archetype: 'angel', bodyVariant: 'astral_robe', desc: 'Manto celeste brilhante com grandes asas e auréola.', headgearExtra: 'halo', backAccessory: 'wings', humanSkin: '#f1f5f9' },
  { idPrefix: 'exp_demonio', namePrefix: 'Senhor Demoníaco', category: 'papa', archetype: 'horned', bodyVariant: 'demon_armor', desc: 'Armadura abissal de placas pontiagudas, chifres e asas.', headgearExtra: 'horns', backAccessory: 'wings' },
  { idPrefix: 'exp_mecha', namePrefix: 'Unidade Mecha', category: 'militar', archetype: 'cyber', bodyVariant: 'cyber_armor', desc: 'Chassi mecânico articulado com jetpack e antena orbital.', backAccessory: 'jetpack', headgearExtra: 'antenna', pattern: 'neon_trim' },
  { idPrefix: 'exp_bicheiro', namePrefix: 'Patrão de Gala', category: 'terno', archetype: 'suit', bodyVariant: 'tuxedo_open', desc: 'Paletó tropical aberto com corrente dourada, panamá e óculos.', hatStyle: 'panama', eyewear: 'gold_shades', facialHair: 'mustache', humanSkin: '#d4a373' },
  { idPrefix: 'exp_exu', namePrefix: 'Guardião da Encruza', category: 'terno', archetype: 'fedora', bodyVariant: 'suit', desc: 'Terno cerimonial com cartola, capa e bengala dourada.', hatStyle: 'top_hat', backAccessory: 'cape', facialHair: 'goatee', hasCane: true, humanSkin: '#5c3a21' },
  { idPrefix: 'exp_comando', namePrefix: 'Comando Tático', category: 'militar', archetype: 'general', bodyVariant: 'general_pods', desc: 'Uniforme militar blindado com lançadores nos ombros e boina.', hatStyle: 'beret', pattern: 'camo', humanSkin: '#c6956c' },
  { idPrefix: 'exp_kaiju', namePrefix: 'Lagarto Kaiju', category: 'papa', archetype: 'horned', bodyVariant: 'kaiju', desc: 'Placas escamosas gigantes, cauda e espinhos dorsais.', backAccessory: 'spikes_back' },
  { idPrefix: 'exp_tita', namePrefix: 'Colosso Titânico', category: 'cosmico', archetype: 'horned', bodyVariant: 'titan_core', desc: 'Armadura monolítica de rocha viva com núcleo reator no peito.', backAccessory: 'spikes_back' },
  { idPrefix: 'exp_olimpiano', namePrefix: 'Semideus Olímpico', category: 'chefes', archetype: 'zeus', bodyVariant: 'olympian_robe', desc: 'Manto sagrado do Olimpo com louros dourados e barba.', headgearExtra: 'laurel', facialHair: 'full_beard', humanSkin: '#e8be96' },
  { idPrefix: 'exp_corvo', namePrefix: 'Corvo de Elite', category: 'chefes', archetype: 'crow', bodyVariant: 'crow_lakers', desc: 'Plumagem real de corvo com asas abertas e uniforme.', backAccessory: 'wings' },
  { idPrefix: 'exp_lobo', namePrefix: 'Fera Licantropa', category: 'papa', archetype: 'horned', bodyVariant: 'beast_alpha', desc: 'Focinho selvagem, juba espessa e garras afiadas.', facialHair: 'full_beard' },
  { idPrefix: 'exp_imperador', namePrefix: 'Imperador Estelar', category: 'cosmico', archetype: 'king', bodyVariant: 'cosmic_emperor', desc: 'Monarca galáctico com anel orbital cósmico e coroa.', headgearExtra: 'crown' },
  { idPrefix: 'exp_lorde_sombrio', namePrefix: 'Lorde Vampiro', category: 'terno', archetype: 'cape_skull', bodyVariant: 'suit', desc: 'Smoking gótico aristocrático com capa longa e monóculo.', eyewear: 'monocle', backAccessory: 'cape', humanSkin: '#e2e8f0' },
  { idPrefix: 'exp_detetive', namePrefix: 'Inspetor Urbano', category: 'terno', archetype: 'fedora', bodyVariant: 'suit', desc: 'Sobretudo investigador com chapéu fedora e óculos escuros.', hatStyle: 'fedora', eyewear: 'shades', pattern: 'striped', humanSkin: '#e2b68c' },
  { idPrefix: 'exp_piloto', namePrefix: 'Piloto Supersônico', category: 'militar', archetype: 'cyber', bodyVariant: 'cyber_armor', desc: 'Traje aeroespacial pressurizado com jetpack e visor.', backAccessory: 'jetpack', eyewear: 'neon_visor' },
  { idPrefix: 'exp_skater', namePrefix: 'Mercenário Urbano', category: 'terno', archetype: 'suit', bodyVariant: 'tuxedo_open', desc: 'Jaqueta estilizada listrada com boné e óculos escuros.', hatStyle: 'cap', eyewear: 'shades', pattern: 'striped', humanSkin: '#d4a373' },
  { idPrefix: 'exp_farao', namePrefix: 'Guardião Faraônico', category: 'chefes', archetype: 'king', bodyVariant: 'royal_armor', desc: 'Armadura solar antiga com listras reais e coroa.', headgearExtra: 'crown', pattern: 'striped', humanSkin: '#b45309' },
  { idPrefix: 'exp_papa_raiz', namePrefix: 'Papa-Pau Mutante', category: 'papa', archetype: 'monster', bodyVariant: 'papa', desc: 'Variante selvagem clássica com espinhos e aura vibrante.', backAccessory: 'spikes_back' },
];

const EXPANSION_PALETTES: ExpansionPalette[] = [
  { idSuffix: 'rubro', label: 'Carmesim', primaryCss: '#b91c1c', secondaryCss: '#18181b', accentCss: '#f87171', eyeCss: '#fef08a', shirtCss: '#450a0a' },
  { idSuffix: 'safira', label: 'Safira', primaryCss: '#1d4ed8', secondaryCss: '#0f172a', accentCss: '#38bdf8', eyeCss: '#bae6fd', shirtCss: '#172554' },
  { idSuffix: 'esmeralda', label: 'Esmeralda', primaryCss: '#047857', secondaryCss: '#064e3b', accentCss: '#34d399', eyeCss: '#a7f3d0', shirtCss: '#022c22' },
  { idSuffix: 'imperial', label: 'Ouro Imperial', primaryCss: '#ca8a04', secondaryCss: '#1c1917', accentCss: '#fde047', eyeCss: '#fef9c3', shirtCss: '#451a03' },
  { idSuffix: 'ametista', label: 'Ametista', primaryCss: '#6d28d9', secondaryCss: '#1e1b4b', accentCss: '#e879f9', eyeCss: '#f5d0fe', shirtCss: '#2e1065' },
  { idSuffix: 'ciano', label: 'Ciano Neon', primaryCss: '#0891b2', secondaryCss: '#09090b', accentCss: '#22d3ee', eyeCss: '#ecfeff', shirtCss: '#083344' },
  { idSuffix: 'obsidiana', label: 'Obsidiana', primaryCss: '#27272a', secondaryCss: '#09090b', accentCss: '#f97316', eyeCss: '#fb923c', shirtCss: '#18181b' },
  { idSuffix: 'glacial', label: 'Glacial', primaryCss: '#e2e8f0', secondaryCss: '#334155', accentCss: '#67e8f9', eyeCss: '#ffffff', shirtCss: '#0e7490' },
  { idSuffix: 'solar', label: 'Solar', primaryCss: '#ea580c', secondaryCss: '#431407', accentCss: '#fbbf24', eyeCss: '#fef08a', shirtCss: '#7c2d12' },
  { idSuffix: 'toxico', label: 'Tóxico', primaryCss: '#4d7c0f', secondaryCss: '#1a2e05', accentCss: '#a3e635', eyeCss: '#d9f99d', shirtCss: '#3b0764' },
  { idSuffix: 'magenta', label: 'Synth Magenta', primaryCss: '#be185d', secondaryCss: '#1e1b4b', accentCss: '#f472b6', eyeCss: '#fbcfe8', shirtCss: '#4a044e' },
  { idSuffix: 'platina', label: 'Platina Real', primaryCss: '#cbd5e1', secondaryCss: '#1e293b', accentCss: '#facc15', eyeCss: '#38bdf8', shirtCss: '#0f172a' },
  { idSuffix: 'abissal', label: 'Abissal', primaryCss: '#0f766e', secondaryCss: '#042f2e', accentCss: '#2dd4bf', eyeCss: '#99f6e4', shirtCss: '#134e4a' },
  { idSuffix: 'eclipse', label: 'Eclipse', primaryCss: '#18181b', secondaryCss: '#450a0a', accentCss: '#ef4444', eyeCss: '#fca5a5', shirtCss: '#09090b' },
  { idSuffix: 'cobre', label: 'Bronze Antigo', primaryCss: '#92400e', secondaryCss: '#292524', accentCss: '#fbbf24', eyeCss: '#fde68a', shirtCss: '#451a03' },
  { idSuffix: 'celeste', label: 'Celeste', primaryCss: '#f8fafc', secondaryCss: '#0284c7', accentCss: '#fde047', eyeCss: '#38bdf8', shirtCss: '#e0f2fe' },
];

const EXPANDED_SKIN_CATALOG: SkinDef[] = EXPANSION_SPECS.flatMap((spec) =>
  EXPANSION_PALETTES.map((pal) => ({
    id: `${spec.idPrefix}_${pal.idSuffix}`,
    name: `${spec.namePrefix} ${pal.label}`,
    category: spec.category,
    archetype: spec.archetype,
    desc: `${spec.desc} Edição ${pal.label}.`,
    primaryCss: spec.humanSkin ?? pal.primaryCss,
    secondaryCss: spec.humanSkin ? pal.primaryCss : pal.secondaryCss,
    accentCss: pal.accentCss,
    eyeCss: pal.eyeCss,
    shirtCss: pal.shirtCss,
    hatStyle: spec.hatStyle,
    eyewear: spec.eyewear,
    backAccessory: spec.backAccessory,
    headgearExtra: spec.headgearExtra,
    pattern: spec.pattern,
    facialHair: spec.facialHair,
    bodyVariant: spec.bodyVariant,
    hasCane: spec.hasCane,
  })),
);

export const SKIN_CATALOG: SkinDef[] = [
  ...OWNER_EXCLUSIVE_SKINS,
  ...BASE_SKIN_CATALOG,
  ...EXPANDED_SKIN_CATALOG,
];

export const SKIN_BY_ID: Record<string, SkinDef> = Object.fromEntries(
  SKIN_CATALOG.map((skin) => [skin.id, skin]),
);

export function isSkinOwnerOnly(skinId: string | null | undefined): boolean {
  if (!skinId) return false;
  return Boolean(SKIN_BY_ID[skinId]?.ownerOnly);
}
