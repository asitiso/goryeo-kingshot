import React from 'react';
import type { GovernorGearSlot, ItemRarity, MealTier } from '../types';
import { AssetImg } from './AssetImg';

export const RARITY_FRAME_STYLE: Record<
  ItemRarity,
  { border: string; bg: string; badgeBg: string; badgeText: string; label: string; glow: string }
> = {
  uncommon: {
    border: 'border-[#2ea843]',
    bg: 'from-[#e9f9eb] via-[#c7eccb] to-[#8fd198]',
    badgeBg: 'bg-[#248732]',
    badgeText: 'text-[#f2fff4]',
    label: '고급',
    glow: 'shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_0_#1a5c23]',
  },
  rare: {
    border: 'border-[#2f7de1]',
    bg: 'from-[#eaf4ff] via-[#c4dfff] to-[#8bbcf5]',
    badgeBg: 'bg-[#2362b8]',
    badgeText: 'text-[#eef6ff]',
    label: '희귀',
    glow: 'shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_0_#16407a]',
  },
  epic: {
    border: 'border-[#8b46d9]',
    bg: 'from-[#f5ecff] via-[#dec8fa] to-[#b98ff0]',
    badgeBg: 'bg-[#6f2db8]',
    badgeText: 'text-[#faf2ff]',
    label: '영웅',
    glow: 'shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_0_#4c1c80]',
  },
  legendary: {
    border: 'border-[#e59b12]',
    bg: 'from-[#fff8df] via-[#fde199] to-[#f2b841]',
    badgeBg: 'bg-[#b56a0e]',
    badgeText: 'text-[#fff7df]',
    label: '전설',
    glow: 'shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_#7d4306]',
  },
  mythic: {
    border: 'border-[#d93232]',
    bg: 'from-[#ffecec] via-[#f9bebe] to-[#e56e6e]',
    badgeBg: 'bg-[#b01f1f]',
    badgeText: 'text-[#fff1f1]',
    label: '신화',
    glow: 'shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_#6e1111]',
  },
};

export const GovernorGearSvg: React.FC<{ slot: GovernorGearSlot; className?: string }> = ({
  slot,
  className = 'w-9 h-9',
}) => {
  switch (slot) {
    case 'helm': // 관모 (기병)
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M10 30c0-11 6-18 14-18s14 7 14 18l3 4H7l3-4z" fill="#5b6e87" stroke="#361c0a" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M16 14c3-5 13-5 16 0" stroke="#ffd95e" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 6v7" stroke="#e03a2f" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="9" y="29" width="30" height="5" rx="2.5" fill="#e6a82e" stroke="#361c0a" strokeWidth="2.4" />
          <circle cx="24" cy="22" r="3" fill="#ffd95e" stroke="#361c0a" strokeWidth="2" />
        </svg>
      );
    case 'necklace': // 호부 (기병)
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M14 10c0 9 4 14 10 14s10-5 10-14" stroke="#d99a26" strokeWidth="3" strokeLinecap="round" />
          <rect x="15" y="20" width="18" height="20" rx="5" fill="#f5c642" stroke="#361c0a" strokeWidth="2.6" />
          <path d="M20 26h8M20 31h8M24 23v12" stroke="#7d3f04" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="18" r="3" fill="#d9382b" stroke="#361c0a" strokeWidth="2" />
        </svg>
      );
    case 'ring': // 반지 (궁병)
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="24" cy="28" r="11" stroke="#e8aa25" strokeWidth="5" />
          <circle cx="24" cy="28" r="11" stroke="#361c0a" strokeWidth="2.2" />
          <polygon points="24,9 31,16 24,22 17,16" fill="#46c2e8" stroke="#361c0a" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M24 11l3 5-3 4" fill="#a8ebff" />
        </svg>
      );
    case 'sword': // 시계 (궁병 — 혼천 시계)
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="20" y="6" width="8" height="5" rx="2" fill="#e6a82e" stroke="#361c0a" strokeWidth="2.2" />
          <circle cx="24" cy="27" r="14" fill="#f7c84d" stroke="#361c0a" strokeWidth="2.8" />
          <circle cx="24" cy="27" r="10" fill="#fff6df" stroke="#8a5216" strokeWidth="2" />
          <path d="M24 20v7l5 3" stroke="#361c0a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="27" r="2" fill="#d9382b" />
        </svg>
      );
    case 'armor': // 도포 (보병)
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M16 10l8 5 8-5 8 7-4 8-4-2v17H16V23l-4 2-4-8 8-7z" fill="#3a7a9e" stroke="#361c0a" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M18 11l6 10 6-10" stroke="#ffd95e" strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="16" y="25" width="16" height="4.5" fill="#e6a82e" stroke="#361c0a" strokeWidth="2.2" />
        </svg>
      );
    case 'belt': // 바지 (보병)
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M13 10h22l3 29h-10l-4-15-4 15H10l3-29z" fill="#6b4e35" stroke="#361c0a" strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="12" y="10" width="24" height="5.5" rx="1.5" fill="#e6a82e" stroke="#361c0a" strokeWidth="2.2" />
          <rect x="21" y="9.5" width="6" height="6.5" rx="1" fill="#ffd95e" stroke="#361c0a" strokeWidth="2" />
        </svg>
      );
  }
};

