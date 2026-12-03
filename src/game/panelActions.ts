export type PanelRole = 'admin' | 'owner';
export type PanelScope = 'solo' | 'mp';

export type RoomTier = 'normal' | 'especial' | 'vip' | 'evento';

export type AnnouncementAudience = 'all' | 'special' | 'public' | 'private';

export interface PanelOptionDef {
  id: string;
  label: string;
  category: string;
  desc: string;
  requiresTarget?: boolean;
  toggleKey?: string;
}

export const ADMIN_SOLO_OPTIONS: PanelOptionDef[] = [
  // 1. Movimento & Físico Moderado (10)
  { id: 'adm_s_heal_25', label: 'Curar +25% HP', category: 'Movimento', desc: 'Recupera 25% da vida máxima.' },
  { id: 'adm_s_heal_50', label: 'Curar +50% HP', category: 'Movimento', desc: 'Recupera metade da vida máxima.' },
  { id: 'adm_s_speed_125', label: 'Velocidade 1.25x', category: 'Movimento', desc: 'Aumenta mobilidade em 25%.', toggleKey: 'admSpeed125' },
  { id: 'adm_s_speed_150', label: 'Velocidade 1.5x', category: 'Movimento', desc: 'Aumenta mobilidade em 50%.', toggleKey: 'admSpeed150' },
  { id: 'adm_s_low_grav', label: 'Gravidade Suave', category: 'Movimento', desc: 'Flutuação leve ao se mover.', toggleKey: 'lowGravity' },
  { id: 'adm_s_dash_fast', label: 'Bote Ágil (-35% CD)', category: 'Movimento', desc: 'Reduz espera do bote sem exagero.', toggleKey: 'admDashFast' },
  { id: 'adm_s_size_plus_5', label: 'Crescer +5m', category: 'Movimento', desc: 'Adiciona +5m até o limite justo de 80m.' },
  { id: 'adm_s_size_plus_15', label: 'Crescer +15m', category: 'Movimento', desc: 'Adiciona +15m até o limite justo de 80m.' },
  { id: 'adm_s_size_reset', label: 'Resetar para 1.0m', category: 'Movimento', desc: 'Volta o tamanho ao inicial.' },
  { id: 'adm_s_tp_center', label: 'Ir ao Centro (0,0)', category: 'Movimento', desc: 'Teleporta para o centro do mapa.' },

  // 2. Combate & Armas Justas (12)
  { id: 'adm_s_dmg_125', label: 'Dano +25%', category: 'Combate', desc: 'Bônus moderado de dano.', toggleKey: 'admDmg125' },
  { id: 'adm_s_dmg_150', label: 'Dano +50%', category: 'Combate', desc: 'Bônus tático de dano.', toggleKey: 'admDmg150' },
  { id: 'adm_s_auto_aim', label: 'Assistência de Mira', category: 'Combate', desc: 'Ajuda leve na mira automática.', toggleKey: 'autoAim' },
  { id: 'adm_s_vampire_light', label: 'Roubo de Vida 10%', category: 'Combate', desc: 'Recupera pequena fração ao acertar.', toggleKey: 'vampireMode' },
  { id: 'adm_s_bite_15', label: 'Mordida +50%', category: 'Combate', desc: 'Aumenta alcance da mordida em 50%.', toggleKey: 'admBite15' },
  { id: 'adm_s_cd_reduce', label: 'Recarga Skills -25%', category: 'Combate', desc: 'Skills recarregam 25% mais rápido.', toggleKey: 'admCdReduce' },
  { id: 'adm_s_fury_boost', label: 'Impulso Fúria +2x', category: 'Combate', desc: 'Ativa bônus temporário de fúria.' },
  { id: 'adm_s_shield_3s', label: 'Escudo Tático (4s)', category: 'Combate', desc: 'Proteção curta por 4 segundos.' },
  { id: 'adm_s_equip_pistol', label: 'Equipar Pistola Mk II', category: 'Combate', desc: 'Seleciona pistola padrão (se armado).' },
  { id: 'adm_s_equip_smg', label: 'Equipar SMG Tática', category: 'Combate', desc: 'Seleciona SMG tática (se armado).' },
  { id: 'adm_s_equip_shotgun', label: 'Equipar Escopeta', category: 'Combate', desc: 'Seleciona Escopeta de combate (se armado).' },
  { id: 'adm_s_equip_rifle', label: 'Equipar Rifle Militar', category: 'Combate', desc: 'Seleciona Rifle militar (se armado).' },

  // 3. Treino, Presas & Caixas (14)
  { id: 'adm_s_prey_5', label: 'Spawn +5 Presas', category: 'Treino', desc: 'Gera 5 presas variadas por perto.' },
  { id: 'adm_s_prey_12', label: 'Spawn +12 Presas', category: 'Treino', desc: 'Gera 12 presas variadas por perto.' },
  { id: 'adm_s_prey_20', label: 'Spawn +20 Presas', category: 'Treino', desc: 'Gera 20 presas para treino.' },
  { id: 'adm_s_deer_pack', label: 'Manada de Cervos (+8)', category: 'Treino', desc: 'Invoca 8 cervos velozes.' },
  { id: 'adm_s_wolf_pack', label: 'Alcateia de Lobos (+6)', category: 'Treino', desc: 'Invoca 6 lobos na floresta.' },
  { id: 'adm_s_boar_pack', label: 'Vara de Javalis (+6)', category: 'Treino', desc: 'Invoca 6 javalis na área.' },
  { id: 'adm_s_drop_medkit', label: 'Dropar Kit Médico', category: 'Treino', desc: 'Solta um Kit Médico à frente.' },
  { id: 'adm_s_drop_burger', label: 'Dropar Hambúrguer', category: 'Treino', desc: 'Solta um Hambúrguer de Siri.' },
  { id: 'adm_s_drop_ammo', label: 'Dropar Caixa Munição', category: 'Treino', desc: 'Solta munição e fúria.' },
  { id: 'adm_s_drop_fang', label: 'Dropar Relíquia Presa', category: 'Treino', desc: 'Solta a relíquia Presa Sombria.' },
  { id: 'adm_s_drop_crown', label: 'Dropar Relíquia Coroa', category: 'Treino', desc: 'Solta a relíquia Coroa do Abismo.' },
  { id: 'adm_s_magnet_light', label: 'Ímã de Coleta 2x', category: 'Treino', desc: 'Dobra o raio de atração de caixas.', toggleKey: 'admMagnetLight' },
  { id: 'adm_s_xp_burst', label: 'Bônus Evolução +3m', category: 'Treino', desc: 'Pequeno avanço de +3m (máx 80m).' },
  { id: 'adm_s_clear_bullets', label: 'Limpar Projéteis', category: 'Treino', desc: 'Remove tiros voando na arena.' },

  // 4. Clima, Iluminação & Câmera 3D (12)
  { id: 'adm_s_sky_night', label: 'Clima: Noite Clássica', category: 'Clima 3D', desc: 'Iluminação noturna padrão.' },
  { id: 'adm_s_sky_blood', label: 'Clima: Lua Sangrenta', category: 'Clima 3D', desc: 'Névoa rubra dramática.' },
  { id: 'adm_s_sky_emerald', label: 'Clima: Mata Mística', category: 'Clima 3D', desc: 'Neblina verde esmeralda.' },
  { id: 'adm_s_sky_sunset', label: 'Clima: Crepúsculo', category: 'Clima 3D', desc: 'Céu dourado de fim de tarde.' },
  { id: 'adm_s_sky_arctic', label: 'Clima: Nevasca Ártica', category: 'Clima 3D', desc: 'Atmosfera gélida azul-claro.' },
  { id: 'adm_s_sky_neon', label: 'Clima: Cyber Neon', category: 'Clima 3D', desc: 'Luzes violeta futuristas.' },
  { id: 'adm_s_fog_dense', label: 'Neblina Densa', category: 'Clima 3D', desc: 'Aumenta densidade da neblina.', toggleKey: 'admFogDense' },
  { id: 'adm_s_fog_clear', label: 'Visão Cristalina', category: 'Clima 3D', desc: 'Reduz neblina para maior alcance.', toggleKey: 'admFogClear' },
  { id: 'adm_s_cam_chase', label: 'Câmera: GTA Média', category: 'Clima 3D', desc: 'Câmera estilo GTA equilibrada com rotação 360°.' },
  { id: 'adm_s_cam_fps', label: 'Câmera: 1ª Pessoa', category: 'Clima 3D', desc: 'Visão em primeira pessoa com mira central para armas.' },
  { id: 'adm_s_cam_tactical', label: 'Câmera: Fixa Aérea', category: 'Clima 3D', desc: 'Visão fixa de cima para baixo estilo GTA clássico.' },
  { id: 'adm_s_clear_particles', label: 'Limpar Partículas', category: 'Clima 3D', desc: 'Limpa efeitos visuais da tela.' },
  { id: 'adm_s_shake_small', label: 'Tremor Leve Câmera', category: 'Clima 3D', desc: 'Efeito sísmico leve de câmera.' },

  // 5. Desafios & Inimigos (12)
  { id: 'adm_s_hunter_2', label: 'Spawn +2 Caçadores', category: 'Desafios', desc: 'Adiciona 2 caçadores para treino.' },
  { id: 'adm_s_hunter_5', label: 'Spawn +5 Caçadores', category: 'Desafios', desc: 'Adiciona 5 caçadores na área.' },
  { id: 'adm_s_soldiers_4', label: 'Patrulha +4 Soldados', category: 'Desafios', desc: 'Invoca patrulha militar armada.' },
  { id: 'adm_s_helicopters_2', label: 'Patrulha +2 Helis', category: 'Desafios', desc: 'Invoca 2 helicópteros de ronda.' },
  { id: 'adm_s_tanks_2', label: 'Blindados +2 Tanques', category: 'Desafios', desc: 'Invoca 2 tanques médios.' },
  { id: 'adm_s_freeze_3s', label: 'Congelar Inimigos (3s)', category: 'Desafios', desc: 'Pausa curta nos inimigos.' },
  { id: 'adm_s_slow_enemies', label: 'Desacelerar Inimigos', category: 'Desafios', desc: 'Reduz movimento inimigo por 5s.' },
  { id: 'adm_s_push_enemies', label: 'Onda de Repulsão', category: 'Desafios', desc: 'Afasta inimigos próximos sem matar.' },
  { id: 'adm_s_stun_hunters', label: 'Pulso PEM Tático (2s)', category: 'Desafios', desc: 'Atordoa caçadores próximos por 2s.' },
  { id: 'adm_s_tp_north', label: 'Ir ao Setor Norte', category: 'Desafios', desc: 'Move para parte norte da arena.' },
  { id: 'adm_s_tp_south', label: 'Ir ao Setor Sul', category: 'Desafios', desc: 'Move para parte sul da arena.' },
  { id: 'adm_s_tp_east', label: 'Ir ao Setor Leste', category: 'Desafios', desc: 'Move para parte leste da arena.' },

  // 6. Disparo de Skills & Reset (10)
  { id: 'adm_s_cast_s1', label: 'Usar Skill 1 (Q)', category: 'Skills', desc: 'Aciona Skill 1 (se desbloqueada).' },
  { id: 'adm_s_cast_s2', label: 'Usar Skill 2 (E)', category: 'Skills', desc: 'Aciona Skill 2 (se desbloqueada).' },
  { id: 'adm_s_cast_s3', label: 'Usar Skill 3 (R)', category: 'Skills', desc: 'Aciona Skill 3 (se desbloqueada).' },
  { id: 'adm_s_cast_s4', label: 'Usar Skill 4 (F)', category: 'Skills', desc: 'Aciona Skill 4 (se desbloqueada).' },
  { id: 'adm_s_cast_s5', label: 'Usar Skill 5 (X)', category: 'Skills', desc: 'Aciona Skill 5 (se desbloqueada).' },
  { id: 'adm_s_cast_s6', label: 'Usar Skill 6 (Z)', category: 'Skills', desc: 'Aciona Skill 6 (se desbloqueada).' },
  { id: 'adm_s_tp_west', label: 'Ir ao Setor Oeste', category: 'Skills', desc: 'Move para parte oeste da arena.' },
  { id: 'adm_s_reset_s1_s3', label: 'Recarregar Skills 1–3', category: 'Skills', desc: 'Zera espera apenas das skills 1 a 3.' },
  { id: 'adm_s_reset_s4_s6', label: 'Recarregar Skills 4–6', category: 'Skills', desc: 'Zera espera apenas das skills 4 a 6.' },
  { id: 'adm_s_reset_flags', label: 'Desativar Modos Admin', category: 'Skills', desc: 'Desliga todos os modificadores ativos.' },
];

