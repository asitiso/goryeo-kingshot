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
  bg_wilderness_town: {
    webp: '/assets/backgrounds/wilderness-town-map.webp',
    png: '/assets/backgrounds/wilderness-town-map.png',
    label: '개경 황무지 개척지',
  },
  bg_open_wilderness_valley: {
    webp: '/assets/backgrounds/open-wilderness-valley.webp',
    png: '/assets/backgrounds/open-wilderness-valley.png',
    label: '개경 순수 황무지 계곡',
  },
  bg_conquest_valley: {
    webp: '/assets/backgrounds/conquest-valley.webp',
    png: '/assets/backgrounds/conquest-valley.png',
    label: '고려 정벌 전장 계곡',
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
  building_wall_palisade: {
    webp: '/assets/buildings/wall-palisade_alpha.webp',
    png: '/assets/buildings/wall-palisade_alpha.png',
    label: '목책 방벽',
  },
  building_wall_fortress: {
    webp: '/assets/buildings/wall-fortress_alpha.webp',
    png: '/assets/buildings/wall-fortress_alpha.png',
    label: '개경 석축 성벽',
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

  // v6 Full-Body Kingdom Rush Chibi Battle Hero Sprites (transparent _alpha)
  battle_hero_gang_gamchan: {
    webp: '/assets/battle-heroes/hero-gang-gamchan_alpha.webp',
    png: '/assets/battle-heroes/hero-gang-gamchan_alpha.png',
    label: '강감찬 전투 스프라이트',
  },
  battle_hero_yun_gwan: {
    webp: '/assets/battle-heroes/hero-yun-gwan_alpha.webp',
    png: '/assets/battle-heroes/hero-yun-gwan_alpha.png',
    label: '윤관 전투 스프라이트',
  },
  battle_hero_yang_gyu: {
    webp: '/assets/battle-heroes/hero-yang-gyu_alpha.webp',
    png: '/assets/battle-heroes/hero-yang-gyu_alpha.png',
    label: '양규 전투 스프라이트',
  },
  battle_hero_cheok_jungyeong: {
    webp: '/assets/battle-heroes/hero-cheok-jungyeong_alpha.webp',
    png: '/assets/battle-heroes/hero-cheok-jungyeong_alpha.png',
    label: '척준경 전투 스프라이트',
  },
  battle_hero_choe_museon: {
    webp: '/assets/battle-heroes/hero-choe-museon_alpha.webp',
    png: '/assets/battle-heroes/hero-choe-museon_alpha.png',
    label: '최무선 전투 스프라이트',
  },
  battle_hero_seo_hui: {
    webp: '/assets/battle-heroes/hero-seo-hui_alpha.webp',
    png: '/assets/battle-heroes/hero-seo-hui_alpha.png',
    label: '서희 전투 스프라이트',
  },
  battle_hero_wang_geon: {
    webp: '/assets/battle-heroes/hero-wang-geon_alpha.webp',
    png: '/assets/battle-heroes/hero-wang-geon_alpha.png',
    label: '태조 왕건 전투 스프라이트',
  },
  battle_hero_choe_yeong: {
    webp: '/assets/battle-heroes/hero-choe-yeong_alpha.webp',
    png: '/assets/battle-heroes/hero-choe-yeong_alpha.png',
    label: '최영 전투 스프라이트',
  },
  battle_hero_bae_jungson: {
    webp: '/assets/battle-heroes/hero-bae-jungson_alpha.webp',
    png: '/assets/battle-heroes/hero-bae-jungson_alpha.png',
    label: '배중손 전투 스프라이트',
  },
  battle_hero_kim_yunhu: {
    webp: '/assets/battle-heroes/hero-kim-yunhu_alpha.webp',
    png: '/assets/battle-heroes/hero-kim-yunhu_alpha.png',
    label: '김윤후 전투 스프라이트',
  },
  battle_hero_bak_seo: {
    webp: '/assets/battle-heroes/hero-bak-seo_alpha.webp',
    png: '/assets/battle-heroes/hero-bak-seo_alpha.png',
    label: '박서 전투 스프라이트',
  },
  battle_hero_jeong_mongju: {
    webp: '/assets/battle-heroes/hero-jeong-mongju_alpha.webp',
    png: '/assets/battle-heroes/hero-jeong-mongju_alpha.png',
    label: '정몽주 전투 스프라이트',
  },
  battle_hero_ji_chaemun: {
    webp: '/assets/battle-heroes/hero-ji-chaemun_alpha.webp',
    png: '/assets/battle-heroes/hero-ji-chaemun_alpha.png',
    label: '지채문 전투 스프라이트',
  },
  battle_hero_jeong_ji: {
    webp: '/assets/battle-heroes/hero-jeong-ji_alpha.webp',
    png: '/assets/battle-heroes/hero-jeong-ji_alpha.png',
    label: '정지 전투 스프라이트',
  },
  battle_hero_bak_wi: {
    webp: '/assets/battle-heroes/hero-bak-wi_alpha.webp',
    png: '/assets/battle-heroes/hero-bak-wi_alpha.png',
    label: '박위 전투 스프라이트',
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

  // v6 Illustrated Kingdom Rush UI Assets (13 icons)
  ui_nav_town: {
    webp: '/assets/ui/nav-town_alpha.webp',
    png: '/assets/ui/nav-town_alpha.png',
    label: '영지',
  },
  ui_nav_world: {
    webp: '/assets/ui/nav-world_alpha.webp',
    png: '/assets/ui/nav-world_alpha.png',
    label: '월드',
  },
  ui_nav_conquest: {
    webp: '/assets/ui/nav-conquest_alpha.webp',
    png: '/assets/ui/nav-conquest_alpha.png',
    label: '정벌',
  },
  ui_nav_heroes: {
    webp: '/assets/ui/nav-heroes_alpha.webp',
    png: '/assets/ui/nav-heroes_alpha.png',
    label: '영웅',
  },
  ui_nav_bag: {
    webp: '/assets/ui/nav-bag_alpha.webp',
    png: '/assets/ui/nav-bag_alpha.png',
    label: '가방',
  },
  ui_nav_shop: {
    webp: '/assets/ui/nav-shop_alpha.webp',
    png: '/assets/ui/nav-shop_alpha.png',
    label: '상점',
  },
  ui_nav_alliance: {
    webp: '/assets/ui/nav-alliance_alpha.webp',
    png: '/assets/ui/nav-alliance_alpha.png',
    label: '맹약',
  },
  ui_event_tiger: {
    webp: '/assets/ui/event-tiger_alpha.webp',
    png: '/assets/ui/event-tiger_alpha.png',
    label: '백두산 대호',
  },
  ui_event_waegu: {
    webp: '/assets/ui/event-waegu_alpha.webp',
    png: '/assets/ui/event-waegu_alpha.png',
    label: '왜구의 보복',
  },
  ui_event_castle: {
    webp: '/assets/ui/event-castle_alpha.webp',
    png: '/assets/ui/event-castle_alpha.png',
    label: '개경 왕성전',
  },
  ui_edict: {
    webp: '/assets/ui/ui-edict_alpha.webp',
    png: '/assets/ui/ui-edict_alpha.png',
    label: '조정 교서',
  },
  ui_plot_signpost: {
    webp: '/assets/ui/plot-signpost_alpha.webp',
    png: '/assets/ui/plot-signpost_alpha.png',
    label: '건설 부지 표지판',
  },
  ui_plot_wilderness: {
    webp: '/assets/ui/plot-wilderness_alpha.webp',
    png: '/assets/ui/plot-wilderness_alpha.png',
    label: '미개척 황무지',
  },
  // v8 Kingdom Rush Full-Body Enemy Sprites
  enemy_khitan_infantry: {
    webp: '/assets/enemies/enemy-khitan-infantry_alpha.webp',
    png: '/assets/enemies/enemy-khitan-infantry_alpha.png',
    label: '거란 보병',
  },
  enemy_khitan_archer: {
    webp: '/assets/enemies/enemy-khitan-archer_alpha.webp',
    png: '/assets/enemies/enemy-khitan-archer_alpha.png',
    label: '거란 궁수',
  },
  enemy_wokou_raider: {
    webp: '/assets/enemies/enemy-wokou-raider_alpha.webp',
    png: '/assets/enemies/enemy-wokou-raider_alpha.png',
    label: '왜구 약탈자',
  },
  enemy_red_turban: {
    webp: '/assets/enemies/enemy-red-turban_alpha.webp',
    png: '/assets/enemies/enemy-red-turban_alpha.png',
    label: '홍건적 돌격병',
  },
  enemy_khitan_boss: {
    webp: '/assets/enemies/enemy-khitan-boss_alpha.webp',
    png: '/assets/enemies/enemy-khitan-boss_alpha.png',
    label: '거란 대장군',
  },

  // v8 Kingshot UI Medallion & Quest Icons
  ui_quest_scroll: {
    webp: '/assets/ui/quest-scroll_alpha.webp',
    png: '/assets/ui/quest-scroll_alpha.png',
    label: '주 임무 두루마리',
  },
  ui_builder_hammer: {
    webp: '/assets/ui/builder-hammer_alpha.webp',
    png: '/assets/ui/builder-hammer_alpha.png',
    label: '건설 대장 망치',
  },
  ui_harvest_crate: {
    webp: '/assets/ui/harvest-crate_alpha.webp',
    png: '/assets/ui/harvest-crate_alpha.png',
    label: '자원 수확 상자',
  },
};

export const HERO_BATTLE_SPRITE_MAP: Record<string, string> = {
  gang_gamchan: 'battle_hero_gang_gamchan',
  yun_gwan: 'battle_hero_yun_gwan',
  yang_gyu: 'battle_hero_yang_gyu',
  cheok_jungyeong: 'battle_hero_cheok_jungyeong',
  choe_museon: 'battle_hero_choe_museon',
  seo_hee: 'battle_hero_seo_hui',
  wang_geon: 'battle_hero_wang_geon',
  choe_yeong: 'battle_hero_choe_yeong',
  bae_jungson: 'battle_hero_bae_jungson',
  kim_yunhu: 'battle_hero_kim_yunhu',
  // Closest matching full-body Kingdom Rush warrior sprites for the remaining 5 heroes
  bak_seo: 'battle_hero_bak_seo',
  jeong_mongju: 'battle_hero_jeong_mongju',
  ji_chaemun: 'battle_hero_ji_chaemun',
  jeong_ji: 'battle_hero_jeong_ji',
  bak_wi: 'battle_hero_bak_wi',
};

export function getHeroBattleSpriteKey(heroId: string): string {
  return HERO_BATTLE_SPRITE_MAP[heroId] || 'battle_hero_gang_gamchan';
}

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
    'unit_enemy_mongol',
    'unit_boss_tiger',
    'unit_enemy_waegu',
    'enemy_khitan_infantry',
    'enemy_khitan_archer',
    'enemy_wokou_raider',
    'enemy_red_turban',
    'enemy_khitan_boss',
    'ui_quest_scroll',
    'ui_builder_hammer',
    'ui_harvest_crate',
    'battle_hero_gang_gamchan',
    'battle_hero_yun_gwan',
    'battle_hero_yang_gyu',
    'battle_hero_cheok_jungyeong',
    'battle_hero_choe_museon',
    'battle_hero_seo_hui',
    'battle_hero_wang_geon',
    'battle_hero_choe_yeong',
    'battle_hero_bae_jungson',
    'battle_hero_kim_yunhu',
    'battle_hero_bak_seo',
    'battle_hero_jeong_mongju',
    'battle_hero_ji_chaemun',
    'battle_hero_jeong_ji',
    'battle_hero_bak_wi',
    'bg_open_wilderness_valley',
    'bg_conquest_valley',
    'building_wall_palisade',
    'building_wall_fortress',
    'unit_villager',
    'icon_rice',
    'icon_eunbyeong',
  ].forEach((k) => getCanvasImage(k));
}