export const CharmGemSvg: React.FC<{ level: number; className?: string }> = ({
  level,
  className = 'w-6 h-6',
}) => {
  const palette =
    level >= 5
      ? { main: '#e84141', light: '#ffaaaa' }
      : level >= 4
      ? { main: '#f2a91d', light: '#ffea9e' }
      : level >= 3
      ? { main: '#9654e3', light: '#dfc4ff' }
      : level >= 2
      ? { main: '#3890e8', light: '#b8dcff' }
      : { main: '#39b854', light: '#b4f2be' };
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none">
      <polygon
        points="18,3 31,12 26,31 10,31 5,12"
        fill={palette.main}
        stroke="#361c0a"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <polygon points="18,6 26,13 18,24 10,13" fill={palette.light} opacity="0.65" />
      <path d="M18 3v28M5 12h26" stroke="#361c0a" strokeWidth="1.2" opacity="0.35" />
    </svg>
  );
};

export const MealTierSvg: React.FC<{ tier: MealTier; className?: string }> = ({
  tier,
  className = 'w-9 h-9',
}) => {
  if (tier === 'gruel') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <ellipse cx="24" cy="24" rx="15" ry="6" fill="#e8dfc8" stroke="#361c0a" strokeWidth="2.4" />
        <path d="M9 24c0 9 6.5 14 15 14s15-5 15-14" fill="#9c6a3c" stroke="#361c0a" strokeWidth="2.6" />
        <path d="M16 38h16" stroke="#361c0a" strokeWidth="3" strokeLinecap="round" />
        <path d="M19 15c0-3 2-3 2-6M27 15c0-3 2-3 2-6" stroke="#8a6e52" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (tier === 'standard') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <path d="M11 23c2-8 24-8 26 0" fill="#fff9ea" stroke="#361c0a" strokeWidth="2.4" />
        <circle cx="19" cy="20" r="1.4" fill="#8b4d2e" />
        <circle cx="25" cy="18" r="1.4" fill="#6b8e3e" />
        <circle cx="29" cy="21" r="1.4" fill="#8b4d2e" />
        <path d="M9 23h30c0 9-6.5 15-15 15S9 32 9 23z" fill="#c78338" stroke="#361c0a" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M16 38h16" stroke="#361c0a" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <path d="M12 20c3-7 21-7 24 0" fill="#f58a38" stroke="#361c0a" strokeWidth="2.4" />
      <circle cx="18" cy="19" r="3" fill="#4eb855" stroke="#361c0a" strokeWidth="1.8" />
      <circle cx="26" cy="17" r="3.2" fill="#e04838" stroke="#361c0a" strokeWidth="1.8" />
      <circle cx="31" cy="20" r="2.6" fill="#ffd95e" stroke="#361c0a" strokeWidth="1.8" />
      <path d="M8 22h32l-3 14H11L8 22z" fill="#5e3a20" stroke="#361c0a" strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="7" y="20" width="34" height="4" rx="2" fill="#e8aa25" stroke="#361c0a" strokeWidth="2.2" />
      <path d="M18 11c0-3 2-3 2-5M25 10c0-3 2-3 2-5M31 11c0-3 2-3 2-5" stroke="#d96b27" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};