export const ADMIN_MP_OPTIONS: PanelOptionDef[] = [
  // 1. Moderação & Regras da Sala (12) — Sem anúncios e sem expulsão!
  { id: 'adm_m_vis_public', label: 'Tornar Sala Pública', category: 'Moderação', desc: 'Lista a sala na busca pública.' },
  { id: 'adm_m_vis_private', label: 'Tornar Sala Privada', category: 'Moderação', desc: 'Oculta a sala; entrada só por código.' },
  { id: 'adm_m_pvp_toggle', label: 'Alternar PvP / Trégua', category: 'Moderação', desc: 'Liga ou pausa combate PvP.', toggleKey: 'pvpDisabled' },
  { id: 'adm_m_mute_all', label: 'Silenciar Chat Geral', category: 'Moderação', desc: 'Alterna chat da sala.', toggleKey: 'chatMutedAll' },
  { id: 'adm_m_clear_chat', label: 'Limpar Chat da Sala', category: 'Moderação', desc: 'Apaga o histórico recente do chat.' },
  { id: 'adm_m_slow_chat', label: 'Chat Modo Lento (3s)', category: 'Moderação', desc: 'Limita mensagens rápidas na sala.', toggleKey: 'slowChat' },
  { id: 'adm_m_heal_self', label: 'Curar a Si (+50 HP)', category: 'Moderação', desc: 'Recupera parte da própria vida.' },
  { id: 'adm_m_tp_center_self', label: 'Ir ao Centro (0,0)', category: 'Moderação', desc: 'Move você ao centro da arena.' },
  { id: 'adm_m_tp_north_self', label: 'Ir ao Setor Norte', category: 'Moderação', desc: 'Move você para o norte.' },
  { id: 'adm_m_tp_south_self', label: 'Ir ao Setor Sul', category: 'Moderação', desc: 'Move você para o sul.' },
  { id: 'adm_m_tp_east_self', label: 'Ir ao Setor Leste', category: 'Moderação', desc: 'Move você para o leste.' },
  { id: 'adm_m_tp_west_self', label: 'Ir ao Setor Oeste', category: 'Moderação', desc: 'Move você para o oeste.' },

  // 2. Eventos Justos & Suprimentos (14)
  { id: 'adm_m_loot_3', label: 'Dropar +3 Caixas', category: 'Suprimentos', desc: 'Spawna 3 caixas aleatórias na arena.' },
  { id: 'adm_m_loot_6', label: 'Dropar +6 Caixas', category: 'Suprimentos', desc: 'Spawna 6 caixas aleatórias na arena.' },
  { id: 'adm_m_loot_medkits', label: 'Suprir Kits Médicos (+5)', category: 'Suprimentos', desc: 'Spawna 5 Kits Médicos na arena.' },
  { id: 'adm_m_loot_burgers', label: 'Suprir Hambúrgueres (+5)', category: 'Suprimentos', desc: 'Spawna 5 Hambúrgueres de Siri.' },
  { id: 'adm_m_loot_ammo', label: 'Suprir Munição (+5)', category: 'Suprimentos', desc: 'Spawna 5 Caixas de Munição.' },
  { id: 'adm_m_loot_relics', label: 'Dropar +2 Relíquias', category: 'Suprimentos', desc: 'Spawna 2 relíquias no mapa.' },
  { id: 'adm_m_clear_loots', label: 'Limpar Caixas do Mapa', category: 'Suprimentos', desc: 'Remove caixas acumuladas no chão.' },
  { id: 'adm_m_heal_all_50', label: 'Curar Todos (+50 HP)', category: 'Suprimentos', desc: 'Recupera +50 HP em todos vivos.' },
  { id: 'adm_m_revive_all', label: 'Reviver Jogadores Caídos', category: 'Suprimentos', desc: 'Encurta respawn de quem caiu.' },
  { id: 'adm_m_bless_5m', label: 'Bônus Justo (+5m Todos)', category: 'Suprimentos', desc: 'Dá +5m para todos (até 120m).' },
  { id: 'adm_m_bless_10m', label: 'Bônus Arena (+10m Todos)', category: 'Suprimentos', desc: 'Dá +10m para todos (até 150m).' },
  { id: 'adm_m_shield_self', label: 'Escudo Pessoal', category: 'Suprimentos', desc: 'Ativa proteção pessoal padrão.' },
  { id: 'adm_m_scramble_loots', label: 'Reposicionar Loots', category: 'Suprimentos', desc: 'Espalha novamente as caixas do mapa.' },
  { id: 'adm_m_respawn_fast', label: 'Respawn Ágil (1.8s)', category: 'Suprimentos', desc: 'Acelera renascimento na sala.', toggleKey: 'fastRespawn' },

  // 3. Física & Regras Balanceadas (12)
  { id: 'adm_m_speed_arena', label: 'Arena Ágil (Turbo)', category: 'Física', desc: 'Aumenta ritmo de movimento da sala.', toggleKey: 'speedArena' },
  { id: 'adm_m_low_grav', label: 'Gravidade Lunar', category: 'Física', desc: 'Ativa baixa gravidade na sala.', toggleKey: 'lowGravity' },
  { id: 'adm_m_vampire_pvp', label: 'Modo Vampiro PvP', category: 'Física', desc: 'Acertos regeneram vida na sala.', toggleKey: 'vampirePvp' },
  { id: 'adm_m_dmg_075', label: 'Dano PvP 0.75x', category: 'Física', desc: 'Combates mais longos e táticos.' },
  { id: 'adm_m_dmg_100', label: 'Dano PvP 1.0x Padrão', category: 'Física', desc: 'Restaura dano padrão.' },
  { id: 'adm_m_dmg_125', label: 'Dano PvP 1.25x', category: 'Física', desc: 'Aumenta dano PvP em 25%.' },
  { id: 'adm_m_dmg_150', label: 'Dano PvP 1.5x', category: 'Física', desc: 'Aumenta dano PvP em 50% (máx Admin).' },
  { id: 'adm_m_freeze_2s', label: 'Pausa Tática (2s)', category: 'Física', desc: 'Pausa rápida de 2s para organizar.' },
  { id: 'adm_m_gather_circle', label: 'Reunir em Círculo', category: 'Física', desc: 'Alinha todos no centro da arena.' },
  { id: 'adm_m_spread_ring', label: 'Espalhar na Arena', category: 'Física', desc: 'Distribui jogadores em anel largo.' },
  { id: 'adm_m_scramble_pos', label: 'Trocar Posições', category: 'Física', desc: 'Embaralha posições na arena.' },
  { id: 'adm_m_reset_rules', label: 'Restaurar Regras Padrão', category: 'Física', desc: 'Volta PvP, dano e física ao normal.' },

  // 4. Sorteio & Kits de Armas Justas (12)
  { id: 'adm_m_rnd_all', label: 'Armas Aleatórias (Todos)', category: 'Armas', desc: 'Sorteia armas entre as 59 comuns.' },
  { id: 'adm_m_all_pistols', label: 'Evento: Só Pistolas', category: 'Armas', desc: 'Todos recebem pistolas aleatórias.' },
  { id: 'adm_m_all_smgs', label: 'Evento: Só SMGs', category: 'Armas', desc: 'Todos recebem SMGs aleatórias.' },
  { id: 'adm_m_all_shotguns', label: 'Evento: Só Escopetas', category: 'Armas', desc: 'Todos recebem escopetas.' },
  { id: 'adm_m_all_rifles', label: 'Evento: Só Rifles', category: 'Armas', desc: 'Todos recebem rifles de assalto.' },
  { id: 'adm_m_all_lmgs', label: 'Evento: Metralhadoras', category: 'Armas', desc: 'Todos recebem metralhadoras leves.' },
  { id: 'adm_m_all_snipers', label: 'Evento: Só Snipers', category: 'Armas', desc: 'Duelo de rifles de precisão.' },
  { id: 'adm_m_self_pistol', label: 'Minha Arma: Pistola .50', category: 'Armas', desc: 'Equipa Pistola .50 em você.' },
  { id: 'adm_m_self_smg', label: 'Minha Arma: SMG Mk II', category: 'Armas', desc: 'Equipa SMG Mk II em você.' },
  { id: 'adm_m_self_shotgun', label: 'Minha Arma: Escopeta', category: 'Armas', desc: 'Equipa Escopeta de combate.' },
  { id: 'adm_m_self_rifle', label: 'Minha Arma: Carabina Mk II', category: 'Armas', desc: 'Equipa Carabina Mk II em você.' },
  { id: 'adm_m_self_sniper', label: 'Minha Arma: Rifle Precisão', category: 'Armas', desc: 'Equipa Rifle de precisão.' },

  // 5. Atmosfera & Visual Local (12)
  { id: 'adm_m_sky_night', label: 'Visual: Noite Clássica', category: 'Visual 3D', desc: 'Restaura iluminação padrão.' },
  { id: 'adm_m_sky_sunset', label: 'Visual: Crepúsculo', category: 'Visual 3D', desc: 'Luz dourada na sua tela.' },
  { id: 'adm_m_sky_arctic', label: 'Visual: Ártico', category: 'Visual 3D', desc: 'Tons frios de gelo na sua tela.' },
  { id: 'adm_m_sky_neon', label: 'Visual: Cyber Neon', category: 'Visual 3D', desc: 'Iluminação neon na sua tela.' },
  { id: 'adm_m_sky_emerald', label: 'Visual: Mata Mística', category: 'Visual 3D', desc: 'Névoa verde esmeralda.' },
  { id: 'adm_m_sky_blood', label: 'Visual: Lua Sangrenta', category: 'Visual 3D', desc: 'Iluminação vermelha intensa.' },
  { id: 'adm_m_cam_chase', label: 'Minha Câmera: GTA Média', category: 'Visual 3D', desc: 'Câmera estilo GTA equilibrada com rotação 360°.' },
  { id: 'adm_m_cam_fps', label: 'Minha Câmera: 1ª Pessoa', category: 'Visual 3D', desc: 'Visão em primeira pessoa com mira central para armas.' },
  { id: 'adm_m_cam_tactical', label: 'Minha Câmera: Fixa Aérea', category: 'Visual 3D', desc: 'Visão fixa de cima para baixo estilo GTA clássico.' },
  { id: 'adm_m_fog_dense', label: 'Neblina Densa Local', category: 'Visual 3D', desc: 'Aumenta neblina local.', toggleKey: 'admFogDense' },
  { id: 'adm_m_fog_clear', label: 'Visão Clara Local', category: 'Visual 3D', desc: 'Reduz neblina local.', toggleKey: 'admFogClear' },
  { id: 'adm_m_fx_confetti', label: 'Efeito Visual Fogos', category: 'Visual 3D', desc: 'Solta partículas festivas ao redor.' },
  { id: 'adm_m_fx_pulse', label: 'Pulso de Energia Local', category: 'Visual 3D', desc: 'Anel visual decorativo.' },

  // 6. Ações Moderadas no Jogador Alvo (8)
  { id: 'adm_m_target_heal', label: 'Curar Alvo (100%)', category: 'Alvo', desc: 'Restaura HP do jogador selecionado.', requiresTarget: true },
  { id: 'adm_m_target_revive', label: 'Reviver Alvo', category: 'Alvo', desc: 'Faz o alvo renascer na hora.', requiresTarget: true },
  { id: 'adm_m_target_mute', label: 'Mutar/Desmutar Alvo', category: 'Alvo', desc: 'Alterna chat do jogador selecionado.', requiresTarget: true },
  { id: 'adm_m_target_bring', label: 'Trazer Alvo até Mim', category: 'Alvo', desc: 'Move jogador comum para perto.', requiresTarget: true },
  { id: 'adm_m_target_goto', label: 'Ir até o Alvo', category: 'Alvo', desc: 'Teleporta você até o jogador.', requiresTarget: true },
  { id: 'adm_m_target_boost5', label: 'Dar +5m ao Alvo', category: 'Alvo', desc: 'Ajuda iniciante com +5m (máx 150m).', requiresTarget: true },
  { id: 'adm_m_target_rnd_gun', label: 'Trocar Arma do Alvo', category: 'Alvo', desc: 'Sorteia arma comum para o alvo.', requiresTarget: true },
  { id: 'adm_m_target_shield', label: 'Dar Escudo ao Alvo', category: 'Alvo', desc: 'Protege o jogador selecionado.', requiresTarget: true },
];

