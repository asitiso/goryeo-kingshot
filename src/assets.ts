export interface AssetEntry {
  webp: string;
  png: string;
  label: string;
}

export const ASSETS: Record<string, AssetEntry> = {
  // Title & Backgrounds
  title_key_art: {
    webp: '/assets/title/key-art.webp',
    png: '/assets/title/key-art.png',
    label: '킹샷 고려 타이틀',
  },
  bg_town_map: {
    webp: '/assets/backgrounds/town-map.webp',
    png: '/assets/backgrounds/town-map.png',
    label: '개경 성채 영지',
  },
  bg_defense_road: {
    webp: '/assets/backgrounds/defense-road.webp',
    png: '/assets/backgrounds/defense-road.png',
    label: '성문 웨이브 방어전',
  },
  bg_world_map: {
    webp: '/assets/backgrounds/world-map-bg.webp',
    png: '/assets/backgrounds/world-map-bg.png',
    label: '고려 5도 양계 월드맵',
  },

  // Buildings (transparent _alpha sprites)
  building_town_center: {
    webp: '/assets/buildings/town-center_alpha.webp',
    png: '/assets/buildings/town-center_alpha.png',
    label: '황성 관아',
  },
  building_royal_palace: {
    webp: '/assets/buildings/royal-palace_alpha.webp',
    png: '/assets/buildings/royal-palace_alpha.png',
    label: '개경 만월대 왕성',
  },
  building_watchtower: {
    webp: '/assets/buildings/watchtower_alpha.webp',
    png: '/assets/buildings/watchtower_alpha.png',
    label: '성문 망루',
  },
  building_barracks: {
    webp: '/assets/buildings/barracks_alpha.webp',
    png: '/assets/buildings/barracks_alpha.png',
    label: '신보군 병영',
  },
  building_archery: {
    webp: '/assets/buildings/archery-range_alpha.webp',
    png: '/assets/buildings/archery-range_alpha.png',
    label: '궁사장',
  },
  building_stables: {
    webp: '/assets/buildings/stables_alpha.webp',
    png: '/assets/buildings/stables_alpha.png',
    label: '신기군 마사',
  },
  building_house: {
    webp: '/assets/buildings/house_alpha.webp',
    png: '/assets/buildings/house_alpha.png',
    label: '개경 민가',
  },
  building_farm: {
    webp: '/assets/buildings/farm_alpha.webp',
    png: '/assets/buildings/farm_alpha.png',
    label: '정미소·농장',
  },
  building_sawmill: {
    webp: '/assets/buildings/sawmill_alpha.webp',
    png: '/assets/buildings/sawmill_alpha.png',
    label: '제재소',
  },
  building_quarry: {
    webp: '/assets/buildings/quarry_alpha.webp',
    png: '/assets/buildings/quarry_alpha.png',
    label: '채석장',
  },
  building_mine: {
    webp: '/assets/buildings/iron-mine_alpha.webp',
    png: '/assets/buildings/iron-mine_alpha.png',
    label: '고려 철광산·대장간',
  },
  building_academy: {
    webp: '/assets/buildings/academy_alpha.webp',
    png: '/assets/buildings/academy_alpha.png',
    label: '국자감',
  },
  building_infirmary: {
    webp: '/assets/buildings/infirmary_alpha.webp',
    png: '/assets/buildings/infirmary_alpha.png',
    label: '혜민국',
  },
  building_tavern: {
    webp: '/assets/buildings/tavern_alpha.webp',
    png: '/assets/buildings/tavern_alpha.png',
    label: '객관',
  },

  // Heroes (All 15 dedicated authentic Goryeo portraits)
  hero_gang_gamchan: {
    webp: '/assets/heroes/gang-gamchan.webp',
    png: '/assets/heroes/gang-gamchan.png',
    label: '강감찬',
  },
  hero_yun_gwan: {
    webp: '/assets/heroes/yun-gwan.webp',
    png: '/assets/heroes/yun-gwan.png',
    label: '윤관',
  },
  hero_yang_gyu: {
    webp: '/assets/heroes/yang-gyu.webp',
    png: '/assets/heroes/yang-gyu.png',
    label: '양규',
  },
  hero_cheok_jungyeong: {
    webp: '/assets/heroes/cheok-jungyeong.webp',
    png: '/assets/heroes/cheok-jungyeong.png',
    label: '척준경',
  },
  hero_choe_museon: {
    webp: '/assets/heroes/choe-museon.webp',
    png: '/assets/heroes/choe-museon.png',
    label: '최무선',
  },
  hero_seo_hee: {
    webp: '/assets/heroes/seo-hui.webp',
    png: '/assets/heroes/seo-hui.png',
    label: '서희',
  },
  hero_bae_jungson: {
    webp: '/assets/heroes/bae-jungson.webp',
    png: '/assets/heroes/bae-jungson.png',
    label: '배중손',
  },
  hero_kim_yunhu: {
    webp: '/assets/heroes/kim-yunhu.webp',
    png: '/assets/heroes/kim-yunhu.png',
    label: '김윤후',
  },
  hero_bak_seo: {
    webp: '/assets/heroes/bak-seo.webp',
    png: '/assets/heroes/bak-seo.png',
    label: '박서',
  },

  hero_wang_geon: {
    webp: '/assets/heroes/wang-geon.webp',
    png: '/assets/heroes/wang-geon.png',
    label: '태조 왕건',
  },
  hero_choe_yeong: {
    webp: '/assets/heroes/choe-yeong.webp',
    png: '/assets/heroes/choe-yeong.png',
    label: '최영',
  },
  hero_jeong_mongju: {
    webp: '/assets/heroes/jeong-mongju.webp',
    png: '/assets/heroes/jeong-mongju.png',
    label: '정몽주',
  },
  hero_ji_chaemun: {
    webp: '/assets/heroes/ji-chaemun.webp',
    png: '/assets/heroes/ji-chaemun.png',
    label: '지채문',
  },
  hero_jeong_ji: {
    webp: '/assets/heroes/jeong-ji.webp',
    png: '/assets/heroes/jeong-ji.png',
    label: '정지 장군',
  },
  hero_bak_wi: {
    webp: '/assets/heroes/bak-wi.webp',
    png: '/assets/heroes/bak-wi.png',
    label: '박위 장군',
  },

  // Units & Enemies
  unit_infantry: {
    webp: '/assets/units/infantry-sinbogun_alpha.webp',
    png: '/assets/units/infantry-sinbogun_alpha.png',
    label: '신보군 보병',
  },
  unit_archer: {
    webp: '/assets/units/archer-gungbyeong_alpha.webp',
    png: '/assets/units/archer-gungbyeong_alpha.png',
    label: '고려 궁병',
  },
  unit_cavalry: {
    webp: '/assets/units/cavalry-singigun_alpha.webp',
    png: '/assets/units/cavalry-singigun_alpha.png',
    label: '신기군 기병',
  },
  unit_monk: {
    webp: '/assets/units/monk-hangmagun_alpha.webp',
    png: '/assets/units/monk-hangmagun_alpha.png',
    label: '항마군 승병',
  },
  unit_enemy_khitan: {
    webp: '/assets/units/enemy-khitan_alpha.webp',
    png: '/assets/units/enemy-khitan_alpha.png',
    label: '거란 기병',
  },
  unit_enemy_boss: {
    webp: '/assets/units/enemy-boss_alpha.webp',
    png: '/assets/units/enemy-boss_alpha.png',
    label: '거란 대장',
  },
  unit_boss_tiger: {
    webp: '/assets/units/boss-tiger_alpha.webp',
    png: '/assets/units/boss-tiger_alpha.png',
    label: '백두산 대호',
  },
  unit_enemy_waegu: {
    webp: '/assets/units/enemy-waegu_alpha.webp',
    png: '/assets/units/enemy-waegu_alpha.png',
    label: '왜구 약탈자',
  },

  unit_enemy_mongol: {
    webp: '/assets/units/enemy-mongol_alpha.webp',
    png: '/assets/units/enemy-mongol_alpha.png',
    label: '몽골 기마병',
  },
  unit_villager: {
    webp: '/assets/units/villager-goryeo_alpha.webp',
    png: '/assets/units/villager-goryeo_alpha.png',
    label: '고려 백성',
  },

  // Resource Icons
  icon_rice: {
    webp: '/assets/icons/icon-rice_alpha.webp',
    png: '/assets/icons/icon-rice_alpha.png',
    label: '미곡',
  },
  icon_wood: {
    webp: '/assets/icons/icon-wood_alpha.webp',
    png: '/assets/icons/icon-wood_alpha.png',
    label: '목재',
  },
  icon_stone: {
    webp: '/assets/icons/icon-stone_alpha.webp',
    png: '/assets/icons/icon-stone_alpha.png',
    label: '석재',
  },
  icon_iron: {
    webp: '/assets/icons/icon-iron_alpha.webp',
    png: '/assets/icons/icon-iron_alpha.png',
    label: '철광',
  },
  icon_eunbyeong: {
    webp: '/assets/icons/icon-eunbyeong_alpha.webp',
    png: '/assets/icons/icon-eunbyeong_alpha.png',
    label: '은병',
  },
  icon_celadon: {
    webp: '/assets/icons/icon-celadon_alpha.webp',
    png: '/assets/icons/icon-celadon_alpha.png',
    label: '고려청자',
  },
  icon_chest: {
    webp: '/assets/icons/icon-chest_alpha.webp',
    png: '/assets/icons/icon-chest_alpha.png',
    label: '고려 보물함',
  },
  icon_scroll: {
    webp: '/assets/icons/icon-scroll_alpha.webp',
    png: '/assets/icons/icon-scroll_alpha.png',
    label: '조정 교서',
  },
  icon_power: {
    webp: '/assets/icons/icon-power_alpha.webp',
    png: '/assets/icons/icon-power_alpha.png',
    label: '전투력 문장',
  },
};