export const CookhousePotSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="none">
    <path d="M7 15h22l-2 13H9L7 15z" fill="#52321b" stroke="#361c0a" strokeWidth="2.4" strokeLinejoin="round" />
    <rect x="5" y="13" width="26" height="4" rx="2" fill="#e6a82e" stroke="#361c0a" strokeWidth="2" />
    <path d="M14 9c0-2 1.5-2.5 1.5-4.5M21 9c0-2 1.5-2.5 1.5-4.5" stroke="#d96b27" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const ITEM_ASSET_MAP: Record<string, string> = {
  chest_rice: 'icon_rice',
  chest_wood: 'icon_wood',
  chest_stone: 'icon_stone',
  chest_iron: 'icon_iron',
  chest_eunbyeong: 'icon_eunbyeong',
  celadon_box: 'icon_celadon',
  recruit_token: 'icon_chest',
  mythic_gear_chest: 'icon_chest',
};

export const BagItemIcon: React.FC<{ itemId: string; alt: string; className?: string }> = ({
  itemId,
  alt,
  className = 'w-8 h-8',
}) => {
  if (ITEM_ASSET_MAP[itemId]) {
    return <AssetImg assetKey={ITEM_ASSET_MAP[itemId]} alt={alt} className={className + ' object-contain drop-shadow'} />;
  }

  // Crisp Kingshot cartoon SVG icons for non-PNG items
  switch (itemId) {
    case 'speedup_1m':
    case 'speedup_5m':
    case 'speedup_15m':
    case 'speedup_60m': {
      const fill =
        itemId === 'speedup_60m'
          ? '#f5b82e'
          : itemId === 'speedup_15m'
          ? '#9c54e8'
          : itemId === 'speedup_5m'
          ? '#3b8ee8'
          : '#38b850';
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <circle cx="20" cy="21" r="14" fill={fill} stroke="#361c0a" strokeWidth="2.6" />
          <circle cx="20" cy="21" r="10" fill="#fff7e2" stroke="#361c0a" strokeWidth="1.8" />
          <path d="M16 16l6 5-6 5M22 16l6 5-6 5" stroke="#361c0a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="16" y="3" width="8" height="4" rx="1.5" fill="#e6a82e" stroke="#361c0a" strokeWidth="2" />
        </svg>
      );
    }
    case 'stamina_tonic':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <rect x="16" y="5" width="8" height="5" rx="1.5" fill="#d99a26" stroke="#361c0a" strokeWidth="2.2" />
          <path d="M15 10h10l5 10c2 5-1 14-10 14S8 25 10 20l5-10z" fill="#3cc45a" stroke="#361c0a" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M14 23h12" stroke="#b6f7c2" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M20 18v10M15 23h10" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'peace_shield_8h':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <path d="M20 5l13 5v10c0 8-5.5 13-13 16-7.5-3-13-8-13-16V10l13-5z" fill="#46aee8" stroke="#361c0a" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M20 10l8 3v6c0 5-3.5 8.5-8 10.5-4.5-2-8-5.5-8-10.5v-6l8-3z" fill="#c7eeff" />
          <path d="M16 20l3 3 6-6" stroke="#186096" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'atk_scroll_10':
    case 'def_scroll_10': {
      const isAtk = itemId === 'atk_scroll_10';
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <rect x="8" y="8" width="24" height="24" rx="4" fill={isAtk ? '#e85243' : '#3a86d9'} stroke="#361c0a" strokeWidth="2.6" />
          <rect x="11" y="11" width="18" height="18" rx="2" fill="#fff3d6" stroke="#361c0a" strokeWidth="1.6" />
          {isAtk ? (
            <path d="M15 25l10-10M21 15h4v4M15 21l4 4" stroke="#b82418" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path d="M20 14l6 2.5v4.5c0 3.5-2.5 5.5-6 7-3.5-1.5-6-3.5-6-7v-4.5L20 14z" fill="#2f7de1" stroke="#361c0a" strokeWidth="1.8" />
          )}
        </svg>
      );
    }
    case 'relocate_scroll':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <path d="M7 11l9-3 8 3 9-3v21l-9 3-8-3-9 3V11z" fill="#f7e2b5" stroke="#361c0a" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M16 8v21M24 11v21" stroke="#b08245" strokeWidth="1.8" />
          <circle cx="20" cy="19" r="4" fill="#d9382b" stroke="#361c0a" strokeWidth="2" />
        </svg>
      );
    case 'silk':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <rect x="7" y="14" width="26" height="14" rx="5" fill="#e85874" stroke="#361c0a" strokeWidth="2.5" />
          <path d="M13 14v14M20 14v14M27 14v14" stroke="#ffd4de" strokeWidth="2.2" />
          <path d="M9 12c5-4 17-4 22 0" stroke="#ffd95e" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'alloy':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <polygon points="10,27 16,13 30,13 24,27" fill="#9fb0c2" stroke="#361c0a" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="14,31 20,17 34,17 28,31" fill="#d8e3ed" stroke="#361c0a" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M21 20h7" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'charm_design':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <rect x="7" y="8" width="26" height="24" rx="3" fill="#2e73b8" stroke="#361c0a" strokeWidth="2.5" />
          <polygon points="20,12 27,18 24,27 16,27 13,18" fill="#7ee3ff" stroke="#ffffff" strokeWidth="1.8" />
        </svg>
      );
    case 'charm_guide':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <rect x="9" y="6" width="22" height="28" rx="3" fill="#8b46d9" stroke="#361c0a" strokeWidth="2.5" />
          <rect x="13" y="10" width="14" height="20" rx="1.5" fill="#f7e8ff" />
          <polygon points="20,14 24,19 20,25 16,19" fill="#d954b8" stroke="#361c0a" strokeWidth="1.6" />
        </svg>
      );
    case 'forgehammer':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <path d="M12 29l12-12" stroke="#8a5223" strokeWidth="5" strokeLinecap="round" />
          <path d="M12 29l12-12" stroke="#361c0a" strokeWidth="2" strokeLinecap="round" />
          <rect x="18" y="8" width="15" height="9" rx="2.5" transform="rotate(35 25 12)" fill="#7d8ea1" stroke="#361c0a" strokeWidth="2.5" />
        </svg>
      );
    case 'silver_key':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <circle cx="14" cy="20" r="6" fill="#dce6f0" stroke="#361c0a" strokeWidth="2.5" />
          <path d="M20 20h13M28 20v5M32 20v4" stroke="#361c0a" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'universal_shard':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <polygon points="20,5 24,15 35,16 26,23 29,34 20,28 11,34 14,23 5,16 16,15" fill="#ffd447" stroke="#361c0a" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case 'vip_points_200':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <path d="M7 28L10 13l10 7 10-7 3 15H7z" fill="#f7be38" stroke="#361c0a" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="8" y="28" width="24" height="5" rx="2" fill="#d4890d" stroke="#361c0a" strokeWidth="2.2" />
        </svg>
      );
    case 'conquest_manual':
    case 'expedition_manual':
    case 'xp_book': {
      const cover =
        itemId === 'expedition_manual' ? '#2e6ec4' : itemId === 'conquest_manual' ? '#c93c2b' : '#b87628';
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <rect x="9" y="7" width="22" height="26" rx="3" fill={cover} stroke="#361c0a" strokeWidth="2.5" />
          <path d="M14 7v26" stroke="#361c0a" strokeWidth="2" />
          <path d="M18 15h9M18 20h9M18 25h6" stroke="#fff4d4" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    }
    default:
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <polygon points="20,6 32,14 28,32 12,32 8,14" fill="#f0b63a" stroke="#361c0a" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="20" cy="20" r="4" fill="#fff6df" />
        </svg>
      );
  }
};

