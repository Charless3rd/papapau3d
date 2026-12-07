import React from 'react';
import type { KratosWeaponId, WeaponDef, WeaponId } from '../game/types';

interface WeaponSilhouetteProps {
  weapon: WeaponDef;
  active: boolean;
}

function assertNever(x: never): never {
  throw new Error(`Unhandled weapon icon: ${String(x)}`);
}

export const WeaponSilhouette: React.FC<WeaponSilhouetteProps> = ({ weapon, active }) => {
  const body = active ? '#ffffff' : '#c5cdd8';
  const dark = active ? '#7ca8d1' : '#525d6d';
  const mid = active ? '#dbeafe' : '#94a3b8';
  const stroke = '#09090b';

  const renderById = (id: WeaponId): React.ReactNode => {
    switch (id) {
      // ==================== PISTOLAS (16) ====================
      case 'pistola_mk2':
        // SIG P226 / M9A3 tactical: underbarrel laser module + red-dot + threaded muzzle
        return (
          <g>
            <path d="M-24,-7 L20,-7 L20,-1 L26,-1 L26,2 L18,2 L15,5 L-5,5 L-9,17 L-19,17 L-15,1 L-24,0 Z" fill={body} />
            <rect x="-15" y="2" width="7" height="12" rx="1" fill={dark} />
            {/* Reflex sight */}
            <path d="M-12,-12 L-2,-12 L-1,-7 L-13,-7 Z" fill={dark} />
            <circle cx="-7" cy="-9.5" r="1.3" fill={mid} stroke="none" />
            {/* Underbarrel tactical laser/light */}
            <rect x="6" y="3" width="12" height="5" rx="1" fill={dark} />
            <path d="M-4,1 L4,1 L3,7 L-5,7 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'pistola_combate':
        // H&K P2000 / USP: chunky beveled slide + integrated rail light + curved guard
        return (
          <g>
            <path d="M-23,-8 L22,-8 L22,0 L16,0 L14,4 L-5,4 L-8,17 L-18,17 L-15,1 L-23,1 Z" fill={body} />
            <rect x="7" y="1" width="11" height="5" rx="1" fill={dark} />
            <rect x="-15" y="2" width="7" height="12" rx="1" fill={dark} />
            <line x1="-18" y1="-4" x2="18" y2="-4" stroke={dark} strokeWidth="1.4" />
            <path d="M-4,1 L4,1 L3,7 L-5,7 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'pistola_50':
        // Desert Eagle .50: tall heavy triangular barrel/slide + slotted muzzle + beefy grip
        return (
          <g>
            <path d="M-26,-5 L-17,-10 L28,-10 L29,-2 L10,-1 L8,4 L-6,4 L-11,17 L-22,17 L-17,1 L-26,0 Z" fill={body} />
            <path d="M-14,-10 L27,-10 L27,-5 L-12,-5 Z" fill={mid} />
            <line x1="20" y1="-9" x2="20" y2="-5" stroke={stroke} strokeWidth="1.6" />
            <line x1="24" y1="-9" x2="24" y2="-5" stroke={stroke} strokeWidth="1.6" />
            <rect x="-17" y="2" width="8" height="13" rx="1" fill={dark} />
            <path d="M-4,1 L4,1 L2,8 L-6,8 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'pistola_ap':
        // Colt SCAMP / AP Pistol: tall vented machine-pistol slide + extended stick mag
        return (
          <g>
            <path d="M-23,-9 L23,-9 L23,0 L8,0 L6,4 L-6,4 L-10,16 L-20,16 L-16,1 L-23,1 Z" fill={body} />
            {/* Extended magazine protruding from grip */}
            <path d="M-19,15 L-11,15 L-13,25 L-21,25 Z" fill={dark} />
            {/* Cooling vents */}
            <line x1="3" y1="-7" x2="6" y2="-3" stroke={stroke} strokeWidth="1.5" />
            <line x1="8" y1="-7" x2="11" y2="-3" stroke={stroke} strokeWidth="1.5" />
            <line x1="13" y1="-7" x2="16" y2="-3" stroke={stroke} strokeWidth="1.5" />
            <path d="M-4,1 L4,1 L3,7 L-5,7 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'pistola_sns_mk2':
        // Compact snub pocket pistol: very short slide + stubby grip with pinky rest
        return (
          <g>
            <path d="M-17,-7 L15,-7 L15,0 L4,0 L2,4 L-6,4 L-9,15 L-18,15 L-14,1 L-17,0 Z" fill={body} />
            <rect x="-15" y="-4" width="28" height="3" fill={mid} stroke="none" />
            <rect x="-15" y="2" width="6" height="10" rx="1" fill={dark} />
            <path d="M-18,13 L-8,13 L-7,16 L-19,16 Z" fill={dark} />
            <path d="M-4,1 L2,1 L1,6 L-5,6 Z" fill="none" strokeWidth="1.4" />
          </g>
        );

      case 'pistola_pesada':
        // Tactical 1911: exposed hammer, long beavertail, skeleton trigger, wood/dark grip panels
        return (
          <g>
            <path d="M-25,-4 L-20,-9 L25,-9 L25,-2 L10,-2 L8,3 L-5,3 L-9,17 L-20,17 L-16,1 L-25,-1 Z" fill={body} />
            <circle cx="-23" cy="-8" r="2.2" fill={dark} />
            <rect x="-16" y="2" width="7" height="12" rx="1" fill={dark} />
            <rect x="10" y="-2" width="12" height="3.5" fill={dark} />
            <path d="M-4,0 L4,0 L3,7 L-5,7 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'pistola_vintage':
        // FN Model 1910 / Colt 1903: sleek rounded tubular barrel + curved classic grip
        return (
          <g>
            <path d="M-22,-6 Q-18,-9 20,-8 L22,-3 L8,-2 L6,3 L-5,3 L-10,16 L-19,15 L-15,0 L-22,0 Z" fill={body} />
            <rect x="-16" y="2" width="6.5" height="11" rx="2" fill={dark} />
            <line x1="-18" y1="-5" x2="17" y2="-5" stroke={mid} strokeWidth="1.6" />
            <path d="M-3,0 L4,0 L3,6 L-4,6 Z" fill="none" strokeWidth="1.4" />
          </g>
        );

      case 'pistola_sinalizadora':
        // Orion Flare Gun: chunky flared bell muzzle, tall frame, exposed hammer
        return (
          <g>
            <path d="M-22,-5 L-14,-9 L16,-10 L21,-12 L21,0 L16,-1 L4,-1 L2,4 L-6,4 L-10,17 L-20,17 L-15,1 L-22,0 Z" fill={body} />
            <rect x="2" y="-8" width="14" height="6" fill={dark} />
            <circle cx="-18" cy="-8" r="2" fill={dark} />
            <path d="M-4,1 L3,1 L2,7 L-5,7 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'pistola_choque':
        // Taser X26: square cartridge nose + dual protruding stun prongs + ergonomic grip
        return (
          <g>
            <path d="M-22,-8 L16,-8 L16,3 L4,3 L2,6 L-6,6 L-9,17 L-19,17 L-15,2 L-22,1 Z" fill={body} />
            <rect x="5" y="-6" width="11" height="8" fill={dark} />
            <line x1="16" y1="-4" x2="25" y2="-4" stroke={body} strokeWidth="2.2" />
            <line x1="16" y1="0" x2="25" y2="0" stroke={body} strokeWidth="2.2" />
            <path d="M24,-5 L27,-2 L24,1" fill="none" stroke={mid} strokeWidth="1.8" />
          </g>
        );

      case 'pistola_automatica':
        // TEC-9 Machine Pistol: tubular perforated shroud + straight mag IN FRONT of grip
        return (
          <g>
            <path d="M-24,-7 L24,-7 L24,-1 L10,-1 L8,4 L-10,4 L-14,16 L-23,16 L-18,1 L-24,0 Z" fill={body} />
            {/* Front magazine well */}
            <rect x="-2" y="4" width="7" height="18" rx="1" fill={dark} />
            {/* Perforated cooling jacket holes */}
            <circle cx="11" cy="-4" r="1.4" fill={stroke} stroke="none" />
            <circle cx="16" cy="-4" r="1.4" fill={stroke} stroke="none" />
            <circle cx="21" cy="-4" r="1.4" fill={stroke} stroke="none" />
            <path d="M-11,4 L-5,4 L-6,9 L-12,9 Z" fill="none" strokeWidth="1.4" />
          </g>
        );

      case 'revolver_pesado_mk2':
        // Taurus Raging Bull Mk II: huge vented barrel underlug, muzzle brake, red-dot rail, cylinder
        return (
          <g>
            <path d="M-25,-4 L-13,-9 L30,-9 L30,-1 L10,-1 L6,4 L-7,4 L-12,17 L-22,16 L-17,1 Z" fill={body} />
            <rect x="-6" y="-8" width="12" height="9" rx="1.5" fill={dark} />
            <rect x="-2" y="-14" width="12" height="5" rx="1" fill={dark} />
            <rect x="23" y="-10" width="7" height="9" fill={mid} />
            <line x1="11" y1="-6" x2="20" y2="-6" stroke={dark} strokeWidth="1.5" />
            <path d="M-4,4 L3,4 L1,9 L-6,9 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'revolver_dupla_acao':
        // Classic Colt M1892 Double-Action: slender barrel + under-barrel ejector rod + rounded grip
        return (
          <g>
            <path d="M-23,-3 L-11,-8 L27,-8 L27,-4 L8,-4 L5,2 L-7,2 L-13,16 Q-21,17 -22,11 L-17,1 Z" fill={body} />
            <rect x="-6" y="-7" width="10" height="8" rx="1.5" fill={dark} />
            <line x1="8" y1="-2" x2="22" y2="-2" stroke={dark} strokeWidth="1.8" />
            <path d="M-4,2 L3,2 L1,7 L-5,7 Z" fill="none" strokeWidth="1.4" />
          </g>
        );

      case 'revolver_marinha':
        // Colt 1851 Navy: long octagonal barrel + under-barrel hinged loading lever + brass frame
        return (
          <g>
            <path d="M-24,-2 L-12,-8 L31,-8 L31,-3 L8,-3 L5,3 L-7,3 L-13,17 L-23,15 L-17,2 Z" fill={body} />
            <rect x="-7" y="-7" width="11" height="8" rx="1.5" fill={dark} />
            {/* Loading lever under barrel */}
            <path d="M6,-2 L26,-2 L24,1 L6,1 Z" fill={dark} />
            <path d="M-4,3 L3,3 L1,8 L-5,8 Z" fill="none" strokeWidth="1.4" />
          </g>
        );

      case 'pistola_perico':
        // Perico Pistol: ornate Thompson Contender break-action dueling pistol with curved antique grip
        return (
          <g>
            <path d="M-24,-2 L-12,-9 L29,-8 L29,-3 L10,-3 L6,3 L-6,3 L-14,17 Q-22,17 -23,11 L-16,2 Z" fill={body} />
            <rect x="-10" y="-7" width="16" height="8" rx="1" fill={dark} />
            <circle cx="-2" cy="-3" r="2.2" fill={mid} stroke="none" />
            <path d="M-3,3 L4,3 L2,9 L-5,9 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'pistola_precisao':
        // Marksman Pistol (Contender G2): extra-long heavy bull barrel + target scope/rib + wood thumb grip
        return (
          <g>
            <path d="M-26,-2 L-14,-8 L38,-8 L38,-2 L8,-2 L5,3 L-7,3 L-14,17 L-24,16 L-18,2 Z" fill={body} />
            <rect x="-9" y="-12" width="18" height="4" rx="1" fill={dark} />
            <rect x="-19" y="3" width="8" height="12" rx="1" fill={dark} />
            <path d="M-4,3 L4,3 L2,8 L-5,8 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'up_n_atomizer':
        // Retro sci-fi raygun with 3 emitter rings + bulbous dome tip
        return (
          <g>
            <path d="M-25,-5 L2,-10 L14,-6 L27,-4 L27,2 L14,4 L4,5 L-6,5 L-10,17 L-20,16 L-15,2 L-25,1 Z" fill={body} />
            <line x1="15" y1="-9" x2="15" y2="7" stroke={body} strokeWidth="2.5" />
            <line x1="21" y1="-7" x2="21" y2="5" stroke={body} strokeWidth="2.2" />
            <circle cx="29" cy="-1" r="3.2" fill={mid} />
            <circle cx="-1" cy="-2" r="3.6" fill={dark} />
          </g>
        );

      case 'pistola_plasma':
        return (
          <g>
            <path d="M-24,-3 L-10,-9 L24,-8 L28,-4 L28,2 L8,3 L-5,3 L-10,16 L-20,16 L-14,3 L-24,2 Z" fill={body} />
            <rect x="0" y="-5" width="20" height="4" rx="1.5" fill={mid} />
            <rect x="-12" y="-12" width="12" height="3.5" rx="1" fill={dark} />
          </g>
        );

      // ==================== SUBMETRALHADORAS (8) ====================
      case 'micro_smg':
        // Mini Uzi: boxy receiver, stick mag coming out of pistol grip, folded stock
        return (
          <g>
            <path d="M-24,-7 L18,-7 L18,0 L28,0 L28,3 L18,3 L18,5 L-18,5 L-18,1 L-24,1 Z" fill={body} />
            <rect x="-9" y="5" width="9" height="12" rx="1" fill={dark} />
            <rect x="-7" y="16" width="6" height="9" fill={body} />
            <path d="M-22,-7 L-29,-3 L-29,4 L-20,4" fill="none" strokeWidth="2" />
          </g>
        );

      case 'smg_mk2':
        // SIG MPX / MP5 tactical: collapsible wire stock, curved 30rd mag, holo optic, railed forend
        return (
          <g>
            <path d="M-36,-4 L-18,-9 L18,-9 L22,-5 L35,-5 L35,-1 L22,-1 L18,4 L-4,4 L-8,14 L-16,14 L-12,4 L-36,4 Z" fill={body} />
            <path d="M-1,4 L6,4 L9,18 L2,19 Z" fill={dark} />
            <rect x="11" y="4" width="5" height="9" rx="1" fill={dark} />
            <rect x="-8" y="-14" width="12" height="5" rx="1" fill={dark} />
            <line x1="-35" y1="-2" x2="-20" y2="-2" stroke={dark} strokeWidth="2" />
          </g>
        );

      case 'smg_assalto':
        // FN P90: unmistakable thumbhole bullpup PDW + horizontal top mag + raised optic bridge
        return (
          <g>
            <path d="M-30,-4 L-16,-11 L16,-11 L26,-4 L34,-4 L34,0 L24,2 L12,5 L-26,7 L-32,2 Z" fill={body} />
            {/* Top horizontal mag */}
            <rect x="-12" y="-13" width="26" height="4" rx="1" fill={dark} />
            {/* Thumbhole & foregrip cutouts */}
            <ellipse cx="-16" cy="0" rx="5" ry="3.2" fill={stroke} stroke="none" />
            <ellipse cx="4" cy="0" rx="4.5" ry="3.2" fill={stroke} stroke="none" />
          </g>
        );

      case 'pdw_combate':
        // SIG MPX suppressed: fat integral cylindrical suppressor + vertical foregrip + crane stock
        return (
          <g>
            <path d="M-36,-3 L-18,-8 L12,-8 L14,-5 L38,-5 L38,1 L14,1 L10,4 L-4,4 L-8,14 L-16,14 L-12,4 L-36,7 Z" fill={body} />
            {/* Fat suppressor */}
            <rect x="14" y="-6" width="24" height="7" rx="1.5" fill={dark} />
            {/* Straight mag + foregrip */}
            <rect x="-2" y="4" width="6" height="14" rx="1" fill={dark} />
            <rect x="10" y="3" width="5" height="9" rx="1" fill={body} />
            <rect x="-7" y="-13" width="10" height="5" rx="1" fill={dark} />
          </g>
        );

      case 'mini_smg':
        // Škorpion Vz.61: tiny receiver, curved forward-swept banana mag, wire stock folded OVER top
        return (
          <g>
            <path d="M-20,-5 L16,-5 L16,0 L26,0 L26,3 L16,3 L12,5 L-10,5 L-14,16 L-22,16 L-18,3 Z" fill={body} />
            {/* Curved forward magazine */}
            <path d="M-3,5 L4,5 L8,18 L1,19 Z" fill={dark} />
            {/* Over-folding wire stock */}
            <path d="M-19,-4 L-25,-12 L8,-12 L10,-5" fill="none" stroke={mid} strokeWidth="2.2" />
          </g>
        );

      case 'sufocante':
        // Gusenberg Sweeper (Thompson M1928A1): wood stock, vertical front grip, big round drum mag!
        return (
          <g>
            <path d="M-40,1 L-20,-7 L16,-7 L18,-4 L38,-4 L38,-1 L18,-1 L14,3 L-12,3 L-16,12 L-23,12 L-20,3 L-40,8 Z" fill={body} />
            {/* Round Tommy drum */}
            <circle cx="0" cy="10" r="8.5" fill={dark} />
            <circle cx="0" cy="10" r="2.2" fill={mid} stroke="none" />
            {/* Vertical foregrip */}
            <rect x="11" y="2" width="6" height="11" rx="1" fill={dark} />
          </g>
        );

      case 'smg_tatica':
        // B&T MP9 Tactical SMG: compact polymer body, built-in angled front grip, side laser, long grip mag
        return (
          <g>
            <path d="M-30,-4 L-18,-8 L16,-8 L18,-4 L30,-4 L30,0 L16,0 L14,4 L-6,4 L-10,15 L-18,15 L-14,4 L-30,4 Z" fill={body} />
            {/* Extended mag out of grip */}
            <rect x="-17" y="14" width="6.5" height="9" fill={dark} />
            {/* Integrated front vertical grip */}
            <path d="M6,4 L12,4 L10,14 L4,14 Z" fill={dark} />
            <rect x="-6" y="-12" width="10" height="4" fill={dark} />
          </g>
        );

      case 'smg_vetora':
        return (
          <g>
            <path d="M-34,-3 L-16,-9 L22,-9 L34,-6 L34,-1 L22,-1 L16,5 L-6,5 L-11,16 L-19,16 L-15,5 L-34,6 Z" fill={body} />
            <path d="M2,5 L9,5 L12,20 L5,21 Z" fill={dark} />
            <rect x="-8" y="-14" width="13" height="5" rx="1" fill={dark} />
          </g>
        );

      // ==================== ESCOPETAS (10) ====================
      case 'escopeta_cano_serrado':
        // Sawed-Off Shotgun: curved pistol-grip stubby wood stock + short twin barrel
        return (
          <g>
            <path d="M-28,11 L-16,0 L-4,-6 L26,-6 L26,2 L-4,2 L-14,13 Q-23,16 -28,11 Z" fill={body} />
            <line x1="-2" y1="-2" x2="25" y2="-2" stroke={dark} strokeWidth="1.6" />
            <rect x="-14" y="-5" width="11" height="7" fill={dark} />
          </g>
        );

      case 'escopeta_pump_mk2':
        // Pump Shotgun Mk II: tactical skeletal stock, heatshield, ribbed pump, top red-dot sight
        return (
          <g>
            <path d="M-40,2 L-22,-5 L18,-5 L40,-5 L40,-1 L16,-1 L14,3 L34,3 L34,6 L10,6 L-12,6 L-19,12 L-38,14 Z" fill={body} />
            <rect x="8" y="-1" width="18" height="6" rx="1" fill={dark} />
            <rect x="-8" y="-10" width="11" height="5" rx="1" fill={dark} />
            <ellipse cx="-29" cy="6" rx="5" ry="2.6" fill={stroke} stroke="none" />
          </g>
        );

      case 'escopeta_assalto':
        // UTS-15 Assault Shotgun: thick futuristic blocky upper chassis + top rail + dual tubes
        return (
          <g>
            <path d="M-34,-8 L22,-8 L26,-5 L36,-5 L36,3 L16,3 L14,6 L-10,6 L-14,14 L-22,14 L-19,5 L-34,7 Z" fill={body} />
            <rect x="-12" y="-12" width="32" height="4" rx="1" fill={dark} />
            <rect x="6" y="-2" width="20" height="6" rx="1" fill={dark} />
          </g>
        );

      case 'escopeta_bullpup':
        // Kel-Tec KSG Bullpup: compact blocky forward-grip bullpup + dual underbarrel tubes
        return (
          <g>
            <path d="M-32,-6 L22,-6 L34,-5 L34,0 L22,0 L20,4 L-28,5 L-32,8 Z" fill={body} />
            <rect x="6" y="0" width="22" height="5" rx="1" fill={dark} />
            <rect x="-6" y="4" width="7" height="11" rx="1" fill={dark} />
            <rect x="-10" y="-10" width="24" height="4" fill={dark} />
          </g>
        );

      case 'escopeta_pesada':
        // Saiga-12K Heavy Shotgun: AK receiver + big rectangular box/drum mag + long barrel
        return (
          <g>
            <path d="M-40,0 L-20,-6 L16,-6 L20,-3 L40,-3 L40,1 L16,1 L12,4 L-10,4 L-14,13 L-21,13 L-18,4 L-40,7 Z" fill={body} />
            <rect x="-2" y="4" width="11" height="15" rx="1.5" fill={dark} />
            <rect x="14" y="-6" width="14" height="4" fill={dark} />
          </g>
        );

      case 'escopeta_cano_duplo':
        // Double Barrel Shotgun: full wooden hunting stock + silver break-action + long twin barrels
        return (
          <g>
            <path d="M-40,4 L-20,-4 L42,-4 L42,2 L-6,2 L-16,11 L-38,14 Z" fill={body} />
            <line x1="-6" y1="-1" x2="41" y2="-1" stroke={dark} strokeWidth="1.6" />
            <rect x="-20" y="-3" width="13" height="6" fill={dark} />
          </g>
        );

      case 'escopeta_tambor':
        // Sweeper Shotgun (Striker-12): giant central revolving 12-shell drum + over-folded wire stock
        return (
          <g>
            <path d="M-24,-5 L14,-5 L34,-4 L34,1 L14,1 L10,4 L-12,4 L-16,14 L-24,14 L-20,3 Z" fill={body} />
            <circle cx="0" cy="4" r="9" fill={dark} />
            <circle cx="0" cy="4" r="2.2" fill={mid} stroke="none" />
            <path d="M-22,-4 L-32,-10 L2,-10 L6,-5" fill="none" stroke={mid} strokeWidth="2.2" />
            <rect x="14" y="1" width="5" height="9" rx="1" fill={dark} />
          </g>
        );

      case 'escopeta_combate':
        // Franchi SPAS-12: perforated barrel heatshield + iconic over-folded metal stock hook!
        return (
          <g>
            <path d="M-34,-1 L-16,-5 L38,-5 L38,0 L16,0 L14,4 L30,4 L30,7 L8,7 L-10,6 L-15,14 L-24,14 L-19,4 Z" fill={body} />
            {/* Iconic SPAS-12 folding stock over top */}
            <path d="M-24,1 L-36,-11 L10,-11 L14,-5" fill="none" stroke={mid} strokeWidth="2.6" />
            <rect x="6" y="0" width="18" height="6" rx="1" fill={dark} />
          </g>
        );

      case 'mosquete':
        // Flintlock Musket: extra-long slender full wood stock, brass bands, flintlock hammer, flared muzzle
        return (
          <g>
            <path d="M-45,5 L-24,-2 L43,-4 L46,-6 L46,-1 L43,-2 L-6,2 L-18,10 L-43,14 Z" fill={body} />
            <rect x="-20" y="-2" width="11" height="5" fill={dark} />
            <line x1="6" y1="-3" x2="6" y2="2" stroke={dark} strokeWidth="2.2" />
            <line x1="24" y1="-3" x2="24" y2="1" stroke={dark} strokeWidth="2.2" />
          </g>
        );

      case 'escopeta_termica':
        return (
          <g>
            <path d="M-38,1 L-18,-6 L36,-6 L36,2 L16,2 L12,6 L-10,6 L-15,14 L-23,14 L-19,5 L-38,8 Z" fill={body} />
            <rect x="4" y="-3" width="22" height="5" rx="1" fill={mid} />
            <rect x="-10" y="-11" width="14" height="5" rx="1" fill={dark} />
          </g>
        );

      // ==================== RIFLES DE ASSALTO (11) ====================
      case 'rifle_assalto_mk2':
        // AK-12 / Modern AK: curved banana mag, upper gas tube, slant brake, railed handguard
        return (
          <g>
            <path d="M-40,0 L-20,-7 L16,-7 L24,-4 L41,-5 L41,-1 L24,-1 L22,2 L-8,2 L-12,12 L-19,12 L-16,2 L-40,7 Z" fill={body} />
            <path d="M-3,2 L5,2 L10,17 L2,18 Z" fill={dark} />
            <rect x="-8" y="-12" width="14" height="5" rx="1" fill={dark} />
            <rect x="12" y="-5" width="12" height="3" fill={mid} stroke="none" />
          </g>
        );

      case 'carabina_mk2':
        // AR-15 / Remington R5 Carbine: buffer-tube stock, EOTech sight, quad-rail, angled foregrip
        return (
          <g>
            <path d="M-40,-1 L-20,-7 L14,-7 L24,-5 L40,-5 L40,-1 L24,-1 L22,3 L-8,3 L-12,13 L-19,13 L-16,3 L-40,6 Z" fill={body} />
            <path d="M-3,3 L4,3 L6,16 L-1,16 Z" fill={dark} />
            <rect x="-9" y="-12" width="14" height="5" rx="1" fill={dark} />
            <path d="M12,3 L19,3 L16,8 L10,8 Z" fill={dark} />
          </g>
        );

      case 'rifle_avancado':
        // IWI Tavor TAR-21: sleek sloped bullpup body, integrated top rail, mag behind grip
        return (
          <g>
            <path d="M-34,-6 L18,-7 L25,-4 L38,-4 L38,0 L25,0 L20,4 L-30,6 L-34,10 Z" fill={body} />
            <rect x="-6" y="-12" width="18" height="5" rx="1" fill={dark} />
            <rect x="-24" y="4" width="7" height="13" rx="1" fill={dark} />
            <rect x="-8" y="3" width="6" height="11" rx="1" fill={body} />
          </g>
        );

      case 'rifle_bullpup_mk2':
        // FAMAS / QBZ-95 tactical: high carry-handle arch over receiver + rear bullpup mag
        return (
          <g>
            <path d="M-34,-5 L20,-6 L38,-4 L38,0 L20,1 L16,4 L-30,5 L-34,9 Z" fill={body} />
            {/* Iconic FAMAS high carry-handle bridge */}
            <path d="M-16,-6 L-12,-14 L14,-14 L18,-6" fill="none" stroke={body} strokeWidth="3" />
            <rect x="-5" y="-17" width="10" height="4" fill={dark} />
            <rect x="-24" y="4" width="7" height="13" rx="1" fill={dark} />
            <rect x="-8" y="3" width="6" height="10" rx="1" fill={body} />
          </g>
        );

      case 'carabina_especial_mk2':
        // H&K G36C: full-length raised carry-handle rail with scope + skeleton folding stock + ventilated handguard
        return (
          <g>
            <path d="M-38,-2 L-20,-7 L18,-7 L22,-4 L38,-4 L38,0 L22,0 L20,3 L-8,3 L-12,13 L-19,13 L-16,3 L-38,6 Z" fill={body} />
            <path d="M-14,-7 L-10,-13 L18,-13 L20,-7" fill="none" stroke={mid} strokeWidth="2.6" />
            <rect x="-4" y="-16" width="10" height="4" fill={dark} />
            <rect x="-3" y="3" width="7" height="13" rx="1" fill={dark} />
            <ellipse cx="-28" cy="2" rx="5" ry="2.2" fill={stroke} stroke="none" />
          </g>
        );

      case 'rifle_compacto':
        // AKS-74U Draco: NO stock (stubby rear end), short handguard, conical booster muzzle, curved mag
        return (
          <g>
            <path d="M-24,-6 L14,-6 L18,-3 L30,-4 L30,1 L18,1 L15,4 L-6,4 L-10,14 L-18,14 L-14,3 L-24,3 Z" fill={body} />
            <path d="M-2,4 L5,4 L10,18 L2,19 Z" fill={dark} />
            <rect x="-10" y="-10" width="12" height="4" fill={dark} />
          </g>
        );

      case 'rifle_militar':
        // Steyr AUG A3: streamlined bullpup, integrated raised Swarovski scope, folding front vertical grip
        return (
          <g>
            <path d="M-34,-4 L-16,-7 L18,-7 L38,-4 L38,0 L18,1 L14,4 L-30,7 L-34,10 Z" fill={body} />
            <path d="M-10,-13 L12,-13 L14,-9 L-12,-9 Z" fill={dark} />
            <line x1="-4" y1="-9" x2="-4" y2="-6" stroke={body} strokeWidth="2.2" />
            <line x1="7" y1="-9" x2="7" y2="-6" stroke={body} strokeWidth="2.2" />
            <rect x="-24" y="4" width="7" height="12" rx="1" fill={dark} />
            <path d="M12,3 L18,3 L15,13 L9,13 Z" fill={dark} />
          </g>
        );

      case 'rifle_pesado':
        // FN SCAR-H: thick upper receiver, UGG-boot heavy stock, straight 7.62 box mag, front sight tower
        return (
          <g>
            <path d="M-40,-2 L-22,-8 L22,-8 L24,-4 L40,-4 L40,0 L24,0 L22,3 L-8,3 L-12,13 L-19,13 L-16,3 L-32,5 L-40,10 Z" fill={body} />
            {/* Straight 7.62 box mag */}
            <rect x="-2" y="3" width="8" height="14" rx="1" fill={dark} />
            <rect x="-10" y="-12" width="14" height="4" fill={dark} />
            <path d="M16,-11 L20,-11 L20,-8 L16,-8 Z" fill={mid} />
          </g>
        );

      case 'rifle_servico':
        // M16A1/A4 Service Carbine: solid fixed A2 stock, triangular front sight post, carry handle
        return (
          <g>
            <path d="M-42,1 L-20,-7 L16,-7 L24,-4 L42,-4 L42,-1 L24,-1 L22,2 L-8,2 L-12,12 L-19,12 L-16,2 L-42,9 Z" fill={body} />
            {/* Carry handle + A2 triangle front sight */}
            <path d="M-14,-7 L-11,-12 L4,-12 L7,-7 Z" fill={dark} />
            <path d="M22,-4 L26,-11 L29,-4 Z" fill={body} />
            <rect x="-3" y="2" width="7" height="13" rx="1" fill={dark} />
          </g>
        );

      case 'rifle_batalha':
        // FN FAL Battle Rifle: long slender barrel + long handguard + straight 20rd mag + carry handle loop
        return (
          <g>
            <path d="M-44,1 L-22,-6 L18,-6 L44,-4 L44,-1 L18,-1 L16,3 L-10,3 L-14,13 L-21,13 L-18,3 L-44,9 Z" fill={body} />
            <rect x="-4" y="3" width="8" height="11" rx="1" fill={dark} />
            <rect x="-4" y="-10" width="8" height="4" rx="1" fill={dark} />
            <rect x="8" y="-2" width="14" height="4" fill={mid} />
          </g>
        );

      case 'carabina_el_strickler':
        // El Strickler: futuristic plasma-coiled carbine with glowing barrel shroud coils + sleek optic
        return (
          <g>
            <path d="M-38,-1 L-20,-7 L18,-7 L26,-4 L42,-4 L42,1 L24,1 L20,4 L-8,4 L-12,13 L-19,13 L-16,3 L-38,7 Z" fill={body} />
            <rect x="-9" y="-12" width="15" height="5" rx="1" fill={dark} />
            <rect x="-3" y="4" width="7" height="13" rx="1" fill={dark} />
            {/* Plasma coil rings on shroud */}
            <line x1="20" y1="-6" x2="20" y2="3" stroke={mid} strokeWidth="2.4" />
            <line x1="26" y1="-6" x2="26" y2="3" stroke={mid} strokeWidth="2.4" />
            <line x1="32" y1="-6" x2="32" y2="3" stroke={mid} strokeWidth="2.4" />
          </g>
        );

      // ==================== METRALHADORAS LEVES (3) ====================
      case 'metralhadora':
        // PKM / M60 classic MG: heavy receiver, top feed cover, ammo pouch, folded bipod, solid stock
        return (
          <g>
            <path d="M-44,-2 L-22,-8 L18,-8 L22,-4 L44,-4 L44,0 L22,0 L18,3 L-12,3 L-16,13 L-23,13 L-20,3 L-44,8 Z" fill={body} />
            <rect x="-6" y="3" width="15" height="12" rx="1.5" fill={dark} />
            <path d="M-6,-13 L6,-13 L8,-8 L-8,-8 Z" fill={dark} />
            <line x1="20" y1="2" x2="27" y2="12" stroke={dark} strokeWidth="2.2" />
            <line x1="20" y1="2" x2="15" y2="12" stroke={dark} strokeWidth="2.2" />
          </g>
        );

      case 'metralhadora_combate_mk2':
        // M249 SAW / Mk48: ventilated barrel shroud, huge 200rd ammo box, M4 collapsible stock, optic
        return (
          <g>
            <path d="M-43,-3 L-22,-9 L20,-9 L24,-5 L44,-5 L44,-1 L24,-1 L20,3 L-12,3 L-16,13 L-23,13 L-20,3 L-43,6 Z" fill={body} />
            <rect x="-8" y="3" width="18" height="14" rx="2" fill={dark} />
            <rect x="-12" y="-14" width="14" height="5" rx="1" fill={dark} />
            <rect x="6" y="-6" width="18" height="6" fill={mid} />
            <line x1="24" y1="2" x2="29" y2="12" stroke={dark} strokeWidth="2.2" />
          </g>
        );

      case 'arauto_infernal':
        // Unholy Hellbringer: alien space-ranger plasma LMG with 3 glowing containment rings + core
        return (
          <g>
            <path d="M-42,-4 L-18,-9 L16,-9 L24,-5 L44,-5 L44,2 L24,2 L16,5 L-14,5 L-18,14 L-25,14 L-21,4 L-42,7 Z" fill={body} />
            <line x1="18" y1="-10" x2="18" y2="6" stroke={mid} strokeWidth="2.8" />
            <line x1="26" y1="-10" x2="26" y2="6" stroke={mid} strokeWidth="2.8" />
            <line x1="34" y1="-9" x2="34" y2="5" stroke={mid} strokeWidth="2.8" />
            <rect x="-12" y="-5" width="22" height="6" rx="2" fill={dark} />
          </g>
        );

      // ==================== RIFLES DE PRECISÃO (4) ====================
      case 'rifle_precisao':
        // L96A1 / AWM Sniper: thumbhole green stock, long fluted barrel, large scope, front bipod
        return (
          <g>
            <path d="M-44,1 L-22,-5 L16,-5 L46,-5 L46,-1 L16,-1 L10,3 L-14,3 L-18,12 L-44,9 Z" fill={body} />
            <ellipse cx="-28" cy="3" rx="5.5" ry="2.6" fill={stroke} stroke="none" />
            <path d="M-12,-13 L14,-13 L16,-10 L12,-9 L-10,-9 L-14,-10 Z" fill={dark} />
            <line x1="-5" y1="-9" x2="-5" y2="-5" stroke={stroke} strokeWidth="2" />
            <line x1="6" y1="-9" x2="6" y2="-5" stroke={stroke} strokeWidth="2" />
            <line x1="15" y1="2" x2="20" y2="12" stroke={dark} strokeWidth="2" />
          </g>
        );

      case 'rifle_precisao_pesado_mk2':
        // Barrett M82 .50 Cal: huge boxy receiver, arrowhead tank muzzle brake, big .50 mag, thermal scope
        return (
          <g>
            <path d="M-44,-1 L-22,-6 L18,-6 L42,-5 L47,-8 L47,1 L42,-1 L16,2 L-12,3 L-16,13 L-23,13 L-20,3 L-44,8 Z" fill={body} />
            <path d="M-12,-14 L16,-14 L18,-10 L13,-9 L-10,-9 L-14,-10 Z" fill={dark} />
            <rect x="-3" y="3" width="12" height="11" rx="1" fill={dark} />
            <line x1="16" y1="2" x2="22" y2="13" stroke={dark} strokeWidth="2.4" />
            <line x1="16" y1="2" x2="11" y2="13" stroke={dark} strokeWidth="2.4" />
          </g>
        );

      case 'rifle_elite_mk2':
        // Marksman Rifle Mk II (M39 EMR / Mini-14 DMR): skeletal chassis, shorter suppressed barrel, ACOG
        return (
          <g>
            <path d="M-40,0 L-20,-6 L14,-6 L42,-5 L42,0 L14,0 L10,3 L-10,3 L-14,13 L-21,13 L-18,3 L-40,7 Z" fill={body} />
            <rect x="24" y="-6" width="18" height="6" rx="1" fill={dark} />
            <rect x="-10" y="-12" width="15" height="5" rx="1" fill={dark} />
            <path d="M-2,3 L5,3 L7,13 L0,13 Z" fill={dark} />
          </g>
        );

      case 'fuzil_precisao':
        // Precision Rifle (AI AXMC / Remington 700 chassis): skeleton folding stock, M-LOK rail, bolt knob
        return (
          <g>
            <path d="M-42,0 L-22,-5 L20,-5 L45,-5 L45,-2 L20,-1 L12,3 L-12,3 L-16,13 L-22,13 L-19,3 L-42,7 Z" fill={body} />
            <ellipse cx="-31" cy="2" rx="6" ry="2.6" fill={stroke} stroke="none" />
            <rect x="-11" y="-13" width="22" height="5" rx="1" fill={dark} />
            <circle cx="-11" cy="-2" r="2.2" fill={mid} />
            <rect x="-2" y="3" width="9" height="9" rx="1" fill={dark} />
          </g>
        );

      case 'rifle_magnetico':
        return (
          <g>
            <path d="M-42,0 L-22,-6 L14,-6 L46,-6 L46,-2 L16,-2 L16,1 L46,1 L46,4 L14,4 L-12,4 L-16,13 L-23,13 L-20,3 L-42,7 Z" fill={body} />
            <rect x="18" y="-2" width="22" height="3" fill={mid} />
            <rect x="-10" y="-13" width="22" height="5" rx="1" fill={dark} />
          </g>
        );

      // ==================== ARMAS PESADAS & EXPLOSIVOS (10) ====================
      case 'lanca_foguetes':
        // RPG-7: narrow tube with rear flare cone, wooden middle heatguard, huge conical warhead front!
        return (
          <g>
            <path d="M-42,-4 L20,-4 L20,3 L-42,3 L-46,6 L-46,-7 Z" fill={body} />
            {/* Wooden center shroud */}
            <rect x="-16" y="-5" width="24" height="9" rx="1" fill={dark} />
            {/* Iconic RPG-7 bulbous warhead */}
            <path d="M20,-3 L30,-9 L46,-0.5 L30,8 L20,2 Z" fill={mid} />
            <rect x="-12" y="4" width="6" height="11" fill={dark} />
            <rect x="4" y="4" width="5" height="10" fill={dark} />
          </g>
        );

      case 'lanca_granadas':
        // Milkor MGL-140: huge 6-chamber revolving drum, stubby thick barrel, quad rail + skeleton stock
        return (
          <g>
            <path d="M-36,-2 L-18,-7 L-6,-7 L-4,-11 L10,-11 L12,-6 L36,-6 L36,2 L12,2 L10,9 L-6,9 L-8,3 L-18,3 L-22,12 L-29,12 L-25,3 L-36,7 Z" fill={body} />
            <circle cx="3" cy="-1" r="7.5" fill={dark} />
            <circle cx="0" cy="-3" r="1.8" fill={stroke} stroke="none" />
            <circle cx="6" cy="-3" r="1.8" fill={stroke} stroke="none" />
            <circle cx="3" cy="2" r="1.8" fill={stroke} stroke="none" />
          </g>
        );

      case 'lanca_granadas_compacto':
        // M79 "Thumper": classic wooden stock + break-action single fat short barrel + folded leaf sight
        return (
          <g>
            <path d="M-34,4 L-16,-4 L-2,-6 L28,-6 L28,2 L-2,2 L-14,10 L-32,13 Z" fill={body} />
            <rect x="0" y="-5" width="27" height="6" rx="1" fill={dark} />
            <rect x="-6" y="-11" width="5" height="5" fill={mid} />
            <path d="M-12,2 L-5,2 L-7,8 L-14,8 Z" fill="none" strokeWidth="1.5" />
          </g>
        );

      case 'lanca_misseis_teleguiado':
        // FIM-92 Stinger Homing Launcher: boxy green tube, chunky front optical seeker box + IFF antenna
        return (
          <g>
            <path d="M-42,-5 L34,-5 L34,5 L-42,5 L-46,8 L-46,-8 Z" fill={body} />
            {/* Front optical seeker housing + IFF antenna */}
            <rect x="14" y="-11" width="16" height="6" rx="1" fill={dark} />
            <line x1="25" y1="-11" x2="29" y2="-16" stroke={mid} strokeWidth="2" />
            <rect x="-12" y="5" width="7" height="12" fill={dark} />
            <rect x="6" y="5" width="12" height="7" rx="1" fill={dark} />
          </g>
        );

      case 'minigun':
        // M134 Vulcan Minigun: chainsaw rear handle, top carry bar, lower ammo drum, 6-barrel cluster
        return (
          <g>
            <path d="M-44,-2 L-36,-8 L-22,-8 L-18,-10 L6,-10 L10,-6 L10,8 L-18,8 L-26,6 L-44,6 Z" fill={body} />
            <path d="M-42,0 L-32,0 L-32,4 L-42,4 Z" fill="none" strokeWidth="1.8" />
            <path d="M-12,-10 L-12,-17 L-3,-17 L-3,-10" fill="none" stroke={body} strokeWidth="3.2" />
            <rect x="-15" y="-19" width="15" height="3.5" rx="1" fill={dark} />
            <rect x="-18" y="6" width="16" height="9" rx="2" fill={dark} />
            <rect x="10" y="-5" width="35" height="2.4" fill={body} />
            <rect x="10" y="-1.2" width="35" height="2.4" fill={body} />
            <rect x="10" y="2.6" width="35" height="2.4" fill={body} />
            <rect x="22" y="-6.5" width="3.5" height="13" fill={dark} />
            <rect x="38" y="-6.5" width="3.5" height="13" fill={dark} />
          </g>
        );

      case 'arauto_da_viuva':
        // Widowmaker: angular sci-fi Republic plasma minigun, glowing energy drum, vented plasma shroud
        return (
          <g>
            <path d="M-42,-3 L-28,-11 L8,-11 L14,-6 L14,8 L-16,8 L-28,5 L-42,5 Z" fill={body} />
            <path d="M-12,-11 L-12,-18 L0,-18 L2,-11" fill="none" stroke={mid} strokeWidth="3" />
            <circle cx="-8" cy="11" r="6" fill={dark} />
            <rect x="14" y="-6" width="32" height="3" fill={mid} />
            <rect x="14" y="-1.5" width="32" height="3" fill={body} />
            <rect x="14" y="3" width="32" height="3" fill={mid} />
            <polygon points="24,-8 30,-8 28,8 22,8" fill={dark} />
            <polygon points="38,-8 44,-8 42,8 36,8" fill={dark} />
          </g>
        );

      case 'canhao_eletrico':
        // Electromagnetic Railgun: boxy rear capacitor + split parallel magnetic rails with open gap
        return (
          <g>
            <path d="M-42,-2 L-22,-8 L14,-8 L45,-6 L45,-1 L16,-1 L16,2 L45,2 L45,6 L14,6 L-12,6 L-17,14 L-25,14 L-21,5 L-42,7 Z" fill={body} />
            <rect x="16" y="-1.5" width="24" height="4" fill={dark} />
            <rect x="-12" y="-13" width="20" height="5" fill={dark} />
          </g>
        );

      case 'lanca_fogos_artificio':
        // Firework Launcher: fat patriotic RPG tube with striped firework cone sticking out front!
        return (
          <g>
            <path d="M-40,-6 L18,-6 L18,5 L-40,5 L-44,8 L-44,-9 Z" fill={body} />
            <line x1="-22" y1="-6" x2="-22" y2="5" stroke={dark} strokeWidth="3" />
            <line x1="-6" y1="-6" x2="-6" y2="5" stroke={dark} strokeWidth="3" />
            <path d="M18,-5 L32,-9 L46,0 L32,9 L18,5 Z" fill={mid} />
            <rect x="-10" y="5" width="6" height="10" fill={dark} />
            <rect x="6" y="5" width="5" height="9" fill={dark} />
          </g>
        );

      case 'lanca_pem_compacto':
        // Compact EMP Launcher (M320 GLM): compact launcher + glowing underbarrel EMP capacitor cylinder
        return (
          <g>
            <path d="M-34,-2 L-16,-7 L28,-7 L28,2 L8,2 L-10,3 L-14,14 L-22,14 L-18,3 L-34,5 Z" fill={body} />
            {/* Underbarrel EMP capacitor */}
            <rect x="6" y="2" width="18" height="7" rx="3" fill={dark} />
            <rect x="-4" y="-12" width="12" height="5" rx="1" fill={dark} />
          </g>
        );

      case 'admin_minigun':
        // Owner Hyper-Minigun: massive twin-drum 8-barrel hyper-gatling with armored shroud + halo ring
        return (
          <g>
            <path d="M-45,-3 L-36,-11 L10,-11 L14,-7 L14,9 L-18,9 L-28,6 L-45,6 Z" fill={body} />
            <path d="M-14,-11 L-14,-18 L2,-18 L2,-11" fill="none" stroke={mid} strokeWidth="3.4" />
            <circle cx="-12" cy="11" r="7" fill={dark} />
            <circle cx="0" cy="11" r="7" fill={mid} />
            <rect x="14" y="-7" width="34" height="2.6" fill={mid} />
            <rect x="14" y="-2.5" width="34" height="2.6" fill={body} />
            <rect x="14" y="2" width="34" height="2.6" fill={body} />
            <rect x="14" y="6.5" width="34" height="2.6" fill={mid} />
            <rect x="26" y="-9" width="4" height="19" fill={dark} />
            <rect x="40" y="-9" width="4" height="19" fill={dark} />
          </g>
        );

      case 'lanca_chamas':
        return (
          <g>
            <path d="M-40,-4 L-18,-8 L20,-8 L36,-4 L36,2 L20,4 L-14,4 L-18,14 L-25,14 L-21,4 L-40,7 Z" fill={body} />
            <rect x="-6" y="4" width="18" height="11" rx="3" fill={dark} />
            <circle cx="40" cy="-1" r="4.5" fill={mid} />
          </g>
        );

      // ==================== ARREMESSÁVEIS (7) ====================
      case 'bomba_adesiva':
        return (
          <g>
            <rect x="-16" y="-11" width="32" height="22" rx="3" fill={body} />
            <rect x="-11" y="-6" width="12" height="12" rx="1.5" fill={dark} />
            <circle cx="8" cy="-3" r="3" fill={mid} />
            <line x1="12" y1="-11" x2="14" y2="-20" stroke={mid} strokeWidth="2.4" />
          </g>
        );

      case 'granada_fragmentacao':
        return (
          <g>
            <ellipse cx="0" cy="3" rx="13" ry="15" fill={body} />
            <rect x="-5" y="-16" width="10" height="6" rx="1" fill={dark} />
            <path d="M5,-14 L13,-8 L11,2" fill="none" stroke={mid} strokeWidth="2.4" />
            <line x1="-11" y1="3" x2="11" y2="3" stroke={dark} strokeWidth="2" />
            <line x1="0" y1="-10" x2="0" y2="16" stroke={dark} strokeWidth="2" />
          </g>
        );

      case 'granada_fumaca':
        return (
          <g>
            <rect x="-9" y="-14" width="18" height="28" rx="3" fill={body} />
            <rect x="-9" y="-4" width="18" height="8" fill={mid} />
            <rect x="-5" y="-19" width="10" height="5" fill={dark} />
            <circle cx="8" cy="-16" r="3.5" fill="none" stroke={mid} strokeWidth="2" />
          </g>
        );

      case 'mina_proximidade':
        return (
          <g>
            <ellipse cx="0" cy="6" rx="20" ry="7" fill={body} />
            <ellipse cx="0" cy="1" rx="14" ry="5" fill={dark} />
            <circle cx="0" cy="-2" r="4" fill={mid} />
          </g>
        );

      case 'coquetel_molotov':
        return (
          <g>
            <path d="M-9,-2 L-5,-12 L5,-12 L9,-2 L9,15 L-9,15 Z" fill={body} />
            <rect x="-8" y="3" width="16" height="10" fill={mid} />
            <path d="M0,-12 Q6,-18 2,-23 Q-4,-19 0,-12 Z" fill={mid} />
          </g>
        );

      case 'granada_pem':
        return (
          <g>
            <rect x="-10" y="-14" width="20" height="28" rx="5" fill={body} />
            <rect x="-12" y="-6" width="24" height="12" rx="2" fill={dark} />
            <circle cx="0" cy="0" r="4" fill={mid} />
          </g>
        );

      case 'granada_cacho':
        return (
          <g>
            <circle cx="0" cy="3" r="14" fill={body} />
            <circle cx="-7" cy="2" r="4" fill={dark} />
            <circle cx="7" cy="2" r="4" fill={dark} />
            <circle cx="0" cy="9" r="4" fill={dark} />
            <rect x="-5" y="-15" width="10" height="5" fill={dark} />
          </g>
        );

      default:
        return assertNever(id);
    }
  };

  return (
    <g
      stroke={stroke}
      strokeWidth="2.05"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {renderById(weapon.id)}
    </g>
  );
};

interface KratosWeaponSilhouetteProps {
  id: KratosWeaponId;
  level?: number;
  active?: boolean;
}

export const KratosWeaponSilhouette: React.FC<KratosWeaponSilhouetteProps> = ({
  id,
  level = 1,
  active = false,
}) => {
  const stroke = '#09090b';
  const isUpgraded = level >= 3;
  const isMax = level >= 4;

  const renderKratosWeapon = () => {
    switch (id) {
      case 'leviathan_axe': {
        const blade = active ? '#bae6fd' : '#7dd3fc';
        const runeGlow = isUpgraded ? '#38bdf8' : '#0ea5e9';
        const trim = isMax ? '#facc15' : isUpgraded ? '#cbd5e1' : '#94a3b8';
        const wood = '#7c3f1d';
        return (
          <g>
            {/* Curved Nordic shaft */}
            <path
              d="M-34,12 Q-6,4 18,-8 L22,-4 Q-4,8 -31,17 Z"
              fill={wood}
            />
            {/* Pommel */}
            <path d="M-36,11 L-30,17 L-37,20 L-41,15 Z" fill={trim} />
            {/* Axe head + crescent frost blade */}
            <path
              d="M12,-10 L24,-18 C32,-10 35,3 27,13 L13,6 C17,1 16,-4 12,-10 Z"
              fill={blade}
            />
            {/* Collar & gold rune crest */}
            <rect x="13" y="-12" width="7" height="10" rx="1.5" transform="rotate(-24 16 -7)" fill={trim} />
            {/* Frost runes etched in blade */}
            <path
              d="M21,-9 L27,-2 L24,6 M22,-1 L29,-1"
              fill="none"
              stroke={runeGlow}
              strokeWidth="1.8"
            />
            {isMax && (
              <circle cx="17" cy="-8" r="2.2" fill="#facc15" stroke={stroke} strokeWidth="1" />
            )}
          </g>
        );
      }

      case 'blades_of_chaos': {
        const steel = active ? '#fed7aa' : '#cbd5e1';
        const ember = isUpgraded ? '#ff5a1f' : '#ea580c';
        const gold = isMax ? '#facc15' : '#d97706';
        return (
          <g>
            {/* Chain arcs */}
            <path
              d="M-36,12 Q-24,18 -14,9"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2.4"
              strokeDasharray="3 2"
            />
            <path
              d="M-34,-8 Q-22,-14 -12,-5"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2.4"
              strokeDasharray="3 2"
            />
            {/* Upper blade */}
            <g transform="translate(2,-4) rotate(-14)">
              <rect x="-15" y="-2.2" width="11" height="4.4" rx="1" fill="#451a03" />
              <path d="M-4,-6 L2,-5 L0,5 L-4,6 Z" fill={gold} />
              <path
                d="M1,-4 L20,-7 L32,-2 L26,4 L18,3 L12,6 L1,4 Z"
                fill={steel}
              />
              <line x1="5" y1="0" x2="24" y2="-1" stroke={ember} strokeWidth="2.2" />
            </g>
            {/* Lower crossed blade */}
            <g transform="translate(4,6) rotate(14)">
              <rect x="-15" y="-2.2" width="11" height="4.4" rx="1" fill="#451a03" />
              <path d="M-4,-6 L2,-5 L0,5 L-4,6 Z" fill={gold} />
              <path
                d="M1,-4 L20,-7 L32,-2 L26,4 L18,3 L12,6 L1,4 Z"
                fill={steel}
              />
              <line x1="5" y1="0" x2="24" y2="-1" stroke={ember} strokeWidth="2.2" />
            </g>
          </g>
        );
      }

      case 'draupnir_spear': {
        const gold = isMax ? '#fde047' : '#fbbf24';
        const shaft = isUpgraded ? '#d97706' : '#92400e';
        const tip = active ? '#fef9c3' : '#e2e8f0';
        return (
          <g>
            {/* Red Spartan sash banner */}
            <path d="M2,1 L10,1 L7,14 L-1,11 Z" fill="#dc2626" />
            {/* Long golden shaft */}
            <rect x="-38" y="-2" width="54" height="4" rx="1.5" fill={shaft} />
            {/* Draupnir ring & buttcap */}
            <circle cx="-39" cy="0" r="3.4" fill={gold} />
            <circle cx="8" cy="0" r="3.2" fill={gold} />
            {/* Slender spearhead */}
            <path d="M15,-4.5 L42,0 L15,4.5 L12,0 Z" fill={tip} />
            <line x1="16" y1="0" x2="36" y2="0" stroke={gold} strokeWidth="1.6" />
          </g>
        );
      }

      case 'blade_of_olympus': {
        const blade = active ? '#dbeafe' : '#93c5fd';
        const aura = isUpgraded ? '#38bdf8' : '#2563eb';
        const gold = '#f59e0b';
        return (
          <g>
            {/* Hilt & pommel */}
            <circle cx="-36" cy="0" r="3.6" fill={gold} />
            <rect x="-33" y="-2.5" width="14" height="5" rx="1" fill="#78350f" />
            {/* Winged Olympian crossguard */}
            <path d="M-20,-13 L-13,-5 L-13,5 L-20,13 L-11,4 L-11,-4 Z" fill={gold} />
            <circle cx="-15" cy="0" r="2.8" fill={aura} />
            {/* Broad celestial blade */}
            <path
              d="M-12,-6 L26,-5 L42,0 L26,5 L-12,6 Z"
              fill={blade}
            />
            <line x1="-9" y1="0" x2="33" y2="0" stroke={aura} strokeWidth="2.8" />
            {isMax && (
              <line x1="-6" y1="0" x2="31" y2="0" stroke="#ffffff" strokeWidth="1.1" />
            )}
          </g>
        );
      }
    }
  };

  return (
    <g
      stroke={stroke}
      strokeWidth="1.9"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {renderKratosWeapon()}
    </g>
  );
};

export const KratosWeaponIconSvg: React.FC<
  KratosWeaponSilhouetteProps & { className?: string }
> = ({ id, level = 1, active = true, className = 'w-16 h-8' }) => (
  <svg viewBox="-46 -22 94 44" className={className}>
    <KratosWeaponSilhouette id={id} level={level} active={active} />
  </svg>
);