export const OWNER_SOLO_OPTIONS: PanelOptionDef[] = [
  // 1. Poderes Supremos & Imortalidade (14)
  { id: 'own_s_god_mode', label: 'Modo Deus Supremo', category: 'Supremo', desc: 'Imortalidade total contra dano.', toggleKey: 'godMode' },
  { id: 'own_s_one_hit', label: 'Hit-Kill 999K', category: 'Supremo', desc: 'Elimina qualquer inimigo em 1 golpe.', toggleKey: 'oneHitKill' },
  { id: 'own_s_super_dmg', label: 'Super Dano 5x', category: 'Supremo', desc: 'Multiplica todo o dano por 5.', toggleKey: 'superDamage' },
  { id: 'own_s_omega_dmg', label: 'Dano Ômega 25x', category: 'Supremo', desc: 'Poder absoluto 25x nas armas.', toggleKey: 'omegaDamage' },
  { id: 'own_s_inf_fury', label: 'Fúria Infinita 10x', category: 'Supremo', desc: 'Multiplicador máximo travado em 10x.', toggleKey: 'infiniteFury' },
  { id: 'own_s_inf_shield', label: 'Escudo Infinito', category: 'Supremo', desc: 'Campo de força permanente.', toggleKey: 'infiniteShield' },
  { id: 'own_s_skills_all', label: 'Todas 10 Skills Liberadas', category: 'Supremo', desc: 'Desbloqueia as 10 habilidades já na Fase 1.', toggleKey: 'skillsAllUnlocked' },
  { id: 'own_s_zero_cd', label: 'Zerar Cooldowns Agora', category: 'Supremo', desc: 'Zera imediatamente todas as recargas.' },
  { id: 'own_s_no_cd_mode', label: 'Sem Cooldown Contínuo', category: 'Supremo', desc: 'Use qualquer skill sem parar.', toggleKey: 'noCooldownMode' },
  { id: 'own_s_titan_hp', label: '100.000 HP Titã', category: 'Supremo', desc: 'Define vida máxima e atual para 100.000.' },
  { id: 'own_s_omega_hp', label: '1.000.000 HP Divino', category: 'Supremo', desc: 'Define vida máxima para 1 milhão.' },
  { id: 'own_s_heal_full', label: 'Vida Máx + Recarga', category: 'Supremo', desc: 'Restaura 100% de vida e recargas.' },
  { id: 'own_s_invisible', label: 'Invisibilidade 30s', category: 'Supremo', desc: 'Inimigos ignoram você por 30s.' },
  { id: 'own_s_auto_aim', label: 'Auto-Mira Perfeita', category: 'Supremo', desc: 'Mira trava automaticamente nos alvos.', toggleKey: 'autoAim' },

  // 2. Arsenal Exclusivo Owner (10)
  { id: 'own_s_minigun_admin', label: 'MINIGUN OWNER (Exclusiva)', category: 'Arsenal', desc: 'Equipa a Minigun suprema de 5 canos.' },
  { id: 'own_s_weapons_p1', label: '60 Armas na Fase 1', category: 'Arsenal', desc: 'Libera todas as armas desde 1m.', toggleKey: 'weaponsPhase1' },
  { id: 'own_s_equip_railgun', label: 'Equipar Canhão Elétrico', category: 'Arsenal', desc: 'Equipa o Canhão Elétrico instantaneamente.' },
  { id: 'own_s_equip_homing', label: 'Equipar Mísseis Teleguiados', category: 'Arsenal', desc: 'Equipa lança-mísseis teleguiado.' },
  { id: 'own_s_equip_atomizer', label: 'Equipar Up-n-Atomizer', category: 'Arsenal', desc: 'Equipa pistola de pulso explosivo.' },
  { id: 'own_s_equip_widow', label: 'Equipar Arauto da Viúva', category: 'Arsenal', desc: 'Equipa laser giratório pesado.' },
  { id: 'own_s_equip_heavy_sniper', label: 'Equipar Sniper Pesada Mk II', category: 'Arsenal', desc: 'Equipa sniper explosiva perfurante.' },
  { id: 'own_s_equip_fireworks', label: 'Equipar Lança-Fogos', category: 'Arsenal', desc: 'Equipa lançador de fogos de artifício.' },
  { id: 'own_s_equip_emp', label: 'Equipar Lança-PEM', category: 'Arsenal', desc: 'Equipa lançador PEM paralisante.' },
  { id: 'own_s_unlimited_dash', label: 'Tiro/Bote Turbo Infinito', category: 'Arsenal', desc: 'Cadência e bote sem espera.', toggleKey: 'unlimitedDash' },

  // 3. Tamanho Colossal & Física Extrema (10)
  { id: 'own_s_double_size', label: 'Dobrar Tamanho (2x)', category: 'Colosso', desc: 'Multiplica seu tamanho atual por 2.' },
  { id: 'own_s_triple_size', label: 'Triplicar Tamanho (3x)', category: 'Colosso', desc: 'Multiplica seu tamanho atual por 3.' },
  { id: 'own_s_size_100', label: 'Tamanho 100m (Armado)', category: 'Colosso', desc: 'Vai direto para 100m.' },
  { id: 'own_s_size_1000', label: 'Tamanho 1.000m', category: 'Colosso', desc: 'Escala titânica de 1km.' },
  { id: 'own_s_size_25k', label: 'Tamanho 25.000m', category: 'Colosso', desc: 'Escala de 25km.' },
  { id: 'own_s_size_180k', label: 'Tamanho 180.000m', category: 'Colosso', desc: 'Escala dimensional de 180km.' },
  { id: 'own_s_size_500k', label: 'Tamanho 500.000m (Máx)', category: 'Colosso', desc: 'Escala máxima de Deus Supremo.' },
  { id: 'own_s_speed_boost', label: 'Turbo 2x / Relâmpago', category: 'Colosso', desc: 'Dobra velocidade de movimento.', toggleKey: 'speedBoost' },
  { id: 'own_s_giant_bite', label: 'Mordida Gigante 3x', category: 'Colosso', desc: 'Triplica alcance da mordida.', toggleKey: 'giantBite' },
  { id: 'own_s_mega_magnet', label: 'Ímã Global do Mapa', category: 'Colosso', desc: 'Puxa todo loot e presas do mapa.', toggleKey: 'megaMagnet' },

  // 4. Apocalipse, Cataclismos & Loot (12)
  { id: 'own_s_nuke_arena', label: 'Bomba Nuclear Global', category: 'Cataclismos', desc: 'Explosão massiva varrendo toda a arena.' },
  { id: 'own_s_meteor_storm', label: 'Chuva de Meteoros', category: 'Cataclismos', desc: 'Invoca 18 meteoros em área.' },
  { id: 'own_s_earthquake', label: 'Terremoto Devastador', category: 'Cataclismos', desc: 'Onda sísmica que destrói ao redor.' },
  { id: 'own_s_demolish_all', label: 'Demolir Todos Prédios', category: 'Cataclismos', desc: 'Derruba instantaneamente todos os edifícios.' },
  { id: 'own_s_freeze_20s', label: 'Congelar Tudo (20s)', category: 'Cataclismos', desc: 'Congela todos inimigos por 20s.' },
  { id: 'own_s_time_slow', label: 'Câmera Lenta Matrix (20s)', category: 'Cataclismos', desc: 'Inimigos em câmera lenta extrema.' },
  { id: 'own_s_vampire_mode', label: 'Modo Vampiro Supremo', category: 'Cataclismos', desc: 'Drena HP massivo ao atacar.', toggleKey: 'vampireMode' },
  { id: 'own_s_low_grav', label: 'Gravidade Lunar', category: 'Cataclismos', desc: 'Reduz gravidade no mapa.', toggleKey: 'lowGravity' },
  { id: 'own_s_all_items', label: 'Kit Completo + Relíquias', category: 'Cataclismos', desc: 'Enche mochila com todos os itens.' },
  { id: 'own_s_rain_relics', label: 'Chuva de 20 Relíquias', category: 'Cataclismos', desc: 'Espalha 20 itens raros no mapa.' },
  { id: 'own_s_prey_horde', label: 'Horda +40 Presas', category: 'Cataclismos', desc: 'Gera 40 presas instantaneamente.' },
  { id: 'own_s_clear_enemies', label: 'Limpar Inimigos & Chefões', category: 'Cataclismos', desc: 'Remove todos inimigos e bosses.' },

  // 5. Controle de Fases 1–20 (12)
  { id: 'own_s_complete_obj', label: 'Completar Objetivo Atual', category: 'Fases', desc: 'Cumpre meta da fase atual na hora.' },
  { id: 'own_s_next_phase', label: 'Avançar Próxima Fase', category: 'Fases', desc: 'Salta imediatamente para fase seguinte.' },
  { id: 'own_s_jump_p1', label: 'Ir Fase 1 (Floresta)', category: 'Fases', desc: 'Entra direto na Fase 1.' },
  { id: 'own_s_jump_p2', label: 'Ir Fase 2 (Base Militar)', category: 'Fases', desc: 'Entra direto na Fase 2.' },
  { id: 'own_s_jump_p3', label: 'Ir Fase 3 (Godzilla)', category: 'Fases', desc: 'Entra direto na Fase 3.' },
  { id: 'own_s_jump_p4', label: 'Ir Fase 4 (Cayo Perico)', category: 'Fases', desc: 'Entra direto na Fase 4.' },
  { id: 'own_s_jump_p6', label: 'Ir Fase 6 (Orbital)', category: 'Fases', desc: 'Entra direto na Fase 6.' },
  { id: 'own_s_jump_p10', label: 'Ir Fase 10 (Tóquio Neon)', category: 'Fases', desc: 'Entra direto na Fase 10.' },
  { id: 'own_s_jump_p15', label: 'Ir Fase 15 (Asteroides)', category: 'Fases', desc: 'Entra direto na Fase 15.' },
  { id: 'own_s_jump_p19', label: 'Ir Fase 19 (Caos)', category: 'Fases', desc: 'Entra direto na Fase 19.' },
  { id: 'own_s_jump_p20', label: 'Ir Fase 20 (Zeus)', category: 'Fases', desc: 'Entra direto no Trono de Zeus.' },
  { id: 'own_s_max_fury', label: 'Fúria Máxima 10x Agora', category: 'Fases', desc: 'Enche o multiplicador para 10x.' },

  // 6. Invocar & Dominar Chefões (12)
  { id: 'own_s_boss_phase', label: 'Invocar Chefão da Fase', category: 'Chefões', desc: 'Spawna o boss oficial da fase atual.' },
  { id: 'own_s_boss_crow', label: 'Invocar Corvo Lakers #67', category: 'Chefões', desc: 'Spawna o lendário Corvo #67.' },
  { id: 'own_s_boss_exu', label: 'Invocar Exu Bolinha', category: 'Chefões', desc: 'Spawna o Chefão Final Exu Bolinha.' },
  { id: 'own_s_boss_general', label: 'Invocar General Comandante', category: 'Chefões', desc: 'Spawna o General da Base Militar.' },
  { id: 'own_s_boss_el_rubio', label: 'Invocar El Rubio', category: 'Chefões', desc: 'Spawna o barão de Cayo Perico.' },
  { id: 'own_s_boss_kaiju', label: 'Invocar Kaiju Destruidor', category: 'Chefões', desc: 'Spawna o Kaiju gigante.' },
  { id: 'own_s_boss_zeus', label: 'Invocar Zeus do Olimpo', category: 'Chefões', desc: 'Spawna Zeus com raios divinos.' },
  { id: 'own_s_boss_exu_omega', label: 'Invocar Exu Omega', category: 'Chefões', desc: 'Spawna Exu Supremo Omega.' },
  { id: 'own_s_boss_smite', label: 'Ferir Chefão (-75% HP)', category: 'Chefões', desc: 'Tira 75% do HP do chefão atual.' },
  { id: 'own_s_boss_kill', label: 'Executar Chefão Atual', category: 'Chefões', desc: 'Derrota instantaneamente o chefão ativo.' },
  { id: 'own_s_cast_all_skills', label: 'Combo: Todas 10 Skills', category: 'Chefões', desc: 'Dispara todas as 10 habilidades juntas!' },
  { id: 'own_s_god_combo', label: 'Ativar Combo Deus Total', category: 'Chefões', desc: 'Liga Deus + 5x Dano + Fúria + Escudo + 10 Skills.' },
];