/** Custom Kingdom Rush-tone vector emblems for the 5 Kingshot Governor Decrees */
export const DecreeEmblemSvg: React.FC<{ decreeId: string; className?: string }> = ({
  decreeId,
  className = 'w-11 h-11',
}) => {
  switch (decreeId) {
    case 'urgent_mobilization':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="dec_gold_bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f5c95c" />
              <stop offset="100%" stopColor="#b87314" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#dec_gold_bg)" stroke="#5c2f0a" strokeWidth="3.5" />
          <rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke="#fff3c4" strokeWidth="1.5" opacity="0.6" />
          {/* Resource sack & wheat */}
          <path d="M22 25 C17 31, 15 44, 21 50 C25 53, 39 53, 43 50 C49 44, 47 31, 42 25 Z" fill="#8b5426" stroke="#3b1d07" strokeWidth="2.8" />
          <path d="M25 18 L39 18 L36 25 L28 25 Z" fill="#c9853b" stroke="#3b1d07" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="25" y="23" width="14" height="4" rx="2" fill="#ffd95e" stroke="#3b1d07" strokeWidth="2" />
          <circle cx="32" cy="39" r="7" fill="#ffd95e" stroke="#5c2f0a" strokeWidth="2.2" />
          <text x="32" y="42.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#5c2f0a">稅</text>
        </svg>
      );
    case 'double_time':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="dec_build_bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6ed4a4" />
              <stop offset="100%" stopColor="#1e7a52" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#dec_build_bg)" stroke="#144d33" strokeWidth="3.5" />
          <rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke="#d1fae5" strokeWidth="1.5" opacity="0.6" />
          {/* Builder hammer & speed chevron */}
          <path d="M24 46 L38 28" stroke="#6b3b12" strokeWidth="6" strokeLinecap="round" />
          <path d="M24 46 L38 28" stroke="#b97535" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="30" y="16" width="18" height="11" rx="3" transform="rotate(35 39 21)" fill="#e2e8f0" stroke="#2d1b0e" strokeWidth="2.5" />
          <path d="M16 26 L23 19 L30 26" fill="none" stroke="#ffe57f" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 34 L23 27 L30 34" fill="none" stroke="#ffe57f" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'festivities':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="dec_fest_bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff9e66" />
              <stop offset="100%" stopColor="#c44522" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#dec_fest_bg)" stroke="#611c0a" strokeWidth="3.5" />
          <rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke="#ffe4c4" strokeWidth="1.5" opacity="0.6" />
          {/* Goryeo festival lantern */}
          <line x1="32" y1="10" x2="32" y2="17" stroke="#ffd95e" strokeWidth="3" strokeLinecap="round" />
          <rect x="25" y="16" width="14" height="4" rx="1.5" fill="#ffd95e" stroke="#4a1d08" strokeWidth="2" />
          <ellipse cx="32" cy="33" rx="13" ry="14" fill="#ffdf73" stroke="#591c08" strokeWidth="2.8" />
          <path d="M32 19 C26 26, 26 40, 32 47 M32 19 C38 26, 38 40, 32 47" fill="none" stroke="#d95b26" strokeWidth="2" />
          <rect x="25" y="45" width="14" height="4" rx="1.5" fill="#ffd95e" stroke="#4a1d08" strokeWidth="2" />
          <line x1="32" y1="49" x2="32" y2="55" stroke="#ffd95e" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'productivity_day':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="dec_prod_bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93d64b" />
              <stop offset="100%" stopColor="#3e821b" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#dec_prod_bg)" stroke="#244d0e" strokeWidth="3.5" />
          <rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke="#ecfccb" strokeWidth="1.5" opacity="0.6" />
          {/* Golden harvest sheaf + x2 sun */}
          <circle cx="44" cy="19" r="7" fill="#ffe66d" stroke="#7c4700" strokeWidth="2" />
          <path d="M26 50 L32 18 L38 50" fill="none" stroke="#ffd24d" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="26" cy="28" rx="4.5" ry="2.8" transform="rotate(-35 26 28)" fill="#ffe066" stroke="#663c06" strokeWidth="1.8" />
          <ellipse cx="38" cy="28" rx="4.5" ry="2.8" transform="rotate(35 38 28)" fill="#ffe066" stroke="#663c06" strokeWidth="1.8" />
          <ellipse cx="24" cy="36" rx="4.5" ry="2.8" transform="rotate(-35 24 36)" fill="#ffe066" stroke="#663c06" strokeWidth="1.8" />
          <ellipse cx="40" cy="36" rx="4.5" ry="2.8" transform="rotate(35 40 36)" fill="#ffe066" stroke="#663c06" strokeWidth="1.8" />
          <rect x="23" y="41" width="18" height="5" rx="2" fill="#b85a1c" stroke="#4a2007" strokeWidth="2" />
        </svg>
      );
    case 'military_mobilization':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="dec_mil_bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e86452" />
              <stop offset="100%" stopColor="#8c1d18" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#dec_mil_bg)" stroke="#4d0d0a" strokeWidth="3.5" />
          <rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke="#fecaca" strokeWidth="1.5" opacity="0.6" />
          {/* Crossed Goryeo sabers & shield */}
          <path d="M18 46 L46 18" stroke="#f8fafc" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M46 46 L18 18" stroke="#f8fafc" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M32 16 L44 21 L42 36 C41 43, 36 48, 32 50 C28 48, 23 43, 22 36 L20 21 Z" fill="#ffd24d" stroke="#522607" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M32 22 L38 25 L37 35 C36 39, 34 42, 32 43 C30 42, 28 39, 27 35 L26 25 Z" fill="#c83728" />
        </svg>
      );
  }
};