export function getAssetSrc(key: string): string {
  return ASSETS[key]?.webp || ASSETS[key]?.png || '';
}

export function getAssetFallback(key: string): string {
  return ASSETS[key]?.png || '';
}

// Canvas Image Loader with caching
const canvasImageCache = new Map<string, HTMLImageElement>();

export function getCanvasImage(key: string): HTMLImageElement | null {
  const existing = canvasImageCache.get(key);
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : null;
  }
  const entry = ASSETS[key];
  if (!entry || typeof Image === 'undefined') return null;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = entry.webp;
  img.onerror = () => {
    if (img.src !== entry.png) {
      img.src = entry.png;
    }
  };
  canvasImageCache.set(key, img);
  return null;
}

export function preloadBattleAssets() {
  [
    'bg_defense_road',
    'building_watchtower',
    'unit_infantry',
    'unit_archer',
    'unit_cavalry',
    'unit_monk',
    'unit_enemy_khitan',
    'unit_enemy_boss',
    'unit_boss_tiger',
    'unit_enemy_waegu',
    'hero_gang_gamchan',
    'hero_cheok_jungyeong',
    'hero_choe_museon',
    'hero_yun_gwan',
    'hero_yang_gyu',
    'hero_seo_hee',
    'hero_bae_jungson',
    'hero_kim_yunhu',
    'hero_bak_seo',
    'hero_wang_geon',
    'hero_choe_yeong',
    'hero_jeong_mongju',
    'hero_ji_chaemun',
    'hero_jeong_ji',
    'hero_bak_wi',
    'unit_villager',
    'icon_rice',
    'icon_eunbyeong',
  ].forEach((k) => getCanvasImage(k));
}