export const OWNER_MP_OPTIONS: PanelOptionDef[] = [
  // 1. Salas Especiais, Visibilidade & Controle Total (12)
  { id: 'own_m_tier_especial', label: 'Marcar SALA ESPECIAL', category: 'Salas Especiais', desc: 'Torna a sala receptora de eventos especiais.' },
  { id: 'own_m_tier_vip', label: 'Marcar SALA VIP OWNER', category: 'Salas Especiais', desc: 'Tag VIP dourada na lista pública.' },
  { id: 'own_m_tier_evento', label: 'Marcar SALA EVENTO', category: 'Salas Especiais', desc: 'Destaca como arena oficial de evento.' },
  { id: 'own_m_tier_normal', label: 'Voltar para Sala Normal', category: 'Salas Especiais', desc: 'Remove selo de sala especial.' },
  { id: 'own_m_vis_public', label: 'Tornar Sala Pública', category: 'Salas Especiais', desc: 'Lista sala publicamente para todos.' },
  { id: 'own_m_vis_private', label: 'Tornar Sala Privada', category: 'Salas Especiais', desc: 'Restringe entrada apenas por código.' },
  { id: 'own_m_lock_room', label: 'Trancar Entradas Novos', category: 'Salas Especiais', desc: 'Impede novos jogadores na sala.', toggleKey: 'roomLocked' },
  { id: 'own_m_reset_room', label: 'Reiniciar Arena Completa', category: 'Salas Especiais', desc: 'Reseta mapa, pontos e posições.' },
  { id: 'own_m_clear_chat', label: 'Limpar Chat da Sala', category: 'Salas Especiais', desc: 'Apaga todas mensagens da sala.' },
  { id: 'own_m_mute_all', label: 'Silenciar / Liberar Todos', category: 'Salas Especiais', desc: 'Bloqueia chat de jogadores comuns.', toggleKey: 'chatMutedAll' },
  { id: 'own_m_pvp_toggle', label: 'Alternar PvP Global', category: 'Salas Especiais', desc: 'Liga ou desliga PvP na arena.', toggleKey: 'pvpDisabled' },
  { id: 'own_m_gather_all', label: 'Reunir Todos no Centro', category: 'Salas Especiais', desc: 'Puxa toda a sala para o centro.' },

  // 2. Poderes Pessoais Supremos do Owner na Sala (12)
  { id: 'own_m_god_toggle', label: 'Modo Deus Owner', category: 'Owner Poderes', desc: 'Imortalidade real no servidor MP.', toggleKey: 'godMode' },
  { id: 'own_m_minigun_admin', label: 'MINIGUN OWNER (MP)', category: 'Owner Poderes', desc: 'Equipa a Minigun Admin exclusiva.' },
  { id: 'own_m_size_100', label: 'Meu Tamanho: 100m', category: 'Owner Poderes', desc: 'Define você com 100m.' },
  { id: 'own_m_size_500', label: 'Meu Tamanho: 500m', category: 'Owner Poderes', desc: 'Define você com 500m.' },
  { id: 'own_m_size_5000', label: 'Meu Tamanho: 5.000m', category: 'Owner Poderes', desc: 'Define você com 5.000m.' },
  { id: 'own_m_size_50k', label: 'Meu Tamanho: 50.000m', category: 'Owner Poderes', desc: 'Define você com 50.000m.' },
  { id: 'own_m_size_500k', label: 'Meu Tamanho: 500.000m', category: 'Owner Poderes', desc: 'Escala colossal máxima na sala.' },
  { id: 'own_m_hp_titan', label: '100.000 HP Pessoal', category: 'Owner Poderes', desc: 'Vida gigante para o Owner na sala.' },
  { id: 'own_m_shield_self', label: 'Escudo Divino Pessoal', category: 'Owner Poderes', desc: 'Ativa escudo no seu personagem.' },
  { id: 'own_m_heal_self', label: 'Cura Máxima + Zero CD', category: 'Owner Poderes', desc: 'Restaura vida e cooldowns.' },
  { id: 'own_m_tp_center', label: 'Teleportar Centro (0,0)', category: 'Owner Poderes', desc: 'Vai instantaneamente ao centro.' },
  { id: 'own_m_invis_self', label: 'Furtivo 15s (Local)', category: 'Owner Poderes', desc: 'Ativa camuflagem temporária.' },

  // 3. Combate, Dano Extremo & Física da Sala (12)
  { id: 'own_m_dmg_1x', label: 'Dano PvP 1.0x', category: 'Física & Caos', desc: 'Restaura multiplicador normal.' },
  { id: 'own_m_dmg_25x', label: 'Dano PvP 2.5x Caos', category: 'Física & Caos', desc: 'Aumenta dano global para 2.5x.' },
  { id: 'own_m_dmg_5x', label: 'Dano PvP 5.0x Brutal', category: 'Física & Caos', desc: 'Combate extremo com 5x de dano.' },
  { id: 'own_m_dmg_10x', label: 'Dano PvP 10x Apocalipse', category: 'Física & Caos', desc: 'Multiplicador máximo 10x na sala.' },
  { id: 'own_m_speed_arena', label: 'Arena Turbo 2x', category: 'Física & Caos', desc: 'Velocidade dobrada para todos.', toggleKey: 'speedArena' },
  { id: 'own_m_low_grav', label: 'Gravidade Lunar', category: 'Física & Caos', desc: 'Ativa baixa gravidade na sala.', toggleKey: 'lowGravity' },
  { id: 'own_m_vampire_pvp', label: 'Vampiro PvP', category: 'Física & Caos', desc: 'Dano PvP rouba vida.', toggleKey: 'vampirePvp' },
  { id: 'own_m_shield_all', label: 'Escudo em Toda a Sala', category: 'Física & Caos', desc: 'Protege todos os jogadores.' },
  { id: 'own_m_strip_shields', label: 'Quebrar Todos Escudos', category: 'Física & Caos', desc: 'Remove escudos de todos rivais.' },
  { id: 'own_m_freeze_all', label: 'Congelar Rivais (8s)', category: 'Física & Caos', desc: 'Paralisa todos exceto Owners.' },
  { id: 'own_m_unfreeze_all', label: 'Descongelar Toda Sala', category: 'Física & Caos', desc: 'Libera jogadores congelados.' },
  { id: 'own_m_scramble', label: 'Embaralhar Posições', category: 'Física & Caos', desc: 'Teleporta todos aleatoriamente.' },

  // 4. Cataclismos, Julgamentos & Bênçãos (12)
  { id: 'own_m_smite_all', label: 'Julgamento: Raio em Todos', category: 'Eventos Owner', desc: 'Fulmina todos rivais com raio orbital.' },
  { id: 'own_m_meteor_storm', label: 'Tempestade Meteoros (18)', category: 'Eventos Owner', desc: 'Bombardeia a sala inteira.' },
  { id: 'own_m_nuke_room', label: 'Nuke Supremo na Sala', category: 'Eventos Owner', desc: 'Explosão global reduzindo rivais.' },
  { id: 'own_m_bless_15', label: 'Bênção Owner (+15m Todos)', category: 'Eventos Owner', desc: 'Cura todos e dá +15m.' },
  { id: 'own_m_giant_all', label: 'Gigantes (+50m Todos)', category: 'Eventos Owner', desc: 'Transforma todos em gigantes.' },
  { id: 'own_m_colossus_all', label: 'Colosso (+250m Todos)', category: 'Eventos Owner', desc: 'Escala de titã para todos na sala.' },
  { id: 'own_m_shrink_all', label: 'Encolher Rivais (1.0m)', category: 'Eventos Owner', desc: 'Reduz todos os não-owners para 1m.' },
  { id: 'own_m_heal_all', label: 'Curar & Reviver Todos', category: 'Eventos Owner', desc: 'Ressuscita e cura toda a arena.' },
  { id: 'own_m_loot_12', label: 'Chuva de Loot (+12)', category: 'Eventos Owner', desc: 'Lança 12 caixas na arena.' },
  { id: 'own_m_loot_24', label: 'Mega Chuva Loot (+24)', category: 'Eventos Owner', desc: 'Enche a arena com 24 caixas.' },
  { id: 'own_m_relic_rain', label: 'Chuva Relíquias (+12)', category: 'Eventos Owner', desc: 'Spawna 12 relíquias poderosas.' },
  { id: 'own_m_clear_loots', label: 'Limpar Todos Loots', category: 'Eventos Owner', desc: 'Remove todas as caixas do chão.' },

  // 5. Arsenal Global Forçado na Sala (10)
  { id: 'own_m_rnd_weapons', label: 'Sortear Armas (Todos)', category: 'Arsenal Global', desc: 'Arma aleatória para cada jogador.' },
  { id: 'own_m_all_atomizer', label: 'Todos: Up-n-Atomizer', category: 'Arsenal Global', desc: 'Guerra de pulsos espaciais!' },
  { id: 'own_m_all_rpg', label: 'Todos: Lança-Foguetes', category: 'Arsenal Global', desc: 'Batalha explosiva de RPGs!' },
  { id: 'own_m_all_homing', label: 'Todos: Mísseis Teleguiados', category: 'Arsenal Global', desc: 'Sala inteira com mísseis guiados.' },
  { id: 'own_m_all_railgun', label: 'Todos: Canhão Elétrico', category: 'Arsenal Global', desc: 'Disparos PEM de alta potência.' },
  { id: 'own_m_all_minigun', label: 'Todos: Minigun Pesada', category: 'Arsenal Global', desc: 'Chuva de balas na arena.' },
  { id: 'own_m_all_fireworks', label: 'Todos: Lança-Fogos', category: 'Arsenal Global', desc: 'Festival explosivo colorido.' },
  { id: 'own_m_all_emp', label: 'Todos: Lança-PEM', category: 'Arsenal Global', desc: 'Duelo paralisante PEM.' },
  { id: 'own_m_all_snipers', label: 'Todos: Sniper Pesada Mk II', category: 'Arsenal Global', desc: 'Snipers explosivas para todos.' },
  { id: 'own_m_all_pistols', label: 'Todos: Pistola .50', category: 'Arsenal Global', desc: 'Duelo clássico de Pistola .50.' },

  // 6. Ações Exclusivas no Alvo + Moderação Total (12)
  { id: 'own_m_target_kick', label: 'Expulsar Alvo (30s)', category: 'Alvo Owner', desc: 'Remove o jogador da sala imediatamente.', requiresTarget: true },
  { id: 'own_m_target_ban_room', label: 'Banir Alvo da Sala (10m)', category: 'Alvo Owner', desc: 'Bloqueia o jogador por 10 minutos.', requiresTarget: true },
  { id: 'own_m_target_smite', label: 'Fulminar Alvo com Raio', category: 'Alvo Owner', desc: 'Elimina instantaneamente com raio.', requiresTarget: true },
  { id: 'own_m_target_shrink', label: 'Encolher Alvo para 1m', category: 'Alvo Owner', desc: 'Zera evolução do alvo para 1.0m.', requiresTarget: true },
  { id: 'own_m_target_giant', label: 'Dar +50m ao Alvo', category: 'Alvo Owner', desc: 'Aumenta tamanho do alvo em +50m.', requiresTarget: true },
  { id: 'own_m_target_mega', label: 'Dar +500m ao Alvo', category: 'Alvo Owner', desc: 'Transforma o alvo em colosso.', requiresTarget: true },
  { id: 'own_m_target_heal', label: 'Curar 100% Alvo', category: 'Alvo Owner', desc: 'Restaura toda a vida do alvo.', requiresTarget: true },
  { id: 'own_m_target_god', label: 'Modo Deus no Alvo', category: 'Alvo Owner', desc: 'Concede imortalidade temporária ao alvo.', requiresTarget: true },
  { id: 'own_m_target_minigun', label: 'Dar Minigun Owner ao Alvo', category: 'Alvo Owner', desc: 'Empresta Minigun exclusiva ao alvo.', requiresTarget: true },
  { id: 'own_m_target_freeze', label: 'Congelar Alvo (10s)', category: 'Alvo Owner', desc: 'Paralisa o alvo por 10 segundos.', requiresTarget: true },
  { id: 'own_m_target_mute', label: 'Mutar / Desmutar Alvo', category: 'Alvo Owner', desc: 'Silencia ou libera o alvo no chat.', requiresTarget: true },
  { id: 'own_m_target_bring', label: 'Puxar Alvo até Mim', category: 'Alvo Owner', desc: 'Teleporta o alvo para sua posição.', requiresTarget: true },

  // 7. Chefões Sincronizados na Sala Multiplayer (12)
  { id: 'own_m_boss_crow', label: 'Spawn Boss: Corvo Lakers #67', category: 'Chefões MP', desc: 'Invoca o Corvo #67 para toda a sala enfrentar.' },
  { id: 'own_m_boss_exu', label: 'Spawn Boss: Exu Bolinha', category: 'Chefões MP', desc: 'Invoca Exu Bolinha sincronizado para todos.' },
  { id: 'own_m_boss_forest', label: 'Spawn Boss: Caçador Alfa', category: 'Chefões MP', desc: 'Invoca o Caçador Alfa na arena online.' },
  { id: 'own_m_boss_general', label: 'Spawn Boss: General Comandante', category: 'Chefões MP', desc: 'Invoca o General militar para a sala.' },
  { id: 'own_m_boss_kaiju', label: 'Spawn Boss: Kaiju Destruidor', category: 'Chefões MP', desc: 'Invoca o Kaiju gigante na sala.' },
  { id: 'own_m_boss_el_rubio', label: 'Spawn Boss: El Rubio', category: 'Chefões MP', desc: 'Invoca El Rubio na arena multiplayer.' },
  { id: 'own_m_boss_magma', label: 'Spawn Boss: Titã de Magma', category: 'Chefões MP', desc: 'Invoca o Titã Vulcânico na sala.' },
  { id: 'own_m_boss_cosmic', label: 'Spawn Boss: Imperador Sombrio', category: 'Chefões MP', desc: 'Invoca o Imperador Sombrio na sala.' },
  { id: 'own_m_boss_exu_omega', label: 'Spawn Boss: Exu Omega', category: 'Chefões MP', desc: 'Invoca Exu Supremo Omega na sala.' },
  { id: 'own_m_boss_zeus', label: 'Spawn Boss: Zeus do Olimpo', category: 'Chefões MP', desc: 'Invoca Zeus na sala para todos!' },
  { id: 'own_m_boss_smite', label: 'Ferir Boss da Sala (-50%)', category: 'Chefões MP', desc: 'Corta pela metade a vida do Chefão atual.' },
  { id: 'own_m_boss_kill', label: 'Executar Boss da Sala', category: 'Chefões MP', desc: 'Derrota e limpa o Chefão ativo da sala.' },
];