/** Custom Kingshot Activity Treasure Chest SVG (locked / claimable / claimed) */
export const TreasureChestSvg: React.FC<{
  state: 'locked' | 'claimable' | 'claimed';
  className?: string;
}> = ({ state, className = 'w-9 h-9' }) => {
  const isClaimable = state === 'claimable';
  const isClaimed = state === 'claimed';
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {isClaimable && (
        <circle cx="24" cy="24" r="21" fill="#ffe066" opacity="0.38" />
      )}
      {/* Chest base */}
      <rect
        x="7"
        y="21"
        width="34"
        height="19"
        rx="4"
        fill={isClaimed ? '#9b7b58' : isClaimable ? '#b8621b' : '#7b5535'}
        stroke="#3b1d07"
        strokeWidth="2.5"
      />
      {/* Chest lid */}
      <path
        d={isClaimed ? 'M7 18 L11 9 L37 9 L41 18 Z' : 'M7 22 C7 13, 12 10, 24 10 C36 10, 41 13, 41 22 Z'}
        fill={isClaimed ? '#b8946a' : isClaimable ? '#e68c28' : '#966b43'}
        stroke="#3b1d07"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Golden metal straps */}
      <rect x="13" y="11" width="4" height="29" fill={isClaimable ? '#ffe26a' : '#c9a059'} stroke="#3b1d07" strokeWidth="1.4" />
      <rect x="31" y="11" width="4" height="29" fill={isClaimable ? '#ffe26a' : '#c9a059'} stroke="#3b1d07" strokeWidth="1.4" />
      {/* Center lock */}
      <rect x="20" y="19" width="8" height="8" rx="2" fill={isClaimable ? '#fff199' : '#d6b066'} stroke="#3b1d07" strokeWidth="1.8" />
      <circle cx="24" cy="23" r="1.5" fill="#3b1d07" />
      {isClaimed && (
        <g>
          <circle cx="37" cy="36" r="8" fill="#2ea84e" stroke="#ffffff" strokeWidth="2" />
          <path d="M33.5 36 L36 38.8 L40.8 33.5" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
};
