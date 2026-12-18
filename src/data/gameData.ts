import type {
  TruegoldBuildingId,
  TruegoldState,
  IslandDecoId,
  IslandState,
  MysticRatioId,
  MysticTrialStageId,
  MysticTrialState,
  SwordlandBuildingId,
  SwordlandBuildingState,
  SwordlandState,
  MarchPresetSlot,
  HeroGenerationDef,
  HeroBondDef,
  AllianceMobilizationState,
  AllianceTechBranch,
  KhitanVengeanceState,
  MobilizationTask,
  PetDef,
  PetId,
  PetInstanceState,
  PetRefinementGrade,
  PetRefinementSet,
  PetsState,
  CastleSkinDef,
  EmbassyState,
  RoyalOfficeDef,
  SanctuaryZone,
  CastleSkinId,
  ArenaOpponent,
  GarrisonFormation,
  HallOfGovernorsState,
  RankingEntry,
  RankingTabId,
  WallGarrisonState,
  HeroGearSlot,
  HeroGearSlotState,
  IntelMission,
  MealTier, GovernorGearSlot, BagItemCategory, ItemRarity,
  BuildingDef,
  BuildingId,
  EdictDef,
  DailyTaskDef,
  DailyActivityChestDef,
  GrowthQuestDef,
  GameState,
  HeroDef,
  QuestDef,
  Resources,
  TechDef,
  WorldTile,
} from '../types';
import type { TroopTierDef } from '../types';

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  gwana: {
    id: 'gwana',
    name: '관아 (개경부)',
    hanja: '官衙',
    role: '성채 중심 · 교서 발령',
    description: '고려 개경 성채의 심장부입니다. 관아를 증축하면 상위 건물과 병종, 조정 교서가 해금됩니다.',
    assetKey: 'building_town_center',
    mapX: 50,
    mapY: 36,
    scale: 1.32,
    baseCost: { rice: 300, wood: 350, stone: 250, iron: 100 },
    baseBuildSec: 25,
    unlockTownLevel: 1,
    maxLevel: 30,
  },
  wall: {
    id: 'wall',
    name: '방벽 · 성벽',
    hanja: '防壁·城壁',
    role: '계곡 방어선 · 목책→석축 성벽',
    description:
      '황무지 계곡 입구에 세우는 고을 방어선입니다. 처음에는 방벽 없이 열려 있으며, Lv.1~2에는 목책 방벽으로 적을 저지하고 Lv.3부터는 개경 석축 성벽으로 진화합니다.',
    assetKey: 'building_wall_palisade',
    mapX: 50,
    mapY: 92,
    scale: 1.45,
    baseCost: { wood: 140, stone: 90, rice: 80 },
    baseBuildSec: 12,
    initialBuildSec: 6,
    unlockTownLevel: 1,
    maxLevel: 30,
  },
  watchtower: {
    id: 'watchtower',
    name: '성문 망루',
    hanja: '城門望樓',
    role: '성문 방어전 · 성벽 방어력',
    description: '거란과 반란군의 침입을 막는 개경 남문 망루입니다. 이곳에서 실시간 성문 웨이브 방어전을 시작합니다.',
    assetKey: 'building_watchtower',
    mapX: 50,
    mapY: 82,
    scale: 1.18,
    baseCost: { wood: 260, stone: 320, iron: 120 },
    baseBuildSec: 20,
    unlockTownLevel: 1,
    maxLevel: 30,
  },
  barracks: {
    id: 'barracks',
    name: '신보군 병영',
    hanja: '神步軍兵營',
    role: '보병 훈련 · 기병 상성 우위',
    description: '고려 별무반의 주력 중장 보병인 신보군을 훈련합니다. 기병(신기군)에 강합니다.',
    assetKey: 'building_barracks',
    mapX: 25,
    mapY: 62,
    scale: 1.08,
    baseCost: { rice: 220, wood: 280, stone: 180, iron: 140 },
    baseBuildSec: 18,
    initialBuildSec: 5,
    unlockTownLevel: 1,
    maxLevel: 30,
  },
  archery: {
    id: 'archery',
    name: '궁사장',
    hanja: '弓射場',
    role: '궁병 훈련 · 보병 상성 우위',
    description: '각궁과 연노로 무장한 고려 궁병을 양성합니다. 보병(신보군)에 강합니다.',
    assetKey: 'building_archery',
    mapX: 76,
    mapY: 61,
    scale: 1.06,
    baseCost: { rice: 200, wood: 320, stone: 150, iron: 130 },
    baseBuildSec: 18,
    initialBuildSec: 5,
    unlockTownLevel: 2,
    maxLevel: 30,
  },
  stables: {
    id: 'stables',
    name: '신기군 마사',
    hanja: '神騎軍馬廐',
    role: '기병 훈련 · 궁병 상성 우위',
    description: '여진과 거란 기병에 맞서는 고려 정예 철갑 기병 신기군을 훈련합니다. 궁병에 강합니다.',
    assetKey: 'building_stables',
    mapX: 22,
    mapY: 42,
    scale: 1.06,
    baseCost: { rice: 280, wood: 260, stone: 160, iron: 180 },
    baseBuildSec: 20,
    initialBuildSec: 6,
    unlockTownLevel: 3,
    maxLevel: 30,
  },
  gukjagam: {
    id: 'gukjagam',
    name: '국자감',
    hanja: '國子監',
    role: '경제 · 성장 · 군사 기술 연구',
    description: '고려 최고 학부 국자감에서 농법, 축성술, 화약·병법을 연구해 영지 전체를 강화합니다.',
    assetKey: 'building_academy',
    mapX: 76,
    mapY: 36,
    scale: 1.08,
    baseCost: { rice: 240, wood: 300, stone: 260, iron: 120 },
    baseBuildSec: 22,
    initialBuildSec: 6,
    unlockTownLevel: 3,
    maxLevel: 30,
  },
  gaekgwan: {
    id: 'gaekgwan',
    name: '객관',
    hanja: '客館',
    role: '고려 명장 등용 · 모집',
    description: '천하의 호걸과 고려 명장들이 모이는 객관입니다. 모집령으로 영웅을 등용할 수 있습니다.',
    assetKey: 'building_tavern',
    mapX: 68,
    mapY: 22,
    scale: 1.02,
    baseCost: { rice: 250, wood: 260, stone: 200 },
    baseBuildSec: 18,
    initialBuildSec: 5,
    unlockTownLevel: 2,
    maxLevel: 30,
  },
  hyeminguk: {
    id: 'hyeminguk',
    name: '혜민국',
    hanja: '惠民局',
    role: '부상병 치료 · 주민 건강',
    description: '고려의 국립 의료기관 혜민국입니다. 전투에서 다친 병사를 치료하고 주민 건강을 지킵니다.',
    assetKey: 'building_infirmary',
    mapX: 33,
    mapY: 23,
    scale: 1.0,
    baseCost: { rice: 240, wood: 220, stone: 180 },
    baseBuildSec: 16,
    initialBuildSec: 4,
    unlockTownLevel: 2,
    maxLevel: 30,
  },
  houses: {
    id: 'houses',
    name: '개경 민가',
    hanja: '民家',
    role: '백성 수용 · 민심 안정',
    description: '개경 백성들이 거주하는 기와집과 초가입니다. 증축 시 투입 가능한 주민 수가 늘어납니다.',
    assetKey: 'building_house',
    mapX: 50,
    mapY: 18,
    scale: 0.96,
    baseCost: { rice: 150, wood: 200, stone: 120 },
    baseBuildSec: 12,
    initialBuildSec: 3,
    unlockTownLevel: 1,
    maxLevel: 30,
  },
  farm: {
    id: 'farm',
    name: '정미소·농장',
    hanja: '農場',
    role: '미곡(쌀) 생산',
    description: '군량과 백성의 식량이 되는 미곡을 생산합니다. 주민을 배치할수록 생산량이 증가합니다.',
    assetKey: 'building_farm',
    mapX: 18,
    mapY: 76,
    scale: 1.0,
    produces: 'rice',
    baseProdPerSec: 8,
    maxWorkers: 8,
    baseCost: { wood: 180, stone: 100 },
    baseBuildSec: 12,
    initialBuildSec: 4,
    unlockTownLevel: 1,
    maxLevel: 30,
  },
  sawmill: {
    id: 'sawmill',
    name: '제재소',
    hanja: '製材所',
    role: '목재 생산',
    description: '축성과 공성 무기, 건물 증축에 필수적인 송악산 목재를 벌목·가공합니다.',
    assetKey: 'building_sawmill',
    mapX: 82,
    mapY: 76,
    scale: 1.0,
    produces: 'wood',
    baseProdPerSec: 8,
    maxWorkers: 8,
    baseCost: { rice: 160, stone: 100 },
    baseBuildSec: 12,
    initialBuildSec: 4,
    unlockTownLevel: 1,
    maxLevel: 30,
  },
  quarry: {
    id: 'quarry',
    name: '채석장',
    hanja: '採石場',
    role: '석재 생산',
    description: '화강암 성벽과 관아 기단을 쌓는 석재를 채굴합니다.',
    assetKey: 'building_quarry',
    mapX: 16,
    mapY: 26,
    scale: 0.96,
    produces: 'stone',
    baseProdPerSec: 6,
    maxWorkers: 8,
    baseCost: { rice: 180, wood: 180 },
    baseBuildSec: 14,
    initialBuildSec: 4,
    unlockTownLevel: 2,
    maxLevel: 30,
  },
  mine: {
    id: 'mine',
    name: '철광산',
    hanja: '鐵鑛山',
    role: '철광 생산',
    description: '찰갑과 검, 화포를 제작하는 철광석을 제련합니다.',
    assetKey: 'building_mine',
    mapX: 68,
    mapY: 24,
    scale: 0.96,
    produces: 'iron',
    baseProdPerSec: 5,
    maxWorkers: 8,
    baseCost: { rice: 200, wood: 200, stone: 140 },
    baseBuildSec: 15,
    initialBuildSec: 5,
    unlockTownLevel: 3,
    maxLevel: 30,
  },
};

export const BUILDING_LIST: BuildingDef[] = Object.values(BUILDINGS);

export const HEROES: Record<string, HeroDef> = {
  gang_gamchan: {
    id: 'gang_gamchan',
    name: '강감찬',
    hanja: '姜邯贊',
    title: '귀주대첩 대장군',
    eraNote: '고려 현종 · 1019년 귀주에서 거란 10만 대군을 섬멸한 구국의 명장',
    rarity: 'SSR',
    troopClass: 'archer',
    assetKey: 'hero_gang_gamchan',
    baseAtk: 145,
    baseDef: 92,
    baseHp: 1120,
    conquestSkill: {
      name: '귀주 폭우 화살',
      desc: '전장 전역에 비바람과 함께 280% 피해의 화살 폭우를 쏟아붓고 적을 둔화시킵니다.',
      multiplier: 2.8,
      effect: 'aoe_arrows',
    },
    expeditionSkill: {
      name: '흥화진 수공',
      desc: '아군 전체 부대 공격력 및 방어력을 대폭 강화합니다.',
      bonusText: '전체 부대 공격력 +18%',
    },
  },
  cheok_jungyeong: {
    id: 'cheok_jungyeong',
    name: '척준경',
    hanja: '拓俊京',
    title: '일기당천의 무신',
    eraNote: '고려 예종 · 동북 9성 정벌에서 홀로 여진군 진영을 돌파한 전설적 맹장',
    rarity: 'SSR',
    troopClass: 'infantry',
    assetKey: 'hero_cheok_jungyeong',
    baseAtk: 162,
    baseDef: 118,
    baseHp: 1450,
    conquestSkill: {
      name: '일기당천 참격',
      desc: '전방 적진을 단숨에 가르는 320% 치명 참격을 날려 적을 넉백시킵니다.',
      multiplier: 3.2,
      effect: 'slash_burst',
    },
    expeditionSkill: {
      name: '소드 마스터 돌파',
      desc: '신보군 보병의 체력과 파괴력을 극대화합니다.',
      bonusText: '보병 공격력 +22%',
    },
  },
  choe_museon: {
    id: 'choe_museon',
    name: '최무선',
    hanja: '崔茂宣',
    title: '화통도감 화포 장군',
    eraNote: '고려 우왕 · 독자적 화약 제조와 진포대첩 화포 전술의 선구자',
    rarity: 'SSR',
    troopClass: 'archer',
    assetKey: 'hero_choe_museon',
    baseAtk: 158,
    baseDef: 84,
    baseHp: 1050,
    conquestSkill: {
      name: '화통도감 일제사격',
      desc: '대장군포와 화질려포를 일제 발사해 광역 310% 화염 폭발 피해를 입힙니다.',
      multiplier: 3.1,
      effect: 'cannon_barrage',
    },
    expeditionSkill: {
      name: '화약 병기 혁신',
      desc: '성문 방어 및 공성 공격력이 크게 증가합니다.',
      bonusText: '궁병·공성 피해 +20%',
    },
  },
  yun_gwan: {
    id: 'yun_gwan',
    name: '윤관',
    hanja: '尹瓘',
    title: '별무반 총사령관',
    eraNote: '고려 숙종·예종 · 신기군·신보군·항마군 별무반을 창설하고 동북 9성을 개척',
    rarity: 'SSR',
    troopClass: 'cavalry',
    assetKey: 'hero_yun_gwan',
    baseAtk: 148,
    baseDef: 105,
    baseHp: 1320,
    conquestSkill: {
      name: '별무반 철기 돌격',
      desc: '신기군 기병대를 이끌고 적진을 유린하며 270% 광역 충격 피해를 입힙니다.',
      multiplier: 2.7,
      effect: 'cavalry_charge',
    },
    expeditionSkill: {
      name: '동북 9성 개척',
      desc: '기병 행군 속도와 공격력을 크게 상승시킵니다.',
      bonusText: '기병 공격력 +20% · 행군 +15%',
    },
  },
  yang_gyu: {
    id: 'yang_gyu',
    name: '양규',
    hanja: '楊規',
    title: '흥화진 불패 명궁',
    eraNote: '고려 현종 · 2차 여요전쟁에서 7전 7승으로 포로 3만 명을 구출한 영웅',
    rarity: 'SSR',
    troopClass: 'archer',
    assetKey: 'hero_yang_gyu',
    baseAtk: 152,
    baseDef: 90,
    baseHp: 1100,
    conquestSkill: {
      name: '흥화진 신궁 연사',
      desc: '가장 위협적인 적과 보스에게 340% 관통 연사를 퍼붓습니다.',
      multiplier: 3.4,
      effect: 'rapid_shot',
    },
    expeditionSkill: {
      name: '곽주 탈환 기습',
      desc: '궁병 치명타 확률과 성문 방어력을 강화합니다.',
      bonusText: '궁병 치명타 +18%',
    },
  },
  seo_hee: {
    id: 'seo_hee',
    name: '서희',
    hanja: '徐熙',
    title: '강동 6주 외교 재상',
    eraNote: '고려 성종 · 소손녕과의 담판으로 피 한 방울 흘리지 않고 강동 6주를 획득',
    rarity: 'SR',
    troopClass: 'monk',
    assetKey: 'hero_seo_hee',
    baseAtk: 108,
    baseDef: 96,
    baseHp: 1180,
    conquestSkill: {
      name: '강동 6주 책략',
      desc: '아군 전체 체력과 성벽 내구도를 회복하고 6초간 공격력을 25% 높입니다.',
      multiplier: 1.9,
      effect: 'heal_buff',
    },
    expeditionSkill: {
      name: '명재상의 치세',
      desc: '영지 자원 생산량과 건설 속도를 높입니다.',
      bonusText: '자원 생산 +15% · 건설 +10%',
    },
  },
  bae_jungson: {
    id: 'bae_jungson',
    name: '배중손',
    hanja: '裵仲孫',
    title: '삼별초 항몽 대장군',
    eraNote: '고려 원종 · 강화도와 진도 용장성에서 몽골에 끝까지 항전한 삼별초 지휘관',
    rarity: 'SR',
    troopClass: 'infantry',
    assetKey: 'hero_bae_jungson',
    baseAtk: 128,
    baseDef: 114,
    baseHp: 1380,
    conquestSkill: {
      name: '삼별초 철벽 진형',
      desc: '아군 전열에 강력한 방패막을 펼치고 반격 230% 피해를 입힙니다.',
      multiplier: 2.3,
      effect: 'shield_wall',
    },
    expeditionSkill: {
      name: '용장성 결사 항전',
      desc: '수성 시 아군 방어력이 대폭 상승합니다.',
      bonusText: '성벽 수비 방어력 +20%',
    },
  },
  kim_yunhu: {
    id: 'kim_yunhu',
    name: '김윤후',
    hanja: '金允侯',
    title: '처인성 승병장',
    eraNote: '고려 고종 · 처인성에서 몽골 총사령관 살리타를 사살하고 충주성을 지켜낸 명장',
    rarity: 'SR',
    troopClass: 'monk',
    assetKey: 'hero_kim_yunhu',
    baseAtk: 132,
    baseDef: 94,
    baseHp: 1160,
    conquestSkill: {
      name: '처인성 필살 시위',
      desc: '적 장수에게 천벌 같은 일격을 가해 260% 피해를 주고 아군 사기를 회복합니다.',
      multiplier: 2.6,
      effect: 'monk_smite',
    },
    expeditionSkill: {
      name: '항마군 의병 결집',
      desc: '항마군과 훈련 속도가 증가합니다.',
      bonusText: '훈련 속도 +14%',
    },
  },
  wang_geon: {
    id: 'wang_geon',
    name: '태조 왕건',
    hanja: '太祖 王建',
    title: '고려 개국 군주',
    eraNote: '고려 태조 · 후삼국을 통일하고 475년 고려 왕조의 기틀을 세운 위대한 군주',
    rarity: 'SSR',
    troopClass: 'cavalry',
    assetKey: 'hero_wang_geon',
    baseAtk: 168,
    baseDef: 124,
    baseHp: 1520,
    conquestSkill: {
      name: '후삼국 통일 천명',
      desc: '개국 천명의 기세로 적 전열을 휩쓸며 330% 광역 충격 피해를 입히고 아군 공격력을 강화합니다.',
      multiplier: 3.3,
      effect: 'cavalry_charge',
    },
    expeditionSkill: {
      name: '고려 개국 군주',
      desc: '전체 부대 공·방과 집결·행군 규모가 비약적으로 상승합니다.',
      bonusText: '전체 부대 공·방 +22% · 행군 +15%',
    },
  },
  choe_yeong: {
    id: 'choe_yeong',
    name: '최영',
    hanja: '崔瑩',
    title: '황금보기를 돌같이 한 명장',
    eraNote: '고려 말기 · 홍산대첩에서 왜구를 대파하고 평생 백전불패를 기록한 충절의 대장군',
    rarity: 'SSR',
    troopClass: 'infantry',
    assetKey: 'hero_choe_yeong',
    baseAtk: 160,
    baseDef: 130,
    baseHp: 1560,
    conquestSkill: {
      name: '홍산대첩 철벽 참격',
      desc: '난공불락의 진형을 세우고 반격의 대참격으로 310% 피해를 입힙니다.',
      multiplier: 3.1,
      effect: 'shield_wall',
    },
    expeditionSkill: {
      name: '백전불패 충절',
      desc: '신보군 보병 방어력과 왕성 집결 공격력이 대폭 상승합니다.',
      bonusText: '보병 방어 +24% · 집결 공격 +18%',
    },
  },
  jeong_mongju: {
    id: 'jeong_mongju',
    name: '정몽주',
    hanja: '鄭夢周',
    title: '동방 이학의 조종',
    eraNote: '고려 공민왕~공양왕 · 외교와 내정, 성리학으로 고려 사직을 지킨 문신이자 책사',
    rarity: 'SR',
    troopClass: 'monk',
    assetKey: 'hero_jeong_mongju',
    baseAtk: 116,
    baseDef: 102,
    baseHp: 1240,
    conquestSkill: {
      name: '단심가 천명 치유',
      desc: '아군 전체의 사기와 체력을 회복하고 240% 책략 피해를 입힙니다.',
      multiplier: 2.4,
      effect: 'heal_buff',
    },
    expeditionSkill: {
      name: '고려 사직 경륜',
      desc: '국자감 연구 속도와 영지 전체 자원 생산량을 끌어올립니다.',
      bonusText: '연구 속도 +18% · 자원 생산 +15%',
    },
  },
  ji_chaemun: {
    id: 'ji_chaemun',
    name: '지채문',
    hanja: '智蔡文',
    title: '현종 어전 호위장',
    eraNote: '고려 현종 · 2차 여요전쟁에서 끝까지 국왕을 호위해 몽진을 완수한 충의의 기병장',
    rarity: 'SR',
    troopClass: 'cavalry',
    assetKey: 'hero_ji_chaemun',
    baseAtk: 138,
    baseDef: 106,
    baseHp: 1300,
    conquestSkill: {
      name: '어전 호위 창격',
      desc: '신기군 장창 돌격으로 적 선봉을 관통해 265% 피해를 입힙니다.',
      multiplier: 2.65,
      effect: 'cavalry_charge',
    },
    expeditionSkill: {
      name: '개경 친위 기병',
      desc: '기병 방어력과 왕성 주둔 방어력이 크게 강화됩니다.',
      bonusText: '기병 방어 +16% · 주둔 방어 +15%',
    },
  },
  bak_seo: {
    id: 'bak_seo',
    name: '박서',
    hanja: '朴犀',
    title: '귀주성 철벽 수성장',
    eraNote: '고려 고종 · 몽골의 대대적 공성을 끝내 막아낸 귀주성 수성의 영웅',
    rarity: 'R',
    troopClass: 'infantry',
    assetKey: 'hero_bak_seo',
    baseAtk: 102,
    baseDef: 110,
    baseHp: 1260,
    conquestSkill: {
      name: '귀주성 철옹성',
      desc: '성문과 아군 전열을 보호하며 전방 적에게 200% 충격파를 날립니다.',
      multiplier: 2.0,
      effect: 'fortress_guard',
    },
    expeditionSkill: {
      name: '견벽청야 수성술',
      desc: '채집 속도와 성벽 내구도가 상승합니다.',
      bonusText: '채집 속도 +12%',
    },
  },
  jeong_ji: {
    id: 'jeong_ji',
    name: '정지 장군',
    hanja: '鄭地',
    title: '관음포 대첩 수군 제독',
    eraNote: '고려 말기 · 화포를 실은 전함으로 관음포에서 왜구 대선단을 격멸한 고려 최고의 수군 명장',
    rarity: 'SSR',
    troopClass: 'archer',
    assetKey: 'hero_jeong_ji',
    baseAtk: 164,
    baseDef: 118,
    baseHp: 1460,
    conquestSkill: {
      name: '관음포 화포 일제사격',
      desc: '전함 화포 일제사격으로 전장의 적들에게 325% 광역 화염 포격 피해를 입힙니다.',
      multiplier: 3.25,
      effect: 'cannon_barrage',
    },
    expeditionSkill: {
      name: '고려 수군 제독',
      desc: '원거리 궁병·화포 공격력과 왜구·보스전 피해량이 크게 증가합니다.',
      bonusText: '궁병 공격 +24% · 보스 피해 +18%',
    },
  },
  bak_wi: {
    id: 'bak_wi',
    name: '박위 장군',
    hanja: '朴葳',
    title: '대마도 정벌 선봉장',
    eraNote: '고려 창왕 · 전함 100척을 이끌고 대마도 왜구 본거지를 직접 정벌한 용맹한 명장',
    rarity: 'SR',
    troopClass: 'archer',
    assetKey: 'hero_bak_wi',
    baseAtk: 142,
    baseDef: 102,
    baseHp: 1280,
    conquestSkill: {
      name: '대마도 정벌 연사',
      desc: '각궁 연사와 강습 돌격으로 전방 적군에 275% 관통 화살 비를 퍼붓습니다.',
      multiplier: 2.75,
      effect: 'aoe_arrows',
    },
    expeditionSkill: {
      name: '해상 기동 강습',
      desc: '원정 행군 속도와 궁병 치명타 피해가 강화됩니다.',
      bonusText: '행군 속도 +16% · 궁병 공격 +14%',
    },
  },
};

export const HERO_LIST: HeroDef[] = Object.values(HEROES);

export const EDICTS: EdictDef[] = [
  {
    id: 'urgent_mobilization',
    name: '긴급 동원',
    hanja: '緊急動員',
    subtitle: '즉시 자원 징수',
    desc: '즉시 미곡 +1,200 · 목재 +1,000 · 석재 +600 · 철광 +400을 징수합니다. (민심 -6%)',
    effectBadge: '즉시 자원 +3,200',
    moraleDelta: -6,
    cooldownSec: 600,
    durationSec: 0,
    buffType: 'instant_tax',
  },
  {
    id: 'double_time',
    name: '건설 박차',
    hanja: '建設拍車',
    subtitle: '건설 시간 단축',
    desc: '5분간 모든 영지 건물 건설·증축 시간이 20% 단축됩니다.',
    effectBadge: '건설 시간 -20%',
    moraleDelta: 0,
    cooldownSec: 600,
    durationSec: 300,
    buffType: 'build_speed',
  },
  {
    id: 'festivities',
    name: '개경 축제',
    hanja: '開京祝祭',
    subtitle: '민심 대폭 회복',
    desc: '개경 성안에 큰 잔치를 열어 백성 민심 +25% · 건강도 +15%를 즉시 회복합니다.',
    effectBadge: '민심 +25% · 건강 +15%',
    moraleDelta: 25,
    healthDelta: 15,
    cooldownSec: 600,
    durationSec: 0,
    buffType: 'relief',
  },
  {
    id: 'productivity_day',
    name: '풍년 선포',
    hanja: '豐年宣布',
    subtitle: '자원 생산 2배',
    desc: '10분간 영지 내 모든 작업장의 자원 생산 속도가 +100% 증가합니다.',
    effectBadge: '자원 생산 +100%',
    moraleDelta: 5,
    cooldownSec: 900,
    durationSec: 600,
    buffType: 'prod_boost',
  },
  {
    id: 'military_mobilization',
    name: '별무반 총동원',
    hanja: '別武班總動員',
    subtitle: '군사 강화',
    desc: '10분간 아군 공격력 +15% 및 병사 훈련 속도 +25%가 적용됩니다.',
    effectBadge: '공격 +15% · 훈련 +25%',
    moraleDelta: 0,
    cooldownSec: 900,
    durationSec: 600,
    buffType: 'atk_boost',
  },
];

export const TROOP_TIERS: Record<'infantry' | 'archer' | 'cavalry', TroopTierDef[]> = {
  infantry: [
    { tier: 1, name: '개경 의병', hanja: '開京義兵', atk: 14, def: 18, hp: 140, power: 24, cost: { rice: 10, wood: 6, iron: 4 }, secPerUnit: 0.45, unlockBuildingLevel: 0 },
    { tier: 2, name: '신보군 보병', hanja: '神步軍', atk: 24, def: 30, hp: 230, power: 42, cost: { rice: 16, wood: 9, iron: 8 }, secPerUnit: 0.6, unlockBuildingLevel: 1 },
    { tier: 3, name: '중장 창병', hanja: '重裝槍兵', atk: 38, def: 48, hp: 360, power: 68, cost: { rice: 24, wood: 14, iron: 14 }, secPerUnit: 0.8, unlockBuildingLevel: 2 },
    { tier: 4, name: '별무반 정예', hanja: '別武班', atk: 58, def: 72, hp: 540, power: 105, cost: { rice: 34, wood: 20, iron: 22 }, secPerUnit: 1.0, unlockBuildingLevel: 3 },
    { tier: 5, name: '항마군 호위대', hanja: '降魔軍', atk: 88, def: 110, hp: 820, power: 162, cost: { rice: 48, wood: 28, iron: 34 }, secPerUnit: 1.25, unlockBuildingLevel: 5 },
  ],
  archer: [
    { tier: 1, name: '사냥꾼', hanja: '獵手', atk: 18, def: 11, hp: 105, power: 24, cost: { rice: 9, wood: 10, iron: 4 }, secPerUnit: 0.45, unlockBuildingLevel: 0 },
    { tier: 2, name: '각궁 사수', hanja: '角弓射手', atk: 31, def: 19, hp: 175, power: 42, cost: { rice: 14, wood: 16, iron: 7 }, secPerUnit: 0.6, unlockBuildingLevel: 1 },
    { tier: 3, name: '홍화진 신궁', hanja: '興化鎭神弓', atk: 50, def: 30, hp: 275, power: 68, cost: { rice: 20, wood: 24, iron: 13 }, secPerUnit: 0.8, unlockBuildingLevel: 2 },
    { tier: 4, name: '연노수', hanja: '連弩手', atk: 76, def: 46, hp: 410, power: 105, cost: { rice: 28, wood: 34, iron: 21 }, secPerUnit: 1.0, unlockBuildingLevel: 3 },
    { tier: 5, name: '화통도감 포수', hanja: '火㷁都監', atk: 118, def: 68, hp: 620, power: 162, cost: { rice: 40, wood: 48, iron: 34 }, secPerUnit: 1.25, unlockBuildingLevel: 5 },
  ],
  cavalry: [
    { tier: 1, name: '척후 기마', hanja: '斥候騎馬', atk: 17, def: 14, hp: 125, power: 24, cost: { rice: 11, wood: 7, iron: 5 }, secPerUnit: 0.45, unlockBuildingLevel: 0 },
    { tier: 2, name: '신기군 경기병', hanja: '神騎軍', atk: 29, def: 24, hp: 205, power: 42, cost: { rice: 18, wood: 10, iron: 9 }, secPerUnit: 0.6, unlockBuildingLevel: 1 },
    { tier: 3, name: '철갑 중기병', hanja: '鐵甲重騎', atk: 46, def: 39, hp: 325, power: 68, cost: { rice: 26, wood: 15, iron: 16 }, secPerUnit: 0.8, unlockBuildingLevel: 2 },
    { tier: 4, name: '별무반 돌격대', hanja: '別武班騎兵', atk: 70, def: 58, hp: 490, power: 105, cost: { rice: 36, wood: 22, iron: 25 }, secPerUnit: 1.0, unlockBuildingLevel: 3 },
    { tier: 5, name: '개경 친위기병', hanja: '親衛騎兵', atk: 106, def: 88, hp: 740, power: 162, cost: { rice: 52, wood: 30, iron: 38 }, secPerUnit: 1.25, unlockBuildingLevel: 5 },
  ],
};

export const TECH_TREE: TechDef[] = [
  // ===== GROWTH (성장) =====
  {
    id: 'gro_architecture',
    branch: 'growth',
    name: '개경 축성학',
    desc: '모든 영지 건물 건설 및 증축 속도를 크게 단축합니다.',
    maxLevel: 5,
    baseCost: { rice: 260, wood: 300, stone: 240 },
    baseSec: 20,
    effectPerLevel: '건설 속도 +8%/Lv',
    percentPerLevel: 8,
    effectLabel: '건설 속도',
    row: 0,
    col: 1,
    icon: '🏗️',
  },
  {
    id: 'gro_scholar',
    branch: 'growth',
    name: '국자감 경학',
    desc: '국자감의 모든 기술 연구 시간을 단축합니다.',
    maxLevel: 5,
    baseCost: { rice: 280, wood: 260, stone: 240 },
    baseSec: 22,
    effectPerLevel: '연구 속도 +8%/Lv',
    percentPerLevel: 8,
    effectLabel: '연구 속도',
    row: 1,
    col: 0,
    prereq: [{ id: 'gro_architecture', level: 1 }],
    icon: '📚',
  },
  {
    id: 'gro_medicine',
    branch: 'growth',
    name: '향약구급방',
    desc: '혜민국 부상병 치료 효율과 수용 능력을 높입니다.',
    maxLevel: 5,
    baseCost: { rice: 300, wood: 240 },
    baseSec: 20,
    effectPerLevel: '치료 효율 +10%/Lv',
    percentPerLevel: 10,
    effectLabel: '치료 효율',
    row: 1,
    col: 2,
    prereq: [{ id: 'gro_architecture', level: 1 }],
    icon: '🌿',
  },
  {
    id: 'gro_march',
    branch: 'growth',
    name: '역참 파발망',
    desc: '월드맵 부대 행군 및 자원 채집 속도를 높입니다.',
    maxLevel: 5,
    baseCost: { rice: 320, wood: 300, iron: 180 },
    baseSec: 25,
    effectPerLevel: '행군·채집 +10%/Lv',
    percentPerLevel: 10,
    effectLabel: '행군·채집 속도',
    row: 2,
    col: 1,
    prereq: [{ id: 'gro_scholar', level: 1 }, { id: 'gro_medicine', level: 1 }],
    icon: '🐎',
  },
  {
    id: 'gro_logistics',
    branch: 'growth',
    name: '조운선 물류망',
    desc: '병사 훈련 속도와 전체 영지 성장 효율을 극대화합니다.',
    maxLevel: 5,
    baseCost: { rice: 420, wood: 400, stone: 320, iron: 220 },
    baseSec: 30,
    effectPerLevel: '훈련 속도 +10%/Lv',
    percentPerLevel: 10,
    effectLabel: '훈련 속도',
    row: 3,
    col: 1,
    prereq: [{ id: 'gro_march', level: 1 }],
    icon: '⛵',
  },

  // ===== ECONOMY (경제) =====
  {
    id: 'eco_farming',
    branch: 'economy',
    name: '고려 수리 농법',
    desc: '저수지와 수차를 정비해 미곡 생산량을 높입니다.',
    maxLevel: 5,
    baseCost: { rice: 220, wood: 220 },
    baseSec: 18,
    effectPerLevel: '미곡 생산 +12%/Lv',
    percentPerLevel: 12,
    effectLabel: '미곡 생산',
    row: 0,
    col: 1,
    icon: '🌾',
  },
  {
    id: 'eco_logging',
    branch: 'economy',
    name: '송악산 벌목술',
    desc: '제재소 목재 생산량과 채집 효율을 높입니다.',
    maxLevel: 5,
    baseCost: { rice: 240, wood: 200, stone: 140 },
    baseSec: 20,
    effectPerLevel: '목재 생산 +12%/Lv',
    percentPerLevel: 12,
    effectLabel: '목재 생산',
    row: 1,
    col: 0,
    prereq: [{ id: 'eco_farming', level: 1 }],
    icon: '🪵',
  },
  {
    id: 'eco_masonry',
    branch: 'economy',
    name: '화강암 채석술',
    desc: '채석장 석재 생산량을 크게 높입니다.',
    maxLevel: 5,
    baseCost: { wood: 240, stone: 190 },
    baseSec: 22,
    effectPerLevel: '석재 생산 +12%/Lv',
    percentPerLevel: 12,
    effectLabel: '석재 생산',
    row: 1,
    col: 2,
    prereq: [{ id: 'eco_farming', level: 1 }],
    icon: '🪨',
  },
  {
    id: 'eco_smelting',
    branch: 'economy',
    name: '고려 철제련술',
    desc: '철광산 철광 생산량과 제련 수율을 높입니다.',
    maxLevel: 5,
    baseCost: { wood: 260, stone: 220, iron: 160 },
    baseSec: 26,
    effectPerLevel: '철광 생산 +12%/Lv',
    percentPerLevel: 12,
    effectLabel: '철광 생산',
    row: 2,
    col: 1,
    prereq: [{ id: 'eco_logging', level: 1 }, { id: 'eco_masonry', level: 1 }],
    icon: '⚒️',
  },
  {
    id: 'eco_commerce',
    branch: 'economy',
    name: '벽란도 해상교역',
    desc: '모든 영지 자원 생산 및 채집량을 일괄 증폭합니다.',
    maxLevel: 5,
    baseCost: { rice: 380, wood: 360, stone: 300, iron: 260 },
    baseSec: 32,
    effectPerLevel: '전체 자원 +10%/Lv',
    percentPerLevel: 10,
    effectLabel: '전체 자원 생산',
    row: 3,
    col: 1,
    prereq: [{ id: 'eco_smelting', level: 1 }],
    icon: '🏺',
  },

  // ===== MILITARY (전투) =====
  {
    id: 'mil_infantry',
    branch: 'military',
    name: '신보군 찰갑 강화',
    desc: '보병 및 전군 기본 공격력과 방어력을 강화합니다.',
    maxLevel: 5,
    baseCost: { rice: 280, stone: 220, iron: 220 },
    baseSec: 22,
    effectPerLevel: '보병 공·방 +10%/Lv',
    percentPerLevel: 10,
    effectLabel: '보병 공·방',
    row: 0,
    col: 1,
    icon: '🛡️',
  },
  {
    id: 'mil_archery',
    branch: 'military',
    name: '고려 각궁·연노',
    desc: '궁병 사거리와 원거리 화살 공격력을 높입니다.',
    maxLevel: 5,
    baseCost: { rice: 280, wood: 300, iron: 200 },
    baseSec: 24,
    effectPerLevel: '궁병 공격 +10%/Lv',
    percentPerLevel: 10,
    effectLabel: '궁병 공격력',
    row: 1,
    col: 0,
    prereq: [{ id: 'mil_infantry', level: 1 }],
    icon: '🏹',
  },
  {
    id: 'mil_cavalry',
    branch: 'military',
    name: '신기군 등자·마갑',
    desc: '기병 돌격력과 전체 부대 체력을 높입니다.',
    maxLevel: 5,
    baseCost: { rice: 320, wood: 220, iron: 260 },
    baseSec: 24,
    effectPerLevel: '기병·체력 +10%/Lv',
    percentPerLevel: 10,
    effectLabel: '기병·부대 체력',
    row: 1,
    col: 2,
    prereq: [{ id: 'mil_infantry', level: 1 }],
    icon: '⚔️',
  },
  {
    id: 'mil_gunpowder',
    branch: 'military',
    name: '화통도감 화약술',
    desc: '영웅 필살기 피해와 성문 방어전 화력을 높입니다.',
    maxLevel: 5,
    baseCost: { rice: 360, stone: 280, iron: 320 },
    baseSec: 28,
    effectPerLevel: '전투 공격 +12%/Lv',
    percentPerLevel: 12,
    effectLabel: '전투 공격력',
    row: 2,
    col: 1,
    prereq: [{ id: 'mil_archery', level: 1 }, { id: 'mil_cavalry', level: 1 }],
    icon: '💥',
  },
  {
    id: 'mil_command',
    branch: 'military',
    name: '별무반 총군령',
    desc: '모든 영웅과 병사의 공격력·체력을 대폭 강화합니다.',
    maxLevel: 5,
    baseCost: { rice: 460, wood: 360, stone: 340, iron: 420 },
    baseSec: 34,
    effectPerLevel: '전군 공·체 +10%/Lv',
    percentPerLevel: 10,
    effectLabel: '전군 공·체력',
    row: 3,
    col: 1,
    prereq: [{ id: 'mil_gunpowder', level: 1 }],
    icon: '👑',
  },
];

export const CONQUEST_STAGES = [
  { id: 1, chapter: '제1장 개경 수비', name: '1-1 송악산 도적 소탕', power: 1800, enemyName: '산적 두목', rewardRice: 500, rewardXp: 4, rewardEun: 60 },
  { id: 2, chapter: '제1장 개경 수비', name: '1-2 예성강 밀수단', power: 2400, enemyName: '예성강 수적', rewardRice: 650, rewardXp: 5, rewardEun: 70 },
  { id: 3, chapter: '제1장 개경 수비', name: '1-3 남대문 야습 저지', power: 3200, enemyName: '반란군 선봉장', rewardRice: 800, rewardXp: 6, rewardEun: 90 },
  { id: 4, chapter: '제2장 흥화진 혈전', name: '2-1 의주 외곽 정찰대', power: 4300, enemyName: '거란 척후장', rewardRice: 1000, rewardXp: 8, rewardEun: 100 },
  { id: 5, chapter: '제2장 흥화진 혈전', name: '2-2 흥화진 성문 사수', power: 5600, enemyName: '거란 공성대장', rewardRice: 1300, rewardXp: 10, rewardEun: 120 },
  { id: 6, chapter: '제2장 흥화진 혈전', name: '2-3 곽주성 기습 탈환', power: 7200, enemyName: '거란 수비대장', rewardRice: 1600, rewardXp: 12, rewardEun: 150 },
  { id: 7, chapter: '제3장 동북 9성 정벌', name: '3-1 정평 관문 돌파', power: 9200, enemyName: '여진 철기장', rewardRice: 2000, rewardXp: 14, rewardEun: 170 },
  { id: 8, chapter: '제3장 동북 9성 정벌', name: '3-2 석성 포위 섬멸', power: 11500, enemyName: '여진 추장', rewardRice: 2400, rewardXp: 16, rewardEun: 200 },
  { id: 9, chapter: '제3장 동북 9성 정벌', name: '3-3 길주성 결전', power: 14200, enemyName: '완안부 대장', rewardRice: 2900, rewardXp: 18, rewardEun: 240 },
  { id: 10, chapter: '제4장 처인성·진포전', name: '4-1 진포 왜구 선단 격파', power: 17500, enemyName: '왜구 대선장', rewardRice: 3500, rewardXp: 22, rewardEun: 280 },
  { id: 11, chapter: '제4장 처인성·진포전', name: '4-2 처인성 포위 돌파', power: 21000, enemyName: '살리타 선봉군', rewardRice: 4200, rewardXp: 26, rewardEun: 320 },
  { id: 12, chapter: '제4장 처인성·진포전', name: '4-3 충주성 노비군 합공', power: 25500, enemyName: '몽골 공성대', rewardRice: 5000, rewardXp: 30, rewardEun: 380 },
  { id: 13, chapter: '제5장 귀주대첩', name: '5-1 삼교천 수공 매복', power: 31000, enemyName: '소배압 선봉대', rewardRice: 6200, rewardXp: 35, rewardEun: 450 },
  { id: 14, chapter: '제5장 귀주대첩', name: '5-2 귀주 평야 대회전', power: 38000, enemyName: '거란 정예 철기', rewardRice: 7500, rewardXp: 42, rewardEun: 550 },
  { id: 15, chapter: '제5장 귀주대첩', name: '5-3 소배압 본진 섬멸', power: 46000, enemyName: '거란 총사령관 소배압', rewardRice: 10000, rewardXp: 60, rewardEun: 800 },
];

export const ARENA_RIVALS = [
  { id: 'rival_1', name: '황주 호족 김철', title: '지방 절도사', rank: 42, power: 2600, rewardEun: 80, points: 25 },
  { id: 'rival_2', name: '서경 유수 조위총', title: '서경 반란군', rank: 28, power: 4800, rewardEun: 120, points: 40 },
  { id: 'rival_3', name: '여진 맹안 오아속', title: '동북 여진 철기', rank: 15, power: 9500, rewardEun: 180, points: 65 },
  { id: 'rival_4', name: '거란 선봉 야율분노', title: '거란 정예군', rank: 7, power: 18000, rewardEun: 260, points: 95 },
  { id: 'rival_5', name: '거란 대원수 소배압', title: '요나라 총사령관', rank: 1, power: 34000, rewardEun: 450, points: 150 },
];

export interface EventCycleWeek {
  week: number;
  title: string;
  subtitle: string;
  badge: string;
  days: string;
  desc: string;
  rewards: string[];
  actionKey: 'tiger' | 'waegu' | 'alliance' | 'castle';
  actionLabel: string;
  active?: boolean;
}

export const FOUR_WEEK_EVENT_CYCLE: EventCycleWeek[] = [
  {
    week: 1,
    title: '백두산 호랑이 사냥',
    subtitle: '연맹 협동 보스 토벌 (Bear Hunt)',
    badge: '1주차',
    days: '월~수 · 48시간',
    desc: '성채 외곽에 출몰한 백두산 대호를 연맹원들과 집결해 토벌하고 가속령과 고려청자 보물함을 획득하세요.',
    rewards: ['은병 ×300', '파발 가속령', '고려청자 보물함'],
    actionKey: 'tiger',
    actionLabel: '사냥 입장',
  },
  {
    week: 2,
    title: '왜구의 보복',
    subtitle: '성문 연속 웨이브 수성전 (Viking Vengeance)',
    badge: '2주차',
    days: '화·목 · 20웨이브',
    desc: '해안을 넘어 개경 성문으로 밀려드는 왜구 선봉대를 막아내고 방어 포인트와 영웅 조각을 챙기세요.',
    rewards: ['은병 ×400', '영웅 경험치 서책', '방어전 명예 훈장'],
    actionKey: 'waegu',
    actionLabel: '수성전 출전',
  },
  {
    week: 3,
    title: '고려 연맹 대항전',
    subtitle: '건설·연구·훈련 총력전 (Alliance Brawl)',
    badge: '3주차',
    days: '월~토 · 6일간',
    desc: '연맹원들과 함께 건설·국자감 연구·병력 훈련 점수를 경쟁해 영지 영구 버프와 모집령을 획득합니다.',
    rewards: ['조정 모집령 ×5', '연맹 건설 버프', '은병 ×500'],
    actionKey: 'alliance',
    actionLabel: '연맹 이동',
  },
  {
    week: 4,
    title: '양계 대전쟁 & 왕성전',
    subtitle: '서버 대항전 KvK · 국왕 즉위전 (Castle Battle)',
    badge: '4주차 · 진행 중',
    days: '금~일 · 최강 서버전',
    desc: '개경 만월대 왕성과 동서남북 4성루를 점령해 고려 국왕의 옥좌를 차지하고 서버 대항전(KvK) 승리를 거머쥐세요!',
    rewards: ['SSR 태조 왕건 조각', '고려 국왕 칭호', '은병 ×1,200'],
    actionKey: 'castle',
    actionLabel: '왕성 쟁탈전 입장',
    active: true,
  },
];

export const KVK_REWARD_MILESTONES = [
  { score: 500, label: '전초전 공훈', eunbyeong: 200, tokens: 1, wangGeonShards: 3 },
  { score: 1500, label: '성루 탈환 훈장', eunbyeong: 350, tokens: 2, wangGeonShards: 5 },
  { score: 3000, label: '만월대 개국 공신', eunbyeong: 600, tokens: 3, wangGeonShards: 10 },
];

export interface WorldZoneDef {
  zone: number;
  name: string;
  subtitle: string;
  radiusPct: number; // % of 2000px map radius from center (50,50)
  reqGwanaLv: number;
  reqWave: number;
  scoutCost: { rice: number; wood: number };
}

export const WORLD_ZONES: WorldZoneDef[] = [
  { zone: 1, name: '1구역 · 개경 근교', subtitle: '예성강 농토 · 송악산 적송림 · 도적 소굴', radiusPct: 19, reqGwanaLv: 1, reqWave: 1, scoutCost: { rice: 0, wood: 0 } },
  { zone: 2, name: '2구역 · 경기·서해도', subtitle: '화강암 채석지 · 황해도 철광맥 · 거란 척후', radiusPct: 30, reqGwanaLv: 2, reqWave: 2, scoutCost: { rice: 350, wood: 350 } },
  { zone: 3, name: '3구역 · 삼남·강원', subtitle: '풍요 곡창지 · 남해 왜구 · 연맹 요충지', radiusPct: 41, reqGwanaLv: 4, reqWave: 4, scoutCost: { rice: 650, wood: 650 } },
  { zone: 4, name: '4구역 · 북계·동계 양계', subtitle: '흥화진 · 동북 9성 · 몽골 기마병 · 연맹 보스', radiusPct: 52, reqGwanaLv: 6, reqWave: 6, scoutCost: { rice: 1100, wood: 1100 } },
  { zone: 5, name: '5구역 · 만월대 왕성·국경 요새', subtitle: '개경 만월대 왕성 쟁탈전 · 국경 대군 본영', radiusPct: 72, reqGwanaLv: 8, reqWave: 8, scoutCost: { rice: 1600, wood: 1600 } },
];

export const WORLD_TILES: WorldTile[] = [
  // Zone 1 (radius <= 19% from center 50,50)
  { id: 'w_rice_1', x: 40, y: 55, type: 'rice', name: '예성강 비옥 농토 Lv.2', level: 2, amount: 1400, zone: 1 },
  { id: 'w_wood_1', x: 60, y: 54, type: 'wood', name: '송악산 적송림 Lv.2', level: 2, amount: 1400, zone: 1 },
  { id: 'w_bandit_1', x: 44, y: 38, type: 'bandit', name: '송악 도적 소굴 Lv.2', level: 2, power: 1900, zone: 1 },
  { id: 'w_rice_1b', x: 58, y: 40, type: 'rice', name: '개경 근교 논밭 Lv.3', level: 3, amount: 1800, zone: 1 },

  // Zone 2 (radius 19..30%)
  { id: 'w_stone_1', x: 28, y: 44, type: 'stone', name: '화강암 채석지 Lv.4', level: 4, amount: 1600, zone: 2 },
  { id: 'w_iron_1', x: 73, y: 45, type: 'iron', name: '황해도 철광맥 Lv.4', level: 4, amount: 1500, zone: 2 },
  { id: 'w_khitan_0', x: 35, y: 69, type: 'khitan', name: '거란 정찰 소대 Lv.3', level: 3, power: 3400, zone: 2 },
  { id: 'w_wood_2', x: 66, y: 68, type: 'wood', name: '서해도 참나무 숲 Lv.4', level: 4, amount: 2100, zone: 2 },

  // Zone 3 (radius 30..41%)
  { id: 'w_bandit_2', x: 78, y: 72, type: 'bandit', name: '남해 왜구 약탈대 Lv.5', level: 5, power: 5200, zone: 3 },
  { id: 'w_khitan_1', x: 20, y: 31, type: 'khitan', name: '거란 정찰 기병대 Lv.5', level: 5, power: 6800, zone: 3 },
  { id: 'w_rice_3', x: 24, y: 73, type: 'rice', name: '전라도 대곡창 Lv.5', level: 5, amount: 2900, zone: 3 },
  { id: 'w_iron_3', x: 82, y: 34, type: 'iron', name: '강원 태백 철산 Lv.5', level: 5, amount: 2400, zone: 3 },

  // Zone 4 (radius 41..52%)
  { id: 'w_fort_n', x: 48, y: 14, type: 'fortress', name: '양계 요충지 · 흥화진', level: 6, power: 8500, owner: '고려 연맹', zone: 4 },
  { id: 'w_fort_e', x: 86, y: 24, type: 'fortress', name: '동북 9성 · 길주성', level: 6, power: 12000, owner: '중립', zone: 4 },
  { id: 'w_mongol_1', x: 68, y: 18, type: 'mongol', name: '몽골 기마 척후대 Lv.7', level: 7, power: 13800, zone: 4 },
  { id: 'w_khitan_2', x: 28, y: 16, type: 'khitan', name: '여진 철기 선봉대 Lv.6', level: 6, power: 10500, zone: 4 },
  { id: 'w_boss', x: 52, y: 86, type: 'boss', name: '[연맹 집결] 거란 대군 본영', level: 8, power: 22000, zone: 4 },

  // Zone 5 (outermost crown & border citadels)
  { id: 'w_capital', x: 16, y: 16, type: 'capital', name: '개경 만월대 왕성 (왕성 쟁탈전)', level: 10, power: 28000, owner: '몽골 원나라 수비대', zone: 5 },
  { id: 'w_mongol_2', x: 86, y: 84, type: 'mongol', name: '몽골 원정군 총본부 Lv.9', level: 9, power: 24500, zone: 5 },
  { id: 'w_stone_5', x: 14, y: 82, type: 'stone', name: '탐라 화산석 광산 Lv.7', level: 7, amount: 4200, zone: 5 },
];

export const CHAPTER_QUESTS: QuestDef[] = [
  {
    id: 'q1_upgrade_gwana',
    chapter: 1,
    title: '개경 관아 Lv.2 증축',
    desc: '관아(개경부)를 Lv.2 이상으로 증축해 고을을 여세요.',
    check: (s) => s.buildings.gwana.level >= 2,
    progress: (s) => ({ current: Math.min(2, s.buildings.gwana.level), target: 2 }),
    reward: { rice: 600, wood: 600, eunbyeong: 100, speedups: 2 },
    focusBuilding: 'gwana',
  },
  {
    id: 'q1b_build_wall',
    chapter: 1,
    title: '계곡 길목에 목책 방벽 건설',
    desc: '계곡 방벽 건설 터에 목책 방벽을 세워 침공군을 저지하세요.',
    check: (s) => (s.buildings.wall?.level ?? 0) >= 1,
    progress: (s) => ({ current: Math.min(1, s.buildings.wall?.level ?? 0), target: 1 }),
    reward: { wood: 550, stone: 450, eunbyeong: 120, speedups: 1 },
    focusBuilding: 'wall',
  },
  {
    id: 'q1c_build_sawmill',
    chapter: 1,
    title: '송악 벌목장 개척',
    desc: '황무지 터에 벌목장을 신축해 목재 생산을 시작하세요.',
    check: (s) => (s.buildings.sawmill?.level ?? 0) >= 1,
    progress: (s) => ({ current: Math.min(1, s.buildings.sawmill?.level ?? 0), target: 1 }),
    reward: { rice: 500, wood: 700, eunbyeong: 100 },
    focusBuilding: 'sawmill',
  },
  {
    id: 'q2_defense_wave1',
    chapter: 1,
    title: '침공 적군 15명 격퇴',
    desc: '계곡 전장에서 몰려오는 거란·왜구 침공군 15명을 물리치세요.',
    check: (s) => s.stats.enemiesDefeated >= 15 || s.defenseWave >= 2,
    progress: (s) => ({ current: Math.min(15, s.stats.enemiesDefeated), target: 15 }),
    reward: { rice: 800, wood: 700, iron: 400, eunbyeong: 150, recruitTokens: 2 },
    focusBuilding: 'wall',
  },
  {
    id: 'q3_train_troops',
    chapter: 1,
    title: '신보군 병영 개척 및 훈련',
    desc: '신보군 병영을 세우고 보병을 50명 이상 보유하세요.',
    check: (s) => s.buildings.barracks.level >= 1 && s.troops.infantry.count >= 50,
    progress: (s) => ({ current: Math.min(50, s.troops.infantry.count), target: 50 }),
    reward: { rice: 900, stone: 600, eunbyeong: 120 },
    focusBuilding: 'barracks',
  },
  {
    id: 'q4_recruit_hero',
    chapter: 2,
    title: '객관 명장 등용',
    desc: '객관에서 고려 영웅 모집을 1회 이상 진행하세요.',
    check: (s) => s.stats.recruitsDone >= 1,
    progress: (s) => ({ current: Math.min(1, s.stats.recruitsDone), target: 1 }),
    reward: { rice: 1000, wood: 1000, eunbyeong: 200, xpBooks: 8 },
    focusBuilding: 'gaekgwan',
  },
  {
    id: 'q5_conquest_1',
    chapter: 2,
    title: '정벌 제1장 출정',
    desc: '정벌 스테이지 1-1을 클리어하세요.',
    check: (s) => s.conquestStage >= 1,
    progress: (s) => ({ current: Math.min(1, s.conquestStage), target: 1 }),
    reward: { rice: 1200, wood: 1000, iron: 600, eunbyeong: 200 },
    focusTab: 'conquest',
  },
  {
    id: 'q6_research_tech',
    chapter: 2,
    title: '국자감 기술 연구',
    desc: '국자감에서 기술 연구를 1레벨 이상 완료하세요.',
    check: (s) => Object.values(s.tech).some((v) => v >= 1),
    progress: (s) => ({ current: Object.values(s.tech).some((v) => v >= 1) ? 1 : 0, target: 1 }),
    reward: { rice: 1400, stone: 1000, eunbyeong: 220, speedups: 3 },
    focusBuilding: 'gukjagam',
  },
  {
    id: 'q7_world_march',
    chapter: 3,
    title: '양계 월드맵 출병',
    desc: '월드맵에서 채집 또는 토벌 행군을 파견하세요.',
    check: (s) => s.marches.length > 0 || s.stats.enemiesDefeated >= 30,
    progress: (s) => ({ current: Math.min(30, s.stats.enemiesDefeated), target: 30 }),
    reward: { rice: 1800, wood: 1600, iron: 1000, eunbyeong: 300, recruitTokens: 3 },
    focusTab: 'world',
  },
  {
    id: 'q8_gwana_5',
    chapter: 3,
    title: '개경 성채 대도약 (관아 Lv.5)',
    desc: '관아를 Lv.5까지 증축해 고려의 위용을 세우세요.',
    check: (s) => s.buildings.gwana.level >= 5,
    progress: (s) => ({ current: Math.min(5, s.buildings.gwana.level), target: 5 }),
    reward: { rice: 3000, wood: 3000, stone: 2500, iron: 2000, eunbyeong: 500 },
    focusBuilding: 'gwana',
  },
];

export const CHAPTER_TITLES: Record<number, { title: string; subtitle: string }> = {
  1: { title: '제1장 · 개경 영지 개척', subtitle: '관아와 기반 작업장을 세워 백성을 정착시키세요' },
  2: { title: '제2장 · 성채 방비와 명장 등용', subtitle: '병영을 갖추고 고려 명장과 함께 침공을 막아내세요' },
  3: { title: '제3장 · 양계 출병과 대도약', subtitle: '월드맵으로 원정을 떠나 고려의 위용을 떨치세요' },
};

export const DAILY_TASKS: DailyTaskDef[] = [
  {
    id: 'daily_collect',
    key: 'collect',
    title: '영지 자원 수확',
    desc: '영지 작업장에서 자원을 1회 이상 수확하세요.',
    target: 1,
    points: 30,
    reward: { rice: 800, wood: 600 },
    focusBuilding: 'farm',
  },
  {
    id: 'daily_recruit',
    key: 'recruit',
    title: '객관 영웅 모집',
    desc: '개경 객관에서 영웅 모집을 1회 진행하세요.',
    target: 1,
    points: 35,
    reward: { eunbyeong: 80, xpBooks: 3 },
    openModal: 'tavern',
  },
  {
    id: 'daily_train',
    key: 'train',
    title: '병사 훈련 완료',
    desc: '병영·궁방·마구간에서 병사를 1회 훈련하세요.',
    target: 1,
    points: 30,
    reward: { rice: 900, iron: 500 },
    openModal: 'training',
  },
  {
    id: 'daily_research',
    key: 'research',
    title: '국자감 기술 연구',
    desc: '국자감에서 기술 연구를 1회 시작하세요.',
    target: 1,
    points: 30,
    reward: { stone: 700, speedups: 2 },
    openModal: 'academy',
  },
  {
    id: 'daily_intel',
    key: 'intel',
    title: '정찰탑 첩보 수행',
    desc: '월드맵 정찰탑 첩보 임무를 1회 완료하세요.',
    target: 1,
    points: 30,
    reward: { hammers: 4, rice: 800 },
    openModal: 'intel',
  },
  {
    id: 'daily_arena',
    key: 'arena',
    title: '경기장 도전 1회',
    desc: '정벌 경기장에서 상대 성주에게 1회 도전하세요.',
    target: 1,
    points: 30,
    reward: { eunbyeong: 100, xpBooks: 3 },
    focusTab: 'conquest',
  },
  {
    id: 'daily_help',
    key: 'help',
    title: '연맹 도움 1회',
    desc: '맹약 화면에서 연맹원에게 도움을 1회 보내세요.',
    target: 1,
    points: 30,
    reward: { wood: 900, speedups: 2 },
    focusTab: 'alliance',
  },
];

export const DAILY_ACTIVITY_CHESTS: DailyActivityChestDef[] = [
  { points: 40, label: '40점', rewards: { eunbyeong: 150, rice: 1500 } },
  { points: 80, label: '80점', rewards: { speedups5m: 3, wood: 1500 } },
  { points: 120, label: '120점', rewards: { hammers: 8, stone: 1200 } },
  { points: 160, label: '160점', rewards: { eunbyeong: 300, hammers: 12 } },
  { points: 200, label: '200점', rewards: { recruitTokens: 2, eunbyeong: 500 } },
];

export const GROWTH_QUESTS: GrowthQuestDef[] = [
  {
    id: 'gq_gwana_2',
    title: '관아 Lv.2 증축 달성',
    desc: '개경 성채의 중심인 관아를 Lv.2 이상으로 키우세요.',
    check: (s) => s.buildings.gwana.level >= 2,
    progress: (s) => ({ current: Math.min(2, s.buildings.gwana.level), target: 2 }),
    reward: { eunbyeong: 200, rice: 1500, speedups: 3 },
    focusBuilding: 'gwana',
  },
  {
    id: 'gq_gwana_4',
    title: '관아 Lv.4 대성채 승격',
    desc: '관아를 Lv.4까지 증축하여 고려의 위엄을 세우세요.',
    check: (s) => s.buildings.gwana.level >= 4,
    progress: (s) => ({ current: Math.min(4, s.buildings.gwana.level), target: 4 }),
    reward: { eunbyeong: 450, recruitTokens: 2, hammers: 10 },
    focusBuilding: 'gwana',
  },
  {
    id: 'gq_heroes_5',
    title: '고려 명장 5명 등용',
    desc: '보유 중인 해금 영웅을 5명 이상 확보하세요.',
    check: (s) => Object.values(s.heroes).filter((h) => h.unlocked).length >= 5,
    progress: (s) => ({ current: Math.min(5, Object.values(s.heroes).filter((h) => h.unlocked).length), target: 5 }),
    reward: { eunbyeong: 250, universalShards: 5 },
    focusTab: 'heroes',
  },
  {
    id: 'gq_hero_lv15',
    title: '주력 명장 Lv.15 육성',
    desc: '보유 명장 중 1명을 Lv.15 이상으로 성장시키세요.',
    check: (s) => Math.max(...Object.values(s.heroes).filter((h) => h.unlocked).map((h) => h.level), 1) >= 15,
    progress: (s) => ({ current: Math.min(15, Math.max(...Object.values(s.heroes).filter((h) => h.unlocked).map((h) => h.level), 1)), target: 15 }),
    reward: { eunbyeong: 300, hammers: 8, speedups: 4 },
    focusTab: 'heroes',
  },
  {
    id: 'gq_troops_150',
    title: '정예 군단 150명 편성',
    desc: '보유 병사 총합 150명 이상을 훈련해 갖추세요.',
    check: (s) => Object.values(s.troops).reduce((sum, t) => sum + t.count, 0) >= 150,
    progress: (s) => ({ current: Math.min(150, Object.values(s.troops).reduce((sum, t) => sum + t.count, 0)), target: 150 }),
    reward: { rice: 2500, iron: 1500, speedups: 5 },
    focusBuilding: 'barracks',
  },
  {
    id: 'gq_conquest_3',
    title: '정벌 3관문 돌파',
    desc: '정벌 전장에서 제3관문 이상을 격파하세요.',
    check: (s) => s.conquestStage >= 3,
    progress: (s) => ({ current: Math.min(3, s.conquestStage), target: 3 }),
    reward: { eunbyeong: 400, recruitTokens: 2, universalShards: 5 },
    focusTab: 'conquest',
  },
  {
    id: 'gq_tech_5',
    title: '국자감 기술 5레벨 연구',
    desc: '국자감 연구 기술 레벨 합계 5 이상을 달성하세요.',
    check: (s) => Object.values(s.tech).reduce((a, b) => a + b, 0) >= 5,
    progress: (s) => ({ current: Math.min(5, Object.values(s.tech).reduce((a, b) => a + b, 0)), target: 5 }),
    reward: { wood: 2200, stone: 1800, eunbyeong: 250 },
    focusBuilding: 'gukjagam',
  },
];

export interface BagItemDef {
  name: string;
  desc: string;
  category: BagItemCategory;
  rarity: ItemRarity;
  icon: string;
  usable?: boolean;
  usageHint?: string;
}

export const BAG_ITEM_DEFS: Record<string, BagItemDef> = {
  // ── 1. 자원 (Resources) ──
  chest_rice: {
    name: '개경 군량미 상자',
    desc: '사용 시 미곡 1,000을 즉시 획득합니다.',
    category: 'resource',
    rarity: 'uncommon',
    icon: '🌾',
    usable: true,
  },
  chest_wood: {
    name: '송악 목재 상자',
    desc: '사용 시 목재 1,000을 즉시 획득합니다.',
    category: 'resource',
    rarity: 'uncommon',
    icon: '🪵',
    usable: true,
  },
  chest_stone: {
    name: '화강암 석재 상자',
    desc: '사용 시 석재 800을 즉시 획득합니다.',
    category: 'resource',
    rarity: 'rare',
    icon: '🪨',
    usable: true,
  },
  chest_iron: {
    name: '고려 철광 상자',
    desc: '사용 시 철광 800을 즉시 획득합니다.',
    category: 'resource',
    rarity: 'rare',
    icon: '⚒️',
    usable: true,
  },
  chest_eunbyeong: {
    name: '은병 보물 상자',
    desc: '사용 시 고려 은병 100을 즉시 획득합니다.',
    category: 'resource',
    rarity: 'epic',
    icon: '💰',
    usable: true,
  },
  celadon_box: {
    name: '고려청자 보물함',
    desc: '사용 시 은병 150 + 미곡 800 + 철광 500을 획득합니다.',
    category: 'resource',
    rarity: 'legendary',
    icon: '🏺',
    usable: true,
  },

  // ── 2. 가속 (Speedups) ──
  speedup_1m: {
    name: '범용 가속령 (1분)',
    desc: '진행 중인 건설·연구·훈련 시간을 1분 단축합니다. 대기열이 없으면 영지 자원을 즉시 생산합니다.',
    category: 'speedup',
    rarity: 'uncommon',
    icon: '⚡',
    usable: true,
  },
  speedup_5m: {
    name: '범용 가속령 (5분)',
    desc: '진행 중인 건설·연구·훈련 시간을 5분 단축합니다. 대기열이 없으면 영지 자원을 즉시 생산합니다.',
    category: 'speedup',
    rarity: 'rare',
    icon: '🔥',
    usable: true,
  },
  speedup_15m: {
    name: '건설·연구 가속령 (15분)',
    desc: '진행 중인 건설·연구·훈련 시간을 15분 대폭 단축합니다.',
    category: 'speedup',
    rarity: 'epic',
    icon: '⏱️',
    usable: true,
  },
  speedup_60m: {
    name: '어명 가속령 (1시간)',
    desc: '진행 중인 건설·연구·훈련 시간을 1시간 즉시 단축합니다.',
    category: 'speedup',
    rarity: 'legendary',
    icon: '⏳',
    usable: true,
  },

  // ── 3. 전투 (Combat) ──
  stamina_tonic: {
    name: '성주 체력 회복약 (+50)',
    desc: '개경 특제 인삼탕. 사용 시 성주 체력을 즉시 +50 회복합니다.',
    category: 'combat',
    rarity: 'rare',
    icon: '🍵',
    usable: true,
  },
  peace_shield_8h: {
    name: '8시간 평화 보호막',
    desc: '8시간 동안 외부 정찰 및 약탈 공격으로부터 개경 영지를 안전하게 보호합니다.',
    category: 'combat',
    rarity: 'epic',
    icon: '🛡️',
    usable: true,
  },
  atk_scroll_10: {
    name: '공격력 +10% 군령',
    desc: '2시간 동안 모든 출정·수성 부대의 공격력을 +10% 강화합니다.',
    category: 'combat',
    rarity: 'epic',
    icon: '⚔️',
    usable: true,
  },
  def_scroll_10: {
    name: '방어력 +10% 군령',
    desc: '2시간 동안 모든 출정·수성 부대의 방어력을 +10% 강화합니다.',
    category: 'combat',
    rarity: 'epic',
    icon: '🔰',
    usable: true,
  },
  relocate_scroll: {
    name: '영지 이전령',
    desc: '월드맵 연맹 영토 내 원하는 좌표로 영지를 즉시 이전합니다.',
    category: 'combat',
    rarity: 'legendary',
    icon: '🗺️',
    usable: true,
  },

  // ── 4. 기타 (Misc / Hero & Gear Materials) ──
  silver_key: {
    name: '은열쇠',
    desc: '사용 시 일반 모집을 진행해 영웅 조각 및 자원을 획득합니다.',
    category: 'misc',
    rarity: 'rare',
    icon: '🗝️',
    usable: true,
  },
  recruit_token: {
    name: '황금 모집령',
    desc: '사용 시 고려 명장을 등용하고 명장 조각을 획득합니다.',
    category: 'misc',
    rarity: 'legendary',
    icon: '🏮',
    usable: true,
  },
  universal_shard: {
    name: '만능 명장 조각',
    desc: '사용 시 출전 중인 핵심 명장에게 만능 조각을 즉시 배정합니다.',
    category: 'misc',
    rarity: 'legendary',
    icon: '🌟',
    usable: true,
  },
  xp_book: {
    name: '병법 서책 (경험치)',
    desc: '2권당 출전 명장의 레벨을 +1 즉시 올립니다.',
    category: 'misc',
    rarity: 'rare',
    icon: '📜',
    usable: true,
  },
  vip_points_200: {
    name: 'VIP 점수 (+200)',
    desc: '사용 시 VIP 점수를 +200 획득하여 VIP 등급을 올립니다.',
    category: 'misc',
    rarity: 'epic',
    icon: '👑',
    usable: true,
  },
  mythic_gear_chest: {
    name: '신화 영웅 장비 상자',
    desc: '개봉 시 단조 망치 ×15 + 장비 강화 부품 ×20 + 만능 명장 조각 ×4를 획득합니다.',
    category: 'misc',
    rarity: 'mythic',
    icon: '🎁',
    usable: true,
  },
  conquest_manual: {
    name: '정벌 교본',
    desc: '영웅 상세 화면에서 5v5 정벌 스킬을 강화하는 데 사용합니다.',
    category: 'misc',
    rarity: 'rare',
    icon: '📖',
    usable: false,
    usageHint: '영웅 → 스킬 → 정벌 스킬 강화',
  },
  expedition_manual: {
    name: '원정 교본',
    desc: '영웅 상세 화면에서 월드맵·집결 원정 스킬을 강화하는 데 사용합니다.',
    category: 'misc',
    rarity: 'epic',
    icon: '📘',
    usable: false,
    usageHint: '영웅 → 스킬 → 원정 스킬 강화',
  },
  forgehammer: {
    name: '단조 망치',
    desc: '영웅 장비의 망치 마스터리(Lv.0~20)를 강화하는 핵심 재료입니다.',
    category: 'misc',
    rarity: 'epic',
    icon: '🔨',
    usable: false,
    usageHint: '영웅 → 장비 → 망치 마스터리',
  },
  silk: {
    name: '비단',
    desc: '성주 장비(관모·호부·반지·시계·도포·바지) 승급에 필요한 고급 직물입니다.',
    category: 'misc',
    rarity: 'rare',
    icon: '🧵',
    usable: false,
    usageHint: '성주 프로필 → 성주 장비 승급',
  },
  alloy: {
    name: '공예 합금',
    desc: '성주 장비의 등급을 높이고 병종 공격·방어를 강화하는 단조 합금입니다.',
    category: 'misc',
    rarity: 'rare',
    icon: '🔩',
    usable: false,
    usageHint: '성주 프로필 → 성주 장비 승급',
  },
  charm_design: {
    name: '보석 도면',
    desc: '성주 장비에 장착된 3칸 성주 보석을 강화하는 정밀 도면입니다.',
    category: 'misc',
    rarity: 'epic',
    icon: '📐',
    usable: false,
    usageHint: '성주 프로필 → 성주 보석 강화',
  },
  charm_guide: {
    name: '보석 안내서',
    desc: '성주 보석의 파괴력·체력 % 옵션을 해방하는 장인의 안내서입니다.',
    category: 'misc',
    rarity: 'epic',
    icon: '📙',
    usable: false,
    usageHint: '성주 프로필 → 성주 보석 강화',
  },
  gear_parts: {
    name: '장비 강화 부품',
    desc: '영웅 4부위 장비의 일반 강화 레벨을 올리는 데 사용합니다.',
    category: 'misc',
    rarity: 'uncommon',
    icon: '⚙️',
    usable: false,
    usageHint: '영웅 → 장비 → 일반 강화',
  },
  exclusive_stone: {
    name: '명장 전용 강화석',
    desc: 'SSR 명장의 전용 무기를 강화해 집결·수성 효과를 높입니다.',
    category: 'misc',
    rarity: 'legendary',
    icon: '💎',
    usable: false,
    usageHint: '영웅 → 전용 무기 강화',
  },
  pet_food: {
    name: '영수 사료',
    desc: '왕실 수렵장 영수의 레벨을 올려 영구 전투력과 능력치를 강화합니다.',
    category: 'misc',
    rarity: 'uncommon',
    icon: '사료',
    usable: false,
    usageHint: '왕실 수렵장 · 영수 사료 급여',
  },
  pet_seal: {
    name: '영수 인장',
    desc: '영수의 성급을 돌파해 고유 패시브와 세련 상한을 확장합니다.',
    category: 'misc',
    rarity: 'epic',
    icon: '인장',
    usable: false,
    usageHint: '왕실 수렵장 · 영수 돌파',
  },
  pet_refine_stone: {
    name: '영수 세련석',
    desc: '영수의 4대 전투 능력치(공격·살상·방어·체력)를 세련 재조정합니다.',
    category: 'misc',
    rarity: 'rare',
    icon: '세련',
    usable: false,
    usageHint: '왕실 수렵장 · 영수 세련',
  },
  truegold_crystal: {
    name: '진금 결정',
    desc: '진금 도가니에서 정련한 순금 결정입니다. 개경 관아와 핵심 군영의 5분할 진금 승급에 사용됩니다.',
    category: 'misc',
    rarity: 'legendary',
    icon: '진금',
    usable: false,
    usageHint: '진금 승급 · 도가니',
  },
  life_essence: {
    name: '생명의 정수',
    desc: '고려 별서의 생명의 샘에서 솟아나는 정수입니다. 청자 정원 조형물 배치와 강화에 사용됩니다.',
    category: 'misc',
    rarity: 'epic',
    icon: '정수',
    usable: false,
    usageHint: '고려 별서 · 정원 꾸미기',
  },
};

export interface AllianceTechDef {
  id: string;
  branch: AllianceTechBranch;
  name: string;
  desc: string;
  effectPerLv: string;
  maxLevel: number;
  row: number; // 0..2
  col: number; // 0..2
  prereqId?: string;
  iconType:
    | 'users'
    | 'handshake'
    | 'hammer'
    | 'heart'
    | 'flag'
    | 'wheat'
    | 'compass'
    | 'wind'
    | 'crown'
    | 'shield'
    | 'zap'
    | 'swords';
}

export const ALLIANCE_TECH_DEFS: AllianceTechDef[] = [
  // 성장 (Growth)
  {
    id: 'al_org',
    branch: 'growth',
    name: '연맹 편제',
    desc: '연맹의 조직력을 강화하여 최대 수용 연맹원 수를 늘립니다.',
    effectPerLv: '연맹 최대 인원 +2/레벨',
    maxLevel: 5,
    row: 0,
    col: 1,
    iconType: 'users',
  },
  {
    id: 'al_coop',
    branch: 'growth',
    name: '협력 규약',
    desc: '사신관 연맹원 도움의 최대 횟수와 회당 시간 단축량을 대폭 높입니다.',
    effectPerLv: '도움 +1회 · 회당 +15초/레벨',
    maxLevel: 5,
    row: 1,
    col: 0,
    prereqId: 'al_org',
    iconType: 'handshake',
  },
  {
    id: 'al_build',
    branch: 'growth',
    name: '동맹 건설 조약',
    desc: '연맹원 전체의 영지 건물 건설 및 증축 속도를 단축합니다.',
    effectPerLv: '건설 속도 +3%/레벨',
    maxLevel: 5,
    row: 1,
    col: 2,
    prereqId: 'al_org',
    iconType: 'hammer',
  },
  {
    id: 'al_heal_res',
    branch: 'growth',
    name: '국자감·혜민국 협력',
    desc: '국자감 연구 속도와 혜민국 부상병 치료 속도를 동시에 가속합니다.',
    effectPerLv: '연구·치료 속도 +4%/레벨',
    maxLevel: 5,
    row: 2,
    col: 1,
    prereqId: 'al_coop',
    iconType: 'heart',
  },

  // 영토 (Territory)
  {
    id: 'al_flag',
    branch: 'territory',
    name: '연맹 깃발 확장',
    desc: '고려 연맹이 세울 수 있는 연맹 깃발 상한을 늘려 영토를 넓힙니다.',
    effectPerLv: '연맹 깃발 상한 +2/레벨',
    maxLevel: 5,
    row: 0,
    col: 1,
    iconType: 'flag',
  },
  {
    id: 'al_gather',
    branch: 'territory',
    name: '연맹 창고 · 채집',
    desc: '월드맵 자원지 채집 효율과 연맹 창고 비축 보호량을 높입니다.',
    effectPerLv: '채집 효율 +5%/레벨',
    maxLevel: 5,
    row: 1,
    col: 0,
    prereqId: 'al_flag',
    iconType: 'wheat',
  },
  {
    id: 'al_sanctuary_tp',
    branch: 'territory',
    name: '성역 순간이동',
    desc: '성역 및 개경 황성 쟁탈전 출정 시 행군 및 집결 속도를 높입니다.',
    effectPerLv: '성역·황성 행군 +8%/레벨',
    maxLevel: 5,
    row: 1,
    col: 2,
    prereqId: 'al_flag',
    iconType: 'compass',
  },
  {
    id: 'al_march',
    branch: 'territory',
    name: '영토 행군 가속',
    desc: '연맹 영토 내에서 이동하는 모든 부대의 행군 속도를 높입니다.',
    effectPerLv: '영토 행군 속도 +6%/레벨',
    maxLevel: 5,
    row: 2,
    col: 1,
    prereqId: 'al_gather',
    iconType: 'wind',
  },

  // 전투 (Battle)
  {
    id: 'al_rally',
    branch: 'battle',
    name: '집결 확장',
    desc: '연맹 집결 공격 및 대호·황성 집결 시 수용 가능한 최대 병력을 늘립니다.',
    effectPerLv: '집결 병력 +500/레벨',
    maxLevel: 5,
    row: 0,
    col: 1,
    iconType: 'crown',
  },
  {
    id: 'al_infantry',
    branch: 'battle',
    name: '신보군 정예화',
    desc: '전열 신보군의 방어력과 체력을 강화하여 적의 돌파를 막아냅니다.',
    effectPerLv: '신보군 방어·체력 +3%/레벨',
    maxLevel: 5,
    row: 1,
    col: 0,
    prereqId: 'al_rally',
    iconType: 'shield',
  },
  {
    id: 'al_cavalry',
    branch: 'battle',
    name: '신기군 돌격술',
    desc: '신기군의 공격력과 살상력을 높여 후열 돌파 피해를 극대화합니다.',
    effectPerLv: '신기군 공격·살상력 +3%/레벨',
    maxLevel: 5,
    row: 1,
    col: 2,
    prereqId: 'al_rally',
    iconType: 'zap',
  },
  {
    id: 'al_atk',
    branch: 'battle',
    name: '궁병대 · 전군 화력',
    desc: '궁병대와 전 병종의 공격력 및 살상력을 전면 강화합니다.',
    effectPerLv: '전군 공격·살상력 +3%/레벨',
    maxLevel: 5,
    row: 2,
    col: 1,
    prereqId: 'al_cavalry',
    iconType: 'swords',
  },
];

export interface AllianceTechBonuses {
  memberCapBonus: number;
  helpCountBonus: number;
  helpSecBonus: number;
  buildSpeedPct: number;
  researchHealSpeedPct: number;
  flagCapBonus: number;
  gatherPct: number;
  marchSpeedPct: number;
  rallyCapBonus: number;
  atkPct: number;
  lethalityPct: number;
  defPct: number;
  hpPct: number;
}

export function getAllianceTechBonuses(state: GameState): AllianceTechBonuses {
  const techs = state.alliance?.techs || {};
  const lv = (id: string) => techs[id]?.level || 0;
  return {
    memberCapBonus: lv('al_org') * 2,
    helpCountBonus: lv('al_coop') * 1,
    helpSecBonus: lv('al_coop') * 15,
    buildSpeedPct: lv('al_build') * 3,
    researchHealSpeedPct: lv('al_heal_res') * 4,
    flagCapBonus: lv('al_flag') * 2,
    gatherPct: lv('al_gather') * 5,
    marchSpeedPct: lv('al_sanctuary_tp') * 8 + lv('al_march') * 6,
    rallyCapBonus: lv('al_rally') * 500,
    atkPct: lv('al_cavalry') * 1.5 + lv('al_atk') * 3,
    lethalityPct: lv('al_cavalry') * 1.5 + lv('al_atk') * 2,
    defPct: lv('al_infantry') * 3,
    hpPct: lv('al_infantry') * 2.5,
  };
}

export const ROYAL_OFFICE_DEFS: RoyalOfficeDef[] = [
  {
    id: 'munhasijung',
    name: '문하시중',
    hanja: '門下侍中',
    title: '재상 · 건설 총괄',
    buffLabel: '건설 속도 +15%',
    buffKind: 'build',
    buffPct: 15,
    desc: '중서문하성 최고 재상으로 영지 내 모든 시설 건설과 증축을 15% 가속합니다.',
  },
  {
    id: 'byeongbu',
    name: '병부상서',
    hanja: '兵部尙書',
    title: '군정 · 병사 훈련',
    buffLabel: '훈련 속도 +15%',
    buffKind: 'train',
    buffPct: 15,
    desc: '병부를 통솔하여 신보군·신기군·궁병대 양성 및 승급 속도를 15% 높입니다.',
  },
  {
    id: 'hobu',
    name: '호부상서',
    hanja: '戶部尙書',
    title: '국정 · 학술 연구',
    buffLabel: '연구 속도 +15%',
    buffKind: 'research',
    buffPct: 15,
    desc: '국자감의 군사·경제 학술 연구를 지원하여 연구 완료 속도를 15% 높입니다.',
  },
  {
    id: 'eosadaebu',
    name: '어사대부',
    hanja: '御史大夫',
    title: '감찰 · 부상병 구호',
    buffLabel: '치료 속도 +20%',
    buffKind: 'heal',
    buffPct: 20,
    desc: '혜민국의 의약 보급을 총괄하여 중상병 일괄 치료 속도를 20% 가속합니다.',
  },
];

export function getActiveRoyalOffice(state: GameState): RoyalOfficeDef | null {
  const id = state.castleBattle?.activeRoyalOffice;
  const exp = state.castleBattle?.royalOfficeExpiresAt || 0;
  if (!id || exp <= Date.now()) return null;
  return ROYAL_OFFICE_DEFS.find((o) => o.id === id) || null;
}

export function createInitialEmbassyState(): EmbassyState {
  return {
    level: 1,
    dailyHelpCoins: 1200,
    helpRequests: [
      {
        id: 'help_1',
        lordName: '강감찬 장군',
        title: '연맹장',
        taskKind: 'build',
        taskName: '관아 Lv.6 증축',
        currentHelps: 4,
        maxHelps: 12,
        helpedByMe: false,
      },
      {
        id: 'help_2',
        lordName: '윤관 별무반장',
        title: '부연맹장',
        taskKind: 'research',
        taskName: '국자감 · 신기군 돌격술 연구',
        currentHelps: 7,
        maxHelps: 12,
        helpedByMe: false,
      },
      {
        id: 'help_3',
        lordName: '서희 공신',
        title: '외교 참모',
        taskKind: 'heal',
        taskName: '혜민국 중상자 280명 일괄 치료',
        currentHelps: 3,
        maxHelps: 12,
        helpedByMe: false,
      },
      {
        id: 'help_4',
        lordName: '양규 방어사',
        title: '선봉 대장',
        taskKind: 'build',
        taskName: '신궁영 Lv.5 증축',
        currentHelps: 5,
        maxHelps: 12,
        helpedByMe: false,
      },
    ],
    reinforcements: [
      {
        id: 'reinf_1',
        lordName: '강감찬 장군',
        allianceTag: '고려',
        heroId: 'gang_gamchan',
        infantry: 600,
        cavalry: 240,
        archer: 360,
        totalPower: 14800,
        arrivedAt: Date.now() - 1000 * 60 * 14,
      },
    ],
  };
}

export function createInitialSanctuaries(): SanctuaryZone[] {
  return [
    {
      id: 'sanc_songak',
      name: '송악산 성역',
      hanja: '松嶽聖域',
      occupier: '거란 선봉 사령관',
      allianceTag: '거란',
      garrisonPower: 14500,
      holdMinutes: 8,
      targetMinutes: 30,
      buffLabel: '전 병종 공격력 +5%',
      captured: false,
    },
    {
      id: 'sanc_yeseong',
      name: '예성강 나루 성역',
      hanja: '禮成江聖域',
      occupier: '고려 개경 의병단',
      allianceTag: '고려',
      garrisonPower: 13200,
      holdMinutes: 30,
      targetMinutes: 30,
      buffLabel: '건설·연구 속도 +5%',
      captured: true,
    },
    {
      id: 'sanc_seogyeong',
      name: '서경 대동 성역',
      hanja: '西京聖域',
      occupier: '여진 철기 선봉대',
      allianceTag: '여진',
      garrisonPower: 16800,
      holdMinutes: 5,
      targetMinutes: 30,
      buffLabel: '부대 방어력·체력 +6%',
      captured: false,
    },
  ];
}

export interface GovernorGearDef {
  slot: GovernorGearSlot;
  name: string;
  subtitle: string;
  troopType: 'infantry' | 'cavalry' | 'archer';
  troopLabel: string;
  statLabel: string;
  icon: string;
  baseSilk: number;
  baseAlloy: number;
}

export const GOVERNOR_GEAR_DEFS: GovernorGearDef[] = [
  { slot: 'helm', name: '성주 관모', subtitle: '관모', troopType: 'cavalry', troopLabel: '기병', statLabel: '기병 공격·방어', icon: '관모', baseSilk: 8, baseAlloy: 60 },
  { slot: 'necklace', name: '어명 호부', subtitle: '호부', troopType: 'cavalry', troopLabel: '기병', statLabel: '기병 공격·방어', icon: '호부', baseSilk: 8, baseAlloy: 60 },
  { slot: 'ring', name: '금동 반지', subtitle: '반지', troopType: 'archer', troopLabel: '궁병', statLabel: '궁병 공격·방어', icon: '반지', baseSilk: 8, baseAlloy: 60 },
  { slot: 'sword', name: '혼천 시계', subtitle: '시계', troopType: 'archer', troopLabel: '궁병', statLabel: '궁병 공격·방어', icon: '시계', baseSilk: 8, baseAlloy: 60 },
  { slot: 'armor', name: '비단 도포', subtitle: '도포', troopType: 'infantry', troopLabel: '보병', statLabel: '보병 공격·방어', icon: '도포', baseSilk: 8, baseAlloy: 60 },
  { slot: 'belt', name: '호위 바지', subtitle: '바지', troopType: 'infantry', troopLabel: '보병', statLabel: '보병 공격·방어', icon: '바지', baseSilk: 8, baseAlloy: 60 },
];

export interface GovernorGearTierInfo {
  level: number;
  rarity: ItemRarity;
  rarityLabel: string;
  tierLabel: string;
  stars: number;
  atkDefPct: number;
  silkCost: number;
  alloyCost: number;
}

export function getGovernorGearTierInfo(level: number): GovernorGearTierInfo {
  const lv = Math.max(1, Math.min(10, Math.floor(level || 1)));
  let rarity: ItemRarity = 'uncommon';
  let rarityLabel = '고급';
  if (lv >= 9) { rarity = 'mythic'; rarityLabel = '신화'; }
  else if (lv >= 7) { rarity = 'legendary'; rarityLabel = '전설'; }
  else if (lv >= 5) { rarity = 'epic'; rarityLabel = '영웅'; }
  else if (lv >= 3) { rarity = 'rare'; rarityLabel = '희귀'; }
  const stars = lv % 2 === 1 ? 1 : 2;
  return {
    level: lv,
    rarity,
    rarityLabel,
    tierLabel: `${rarityLabel} ★${stars}`,
    stars,
    atkDefPct: 6 + (lv - 1) * 4,
    silkCost: Math.round(8 * Math.pow(1.32, lv - 1)),
    alloyCost: Math.round(60 * Math.pow(1.28, lv - 1)),
  };
}

export function getGovernorCharmCost(level: number): { design: number; guide: number; lethalityPct: number; hpPct: number } {
  const lv = Math.max(1, Math.min(5, Math.floor(level || 1)));
  return {
    design: 4 + (lv - 1) * 4,
    guide: 4 + (lv - 1) * 4,
    lethalityPct: lv * 3,
    hpPct: lv * 3,
  };
}

export interface VipTierDef {
  level: number;
  reqPoints: number;
  buildSpeedPct: number;
  prodPct: number;
  trainSpeedPct: number;
  marchSlots: number;
  combatAtkPct: number;
  dailySsrShards: number;
  dailyChestDesc: string;
}

export const VIP_TIERS: VipTierDef[] = [
  { level: 1, reqPoints: 0, buildSpeedPct: 5, prodPct: 8, trainSpeedPct: 5, marchSlots: 2, combatAtkPct: 2, dailySsrShards: 0, dailyChestDesc: '황금 모집령 ×1 · 5분 가속 ×1 · 망치 ×2 · 은병 ×100' },
  { level: 2, reqPoints: 500, buildSpeedPct: 8, prodPct: 12, trainSpeedPct: 8, marchSlots: 2, combatAtkPct: 4, dailySsrShards: 0, dailyChestDesc: '황금 모집령 ×1 · 5분 가속 ×2 · 망치 ×3 · 은병 ×140' },
  { level: 3, reqPoints: 1000, buildSpeedPct: 10, prodPct: 15, trainSpeedPct: 10, marchSlots: 3, combatAtkPct: 6, dailySsrShards: 0, dailyChestDesc: '황금 모집령 ×1 · 5분 가속 ×2 · 망치 ×4 · 은병 ×180' },
  { level: 4, reqPoints: 1800, buildSpeedPct: 12, prodPct: 18, trainSpeedPct: 12, marchSlots: 3, combatAtkPct: 8, dailySsrShards: 0, dailyChestDesc: '황금 모집령 ×1 · 5분 가속 ×3 · 망치 ×5 · 은병 ×220' },
  { level: 5, reqPoints: 3000, buildSpeedPct: 15, prodPct: 22, trainSpeedPct: 15, marchSlots: 3, combatAtkPct: 10, dailySsrShards: 0, dailyChestDesc: '황금 모집령 ×1 · 5분 가속 ×3 · 망치 ×6 · 은병 ×260' },
  { level: 6, reqPoints: 4800, buildSpeedPct: 17, prodPct: 25, trainSpeedPct: 17, marchSlots: 4, combatAtkPct: 12, dailySsrShards: 0, dailyChestDesc: '황금 모집령 ×2 · 5분 가속 ×4 · 망치 ×7 · 은병 ×320' },
  { level: 7, reqPoints: 7200, buildSpeedPct: 20, prodPct: 28, trainSpeedPct: 20, marchSlots: 4, combatAtkPct: 14, dailySsrShards: 1, dailyChestDesc: 'SSR 조각 ×1 · 모집령 ×2 · 5분 가속 ×4 · 망치 ×8' },
  { level: 8, reqPoints: 10500, buildSpeedPct: 22, prodPct: 32, trainSpeedPct: 22, marchSlots: 4, combatAtkPct: 16, dailySsrShards: 1, dailyChestDesc: 'SSR 조각 ×1 · 모집령 ×2 · 5분 가속 ×5 · 망치 ×9' },
  { level: 9, reqPoints: 15000, buildSpeedPct: 24, prodPct: 35, trainSpeedPct: 24, marchSlots: 4, combatAtkPct: 18, dailySsrShards: 2, dailyChestDesc: 'SSR 조각 ×2 · 모집령 ×2 · 5분 가속 ×5 · 망치 ×10' },
  { level: 10, reqPoints: 21000, buildSpeedPct: 26, prodPct: 38, trainSpeedPct: 26, marchSlots: 5, combatAtkPct: 20, dailySsrShards: 2, dailyChestDesc: 'SSR 조각 ×2 · 모집령 ×2 · 5분 가속 ×6 · 망치 ×12' },
  { level: 11, reqPoints: 29000, buildSpeedPct: 28, prodPct: 42, trainSpeedPct: 28, marchSlots: 5, combatAtkPct: 22, dailySsrShards: 3, dailyChestDesc: 'SSR 조각 ×3 · 모집령 ×3 · 5분 가속 ×6 · 망치 ×14' },
  { level: 12, reqPoints: 40000, buildSpeedPct: 30, prodPct: 48, trainSpeedPct: 30, marchSlots: 5, combatAtkPct: 25, dailySsrShards: 3, dailyChestDesc: 'SSR 조각 ×3 · 모집령 ×3 · 5분 가속 ×8 · 망치 ×16' },
];

export function getVipTier(vipLevel: number): VipTierDef {
  return VIP_TIERS.find((t) => t.level === vipLevel) || VIP_TIERS[0];
}

export interface StorehouseSupplyMilestone {
  index: number;
  label: string;
  delaySec: number;
  title: string;
  rewardText: string;
  rewards: {
    stamina?: number;
    chest_rice?: number;
    chest_wood?: number;
    speedup_5m?: number;
    silver_key?: number;
    eunbyeong?: number;
  };
}

export const STOREHOUSE_SUPPLY_MILESTONES: StorehouseSupplyMilestone[] = [
  {
    index: 0,
    label: '즉시',
    delaySec: 0,
    title: '개경 개문 보급',
    rewardText: '성주 체력 +30 · 미곡 상자 ×1',
    rewards: { stamina: 30, chest_rice: 1 },
  },
  {
    index: 1,
    label: '1분',
    delaySec: 60,
    title: '군량·목재 보급',
    rewardText: '미곡 상자 ×2 · 목재 상자 ×2',
    rewards: { chest_rice: 2, chest_wood: 2 },
  },
  {
    index: 2,
    label: '3분',
    delaySec: 180,
    title: '행군 가속 보급',
    rewardText: '5분 가속령 ×2 · 은병 +60',
    rewards: { speedup_5m: 2, eunbyeong: 60 },
  },
  {
    index: 3,
    label: '5분',
    delaySec: 300,
    title: '객관 열쇠 보급',
    rewardText: '은열쇠 ×2 · 성주 체력 +30',
    rewards: { silver_key: 2, stamina: 30 },
  },
  {
    index: 4,
    label: '10분',
    delaySec: 600,
    title: '왕실 특급 보급',
    rewardText: '은병 +150 · 5분 가속령 ×3',
    rewards: { eunbyeong: 150, speedup_5m: 3 },
  },
];

export interface HeroRouletteSector {
  index: number;
  shortLabel: string;
  fullLabel: string;
  badge?: string;
  rarity: 'SSR' | 'SR' | 'R';
  color: string;
  accent: string;
  weight: number;
  reward: {
    heroId?: string;
    heroShards?: number;
    universal_shard?: number;
    recruit_token?: number;
    forgehammer?: number;
    speedup_15m?: number;
    expedition_manual?: number;
    eunbyeong?: number;
    resourceBoxes?: number;
  };
}

export const HERO_ROULETTE_SECTORS: HeroRouletteSector[] = [
  {
    index: 0,
    shortLabel: '왕건 조각×5',
    fullLabel: '태조 왕건 조각 ×5',
    badge: '대박!',
    rarity: 'SSR',
    color: '#d98c16',
    accent: '#fff1b8',
    weight: 6,
    reward: { heroId: 'wang_geon', heroShards: 5 },
  },
  {
    index: 1,
    shortLabel: '만능 조각×2',
    fullLabel: '만능 SSR 조각 ×2',
    rarity: 'SSR',
    color: '#b83227',
    accent: '#ffd8d0',
    weight: 9,
    reward: { universal_shard: 2 },
  },
  {
    index: 2,
    shortLabel: '모집령 ×1',
    fullLabel: '황금 모집령 ×1',
    rarity: 'SSR',
    color: '#2c689e',
    accent: '#d6ecff',
    weight: 10,
    reward: { recruit_token: 1 },
  },
  {
    index: 3,
    shortLabel: '단조 망치×5',
    fullLabel: '단조 망치 ×5',
    rarity: 'SR',
    color: '#9c5a1e',
    accent: '#ffe3bf',
    weight: 14,
    reward: { forgehammer: 5 },
  },
  {
    index: 4,
    shortLabel: '15분 가속×2',
    fullLabel: '15분 가속령 ×2',
    rarity: 'SR',
    color: '#278243',
    accent: '#d2f7db',
    weight: 15,
    reward: { speedup_15m: 2 },
  },
  {
    index: 5,
    shortLabel: '원정 교본×4',
    fullLabel: '원정 교본 ×4',
    rarity: 'SR',
    color: '#247378',
    accent: '#ccf3f5',
    weight: 14,
    reward: { expedition_manual: 4 },
  },
  {
    index: 6,
    shortLabel: '은병 120',
    fullLabel: '고려 은병 ×120',
    rarity: 'R',
    color: '#c48f21',
    accent: '#fff3c4',
    weight: 16,
    reward: { eunbyeong: 120 },
  },
  {
    index: 7,
    shortLabel: '자원 상자×3',
    fullLabel: '개경 자원 상자 ×3',
    rarity: 'R',
    color: '#4b7a2c',
    accent: '#e0f5cc',
    weight: 16,
    reward: { resourceBoxes: 3 },
  },
];

export interface HeroRouletteBonusChest {
  spins: number;
  label: string;
  desc: string;
  wangGeonShards: number;
  hammers?: number;
  recruitTokens?: number;
  universalShards?: number;
  eunbyeong?: number;
}

export const HERO_ROULETTE_BONUS_CHESTS: HeroRouletteBonusChest[] = [
  { spins: 5, label: '5회', desc: '태조 왕건 조각 ×5 · 단조 망치 ×6', wangGeonShards: 5, hammers: 6 },
  { spins: 10, label: '10회', desc: '태조 왕건 조각 ×10 · 황금 모집령 ×2', wangGeonShards: 10, recruitTokens: 2 },
  { spins: 20, label: '20회', desc: '태조 왕건 조각 ×15 · 만능 조각 ×5 · 은병 ×300', wangGeonShards: 15, universalShards: 5, eunbyeong: 300 },
];

export function createInitialGameState(): GameState {
  const buildings = {} as GameState['buildings'];
  for (const b of BUILDING_LIST) {
    const startsBuilt = b.id === 'gwana';
    buildings[b.id] = {
      id: b.id,
      level: startsBuilt ? 1 : 0,
      workers: 0,
      upgradeEndAt: null,
      upgradeTotalSec: 0,
      pendingCollect: 0,
    };
  }

  const heroes: GameState['heroes'] = {};
  for (const h of HERO_LIST) {
    const coreFive = ['gang_gamchan', 'cheok_jungyeong', 'yang_gyu', 'seo_hee', 'bak_seo'].includes(h.id);
    const drillTrainee = ['yun_gwan', 'choe_museon'].includes(h.id);
    const starterUnlocked = coreFive || drillTrainee;
    heroes[h.id] = {
      id: h.id,
      unlocked: starterUnlocked,
      level: h.id === 'gang_gamchan' ? 6 : coreFive ? 4 : 1,
      stars: h.rarity === 'SSR' ? 2 : 1,
      starSegments: h.id === 'gang_gamchan' ? 2 : 0,
      shards: starterUnlocked ? 16 : 5,
      gearLevel: 1,
      conquestSkillLevels: h.id === 'gang_gamchan' ? [2, 1, 1] : [1, 1, 1],
      expeditionSkillLevels: h.id === 'gang_gamchan' ? [2, 1, 1] : [1, 1, 1],
      gearSlots: {
        helm: { enhLevel: h.id === 'gang_gamchan' ? 5 : 2, masteryLevel: h.id === 'gang_gamchan' ? 1 : 0 },
        armor: { enhLevel: h.id === 'cheok_jungyeong' ? 5 : 2, masteryLevel: 0 },
        gloves: { enhLevel: 1, masteryLevel: 0 },
        boots: { enhLevel: 1, masteryLevel: 0 },
      },
      exclusiveWeaponLevel: h.rarity === 'SSR' && h.id === 'gang_gamchan' ? 1 : 0,
    };
  }

  return {
    lordName: '개경 성주',
    vipLevel: 2,
    vipPoints: 650,
    vipDailyChestClaimed: false,
    vipDailyPointsClaimed: false,
    governorGear: {
      helm: 2,
      necklace: 1,
      ring: 1,
      sword: 2,
      armor: 3,
      belt: 1,
    },
    governorCharms: {
      helm: [1, 1, 1],
      necklace: [1, 1, 1],
      ring: [1, 1, 1],
      sword: [1, 1, 1],
      armor: [2, 1, 1],
      belt: [1, 1, 1],
    },
    resources: {
      rice: 2400,
      wood: 2200,
      stone: 1600,
      iron: 1200,
      eunbyeong: 880,
    },
    morale: 86,
    health: 92,
    totalVillagers: 16,
    buildings,
    heroes,
    squad: ['cheok_jungyeong', 'bak_seo', 'gang_gamchan', 'yang_gyu', 'seo_hee'],
    troops: {
      infantry: { type: 'infantry', name: '신보군', hanja: '神步軍', tier: 1, count: 40, injured: 18, trainingEndAt: null, trainingCount: 0, trainingTotalSec: 0 },
      cavalry: { type: 'cavalry', name: '신기군', hanja: '神騎軍', tier: 1, count: 25, injured: 12, trainingEndAt: null, trainingCount: 0, trainingTotalSec: 0 },
      archer: { type: 'archer', name: '고려 궁병', hanja: '弓兵', tier: 1, count: 35, injured: 15, trainingEndAt: null, trainingCount: 0, trainingTotalSec: 0 },
      monk: { type: 'monk', name: '항마군 승병', hanja: '降魔軍', tier: 1, count: 15, injured: 0, trainingEndAt: null, trainingCount: 0, trainingTotalSec: 0 },
    },
    tech: {
      gro_architecture: 1,
      eco_farming: 1,
      mil_infantry: 1,
    },
    activeResearch: null,
    edictCooldowns: {},
    activeBuffs: {},
    completedQuests: [],
    claimedChapterChests: [],
    dailyProgress: {
      collect: 1,
      recruit: 0,
      train: 1,
      research: 0,
      intel: 0,
      arena: 0,
      help: 1,
    },
    dailyActivityPoints: 0,
    dailyActivityChestsClaimed: [],
    growthQuestsClaimed: [],
    defenseWave: 1,
    conquestStage: 0,
    arenaRank: 142,
    arenaPoints: 1280,
    arenaAttemptsLeft: 5,
    arenaCoins: 360,
    arenaOpponents: generateArenaOpponents(12000, 142),
    drillCampSlots: ['yun_gwan'],
    stamina: 120,
    staminaUpdatedAt: Date.now(),
    intelMissions: createInitialIntelMissions(),
    intelResetAt: Date.now() + 8 * 3600 * 1000,
    mealTier: 'standard',
    sickVillagers: 2,
    bag: {
      chest_rice: 5,
      chest_wood: 5,
      chest_stone: 3,
      chest_iron: 3,
      chest_eunbyeong: 3,
      celadon_box: 2,
      speedup_1m: 12,
      speedup_5m: 6,
      speedup_15m: 3,
      speedup_60m: 1,
      stamina_tonic: 4,
      peace_shield_8h: 2,
      atk_scroll_10: 3,
      def_scroll_10: 3,
      relocate_scroll: 1,
      silver_key: 6,
      recruit_token: 6,
      universal_shard: 14,
      xp_book: 24,
      vip_points_200: 2,
      conquest_manual: 18,
      expedition_manual: 18,
      forgehammer: 50,
      silk: 45,
      alloy: 360,
      charm_design: 28,
      charm_guide: 28,
      gear_parts: 28,
      exclusive_stone: 8,
      pet_food: 140,
      pet_seal: 20,
      pet_refine_stone: 30,
      truegold_crystal: 45,
      life_essence: 180,
    },
    marches: [],
    marchReports: [],
    alliance: {
      name: '[고려] 개경 의병단',
      tag: '고려',
      rank: 3,
      level: 4,
      members: 42,
      maxMembers: 50,
      power: 1284500,
      helpsAvailable: 4,
      giftsAvailable: 3,
      territoryBuff: '연맹 자원 채집 +15% · 영토 내 부대 공격력 +10%',
      points: 1450,
      donationChances: 20,
      donationUpdatedAt: Date.now(),
      recommendedTechId: 'al_coop',
      myDonations: 14,
      myDonationCoins: 1450,
      bannersBuilt: 14,
      bannersMax: 20,
      autoJoinEnabled: true,
      autoJoinHeroId: 'gang_gamchan',
      techs: {
        al_org: { level: 2, progress: 40 },
        al_coop: { level: 2, progress: 60 },
        al_build: { level: 3, progress: 65 },
        al_heal_res: { level: 1, progress: 25 },
        al_flag: { level: 2, progress: 50 },
        al_gather: { level: 2, progress: 40 },
        al_sanctuary_tp: { level: 1, progress: 30 },
        al_march: { level: 1, progress: 20 },
        al_rally: { level: 2, progress: 25 },
        al_infantry: { level: 2, progress: 55 },
        al_cavalry: { level: 2, progress: 45 },
        al_atk: { level: 3, progress: 70 },
      },
      rallies: [
        { id: 'r1', target: '거란 선봉 요새 집결', leader: '강감찬 장군', power: 24500, joined: false, endsInSec: 185 },
        { id: 'r2', target: '여진 철기 요새 Lv.6', leader: '윤관 장군', power: 16200, joined: false, endsInSec: 240 },
      ],
    },
    embassy: createInitialEmbassyState(),
    castleBattle: {
      throneHolder: '거란 동경유수 소배압',
      throneAlliance: '거란 북방 연합',
      garrisonPower: 26000,
      captureProgress: 18,
      holdMinutes: 27,
      targetHoldMinutes: 150,
      turrets: [
        { id: 'north', name: '북성루 (송악문)', hanja: '北城樓', ownerAlliance: '거란 북방 연합', garrisonPower: 11500, captured: false },
        { id: 'east', name: '동성루 (숭인문)', hanja: '東城樓', ownerAlliance: '거란 북방 연합', garrisonPower: 10200, captured: false },
        { id: 'west', name: '서성루 (선덕문)', hanja: '西城樓', ownerAlliance: '고려 개경 의병단', garrisonPower: 9800, captured: true },
        { id: 'south', name: '남성루 (회빈문)', hanja: '南城樓', ownerAlliance: '거란 북방 연합', garrisonPower: 10800, captured: false },
      ],
      sanctuaries: createInitialSanctuaries(),
      activeRoyalOffice: null,
      royalOfficeExpiresAt: 0,
      claimedParticipationChests: [],
      rulerChestClaimed: false,
      kvkScoreMyServer: 48200,
      kvkScoreEnemyServer: 51400,
      myContribution: 0,
      battlesWon: 0,
      claimedRewards: [],
    },
    events: {
      tigerBossDamage: 24500,
      tigerAttemptsLeft: 5,
      waeguWaveCleared: 2,
      loginDayClaimed: 1,
      dailyQuestsClaimed: [],
      eventScores: {
        tiger: 340,
        waegu: 220,
        growth: 380,
      },
      claimedMilestones: {
        tiger: [],
        waegu: [],
        growth: [],
      },
      growthMissionsClaimed: [],
      bearDamageChestsClaimed: [],
      bearRallyHeroes: ['yang_gyu', 'gang_gamchan', 'cheok_jungyeong'],
      hallOfGovernors: createInitialHallOfGovernors(),
      khitanVengeance: createInitialKhitanVengeance(),
      allianceMobilization: createInitialAllianceMobilization(),
      heroRoulette: {
        freeSpinUsed: false,
        totalSpins: 0,
        claimedBonusChests: [],
      },
    },
    storehouseSupply: {
      sessionStartedAt: Date.now(),
      claimedIndices: [],
    },
    pets: createInitialPetsState(),
    truegold: createInitialTruegoldState(),
    island: createInitialIslandState(),
    mysticTrial: createInitialMysticTrialState(),
    swordland: createInitialSwordlandState(),
    marchPresets: createInitialMarchPresets(),
    wallGarrison: createInitialWallGarrison(),
    tavern: {
      normalFreeUsed: false,
      advancedFreeAt: 0,
      pityCount: 0,
      totalNormalPulls: 0,
      totalAdvancedPulls: 0,
    },
    hospitalHelpUsedAt: 0,
    mails: [
      {
        id: 'mail_sys_welcome',
        category: 'system',
        title: '개경 황무지 개척 취임 축하 선물',
        sender: '고려 조정 상서성',
        body: '성주님의 개경 영지 부임을 경하드리옵니다. 초기 정착과 방어 준비를 위해 은병과 군량미, 조정 모집령을 하사하오니 수령하시옵소서.',
        createdAt: Date.now() - 1000 * 60 * 18,
        read: false,
        claimed: false,
        rewards: { eunbyeong: 200, rice: 1500, recruitTokens: 2 },
      },
      {
        id: 'mail_sys_maint',
        category: 'system',
        title: '고려 서버 정기 점검 보상 안내',
        sender: '킹샷 고려 운영국',
        body: '안정적인 개경 전장 환경 제공을 위한 점검이 완료되었습니다. 성주님들의 성원에 감사드리며 파발 가속령과 보급 자원을 지급합니다.',
        createdAt: Date.now() - 1000 * 60 * 65,
        read: false,
        claimed: false,
        rewards: { speedups: 5, wood: 1200, iron: 800 },
      },
      {
        id: 'mail_sys_vip',
        category: 'system',
        title: 'VIP 일일 혜택 및 전황 보고',
        sender: '황실 비서실',
        body: '오늘도 개경 성주님의 통치로 민심이 안정되어 있습니다. VIP 경험치와 병법 서책을 수령하여 영웅을 육성하세요.',
        createdAt: Date.now() - 1000 * 60 * 140,
        read: true,
        claimed: false,
        rewards: { vipPoints: 100, xpBooks: 5 },
      },
      {
        id: 'mail_battle_init1',
        category: 'battle',
        title: '계곡 관문 방어전 승리 보고',
        sender: '선봉장 척준경',
        body: '개경 남쪽 목조 다리로 몰려온 거란 척후대를 완벽히 격퇴하였습니다. 아군 영웅들의 협공으로 전리품을 다수 노획했습니다.',
        createdAt: Date.now() - 1000 * 60 * 12,
        read: false,
        claimed: false,
        rewards: { rice: 650, wood: 450, eunbyeong: 60 },
        battle: {
          result: 'victory',
          location: '개경 남쪽 계곡 관문',
          enemiesKilled: 24,
          heroes: ['cheok_jungyeong', 'gang_gamchan', 'yang_gyu'],
          waveOrStage: '침공 1파',
          allyTroops: 115,
          enemyTroops: 98,
          allyLightWounded: 14,
          allyHeavyWounded: 5,
          enemyLightWounded: 22,
          enemyHeavyWounded: 52,
          heroDamages: { cheok_jungyeong: 4820, gang_gamchan: 3960, yang_gyu: 3140 },
        },
      },
      {
        id: 'mail_battle_init2',
        category: 'battle',
        title: '정벌 계곡 1장 토벌 성공',
        sender: '원수 강감찬',
        body: '정벌 전장에서 여진 정찰병 부대를 섬멸했습니다. 병법 서책과 군량미를 영지 창고로 이송합니다.',
        createdAt: Date.now() - 1000 * 60 * 48,
        read: true,
        claimed: true,
        rewards: { rice: 500, xpBooks: 4, eunbyeong: 50 },
        battle: {
          result: 'victory',
          location: '귀주 외곽 협곡',
          enemiesKilled: 15,
          heroes: ['gang_gamchan', 'cheok_jungyeong', 'bak_seo'],
          waveOrStage: '정벌 1-1',
          allyTroops: 100,
          enemyTroops: 76,
          allyLightWounded: 9,
          allyHeavyWounded: 3,
          enemyLightWounded: 18,
          enemyHeavyWounded: 43,
          heroDamages: { gang_gamchan: 4120, cheok_jungyeong: 3680, bak_seo: 2490 },
        },
      },
      {
        id: 'mail_ally_notice',
        category: 'alliance',
        title: '[연맹 공지] 오늘 밤 9시 백두산 대호 집결!',
        sender: '[고려] 맹주 강감찬',
        body: '개경 의병단 연맹원 여러분! 오늘 밤 9시에 백두산 대호 사냥 집결을 개시합니다. 집결 5분 전까지 병력을 집결지로 모아 주십시오.',
        createdAt: Date.now() - 1000 * 60 * 25,
        read: false,
        claimed: false,
        rewards: { alliancePoints: 150, speedups: 2 },
      },
      {
        id: 'mail_ally_rally',
        category: 'alliance',
        title: '[집결 초대] 거란 선봉 요새 Lv.5 토벌 참여 요청',
        sender: '[고려] 부맹주 윤관',
        body: '거란 선봉 요새 Lv.5 집결이 3/5명 진행 중입니다. 개경 성주님의 정예 신기군 합류를 기다리겠습니다!',
        createdAt: Date.now() - 1000 * 60 * 7,
        read: false,
        claimed: false,
        rewards: { rice: 900, eunbyeong: 50 },
      },
    ],
    chatMessages: [
      {
        id: 'chat_w1',
        channel: 'world',
        sender: '강감찬',
        allianceTag: '고려',
        avatarKey: 'hero_gang_gamchan',
        text: '북방 거란군 움직임이 심상치 않소! 개경 관문 방벽을 서둘러 세우시오.',
        timestamp: Date.now() - 1000 * 60 * 14,
      },
      {
        id: 'chat_w2',
        channel: 'world',
        sender: '서희',
        allianceTag: '서경',
        avatarKey: 'hero_seo_hee',
        text: '강동 6주 외교 담판 완료! 미곡 자원지 채집 버프가 적용 중입니다.',
        timestamp: Date.now() - 1000 * 60 * 9,
      },
      {
        id: 'chat_w3',
        channel: 'world',
        sender: '윤관',
        allianceTag: '고려',
        avatarKey: 'hero_yun_gwan',
        text: '거란 선봉 요새 Lv.5 집결 열었습니다! 신기군·궁병 위주로 합류 부탁드립니다.',
        timestamp: Date.now() - 1000 * 60 * 4,
        rally: {
          id: 'rally_khitan_lv5',
          target: '거란 요새 Lv.5',
          level: 5,
          leader: '윤관',
          currentMembers: 3,
          maxMembers: 5,
          power: 28400,
          joined: false,
        },
      },
      {
        id: 'chat_w4',
        channel: 'world',
        sender: '양규',
        allianceTag: '흥화',
        avatarKey: 'hero_yang_gyu',
        text: '대호 사냥 300점 상자에서 은병이랑 영웅 조각 잘 나오네요 👍',
        timestamp: Date.now() - 1000 * 60 * 1,
      },
      {
        id: 'chat_a1',
        channel: 'alliance',
        sender: '강감찬',
        allianceTag: '고려',
        avatarKey: 'hero_gang_gamchan',
        text: '개경 의병단 연맹원님들, 건설 도움 요청 올리시면 바로 눌러드리겠습니다!',
        timestamp: Date.now() - 1000 * 60 * 11,
      },
      {
        id: 'chat_a2',
        channel: 'alliance',
        sender: '척준경',
        allianceTag: '고려',
        avatarKey: 'hero_cheok_jungyeong',
        text: '요새 집결 선봉은 내가 맡겠소! 나머지 두 분만 더 오시면 바로 출정합니다.',
        timestamp: Date.now() - 1000 * 60 * 3,
        rally: {
          id: 'rally_ally_khitan_lv5',
          target: '거란 요새 Lv.5',
          level: 5,
          leader: '척준경',
          currentMembers: 3,
          maxMembers: 5,
          power: 31200,
          joined: false,
        },
      },
    ],
    chatUnread: 2,
    stats: {
      enemiesDefeated: 0,
      wavesCleared: 0,
      recruitsDone: 0,
      upgradesDone: 0,
      collectionsDone: 0,
    },
    soundEnabled: true,
    lastSavedAt: Date.now(),
  };
}

export function getHeroStats(heroId: string, state: GameState) {
  const def = HEROES[heroId];
  const hs = state.heroes[heroId];
  if (!def || !hs) return { atk: 100, def: 80, hp: 1000, power: 500 };
  const effLevel = getEffectiveHeroLevel(heroId, state);
  const segBonus = (hs.starSegments || 0) * 0.04;
  const starMult = 1 + (hs.stars - 1) * 0.25 + segBonus;
  const lvlMult = 1 + (effLevel - 1) * 0.14;
  const slots = hs.gearSlots || createDefaultHeroGearSlots(hs.gearLevel || 1);
  const atkGearEnh = slots.helm.enhLevel + slots.boots.enhLevel;
  const hpGearEnh = slots.armor.enhLevel + slots.gloves.enhLevel;
  const atkMasteryMult = 1 + (slots.helm.masteryLevel + slots.boots.masteryLevel) * 0.05;
  const hpMasteryMult = 1 + (slots.armor.masteryLevel + slots.gloves.masteryLevel) * 0.05;
  const atkGearMult = (1 + atkGearEnh * 0.015) * atkMasteryMult;
  const hpGearMult = (1 + hpGearEnh * 0.015) * hpMasteryMult;
  const cqLvSum = (hs.conquestSkillLevels || [1, 1, 1]).reduce((a, b) => a + b, 0);
  const exLvSum = (hs.expeditionSkillLevels || [1, 1, 1]).reduce((a, b) => a + b, 0);
  const skillMult = 1 + (cqLvSum + exLvSum - 6) * 0.045;
  const widgetMult = 1 + (hs.exclusiveWeaponLevel || 0) * 0.07;
  const classTechMult =
    def.troopClass === 'infantry'
      ? 1 + (state.tech.mil_infantry || 0) * 0.1
      : def.troopClass === 'archer'
      ? 1 + (state.tech.mil_archery || 0) * 0.1
      : def.troopClass === 'cavalry'
      ? 1 + (state.tech.mil_cavalry || 0) * 0.1
      : 1 + (state.tech.mil_gunpowder || 0) * 0.08;
  const globalAtkMult = 1 + (state.tech.mil_gunpowder || 0) * 0.12 + (state.tech.mil_command || 0) * 0.1;
  const globalHpMult = 1 + (state.tech.mil_cavalry || 0) * 0.06 + (state.tech.mil_command || 0) * 0.1;
  const atk = Math.round(def.baseAtk * starMult * lvlMult * atkGearMult * skillMult * widgetMult * classTechMult * globalAtkMult);
  const defense = Math.round(def.baseDef * starMult * lvlMult * ((atkGearMult + hpGearMult) * 0.5) * skillMult * widgetMult * classTechMult);
  const hp = Math.round(def.baseHp * starMult * lvlMult * hpGearMult * skillMult * widgetMult * globalHpMult);
  const power = Math.round(atk * 3.2 + defense * 2.8 + hp * 0.45);
  return { atk, def: defense, hp, power };
}

export function computePowerBreakdown(state: GameState) {
  let buildings = 0;
  for (const b of Object.values(state.buildings)) {
    buildings += b.level * 220;
  }
  let heroes = 0;
  for (const h of Object.values(state.heroes)) {
    if (h.unlocked) {
      heroes += getHeroStats(h.id, state).power;
    }
  }
  let troops = 0;
  for (const t of Object.values(state.troops)) {
    troops += t.count * (18 + t.tier * 12);
  }
  let tech = 0;
  for (const lv of Object.values(state.tech)) {
    tech += lv * 180;
  }
  let gear = 0;
  if (state.governorGear) {
    for (const lv of Object.values(state.governorGear)) {
      gear += lv * 240;
    }
  }
  if (state.governorCharms) {
    for (const trio of Object.values(state.governorCharms)) {
      if (Array.isArray(trio)) {
        for (const cLv of trio) {
          gear += (cLv || 1) * 120;
        }
      }
    }
  }
  const vipAtkMult = 1 + getVipTier(state.vipLevel).combatAtkPct / 100;
  const skinDef = getActiveCastleSkin(state.activeCastleSkin);
  const skinMult = 1 + (skinDef.buffPercent || 0) / 100;
  heroes *= vipAtkMult * skinMult;
  troops *= vipAtkMult * skinMult;
  if (skinDef.buffPercent > 0) {
    buildings += Math.round(skinDef.buffPercent * 320);
  }
  const petPower = getTotalPetPower(state);
  const tgBonus = getTruegoldBonuses(state);
  const islandBonus = getIslandBonuses(state);
  buildings += tgBonus.power + islandBonus.power;
  gear += petPower;
  const total = Math.round(buildings + heroes + troops + tech + gear);
  return { buildings: Math.round(buildings), heroes: Math.round(heroes), troops: Math.round(troops), tech: Math.round(tech), gear: Math.round(gear), total };
}

export function computeTotalPower(state: GameState): number {
  return computePowerBreakdown(state).total;
}

export function getBuiltCount(state: GameState): number {
  return BUILDING_LIST.filter((b) => (state.buildings[b.id]?.level || 0) > 0).length;
}

export function getBuildingUpgradeCost(id: BuildingId, currentLevel: number): Resources {
  const def = BUILDINGS[id];
  if (currentLevel === 0) {
    const mult = 0.35;
    return {
      rice: Math.round(((def.baseCost.rice || 0) * mult) / 10) * 10,
      wood: Math.round(((def.baseCost.wood || 0) * mult) / 10) * 10,
      stone: Math.round(((def.baseCost.stone || 0) * mult) / 10) * 10,
      iron: Math.round(((def.baseCost.iron || 0) * mult) / 10) * 10,
      eunbyeong: 0,
    };
  }
  const mult = Math.pow(1.42, currentLevel - 1);
  return {
    rice: Math.round((def.baseCost.rice || 0) * mult),
    wood: Math.round((def.baseCost.wood || 0) * mult),
    stone: Math.round((def.baseCost.stone || 0) * mult),
    iron: Math.round((def.baseCost.iron || 0) * mult),
    eunbyeong: 0,
  };
}

export function formatNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 10_000) return (n / 1_000).toFixed(1) + 'K';
  return Math.floor(n).toLocaleString('ko-KR');
}

export function formatSec(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m > 0) return `${m}분 ${r < 10 ? '0' : ''}${r}초`;
  return `${r}초`;
}


// ============================================================
// v15 AUTHENTIC KINGSHOT SLG SYSTEMS DATA & HELPERS
// ============================================================

export function createDefaultHeroGearSlots(legacyGearLv = 1): Record<HeroGearSlot, HeroGearSlotState> {
  const baseEnh = Math.max(0, Math.min(20, (legacyGearLv - 1) * 3));
  return {
    helm: { enhLevel: baseEnh, masteryLevel: 0 },
    armor: { enhLevel: baseEnh, masteryLevel: 0 },
    gloves: { enhLevel: baseEnh, masteryLevel: 0 },
    boots: { enhLevel: baseEnh, masteryLevel: 0 },
  };
}

export const HERO_GEAR_SLOT_META: Record<
  HeroGearSlot,
  { name: string; statLabel: string; icon: string; priorityFor: string }
> = {
  helm: { name: '투구', statLabel: '부대 파괴력', icon: '🪖', priorityFor: '궁병·기병 추천' },
  armor: { name: '갑옷', statLabel: '부대 체력', icon: '🛡️', priorityFor: '보병 최우선' },
  gloves: { name: '장갑', statLabel: '부대 체력', icon: '🧤', priorityFor: '보병 최우선' },
  boots: { name: '장화', statLabel: '부대 파괴력', icon: '👢', priorityFor: '궁병·기병 추천' },
};

export interface DualSkillDef {
  name: string;
  desc: string;
  scalingPerLv: string;
  isJoiner?: boolean;
  joinerBadge?: string;
}

export function getHeroDualSkills(heroId: string): {
  conquest: [DualSkillDef, DualSkillDef, DualSkillDef];
  expedition: [DualSkillDef, DualSkillDef, DualSkillDef];
} {
  const h = HEROES[heroId] || HERO_LIST[0];
  const isInf = h.troopClass === 'infantry';
  const isCav = h.troopClass === 'cavalry';
  const isArc = h.troopClass === 'archer';

  const joinerBuff = isInf
    ? '수성 주둔 부대 방어력 +20%'
    : isCav
    ? '집결 부대 공격력 +22%'
    : isArc
    ? '집결 부대 파괴력 +25%'
    : '집결·주둔 피해 감소 +18%';

  return {
    conquest: [
      {
        name: h.conquestSkill.name,
        desc: h.conquestSkill.desc,
        scalingPerLv: '스킬 계수 +18% / Lv',
      },
      {
        name: isInf ? '철벽 진형' : isCav ? '질풍 돌파' : isArc ? '관통 연사' : '호국 병법',
        desc: isInf
          ? '5v5 정벌에서 6초마다 방패를 들어 받는 피해를 대폭 감소시킵니다.'
          : isCav
          ? '적 후열로 돌진해 광역 베기 피해를 입히고 1.5초 기절시킵니다.'
          : isArc
          ? '가장 공격력이 높은 적에게 3연발 관통 사격을 가합니다.'
          : '아군 전원의 분노 게이지를 빠르게 충전하고 체력을 회복합니다.',
        scalingPerLv: '효과 +12% / Lv',
      },
      {
        name: isInf ? '불굴의 투혼' : isCav ? '기마 숙련' : isArc ? '매의 눈' : '전술 통찰',
        desc: isInf
          ? '패시브: 정벌 전투 시 영웅 체력과 방어력이 영구 증가합니다.'
          : isCav
          ? '패시브: 정벌 전투 시 치명타 확률과 공격 속도가 상승합니다.'
          : isArc
          ? '패시브: 원거리 공격 시 적 방어력을 일정 비율 무시합니다.'
          : '패시브: 아군 전체의 스킬 피해량을 상시 증가시킵니다.',
        scalingPerLv: '능력치 +8% / Lv',
      },
    ],
    expedition: [
      {
        name: h.expeditionSkill.name,
        desc: `${h.expeditionSkill.desc} (연맹 집결 합류 시 1번 주장으로 편성하면 집결 전체에 적용!)`,
        scalingPerLv: '집결 효과 +5% / Lv',
        isJoiner: true,
        joinerBadge: joinerBuff,
      },
      {
        name: isInf ? '성곽 수비대' : isCav ? '신속 행군' : isArc ? '화살비 지원' : '군량 보급',
        desc: isInf
          ? '월드맵 주둔 및 방어전 시 보병 방어력과 체력이 크게 상승합니다.'
          : isCav
          ? '월드맵 토벌 및 야수 사냥 행군 속도와 기병 공격력을 높입니다.'
          : isArc
          ? '원정 전투 매 턴 35% 확률로 궁병대 추가 일제 사격을 발동합니다.'
          : '원정 전투 시 아군 부대의 중상자 발생률을 낮추고 체력을 높입니다.',
        scalingPerLv: '원정 버프 +6% / Lv',
      },
      {
        name: isInf ? '대방패 진영' : isCav ? '선봉 지휘' : isArc ? '장궁 정밀조준' : '개경 대장군령',
        desc: isInf
          ? '출정 부대 전체의 방어력을 강화하고 적 기병의 돌격 피해를 억제합니다.'
          : isCav
          ? '출정 부대의 파괴력을 높이고 적 궁병대에게 추가 피해를 입힙니다.'
          : isArc
          ? '출정 부대의 치명타 파괴력을 극대화해 보스 및 집결 피해를 높입니다.'
          : '출정 부대 규모 상한을 늘리고 전 병종 공격력을 고르게 강화합니다.',
        scalingPerLv: '부대 버프 +5% / Lv',
      },
    ],
  };
}

export function getHeroExclusiveWeapon(heroId: string): {
  name: string;
  mode: '공성 집결' | '수성 주둔';
  effectDesc: string;
  perLevelPct: number;
} | null {
  const h = HEROES[heroId];
  if (!h || h.rarity !== 'SSR') return null;
  const map: Record<string, { name: string; mode: '공성 집결' | '수성 주둔'; effectDesc: string }> = {
    gang_gamchan: { name: '귀주 대승 지휘봉', mode: '공성 집결', effectDesc: '공성 집결 부대 파괴력' },
    cheok_jungyeong: { name: '여진 토벌 대검', mode: '공성 집결', effectDesc: '공성 집결 보병 공격력' },
    choe_museon: { name: '진포 화통도감 포신', mode: '공성 집결', effectDesc: '공성 집결 궁병 파괴력' },
    yun_gwan: { name: '별무반 황금 기창', mode: '공성 집결', effectDesc: '공성 집결 기병 공격력' },
    yang_gyu: { name: '흥화진 비궁', mode: '수성 주둔', effectDesc: '수성 주둔 부대 방어력' },
    wang_geon: { name: '태조 고려 옥새검', mode: '수성 주둔', effectDesc: '수성 주둔 전군 체력' },
    choe_yeong: { name: '황금보기를 돌같이 검', mode: '수성 주둔', effectDesc: '수성 주둔 보병 방어력' },
    jeong_ji: { name: '관음포 전함 나침반', mode: '공성 집결', effectDesc: '공성 집결 원거리 피해' },
  };
  const entry = map[heroId] || { name: `${h.name}의 전설 병기`, mode: '공성 집결' as const, effectDesc: '집결 부대 파괴력' };
  return { ...entry, perLevelPct: 3 };
}

export function getDrillCampInfo(state: GameState): {
  instructors: { id: string; level: number }[];
  syncLevel: number;
  slots: string[];
  maxSlots: number;
} {
  const unlocked = HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked)
    .map((h) => ({ id: h.id, level: state.heroes[h.id].level }))
    .sort((a, b) => b.level - a.level);
  const instructors = unlocked.slice(0, 5);
  const syncLevel = instructors.length > 0 ? instructors[instructors.length - 1].level : 1;
  const instructorIds = new Set(instructors.map((i) => i.id));
  const rawSlots = Array.isArray(state.drillCampSlots) ? state.drillCampSlots : [];
  const slots = rawSlots.filter((id) => state.heroes[id]?.unlocked && !instructorIds.has(id)).slice(0, 8);
  return { instructors, syncLevel, slots, maxSlots: 8 };
}

export function getEffectiveHeroLevel(heroId: string, state: GameState): number {
  const hs = state.heroes[heroId];
  if (!hs) return 1;
  const info = getDrillCampInfo(state);
  if (info.slots.includes(heroId)) {
    return Math.max(hs.level, info.syncLevel);
  }
  return hs.level;
}

export const TROOP_RATIO_PRESETS = [
  { id: 'balanced', name: '균형 공격', ratioText: '50 / 20 / 30', inf: 50, cav: 20, arc: 30, desc: '표준 집결·토벌 비율' },
  { id: 'garrison', name: '수성 주둔', ratioText: '60 / 20 / 20', inf: 60, cav: 20, arc: 20, desc: '전열 방어 극대화' },
  { id: 'bear', name: '대호 사냥', ratioText: '10 / 10 / 80', inf: 10, cav: 10, arc: 80, desc: '보스 화력 극대화' },
] as const;

export function createInitialIntelMissions(): IntelMission[] {
  return [
    {
      id: 'intel_1',
      title: '서북면 피난민 구출',
      desc: '거란 기병에 포위된 개경 피난민 일행을 안전하게 구출하십시오.',
      kind: 'rescue',
      rarity: 'SSR',
      staminaCost: 10,
      power: 8200,
      status: 'available',
      rewards: { shards: 4, heroId: 'gang_gamchan', hammers: 4, rice: 1800 },
    },
    {
      id: 'intel_2',
      title: '거란 정찰병 격파',
      desc: '예성강 나루터 인근에 잠입한 거란 척후대를 신속히 소탕하십시오.',
      kind: 'scout',
      rarity: 'SR',
      staminaCost: 10,
      power: 6800,
      status: 'available',
      rewards: { shards: 3, heroId: 'yang_gyu', speedups: 3, iron: 900 },
    },
    {
      id: 'intel_3',
      title: '송악산 맹수 토벌',
      desc: '산간 마을을 습격하는 야수 무리를 토벌하고 모피와 군량을 확보하십시오.',
      kind: 'beast',
      rarity: 'SR',
      staminaCost: 10,
      power: 6400,
      status: 'available',
      rewards: { hammers: 5, speedups: 2, rice: 1500 },
    },
    {
      id: 'intel_4',
      title: '개경 상단 호위',
      desc: '벽란도로 향하는 고려청자 상단을 왜구 약탈자로부터 호위하십시오.',
      kind: 'escort',
      rarity: 'SSR',
      staminaCost: 10,
      power: 9100,
      status: 'available',
      rewards: { shards: 4, heroId: 'cheok_jungyeong', hammers: 6, iron: 1200 },
    },
    {
      id: 'intel_5',
      title: '압록강 유민 구호',
      desc: '국경 지대 고립된 유민들에게 식량을 전달하고 영지로 인도하십시오.',
      kind: 'rescue',
      rarity: 'R',
      staminaCost: 10,
      power: 5100,
      status: 'available',
      rewards: { speedups: 2, rice: 1400, iron: 600 },
    },
    {
      id: 'intel_6',
      title: '여진 약탈 척후 소탕',
      desc: '동계 산맥을 넘어온 여진 기마 척후를 매복 공격으로 섬멸하십시오.',
      kind: 'scout',
      rarity: 'SR',
      staminaCost: 10,
      power: 7500,
      status: 'available',
      rewards: { shards: 3, heroId: 'yun_gwan', hammers: 4, rice: 1200 },
    },
    {
      id: 'intel_7',
      title: '백두산 흑곰 토벌',
      desc: '북계 광산 인근에 출몰한 거대 야수를 사냥해 단조 망치를 획득하십시오.',
      kind: 'beast',
      rarity: 'SSR',
      staminaCost: 10,
      power: 9800,
      status: 'available',
      rewards: { shards: 4, heroId: 'choe_museon', hammers: 8, iron: 1400 },
    },
    {
      id: 'intel_8',
      title: '강화도 세곡선 호위',
      desc: '남해 연안 세곡선을 습격하려는 해적선을 격퇴하십시오.',
      kind: 'escort',
      rarity: 'R',
      staminaCost: 10,
      power: 5500,
      status: 'available',
      rewards: { speedups: 3, rice: 1600, iron: 700 },
    },
  ];
}

const ARENA_LORD_POOL = [
  { name: '서경 도독', title: '서북면 절도사', tag: '[서경]', heroes: ['gang_gamchan', 'cheok_jungyeong', 'yang_gyu'] },
  { name: '강동 절도사', title: '강동 6주 수호자', tag: '[강동]', heroes: ['seo_hee', 'yun_gwan', 'bae_jungson'] },
  { name: '탐라 성주', title: '남해 수군 통제사', tag: '[탐라]', heroes: ['jeong_ji', 'choe_museon', 'bak_wi'] },
  { name: '동경 유수', title: '신라 고도 진수사', tag: '[동경]', heroes: ['choe_yeong', 'wang_geon', 'jeong_mongju'] },
  { name: '북계 병마사', title: '천리장성 총사령', tag: '[북계]', heroes: ['yang_gyu', 'ji_chaemun', 'bak_seo'] },
  { name: '충주 방호별감', title: '처인성 승전장', tag: '[호국]', heroes: ['kim_yunhu', 'cheok_jungyeong', 'choe_museon'] },
];

export function generateArenaOpponents(playerPower: number, playerRank: number): ArenaOpponent[] {
  const base = Math.max(4000, playerPower);
  const shuffled = [...ARENA_LORD_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
  const mults = [0.84, 0.99, 1.14];
  return shuffled.map((lord, idx) => ({
    id: `opp_${Date.now()}_${idx}`,
    name: lord.name,
    title: lord.title,
    allianceTag: lord.tag,
    power: Math.round(base * mults[idx]),
    rank: Math.max(1, playerRank - (idx === 0 ? 4 : idx === 1 ? 11 : 22)),
    heroes: lord.heroes,
    rewardPoints: idx === 0 ? 18 : idx === 1 ? 28 : 42,
    rewardCoins: idx === 0 ? 80 : idx === 1 ? 120 : 175,
  }));
}

export const ARENA_SHOP_ITEMS = [
  {
    id: 'arena_mythic_gear',
    name: '신화 영웅 장비 상자',
    desc: '장비 강화 부품 ×10 + 단조 망치 ×10 즉시 획득',
    cost: 220,
    icon: '🧰',
  },
  {
    id: 'arena_forgehammers',
    name: '단조 망치 꾸러미 (×15)',
    desc: '영웅 4부위 장비 마스터리 강화용 단조 망치 15개',
    cost: 150,
    icon: '🔨',
  },
  {
    id: 'arena_ssr_shards',
    name: '만능 명장 조각 (×5)',
    desc: 'SSR 포함 모든 명장의 6칸 승급에 사용 가능한 만능 조각',
    cost: 180,
    icon: '🌟',
  },
] as const;

export const ALLIANCE_ROSTER_MEMBERS = [
  { id: 'm1', rank: 'R5', roleName: '맹주', name: '태조 왕건', power: 482000, weeklyContrib: 18400, online: true, avatar: 'hero_wang_geon' },
  { id: 'm2', rank: 'R4', roleName: '부맹주', name: '강감찬', power: 415000, weeklyContrib: 15200, online: true, avatar: 'hero_gang_gamchan' },
  { id: 'm3', rank: 'R4', roleName: '집결장', name: '척준경', power: 389000, weeklyContrib: 13900, online: true, avatar: 'hero_cheok_jungyeong' },
  { id: 'm4', rank: 'R3', roleName: '정예 맹원', name: '윤관', power: 312000, weeklyContrib: 10800, online: true, avatar: 'hero_yun_gwan' },
  { id: 'm5', rank: 'R3', roleName: '정예 맹원', name: '최무선', power: 295000, weeklyContrib: 9600, online: false, avatar: 'hero_choe_museon' },
  { id: 'm6', rank: 'R2', roleName: '맹원', name: '서희', power: 248000, weeklyContrib: 7400, online: true, avatar: 'hero_seo_hee' },
  { id: 'm7', rank: 'R1', roleName: '신입 맹원', name: '박서', power: 164000, weeklyContrib: 4200, online: false, avatar: 'hero_bak_seo' },
] as const;

export const MEAL_TIERS: Record<
  MealTier,
  {
    id: MealTier;
    name: string;
    subtitle: string;
    riceNote: string;
    moraleBonus: number;
    prodMult: number;
    healthBonus: number;
    icon: string;
  }
> = {
  gruel: {
    id: 'gruel',
    name: '검소한 죽',
    subtitle: '비상 군량 절약 식단',
    riceNote: '미곡 소비 낮음',
    moraleBonus: -5,
    prodMult: 0.92,
    healthBonus: -4,
    icon: '🥣',
  },
  standard: {
    id: 'standard',
    name: '표준 잡곡밥',
    subtitle: '안정적인 기본 배식',
    riceNote: '미곡 소비 보통',
    moraleBonus: 0,
    prodMult: 1.0,
    healthBonus: 0,
    icon: '🍚',
  },
  feast: {
    id: 'feast',
    name: '풍성한 진수성찬',
    subtitle: '백성 사기 & 작업 효율 극대화',
    riceNote: '미곡 소비 높음',
    moraleBonus: 15,
    prodMult: 1.12,
    healthBonus: 8,
    icon: '🍲',
  },
};

// ============================================================
// v18 KINGSHOT DATA: BEAR HUNT, HALL OF GOVERNORS, WALL GARRISON & 4-TAB RANKINGS
// ============================================================

export interface BearDamageChestDef {
  threshold: number;
  label: string;
  hammers: number;
  recruitTokens: number;
  eunbyeong: number;
}

export const BEAR_DAMAGE_CHESTS: BearDamageChestDef[] = [
  { threshold: 50000, label: '5만', hammers: 6, recruitTokens: 1, eunbyeong: 100 },
  { threshold: 150000, label: '15만', hammers: 10, recruitTokens: 1, eunbyeong: 160 },
  { threshold: 350000, label: '35만', hammers: 14, recruitTokens: 2, eunbyeong: 240 },
  { threshold: 700000, label: '70만', hammers: 20, recruitTokens: 3, eunbyeong: 350 },
  { threshold: 1200000, label: '120만', hammers: 30, recruitTokens: 5, eunbyeong: 500 },
];

export interface HogChestDef {
  threshold: number;
  label: string;
  shards: number;
  speedups5m: number;
  silk: number;
  eunbyeong: number;
}

export interface HogStageDef {
  stage: number;
  dayLabel: string;
  shortLabel: string;
  title: string;
  desc: string;
  howToEarn: string;
  maxPoints: number;
  chests: HogChestDef[];
}

export const HOG_STAGES: HogStageDef[] = [
  {
    stage: 1,
    dayLabel: '1일차',
    shortLabel: '건설',
    title: '영지 건설 단계',
    desc: '개경 영지 시설 신축 및 증축으로 성주 점수를 획득합니다.',
    howToEarn: '시설 신축·증축 시 +140점 · 가속 사용 시 추가 점수',
    maxPoints: 1000,
    chests: [
      { threshold: 250, label: '250', shards: 2, speedups5m: 2, silk: 8, eunbyeong: 120 },
      { threshold: 600, label: '600', shards: 4, speedups5m: 4, silk: 14, eunbyeong: 200 },
      { threshold: 1000, label: '1,000', shards: 8, speedups5m: 6, silk: 24, eunbyeong: 350 },
    ],
  },
  {
    stage: 2,
    dayLabel: '2일차',
    shortLabel: '영웅',
    title: '명장 육성 단계',
    desc: '고려 영웅 레벨업, 성급 승급, 객관 등용으로 점수를 올립니다.',
    howToEarn: '영웅 강화·승급 시 +120점 · 객관 모집 시 추가 점수',
    maxPoints: 1000,
    chests: [
      { threshold: 250, label: '250', shards: 3, speedups5m: 2, silk: 8, eunbyeong: 120 },
      { threshold: 600, label: '600', shards: 5, speedups5m: 3, silk: 16, eunbyeong: 220 },
      { threshold: 1000, label: '1,000', shards: 10, speedups5m: 5, silk: 26, eunbyeong: 380 },
    ],
  },
  {
    stage: 3,
    dayLabel: '3일차',
    shortLabel: '훈련',
    title: '정예 훈련 단계',
    desc: '신보군·궁병대·신기군 병력을 훈련하여 전투력을 증강합니다.',
    howToEarn: '병사 훈련 착수 시 +130점 · 상위 티어 훈련 시 보너스',
    maxPoints: 1000,
    chests: [
      { threshold: 250, label: '250', shards: 2, speedups5m: 3, silk: 10, eunbyeong: 130 },
      { threshold: 600, label: '600', shards: 4, speedups5m: 5, silk: 18, eunbyeong: 240 },
      { threshold: 1000, label: '1,000', shards: 8, speedups5m: 8, silk: 28, eunbyeong: 400 },
    ],
  },
  {
    stage: 4,
    dayLabel: '4일차',
    shortLabel: '토벌',
    title: '야수·외적 토벌 단계',
    desc: '계곡 방어 웨이브, 정찰탑 첩보, 산군 대호 집결로 점수를 쌓습니다.',
    howToEarn: '대호 집결·웨이브 격퇴·첩보 완료 시 +160점',
    maxPoints: 1000,
    chests: [
      { threshold: 250, label: '250', shards: 3, speedups5m: 2, silk: 10, eunbyeong: 150 },
      { threshold: 600, label: '600', shards: 6, speedups5m: 4, silk: 18, eunbyeong: 260 },
      { threshold: 1000, label: '1,000', shards: 10, speedups5m: 6, silk: 30, eunbyeong: 420 },
    ],
  },
  {
    stage: 5,
    dayLabel: '5일차',
    shortLabel: '총력전',
    title: '최강 성주 총력전',
    desc: '건설·영웅·훈련·토벌 모든 성장 활동이 종합 점수로 집계됩니다.',
    howToEarn: '모든 영지 성장·전투 활동 시 +90~220점 통합 적립',
    maxPoints: 1200,
    chests: [
      { threshold: 300, label: '300', shards: 4, speedups5m: 3, silk: 14, eunbyeong: 200 },
      { threshold: 700, label: '700', shards: 8, speedups5m: 6, silk: 24, eunbyeong: 350 },
      { threshold: 1200, label: '1,200', shards: 15, speedups5m: 10, silk: 40, eunbyeong: 600 },
    ],
  },
];

export const HOG_RANK_REWARDS = [
  { rankLabel: '1위', title: '고려 최강 성주', reward: 'SSR 명장 조각 30 · 비단 80 · 은병 1,500' },
  { rankLabel: '2~3위', title: '개경 도원수', reward: 'SSR 명장 조각 20 · 비단 50 · 은병 900' },
  { rankLabel: '4~10위', title: '진국 대장군', reward: 'SSR 명장 조각 10 · 비단 30 · 은병 500' },
];

export function createInitialHallOfGovernors(): HallOfGovernorsState {
  return {
    activeStage: 1,
    stagePoints: [310, 260, 220, 190, 380],
    claimedChests: { 1: [], 2: [], 3: [], 4: [], 5: [] },
  };
}

export function createInitialWallGarrison(): WallGarrisonState {
  return {
    durability: 1080,
    maxDurability: 1200,
    heroes: ['gang_gamchan', 'cheok_jungyeong', 'yang_gyu'],
    formation: 'iron_wall',
  };
}

export const GARRISON_FORMATIONS: Record<
  GarrisonFormation,
  { name: string; ratioLabel: string; bonusLabel: string; defMultiplier: number; desc: string }
> = {
  iron_wall: {
    name: '철벽 방어',
    ratioLabel: '보 60% · 기 20% · 궁 20%',
    bonusLabel: '성벽 수성 방어력 +18%',
    defMultiplier: 1.18,
    desc: '두터운 신보군 방패 진열로 공성 피해를 최소화하는 정통 수성 진형입니다.',
  },
  firepower: {
    name: '화력 요격',
    ratioLabel: '보 40% · 기 20% · 궁 40%',
    bonusLabel: '성루 원거리 요격 +22%',
    defMultiplier: 1.14,
    desc: '성벽 위 궁병대 화력을 집중해 접근하는 적 선봉을 선제 섬멸합니다.',
  },
};

export function computeWallGarrisonPower(state: GameState): {
  heroPower: number;
  troopPower: number;
  wallBonus: number;
  total: number;
} {
  const wg = state.wallGarrison || createInitialWallGarrison();
  const form = GARRISON_FORMATIONS[wg.formation] || GARRISON_FORMATIONS.iron_wall;
  const heroPower = wg.heroes.reduce((sum, hid) => {
    if (!state.heroes[hid]?.unlocked) return sum;
    return sum + getHeroStats(hid, state).power;
  }, 0);
  const troopBase =
    (state.troops.infantry?.count || 0) * 18 +
    (state.troops.cavalry?.count || 0) * 20 +
    (state.troops.archer?.count || 0) * 19;
  const wallLv = state.buildings.wall?.level || 0;
  const wallBonus = 600 + wallLv * 480;
  const total = Math.round((heroPower + troopBase + wallBonus) * form.defMultiplier);
  return { heroPower, troopPower: troopBase, wallBonus, total };
}

export function buildRankingsData(
  state: GameState,
  tab: RankingTabId
): { top15: RankingEntry[]; selfEntry: RankingEntry } {
  const myPower = computeTotalPower(state);
  const myAlliancePower = (state.alliance.power || 1284500) + Math.round(myPower * 0.4);
  const myConquest = Math.max(1, state.conquestStage || 1);
  const myArenaPoints = state.arenaPoints || 1050;

  const powerSeeds: Omit<RankingEntry, 'rank'>[] = [
    { name: '서경 대도독', title: '천리장성 도감', allianceTag: '고려', avatarKey: 'hero_gang_gamchan', score: 248500, scoreLabel: '24.8만' },
    { name: '개경 태수', title: '만월대 수호자', allianceTag: '호국', avatarKey: 'hero_wang_geon', score: 214200, scoreLabel: '21.4만' },
    { name: '벽란 도총관', title: '해상 무역 패왕', allianceTag: '벽란', avatarKey: 'hero_seo_hee', score: 189400, scoreLabel: '18.9만' },
    { name: '강화 절도사', title: '삼별초 선봉장', allianceTag: '삼별', avatarKey: 'hero_cheok_jungyeong', score: 162800, scoreLabel: '16.2만' },
    { name: '동북면 원수', title: '별무반 총사령', allianceTag: '별무', avatarKey: 'hero_yun_gwan', score: 141500, scoreLabel: '14.1만' },
    { name: '흥화진 진장', title: '철벽의 명궁', allianceTag: '고려', avatarKey: 'hero_yang_gyu', score: 118900, scoreLabel: '11.8만' },
    { name: '충주 방호사', title: '승병 대도사', allianceTag: '호국', avatarKey: 'hero_kim_yunhu', score: 96400, scoreLabel: '9.6만' },
    { name: '평양 부윤', title: '서북 진무사', allianceTag: '서경', avatarKey: 'hero_choe_yeong', score: 78200, scoreLabel: '7.8만' },
    { name: '남경 유수', title: '한강 수비대장', allianceTag: '벽란', avatarKey: 'hero_ji_chaemun', score: 63500, scoreLabel: '6.3만' },
    { name: '동경 총관', title: '신라 옛터 수호', allianceTag: '화랑', avatarKey: 'hero_jeong_mongju', score: 51200, scoreLabel: '5.1만' },
    { name: '안북 도호부사', title: '청천강 방위장', allianceTag: '별무', avatarKey: 'hero_yun_gwan', score: 42800, scoreLabel: '4.2만' },
    { name: '송악 도령', title: '개경 성문장', allianceTag: '고려', avatarKey: 'hero_yang_gyu', score: 31500, scoreLabel: '3.1만' },
    { name: '예성강 수군장', title: '조운선 호위대', allianceTag: '벽란', avatarKey: 'hero_seo_hee', score: 22400, scoreLabel: '2.2만' },
    { name: '철령 수비장', title: '관문 파수꾼', allianceTag: '호국', avatarKey: 'hero_ji_chaemun', score: 15800, scoreLabel: '1.5만' },
    { name: '황주 현령', title: '서해 개척단장', allianceTag: '서경', avatarKey: 'hero_jeong_mongju', score: 10200, scoreLabel: '1.0만' },
  ];

  const allianceSeeds: Omit<RankingEntry, 'rank'>[] = [
    { name: '만월대 호국연맹', title: '맹주: 개경 태수 · 50/50', allianceTag: '호국', avatarKey: 'hero_wang_geon', score: 2840000, scoreLabel: '284만' },
    { name: '천리장성 별무반', title: '맹주: 동북면 원수 · 48/50', allianceTag: '별무', avatarKey: 'hero_yun_gwan', score: 2310000, scoreLabel: '231만' },
    { name: '벽란도 해상상단', title: '맹주: 벽란 도총관 · 46/50', allianceTag: '벽란', avatarKey: 'hero_seo_hee', score: 1760000, scoreLabel: '176만' },
    { name: '강화 삼별초 군단', title: '맹주: 강화 절도사 · 44/50', allianceTag: '삼별', avatarKey: 'hero_cheok_jungyeong', score: 1120000, scoreLabel: '112만' },
    { name: '서경 진무 의병대', title: '맹주: 평양 부윤 · 41/50', allianceTag: '서경', avatarKey: 'hero_gang_gamchan', score: 940000, scoreLabel: '94만' },
    { name: '충주 승병 수호단', title: '맹주: 충주 방호사 · 39/50', allianceTag: '승병', avatarKey: 'hero_kim_yunhu', score: 820000, scoreLabel: '82만' },
    { name: '남경 한강 수비대', title: '맹주: 남경 유수 · 37/50', allianceTag: '남경', avatarKey: 'hero_ji_chaemun', score: 710000, scoreLabel: '71만' },
    { name: '동경 화랑 결사대', title: '맹주: 동경 총관 · 35/50', allianceTag: '화랑', avatarKey: 'hero_choe_yeong', score: 635000, scoreLabel: '63.5만' },
    { name: '안북 청천강 수비군', title: '맹주: 안북 도호부사 · 33/50', allianceTag: '안북', avatarKey: 'hero_yang_gyu', score: 540000, scoreLabel: '54만' },
    { name: '예성강 조운 호위단', title: '맹주: 예성강 수군장 · 30/50', allianceTag: '조운', avatarKey: 'hero_jeong_mongju', score: 468000, scoreLabel: '46.8만' },
    { name: '철령 관문 파수단', title: '맹주: 철령 수비장 · 28/50', allianceTag: '철령', avatarKey: 'hero_ji_chaemun', score: 392000, scoreLabel: '39.2만' },
    { name: '황주 서해 개척단', title: '맹주: 황주 현령 · 25/50', allianceTag: '황주', avatarKey: 'hero_seo_hee', score: 315000, scoreLabel: '31.5만' },
    { name: '청주 철기 공방단', title: '맹주: 청주 목사 · 22/50', allianceTag: '청주', avatarKey: 'hero_cheok_jungyeong', score: 264000, scoreLabel: '26.4만' },
    { name: '전주 완산 의용군', title: '맹주: 전주 안찰사 · 19/50', allianceTag: '완산', avatarKey: 'hero_kim_yunhu', score: 210000, scoreLabel: '21만' },
    { name: '탐라 해풍 수군단', title: '맹주: 탐라 성주 · 17/50', allianceTag: '탐라', avatarKey: 'hero_yang_gyu', score: 175000, scoreLabel: '17.5만' },
  ];

  const conquestSeeds: Omit<RankingEntry, 'rank'>[] = powerSeeds.map((p, idx) => {
    const st = Math.max(1, 15 - idx);
    return { ...p, score: st, scoreLabel: '제' + st + '관문' };
  });

  const arenaSeeds: Omit<RankingEntry, 'rank'>[] = powerSeeds.map((p, idx) => {
    const pts = Math.max(920, 2150 - idx * 82);
    return { ...p, score: pts, scoreLabel: pts.toLocaleString() + '점' };
  });

  let rows: Omit<RankingEntry, 'rank'>[];
  let selfRow: Omit<RankingEntry, 'rank'>;

  if (tab === 'power') {
    selfRow = {
      name: state.lordName,
      title: '관아 Lv.' + state.buildings.gwana.level + ' · 개경 성주',
      allianceTag: state.alliance.tag,
      avatarKey: 'hero_gang_gamchan',
      score: myPower,
      scoreLabel: formatNum(myPower),
      isSelf: true,
    };
    rows = [...powerSeeds, selfRow];
  } else if (tab === 'alliance') {
    selfRow = {
      name: state.alliance.name.replace(/^\[[^\]]+\]\s*/, ''),
      title: '내 연맹 · ' + state.alliance.members + '/' + state.alliance.maxMembers + '명',
      allianceTag: state.alliance.tag,
      avatarKey: 'hero_gang_gamchan',
      score: myAlliancePower,
      scoreLabel: formatNum(myAlliancePower),
      isSelf: true,
    };
    rows = [...allianceSeeds, selfRow];
  } else if (tab === 'conquest') {
    selfRow = {
      name: state.lordName,
      title: '개경 성주 · 웨이브 ' + state.defenseWave,
      allianceTag: state.alliance.tag,
      avatarKey: 'hero_gang_gamchan',
      score: myConquest,
      scoreLabel: '제' + myConquest + '관문',
      isSelf: true,
    };
    rows = [...conquestSeeds, selfRow];
  } else {
    selfRow = {
      name: state.lordName,
      title: '개경 성주 · 경기장 도전',
      allianceTag: state.alliance.tag,
      avatarKey: 'hero_gang_gamchan',
      score: myArenaPoints,
      scoreLabel: myArenaPoints.toLocaleString() + '점',
      isSelf: true,
    };
    rows = [...arenaSeeds, selfRow];
  }

  rows.sort((a, b) => b.score - a.score);
  const ranked: RankingEntry[] = rows.map((r, i) => ({ ...r, rank: i + 1 }));
  const selfEntry = ranked.find((r) => r.isSelf) || { ...selfRow, rank: ranked.length };
  return {
    top15: ranked.slice(0, 15),
    selfEntry,
  };
}


// ============================================================
// v20 CASTLE SKINS & LIVE WORLD RALLY JOINERS
// ============================================================

export const CASTLE_SKINS: CastleSkinDef[] = [
  {
    id: 'manwoldae',
    name: '개경 만월대 (기본)',
    subtitle: '고려 정통 기와 관아',
    desc: '송악산 자락에 우뚝 선 고려 개경의 정통 기와 관아입니다. 단정하고 위엄 있는 기본 성채 외형입니다.',
    buffLabel: '기본 외형',
    buffType: 'none',
    buffPercent: 0,
    costEunbyeong: 0,
    auraColor: 'rgba(255, 217, 94, 0)',
    ringColor: '#b58246',
    badgeText: '정통 기와',
  },
  {
    id: 'celadon_palace',
    name: '고려청자 궁성',
    subtitle: '비색 청자 광휘 성채',
    desc: '상감청자 비색 기와로 지붕을 덮은 고려 왕실 궁성입니다. 관아 주변에 은은한 비색 청자 광휘 링이 감돕니다.',
    buffLabel: '부대 방어력 +3%',
    buffType: 'def',
    buffPercent: 3,
    costEunbyeong: 300,
    auraColor: 'rgba(54, 201, 168, 0.42)',
    ringColor: '#5eead4',
    badgeText: '청자 궁성',
  },
  {
    id: 'tripitaka_citadel',
    name: '호국 팔만대장경성',
    subtitle: '황금 호국 광휘 성채',
    desc: '외적을 물리치는 팔만대장경의 호국 서원을 새긴 황금 성채입니다. 관아 주변에 찬란한 황금 호국 광휘 링이 빛납니다.',
    buffLabel: '부대 공격력 +3%',
    buffType: 'atk',
    buffPercent: 3,
    costEunbyeong: 500,
    auraColor: 'rgba(245, 184, 46, 0.48)',
    ringColor: '#ffe078',
    badgeText: '호국성',
  },
];

export function getActiveCastleSkin(id?: CastleSkinId): CastleSkinDef {
  return CASTLE_SKINS.find((s) => s.id === id) || CASTLE_SKINS[0];
}

export const ALLIANCE_RALLY_JOINERS_POOL: { name: string; allianceTag: string; troops: number }[] = [
  { name: '서경 대도독', allianceTag: '고려', troops: 145 },
  { name: '흥화진 진장', allianceTag: '고려', troops: 130 },
  { name: '귀주 선봉장', allianceTag: '고려', troops: 160 },
  { name: '벽란도 도감', allianceTag: '고려', troops: 115 },
  { name: '동북면 병마사', allianceTag: '고려', troops: 150 },
  { name: '강화도 수군장', allianceTag: '고려', troops: 125 },
];


// ============================================================================
// v23: 왕실 수렵장 · 영수 (Real Kingshot Pets System)
// ============================================================================

export const PET_DEFS: Record<PetId, PetDef> = {
  baekdu_tiger: {
    id: 'baekdu_tiger',
    name: '백두산 백호',
    hanja: '白頭山 白虎',
    rarity: 'SSR',
    roleLabel: '공격형',
    habitat: '백두산 천지 영봉',
    desc: '고려 북방을 수호하는 영험한 백호. 포효 한 번으로 아군 장병의 살상력을 극대화합니다.',
    skillName: '백호의 포효',
    skillDesc: '2시간 동안 출정 부대 살상력 +15%',
    skillEffect: 'lethality',
    skillBonusPct: 15,
    skillDurationSec: 7200,
    basePower: 4200,
    accentColor: '#d97706',
  },
  gaema_wolf: {
    id: 'gaema_wolf',
    name: '개마고원 청랑',
    hanja: '蓋馬高原 靑狼',
    rarity: 'SR',
    roleLabel: '채집·기동형',
    habitat: '개마고원 설원',
    desc: '날렵한 기동력으로 전장을 누비는 푸른 늑대. 월드 채집 속도와 병참 적재량을 크게 높입니다.',
    skillName: '청랑의 약탈',
    skillDesc: '2시간 동안 월드 채집 속도·적재량 +25%',
    skillEffect: 'gather',
    skillBonusPct: 25,
    skillDurationSec: 7200,
    basePower: 3100,
    accentColor: '#2563eb',
  },
  jiri_bear: {
    id: 'jiri_bear',
    name: '지리산 흑곰',
    hanja: '智異山 黑熊',
    rarity: 'SR',
    roleLabel: '방어형',
    habitat: '지리산 천왕봉 고목림',
    desc: '철벽 같은 가죽과 강인한 근력을 지닌 수호 영수. 성채 수성과 전선 버티기에 탁월합니다.',
    skillName: '흑곰의 강피',
    skillDesc: '2시간 동안 아군 방어력·체력 +15%',
    skillEffect: 'defense_hp',
    skillBonusPct: 15,
    skillDurationSec: 7200,
    basePower: 3300,
    accentColor: '#15803d',
  },
  songak_hawk: {
    id: 'songak_hawk',
    name: '송악산 황매',
    hanja: '松嶽山 黃鷹',
    rarity: 'R',
    roleLabel: '행군형',
    habitat: '개경 송악산 절벽',
    desc: '개경 하늘을 가르는 황금 매. 부대의 행군과 집결 기동 속도를 비약적으로 끌어올립니다.',
    skillName: '황매의 시선',
    skillDesc: '2시간 동안 행군·집결 속도 +25%',
    skillEffect: 'march_speed',
    skillBonusPct: 25,
    skillDurationSec: 7200,
    basePower: 2400,
    accentColor: '#b45309',
  },
};

export const PET_LIST: PetDef[] = [
  PET_DEFS.baekdu_tiger,
  PET_DEFS.gaema_wolf,
  PET_DEFS.jiri_bear,
  PET_DEFS.songak_hawk,
];

export const PET_GRADE_META: Record<
  PetRefinementGrade,
  { label: string; bg: string; text: string; border: string }
> = {
  common: { label: '일반', bg: '#e8e2d0', text: '#57534e', border: '#a8a29e' },
  rare: { label: '희귀', bg: '#dbeafe', text: '#1d4ed8', border: '#60a5fa' },
  epic: { label: '영웅', bg: '#f3e8ff', text: '#7e22ce', border: '#c084fc' },
  legendary: { label: '전설', bg: '#fef3c7', text: '#b45309', border: '#f59e0b' },
};

export function createInitialPetsState(): PetsState {
  return {
    pets: {
      baekdu_tiger: {
        id: 'baekdu_tiger',
        level: 5,
        stars: 1,
        refinement: {
          atk: { value: 3.4, grade: 'rare' },
          lethality: { value: 4.1, grade: 'epic' },
          def: { value: 2.0, grade: 'common' },
          hp: { value: 2.4, grade: 'common' },
        },
        pendingRefinement: null,
      },
      gaema_wolf: {
        id: 'gaema_wolf',
        level: 3,
        stars: 1,
        refinement: {
          atk: { value: 2.1, grade: 'common' },
          lethality: { value: 2.2, grade: 'common' },
          def: { value: 1.9, grade: 'common' },
          hp: { value: 2.5, grade: 'rare' },
        },
        pendingRefinement: null,
      },
      jiri_bear: {
        id: 'jiri_bear',
        level: 3,
        stars: 1,
        refinement: {
          atk: { value: 1.8, grade: 'common' },
          lethality: { value: 1.7, grade: 'common' },
          def: { value: 3.5, grade: 'rare' },
          hp: { value: 3.8, grade: 'rare' },
        },
        pendingRefinement: null,
      },
      songak_hawk: {
        id: 'songak_hawk',
        level: 2,
        stars: 1,
        refinement: {
          atk: { value: 1.6, grade: 'common' },
          lethality: { value: 1.9, grade: 'common' },
          def: { value: 1.5, grade: 'common' },
          hp: { value: 1.8, grade: 'common' },
        },
        pendingRefinement: null,
      },
    },
    activeSkill: null,
    totalFeeds: 0,
  };
}

export function getPetFeedCost(level: number): number {
  return 6 + Math.floor(level * 1.4);
}

export function getPetStarCost(stars: number): number {
  return stars * 4;
}

export function rollPetRefinement(stars: number, level: number): PetRefinementSet {
  const starScale = 1 + (stars - 1) * 0.22 + Math.min(0.4, level * 0.008);
  const rollOne = () => {
    const r = Math.random();
    let grade: PetRefinementGrade = 'common';
    let min = 1.4;
    let max = 2.6;
    if (r >= 0.88) {
      grade = 'legendary';
      min = 6.2;
      max = 8.8;
    } else if (r >= 0.62) {
      grade = 'epic';
      min = 4.2;
      max = 6.1;
    } else if (r >= 0.30) {
      grade = 'rare';
      min = 2.7;
      max = 4.1;
    }
    const raw = (min + Math.random() * (max - min)) * starScale;
    return {
      value: Math.round(raw * 10) / 10,
      grade,
    };
  };
  return {
    atk: rollOne(),
    lethality: rollOne(),
    def: rollOne(),
    hp: rollOne(),
  };
}

export function getPetPower(pet: PetInstanceState): number {
  const def = PET_DEFS[pet.id];
  const refSum =
    pet.refinement.atk.value +
    pet.refinement.lethality.value +
    pet.refinement.def.value +
    pet.refinement.hp.value;
  return Math.round(
    def.basePower + pet.level * 260 + (pet.stars - 1) * 1800 + refSum * 220
  );
}

export function getTotalPetPower(state: GameState): number {
  const petsState = state.pets;
  if (!petsState?.pets) return 0;
  let sum = 0;
  for (const p of Object.values(petsState.pets)) {
    sum += getPetPower(p);
  }
  return sum;
}

export function getActivePetSkill(state: GameState, now = Date.now()) {
  const active = state.pets?.activeSkill;
  if (!active || active.expiresAt <= now) return null;
  const def = PET_DEFS[active.petId];
  if (!def) return null;
  return {
    def,
    activatedAt: active.activatedAt,
    expiresAt: active.expiresAt,
    remainingSec: Math.min(def.skillDurationSec, Math.max(0, Math.ceil((active.expiresAt - now) / 1000))),
  };
}

export function getPetCombatBonuses(state: GameState, now = Date.now()) {
  const petsState = state.pets || createInitialPetsState();
  let atkPct = 0;
  let lethalityPct = 0;
  let defPct = 0;
  let hpPct = 0;
  let gatherPct = 0;
  let marchSpeedPct = 0;

  for (const pet of Object.values(petsState.pets)) {
    const levelPassive = pet.level * 0.12 + (pet.stars - 1) * 1.1;
    atkPct += pet.refinement.atk.value + levelPassive * 0.5;
    lethalityPct += pet.refinement.lethality.value + levelPassive * 0.4;
    defPct += pet.refinement.def.value + levelPassive * 0.5;
    hpPct += pet.refinement.hp.value + levelPassive * 0.4;
  }

  const active = getActivePetSkill(state, now);
  if (active) {
    if (active.def.skillEffect === 'lethality') {
      lethalityPct += active.def.skillBonusPct;
    } else if (active.def.skillEffect === 'defense_hp') {
      defPct += active.def.skillBonusPct;
      hpPct += active.def.skillBonusPct;
    } else if (active.def.skillEffect === 'gather') {
      gatherPct += active.def.skillBonusPct;
    } else if (active.def.skillEffect === 'march_speed') {
      marchSpeedPct += active.def.skillBonusPct;
    }
  }

  return {
    atkPct: Math.round(atkPct * 10) / 10,
    lethalityPct: Math.round(lethalityPct * 10) / 10,
    defPct: Math.round(defPct * 10) / 10,
    hpPct: Math.round(hpPct * 10) / 10,
    gatherPct,
    marchSpeedPct,
    activeSkill: active,
  };
}

// ============================================================================
// v23: 거란의 복수 — 20웨이브 연맹 방어전 (Real Kingshot Viking Vengeance)
// ============================================================================

export const KHITAN_DIFFICULTIES = [
  { level: 1, name: '1단계 · 압록강 척후', mult: 1.0, enemyScale: 0.72, desc: '입문 연맹용 정찰대 공습' },
  { level: 2, name: '2단계 · 흥화진 선봉', mult: 1.25, enemyScale: 0.88, desc: '정예 기병이 합류하는 공습' },
  { level: 3, name: '3단계 · 통주 주력군', mult: 1.55, enemyScale: 1.05, desc: '표준 연맹 방어전 난이도' },
  { level: 4, name: '4단계 · 귀주 기동군', mult: 1.85, enemyScale: 1.25, desc: '고위 성주 집중 공습 강화' },
  { level: 5, name: '5단계 · 소배압 대군', mult: 2.2, enemyScale: 1.48, desc: '최고 보상 · 극한 연맹 수성전' },
] as const;

export const KHITAN_ONLINE_WAVES = [7, 14, 17];
export const KHITAN_HQ_WAVES = [10, 20];

export const KHITAN_MILESTONES = [
  { pts: 1200, label: '1,200', rewardText: '영수 사료 ×20 · 은병 120', petFood: 20, petSeal: 0, refineStone: 4, eunbyeong: 120, shards: 0 },
  { pts: 3000, label: '3,000', rewardText: '영수 세련석 ×8 · 은병 220', petFood: 25, petSeal: 2, refineStone: 8, eunbyeong: 220, shards: 0 },
  { pts: 5500, label: '5,500', rewardText: '영수 인장 ×5 · 은병 350', petFood: 35, petSeal: 5, refineStone: 10, eunbyeong: 350, shards: 2 },
  { pts: 8500, label: '8,500', rewardText: '영수 인장 ×8 · 만능 조각 ×4', petFood: 50, petSeal: 8, refineStone: 14, eunbyeong: 500, shards: 4 },
  { pts: 12000, label: '12,000', rewardText: '영수 인장 ×12 · 은병 800 · 만능 조각 ×6', petFood: 80, petSeal: 12, refineStone: 20, eunbyeong: 800, shards: 6 },
];

export function createInitialKhitanVengeance(): KhitanVengeanceState {
  return {
    difficulty: 2,
    currentWave: 0,
    failures: 0,
    eliminated: false,
    strategy: 'home',
    personalPoints: 0,
    alliancePoints: 4800,
    claimedMilestones: [],
    waveResults: {},
    lastLog: null,
  };
}

// ============================================================================
// v23: 연맹 총동원 — 6칸 임무 게시판 (Real Kingshot Alliance Mobilization)
// ============================================================================

export const MOBILIZATION_TIERS = [
  { id: 'bronze', name: '청동 연맹', minPts: 0, badgeBg: '#78350f', badgeText: '#fde68a', border: '#d97706' },
  { id: 'silver', name: '백은 연맹', minPts: 4000, badgeBg: '#334155', badgeText: '#f1f5f9', border: '#94a3b8' },
  { id: 'gold', name: '황금 연맹', minPts: 8000, badgeBg: '#92400e', badgeText: '#fef08a', border: '#facc15' },
  { id: 'celadon', name: '청자 연맹', minPts: 13000, badgeBg: '#115e59', badgeText: '#ccfbf1', border: '#2dd4bf' },
] as const;

export function getMobilizationTier(alliancePoints: number) {
  let tier: (typeof MOBILIZATION_TIERS)[number] = MOBILIZATION_TIERS[0];
  for (const t of MOBILIZATION_TIERS) {
    if (alliancePoints >= t.minPts) tier = t;
  }
  return tier;
}

export const MOBILIZATION_MILESTONES = [
  { pts: 3000, label: '3,000', rewardText: '영수 사료 ×20 · 은병 150', eunbyeong: 150, petFood: 20, petSeal: 0, refineStone: 4, speedups: 2 },
  { pts: 5500, label: '5,500', rewardText: '영수 세련석 ×8 · 가속령 ×4', eunbyeong: 220, petFood: 25, petSeal: 2, refineStone: 8, speedups: 4 },
  { pts: 8500, label: '8,500', rewardText: '영수 인장 ×6 · 은병 380', eunbyeong: 380, petFood: 35, petSeal: 6, refineStone: 10, speedups: 5 },
  { pts: 11500, label: '11,500', rewardText: '영수 인장 ×10 · 가속령 ×8', eunbyeong: 520, petFood: 45, petSeal: 10, refineStone: 14, speedups: 8 },
  { pts: 15000, label: '15,000', rewardText: '청자 보물함 · 은병 800 · 인장 ×15', eunbyeong: 800, petFood: 60, petSeal: 15, refineStone: 20, speedups: 10 },
];

export function createInitialMobilizationTasks(seed = 1): MobilizationTask[] {
  const s = seed;
  return [
    {
      id: 'mob_p_train_' + s,
      slotType: 'personal',
      kind: 'train',
      title: '병력 훈련 동원',
      desc: '병영·궁사장·마구간에서 병력 40명 이상 훈련',
      target: 40,
      progress: 0,
      points: 420,
      rarity: 'rare',
      status: 'open',
    },
    {
      id: 'mob_p_pet_' + s,
      slotType: 'personal',
      kind: 'pet_feed',
      title: '영수 사료 급여',
      desc: '왕실 수렵장 영수에게 사료 1회 이상 급여',
      target: 1,
      progress: 0,
      points: 380,
      rarity: 'epic',
      status: 'open',
    },
    {
      id: 'mob_p_speedup_' + s,
      slotType: 'personal',
      kind: 'speedup',
      title: '가속령 긴급 투입',
      desc: '건설·연구·훈련에 가속령 1회 이상 사용',
      target: 1,
      progress: 0,
      points: 340,
      rarity: 'common',
      status: 'open',
    },
    {
      id: 'mob_a_donate_' + s,
      slotType: 'alliance',
      kind: 'donate',
      title: '연맹 과학 공동 기부',
      desc: '연맹 과학 트리에 기부 1회 이상 참여',
      target: 1,
      progress: 0,
      points: 460,
      rarity: 'rare',
      status: 'open',
    },
    {
      id: 'mob_a_khitan_' + s,
      slotType: 'alliance',
      kind: 'khitan',
      title: '거란 공습 공동 방어',
      desc: '거란의 복수 웨이브 방어 1회 이상 완수',
      target: 1,
      progress: 0,
      points: 540,
      rarity: 'epic',
      status: 'open',
    },
    {
      id: 'mob_a_gather_' + s,
      slotType: 'alliance',
      kind: 'gather',
      title: '연맹 군량 자원 채집',
      desc: '월드 자원지 채집 출정 또는 영지 수확 1회',
      target: 1,
      progress: 0,
      points: 360,
      rarity: 'common',
      status: 'open',
    },
  ];
}

export function createInitialAllianceMobilization(): AllianceMobilizationState {
  return {
    attemptsLeft: 8,
    maxAttempts: 8,
    personalPoints: 0,
    alliancePoints: 4200,
    claimedMilestones: [],
    tasks: createInitialMobilizationTasks(1),
    activeTaskId: null,
    completedCount: 0,
  };
}


/* ============================================================================
 * v24: 진금 승급 (Truegold Crucible & TG1~TG5), 고려 별서 (Island), 신비의 시련 (Mystic Trial)
 * ============================================================================ */

export interface TruegoldBuildingDef {
  id: TruegoldBuildingId;
  name: string;
  hanja: string;
  assetKey: string;
  roleLabel: string;
  bonusPerTierLabel: string;
  bonusPerTier: {
    atkPct?: number;
    lethalityPct?: number;
    defPct?: number;
    hpPct?: number;
    hospitalCap?: number;
  };
  desc: string;
}

export const TRUEGOLD_BUILDINGS: TruegoldBuildingDef[] = [
  {
    id: 'gwana',
    name: '개경 관아',
    hanja: '開京官衙',
    assetKey: 'building_town_center',
    roleLabel: '전군 통솔 핵심',
    bonusPerTierLabel: '전 병종 공격 +4% · 방어 +4%',
    bonusPerTier: { atkPct: 4, defPct: 4 },
    desc: '개경 영지의 중추를 진금으로 승급해 황금 휘장과 전군 능력치를 개방합니다.',
  },
  {
    id: 'barracks',
    name: '신보군 병영',
    hanja: '神步軍兵營',
    assetKey: 'building_barracks',
    roleLabel: '전열 철벽 보병',
    bonusPerTierLabel: '신보군 방어 +5% · 체력 +5%',
    bonusPerTier: { defPct: 5, hpPct: 5 },
    desc: '진금 갑주와 창방패 제련으로 신보군의 전열 유지력을 극대화합니다.',
  },
  {
    id: 'stables',
    name: '신기군 마구간',
    hanja: '神騎軍馬廐',
    assetKey: 'building_stables',
    roleLabel: '기동 후열 돌파',
    bonusPerTierLabel: '신기군 공격 +5% · 살상 +5%',
    bonusPerTier: { atkPct: 5, lethalityPct: 5 },
    desc: '진금 마갑과 기병창 단련으로 신기군의 돌파 살상력을 끌어올립니다.',
  },
  {
    id: 'archery',
    name: '궁병대 신궁영',
    hanja: '弓兵隊神弓營',
    assetKey: 'building_archery',
    roleLabel: '후열 집중 화력',
    bonusPerTierLabel: '궁병대 공격 +6% · 살상 +4%',
    bonusPerTier: { atkPct: 6, lethalityPct: 4 },
    desc: '진금 화살촉과 각궁 개량으로 궁병대의 일제 사격 위력을 증폭합니다.',
  },
  {
    id: 'hyeminguk',
    name: '혜민국',
    hanja: '惠民局',
    assetKey: 'building_infirmary',
    roleLabel: '부상병 수용·생존',
    bonusPerTierLabel: '수용량 +250 · 부대 체력 +3%',
    bonusPerTier: { hospitalCap: 250, hpPct: 3 },
    desc: '진금 약탕기와 병상을 확충해 대규모 전투의 부상병 수용력을 높입니다.',
  },
];

export const TRUEGOLD_MAX_TIER = 5;
export const TRUEGOLD_SEGMENTS_PER_TIER = 5;
export const TRUEGOLD_DAILY_REFINE_LIMIT = 5;

export function createInitialTruegoldState(): TruegoldState {
  return {
    buildings: {
      gwana: { tier: 0, segment: 0 },
      barracks: { tier: 0, segment: 0 },
      stables: { tier: 0, segment: 0 },
      archery: { tier: 0, segment: 0 },
      hyeminguk: { tier: 0, segment: 0 },
    },
    dailyRefinesUsed: 0,
    totalRefines: 0,
    lastRefinePopup: null,
  };
}

export function getTruegoldRefineCost(usedToday: number): {
  rice: number;
  wood: number;
  stone: number;
  iron: number;
  isHalfPrice: boolean;
} {
  const isHalfPrice = usedToday === 0;
  const mult = isHalfPrice ? 0.5 : 1 + usedToday * 0.25;
  return {
    rice: Math.round(300 * mult),
    wood: Math.round(300 * mult),
    stone: Math.round(180 * mult),
    iron: Math.round(120 * mult),
    isHalfPrice,
  };
}

export function getTruegoldSegmentCost(tier: number, segment: number): {
  crystals: number;
  rice: number;
  wood: number;
  iron: number;
} {
  const crystals = 6 + tier * 5 + segment * 2;
  const resMult = 1 + tier * 0.45 + segment * 0.12;
  return {
    crystals,
    rice: Math.round(220 * resMult),
    wood: Math.round(200 * resMult),
    iron: Math.round(110 * resMult),
  };
}

export function getTruegoldBonuses(state: GameState) {
  const tg = state.truegold || createInitialTruegoldState();
  let atkPct = 0;
  let lethalityPct = 0;
  let defPct = 0;
  let hpPct = 0;
  let hospitalCap = 0;
  let totalTiers = 0;
  let totalSegments = 0;

  for (const def of TRUEGOLD_BUILDINGS) {
    const b = tg.buildings[def.id] || { tier: 0, segment: 0 };
    const effective = b.tier + b.segment / TRUEGOLD_SEGMENTS_PER_TIER;
    totalTiers += b.tier;
    totalSegments += b.tier * TRUEGOLD_SEGMENTS_PER_TIER + b.segment;
    atkPct += (def.bonusPerTier.atkPct || 0) * effective;
    lethalityPct += (def.bonusPerTier.lethalityPct || 0) * effective;
    defPct += (def.bonusPerTier.defPct || 0) * effective;
    hpPct += (def.bonusPerTier.hpPct || 0) * effective;
    hospitalCap += Math.round((def.bonusPerTier.hospitalCap || 0) * effective);
  }

  const gwanaTier = tg.buildings.gwana?.tier || 0;
  const power = totalTiers * 1450 + totalSegments * 240;

  return {
    atkPct: Number(atkPct.toFixed(1)),
    lethalityPct: Number(lethalityPct.toFixed(1)),
    defPct: Number(defPct.toFixed(1)),
    hpPct: Number(hpPct.toFixed(1)),
    hospitalCap,
    gwanaTier,
    totalTiers,
    totalSegments,
    power,
  };
}

/* --- v24: 고려 별서 (Goryeo Byeolseo / Daybreak Island) --- */

export interface IslandDecoDef {
  id: IslandDecoId;
  name: string;
  hanja: string;
  buffLabel: string;
  buffType: 'build' | 'research' | 'train' | 'heal' | 'atk' | 'lethality_hp';
  buffPerLevel: number;
  prosperityPerLevel: number;
  baseCost: number; // life_essence
  maxLevel: number;
  accentColor: string;
  desc: string;
}

export const ISLAND_DECOS: Record<IslandDecoId, IslandDecoDef> = {
  celadon_pavilion: {
    id: 'celadon_pavilion',
    name: '청자 정자',
    hanja: '靑磁亭子',
    buffLabel: '건설 속도',
    buffType: 'build',
    buffPerLevel: 4,
    prosperityPerLevel: 120,
    baseCost: 55,
    maxLevel: 5,
    accentColor: '#2e8b7a',
    desc: '비색 청자 기와를 올린 정자로 개경 영지 건설 속도를 높입니다.',
  },
  gaegyeong_lantern: {
    id: 'gaegyeong_lantern',
    name: '개경 석등',
    hanja: '開京石燈',
    buffLabel: '연구 속도',
    buffType: 'research',
    buffPerLevel: 4,
    prosperityPerLevel: 110,
    baseCost: 50,
    maxLevel: 5,
    accentColor: '#d98719',
    desc: '밤에도 불을 밝히는 화강암 석등으로 국자감 연구 속도를 높입니다.',
  },
  plum_garden: {
    id: 'plum_garden',
    name: '매화 정원',
    hanja: '梅花庭園',
    buffLabel: '병력 훈련 속도',
    buffType: 'train',
    buffPerLevel: 4,
    prosperityPerLevel: 115,
    baseCost: 55,
    maxLevel: 5,
    accentColor: '#c94c70',
    desc: '고려 사대부가 아끼던 매화 화단으로 군영 병력 훈련 속도를 높입니다.',
  },
  goryeo_pond: {
    id: 'goryeo_pond',
    name: '고려 연못',
    hanja: '高麗蓮池',
    buffLabel: '치료 속도',
    buffType: 'heal',
    buffPerLevel: 5,
    prosperityPerLevel: 105,
    baseCost: 48,
    maxLevel: 5,
    accentColor: '#2b7bb9',
    desc: '맑은 연꽃이 피어나는 정원 연못으로 혜민국 치료 효율을 높입니다.',
  },
  tripitaka_hall: {
    id: 'tripitaka_hall',
    name: '대장경 서고',
    hanja: '大藏經書庫',
    buffLabel: '부대 공격력',
    buffType: 'atk',
    buffPerLevel: 3,
    prosperityPerLevel: 150,
    baseCost: 75,
    maxLevel: 5,
    accentColor: '#8b4513',
    desc: '호국 불심이 깃든 경판 서고로 전군 부대 공격력을 강화합니다.',
  },
  taejo_statue: {
    id: 'taejo_statue',
    name: '태조 기마상',
    hanja: '太祖騎馬像',
    buffLabel: '부대 살상·체력',
    buffType: 'lethality_hp',
    buffPerLevel: 3,
    prosperityPerLevel: 160,
    baseCost: 80,
    maxLevel: 5,
    accentColor: '#c88a1e',
    desc: '고려 태조의 위업을 기리는 청동 기마상으로 살상력과 체력을 높입니다.',
  },
};

export const ISLAND_DECO_LIST: IslandDecoDef[] = [
  ISLAND_DECOS.celadon_pavilion,
  ISLAND_DECOS.gaegyeong_lantern,
  ISLAND_DECOS.plum_garden,
  ISLAND_DECOS.goryeo_pond,
  ISLAND_DECOS.tripitaka_hall,
  ISLAND_DECOS.taejo_statue,
];

export interface IslandProsperityMilestone {
  level: number;
  threshold: number;
  eunbyeong: number;
  lifeEssence: number;
  truegold: number;
}

export const ISLAND_PROSPERITY_LEVELS: IslandProsperityMilestone[] = [
  { level: 1, threshold: 0, eunbyeong: 80, lifeEssence: 40, truegold: 2 },
  { level: 2, threshold: 260, eunbyeong: 120, lifeEssence: 60, truegold: 4 },
  { level: 3, threshold: 520, eunbyeong: 160, lifeEssence: 80, truegold: 6 },
  { level: 4, threshold: 820, eunbyeong: 200, lifeEssence: 100, truegold: 8 },
  { level: 5, threshold: 1180, eunbyeong: 260, lifeEssence: 130, truegold: 10 },
  { level: 6, threshold: 1600, eunbyeong: 320, lifeEssence: 160, truegold: 12 },
  { level: 7, threshold: 2100, eunbyeong: 380, lifeEssence: 190, truegold: 14 },
  { level: 8, threshold: 2680, eunbyeong: 460, lifeEssence: 220, truegold: 16 },
  { level: 9, threshold: 3350, eunbyeong: 540, lifeEssence: 260, truegold: 18 },
  { level: 10, threshold: 4100, eunbyeong: 680, lifeEssence: 320, truegold: 24 },
];

export function createInitialIslandState(): IslandState {
  const slots: IslandState['slots'] = Array.from({ length: 12 }, () => null);
  slots[1] = { slotIndex: 1, decoId: 'celadon_pavilion', level: 1 };
  slots[4] = { slotIndex: 4, decoId: 'gaegyeong_lantern', level: 1 };
  return {
    slots,
    lastHarvestAt: Date.now(),
    storedEssence: 54,
    claimedProsperityLevels: [],
  };
}

export function getIslandDecoCost(decoId: IslandDecoId, nextLevel: number): number {
  const def = ISLAND_DECOS[decoId];
  return Math.round(def.baseCost * Math.pow(1.45, Math.max(0, nextLevel - 1)));
}

export function getIslandBonuses(state: GameState, now = Date.now()) {
  const island = state.island || createInitialIslandState();
  let prosperity = 0;
  let buildSpeedPct = 0;
  let researchSpeedPct = 0;
  let trainSpeedPct = 0;
  let healSpeedPct = 0;
  let atkPct = 0;
  let lethalityPct = 0;
  let hpPct = 0;
  let placedCount = 0;

  for (const slot of island.slots || []) {
    if (!slot) continue;
    const def = ISLAND_DECOS[slot.decoId];
    if (!def) continue;
    placedCount++;
    prosperity += def.prosperityPerLevel * slot.level;
    const val = def.buffPerLevel * slot.level;
    if (def.buffType === 'build') buildSpeedPct += val;
    else if (def.buffType === 'research') researchSpeedPct += val;
    else if (def.buffType === 'train') trainSpeedPct += val;
    else if (def.buffType === 'heal') healSpeedPct += val;
    else if (def.buffType === 'atk') atkPct += val;
    else if (def.buffType === 'lethality_hp') {
      lethalityPct += val;
      hpPct += val;
    }
  }

  let prosperityLevel = 1;
  let nextThreshold = ISLAND_PROSPERITY_LEVELS[1].threshold;
  for (let i = 0; i < ISLAND_PROSPERITY_LEVELS.length; i++) {
    if (prosperity >= ISLAND_PROSPERITY_LEVELS[i].threshold) {
      prosperityLevel = ISLAND_PROSPERITY_LEVELS[i].level;
      nextThreshold = ISLAND_PROSPERITY_LEVELS[i + 1]?.threshold ?? ISLAND_PROSPERITY_LEVELS[i].threshold;
    }
  }

  const essencePerMin = 12 + prosperityLevel * 4 + placedCount * 2;
  const elapsedMin = Math.max(0, (now - (island.lastHarvestAt || now)) / 60000);
  const liveEssence = Math.min(999, Math.floor((island.storedEssence || 0) + elapsedMin * essencePerMin));
  const power = prosperity * 4 + prosperityLevel * 320;

  return {
    prosperity,
    prosperityLevel,
    nextThreshold,
    buildSpeedPct,
    researchSpeedPct,
    trainSpeedPct,
    healSpeedPct,
    atkPct,
    lethalityPct,
    hpPct,
    placedCount,
    essencePerMin,
    liveEssence,
    power,
  };
}

/* --- v24: 신비의 시련 (Mystic Trial / Forest of Life) --- */

export interface MysticRatioDef {
  id: MysticRatioId;
  label: string;
  shortLabel: string;
  infantry: number;
  cavalry: number;
  archer: number;
  desc: string;
}

export const MYSTIC_TRIAL_RATIOS: MysticRatioDef[] = [
  {
    id: 'balanced',
    label: '50/20/30 균형',
    shortLabel: '50/20/30',
    infantry: 0.5,
    cavalry: 0.2,
    archer: 0.3,
    desc: '표준 원정 진형 · 안정적인 전선 유지와 화력 균형',
  },
  {
    id: 'phalanx',
    label: '60/20/20 방진',
    shortLabel: '60/20/20',
    infantry: 0.6,
    cavalry: 0.2,
    archer: 0.2,
    desc: '신보군 철벽 방진 · 적 기병대 돌격 상성 차단',
  },
  {
    id: 'burst',
    label: '10/10/80 극딜',
    shortLabel: '10/10/80',
    infantry: 0.1,
    cavalry: 0.1,
    archer: 0.8,
    desc: '궁병대 집중 사격 · 적 보병 밀집 부대 고속 격파',
  },
  {
    id: 'cavalry_rush',
    label: '30/50/20 기병돌파',
    shortLabel: '30/50/20',
    infantry: 0.3,
    cavalry: 0.5,
    archer: 0.2,
    desc: '신기군 후열 돌파 · 적 궁병대 우선 섬멸 특화',
  },
];

export interface MysticTrialStageDef {
  id: MysticTrialStageId;
  order: number;
  name: string;
  hanja: string;
  subtitle: string;
  enemyTroops: { infantry: number; cavalry: number; archer: number };
  enemyStatMult: number;
  recommendedRatio: MysticRatioId;
  weaknessHint: string;
  rewards: {
    petFood: number;
    petSeal: number;
    truegold: number;
    lifeEssence: number;
  };
}

export const MYSTIC_TRIAL_STAGES: MysticTrialStageDef[] = [
  {
    id: 'forest_of_life',
    order: 1,
    name: '생명의 숲',
    hanja: '生命之林',
    subtitle: '고대 정령 수호 보병대',
    enemyTroops: { infantry: 130, cavalry: 35, archer: 35 },
    enemyStatMult: 0.72,
    recommendedRatio: 'burst',
    weaknessHint: '적 신보군 비중 65% · 10/10/80 궁병 극딜 상성 유리',
    rewards: { petFood: 28, petSeal: 3, truegold: 6, lifeEssence: 40 },
  },
  {
    id: 'khitan_fortress',
    order: 2,
    name: '거란의 요새',
    hanja: '契丹要塞',
    subtitle: '북방 철기 돌격대 주둔',
    enemyTroops: { infantry: 75, cavalry: 135, archer: 50 },
    enemyStatMult: 0.84,
    recommendedRatio: 'phalanx',
    weaknessHint: '적 신기군 비중 52% · 60/20/20 신보군 방진 유리',
    rewards: { petFood: 36, petSeal: 4, truegold: 8, lifeEssence: 50 },
  },
  {
    id: 'flame_canyon',
    order: 3,
    name: '화염의 협곡',
    hanja: '火焰峽谷',
    subtitle: '화시 궁병 매복 진지',
    enemyTroops: { infantry: 65, cavalry: 55, archer: 170 },
    enemyStatMult: 0.94,
    recommendedRatio: 'cavalry_rush',
    weaknessHint: '적 궁병대 비중 59% · 30/50/20 신기군 후열 돌파 유리',
    rewards: { petFood: 48, petSeal: 5, truegold: 10, lifeEssence: 65 },
  },
  {
    id: 'frozen_steppe',
    order: 4,
    name: '빙결의 설원',
    hanja: '氷結雪原',
    subtitle: '혹한 정예 혼성 군단',
    enemyTroops: { infantry: 140, cavalry: 95, archer: 105 },
    enemyStatMult: 1.05,
    recommendedRatio: 'balanced',
    weaknessHint: '혼성 정예 편성 · 50/20/30 균형 진형 및 활성 영수 권장',
    rewards: { petFood: 60, petSeal: 6, truegold: 12, lifeEssence: 80 },
  },
  {
    id: 'gaegyeong_defense',
    order: 5,
    name: '개경 수호전',
    hanja: '開京守護戰',
    subtitle: '최종 시련 · 북방 대원수 친위대',
    enemyTroops: { infantry: 180, cavalry: 120, archer: 140 },
    enemyStatMult: 1.18,
    recommendedRatio: 'balanced',
    weaknessHint: '진금 승급 + 고려 별서 버프 + 활성 영수 스킬 총동원',
    rewards: { petFood: 80, petSeal: 8, truegold: 16, lifeEssence: 105 },
  },
];

export function createInitialMysticTrialState(): MysticTrialState {
  return {
    clearedStages: {
      forest_of_life: 0,
      khitan_fortress: 0,
      flame_canyon: 0,
      frozen_steppe: 0,
      gaegyeong_defense: 0,
    },
    selectedRatio: 'balanced',
    attemptsLeft: 5,
    lastBattle: null,
  };
}


// =========================================================================
// v25: 검역 대결전 (Swordland Showdown) · 6슬롯 출정 프리셋 · 영웅 세대 도감 & 역사 인연
// =========================================================================
export interface SwordlandBuildingDef {
  id: SwordlandBuildingId;
  name: string;
  phase: 1 | 2;
  x: number; // 0..100 SVG coordinate
  y: number; // 0..100 SVG coordinate
  firstAllianceRelics: number;
  firstPersonalRelics: number;
  relicsPerMin: number;
  buffLabel: string;
  enemyScale: number;
  tier: 'sanctum' | 'shrine' | 'special' | 'core';
}

export const SWORDLAND_BUILDINGS: SwordlandBuildingDef[] = [
  {
    id: 'north_sanctum',
    name: '북부 성소',
    phase: 1,
    x: 50,
    y: 12,
    firstAllianceRelics: 2400,
    firstPersonalRelics: 1200,
    relicsPerMin: 120,
    buffLabel: '연맹 유물 분당 +120',
    enemyScale: 0.72,
    tier: 'sanctum',
  },
  {
    id: 'south_sanctum',
    name: '남부 성소',
    phase: 1,
    x: 50,
    y: 88,
    firstAllianceRelics: 2400,
    firstPersonalRelics: 1200,
    relicsPerMin: 120,
    buffLabel: '연맹 유물 분당 +120',
    enemyScale: 0.72,
    tier: 'sanctum',
  },
  {
    id: 'north_shrine',
    name: '북부 사원',
    phase: 1,
    x: 20,
    y: 22,
    firstAllianceRelics: 1400,
    firstPersonalRelics: 700,
    relicsPerMin: 75,
    buffLabel: '연맹 유물 분당 +75',
    enemyScale: 0.58,
    tier: 'shrine',
  },
  {
    id: 'east_shrine',
    name: '동부 사원',
    phase: 1,
    x: 82,
    y: 28,
    firstAllianceRelics: 1400,
    firstPersonalRelics: 700,
    relicsPerMin: 75,
    buffLabel: '연맹 유물 분당 +75',
    enemyScale: 0.58,
    tier: 'shrine',
  },
  {
    id: 'west_shrine',
    name: '서부 사원',
    phase: 1,
    x: 18,
    y: 72,
    firstAllianceRelics: 1400,
    firstPersonalRelics: 700,
    relicsPerMin: 75,
    buffLabel: '연맹 유물 분당 +75',
    enemyScale: 0.58,
    tier: 'shrine',
  },
  {
    id: 'south_shrine',
    name: '남부 사원',
    phase: 1,
    x: 80,
    y: 78,
    firstAllianceRelics: 1400,
    firstPersonalRelics: 700,
    relicsPerMin: 75,
    buffLabel: '연맹 유물 분당 +75',
    enemyScale: 0.58,
    tier: 'shrine',
  },
  {
    id: 'bell_tower',
    name: '종루',
    phase: 1,
    x: 18,
    y: 48,
    firstAllianceRelics: 1800,
    firstPersonalRelics: 900,
    relicsPerMin: 90,
    buffLabel: '점령 시간 -50%',
    enemyScale: 0.68,
    tier: 'special',
  },
  {
    id: 'royal_stables',
    name: '왕실 마구간',
    phase: 1,
    x: 82,
    y: 52,
    firstAllianceRelics: 1800,
    firstPersonalRelics: 900,
    relicsPerMin: 90,
    buffLabel: '순간이동 쿨타임 -50%',
    enemyScale: 0.68,
    tier: 'special',
  },
  {
    id: 'sword_shrine',
    name: '검의 신전',
    phase: 2,
    x: 50,
    y: 50,
    firstAllianceRelics: 9000,
    firstPersonalRelics: 4500,
    relicsPerMin: 360,
    buffLabel: '최초 점령 연맹 +9,000 · 개인 +4,500',
    enemyScale: 0.96,
    tier: 'core',
  },
  {
    id: 'hall_of_reform',
    name: '개혁의 전당',
    phase: 2,
    x: 34,
    y: 33,
    firstAllianceRelics: 3600,
    firstPersonalRelics: 1800,
    relicsPerMin: 160,
    buffLabel: '부대 피해 +15% · 받는 피해 -15%',
    enemyScale: 0.84,
    tier: 'core',
  },
  {
    id: 'mercenary_camp',
    name: '용병 진영',
    phase: 2,
    x: 66,
    y: 67,
    firstAllianceRelics: 2600,
    firstPersonalRelics: 1300,
    relicsPerMin: 130,
    buffLabel: '지원군 출격 · 추가 유물 획득',
    enemyScale: 0.78,
    tier: 'core',
  },
];

export const SWORDLAND_BUILDING_MAP: Record<SwordlandBuildingId, SwordlandBuildingDef> =
  SWORDLAND_BUILDINGS.reduce((acc, b) => {
    acc[b.id] = b;
    return acc;
  }, {} as Record<SwordlandBuildingId, SwordlandBuildingDef>);

export const SWORDLAND_MILESTONES = [
  { pts: 1500, label: '1,500', rewardLabel: '은병 120 · 가속령 3', eunbyeong: 120, speedups: 3, hammers: 0, truegold: 0, shards: 0 },
  { pts: 4000, label: '4,000', rewardLabel: '은병 200 · 단조 망치 4', eunbyeong: 200, speedups: 4, hammers: 4, truegold: 0, shards: 0 },
  { pts: 8000, label: '8,000', rewardLabel: '은병 320 · 진금 10', eunbyeong: 320, speedups: 5, hammers: 5, truegold: 10, shards: 0 },
  { pts: 14000, label: '14,000', rewardLabel: '은병 480 · 강감찬 조각 8', eunbyeong: 480, speedups: 6, hammers: 6, truegold: 14, shards: 8 },
  { pts: 22000, label: '22,000', rewardLabel: '은병 750 · 진금 20 · 조각 15', eunbyeong: 750, speedups: 10, hammers: 10, truegold: 20, shards: 15 },
];

export function createInitialSwordlandState(): SwordlandState {
  const buildings = {} as Record<SwordlandBuildingId, SwordlandBuildingState>;
  for (const def of SWORDLAND_BUILDINGS) {
    const initialOwner =
      def.id === 'north_shrine'
        ? 'ally'
        : def.id === 'east_shrine' || def.id === 'south_sanctum'
        ? 'enemy'
        : 'neutral';
    buildings[def.id] = {
      id: def.id,
      owner: initialOwner,
      firstCapturedBy: initialOwner === 'neutral' ? null : initialOwner,
      garrisonPower: Math.round(12500 * def.enemyScale),
      captureProgress: initialOwner === 'neutral' ? 0 : 100,
      garrisonedByMe: def.id === 'north_shrine',
    };
  }
  return {
    phase: 1,
    elapsedMin: 0,
    personalRelics: 600,
    allianceRelics: 2800,
    rivalRelics: 3100,
    freeTeleports: 5,
    freeSpeedups: 6,
    teleportCooldownSec: 0,
    speedupBoostActive: false,
    buildings,
    claimedMilestones: [],
    logs: [],
  };
}

export function createInitialMarchPresets(): MarchPresetSlot[] {
  return [
    { slot: 1, name: '집결 공격', heroes: ['gang_gamchan', 'cheok_jungyeong', 'yang_gyu'], infPct: 50, cavPct: 20, arcPct: 30 },
    { slot: 2, name: '성채 방진', heroes: ['bak_seo', 'kim_yunhu', 'gang_gamchan'], infPct: 60, cavPct: 20, arcPct: 20 },
    { slot: 3, name: '대호 극딜', heroes: ['yang_gyu', 'choe_museon', 'gang_gamchan'], infPct: 10, cavPct: 10, arcPct: 80 },
    { slot: 4, name: '기병 돌파', heroes: ['yun_gwan', 'wang_geon', 'ji_chaemun'], infPct: 30, cavPct: 50, arcPct: 20 },
    { slot: 5, name: '자원 채집', heroes: ['seo_hee', 'bak_seo', 'bae_jungson'], infPct: 40, cavPct: 30, arcPct: 30 },
    { slot: 6, name: '사용자 지정', heroes: ['gang_gamchan', 'yang_gyu', 'seo_hee'], infPct: 50, cavPct: 20, arcPct: 30 },
  ];
}

export const HERO_GENERATIONS: HeroGenerationDef[] = [
  {
    id: 'gen1',
    name: '제1세대 건국 공신',
    subtitle: '개국과 강동 6주의 초석을 다진 고려 개국 명장',
    heroIds: ['wang_geon', 'seo_hee', 'ji_chaemun', 'bak_seo', 'jeong_mongju'],
  },
  {
    id: 'gen2',
    name: '제2세대 거란 항쟁',
    subtitle: '귀주대첩과 항몽 수성전으로 나라를 지켜낸 구국 명장',
    heroIds: ['gang_gamchan', 'yang_gyu', 'kim_yunhu', 'bae_jungson', 'choe_yeong'],
  },
  {
    id: 'gen3',
    name: '제3세대 별무반 원정',
    subtitle: '동북 9성 개척과 화포 수군 혁신을 이끈 원정 명장',
    heroIds: ['yun_gwan', 'cheok_jungyeong', 'choe_museon', 'jeong_ji', 'bak_wi'],
  },
];

export const HERO_BONDS: HeroBondDef[] = [
  {
    id: 'gwiju_heroes',
    name: '귀주대첩의 영웅들',
    desc: '거란 대군을 격파하고 개경을 지켜낸 여요전쟁의 전설적 명장들',
    heroIds: ['gang_gamchan', 'yang_gyu', 'ji_chaemun'],
    effectText: '부대 공격력 +6%',
    bonuses: { atkPct: 6 },
  },
  {
    id: 'iron_wall_defense',
    name: '고려 철벽 수성진',
    desc: '귀주성과 처인성에서 난공불락의 수성 신화를 쓴 고려 방어 명장들',
    heroIds: ['bak_seo', 'kim_yunhu'],
    effectText: '부대 방어력 +6%',
    bonuses: { defPct: 6 },
  },
  {
    id: 'byeolmuban_expedition',
    name: '별무반 여진 정벌',
    desc: '별무반을 창설하고 동북 9성을 개척한 고려 최강 원정 사령관들',
    heroIds: ['yun_gwan', 'cheok_jungyeong'],
    effectText: '부대 살상력 +6%',
    bonuses: { lethalityPct: 6 },
  },
  {
    id: 'diplomacy_and_defense',
    name: '외교와 국방의 기둥',
    desc: '강동 6주 외교 담판과 화통도감 창설로 고려의 국격을 세운 두 거목',
    heroIds: ['seo_hee', 'choe_museon'],
    effectText: '부대 체력 +6%',
    bonuses: { hpPct: 6 },
  },
  {
    id: 'gaegyeong_royal_archers',
    name: '개경 호국 신궁대',
    desc: '태조의 기상과 진포·관음포 화포 신궁으로 바다와 육지를 제압한 정예군',
    heroIds: ['wang_geon', 'jeong_ji', 'bak_wi'],
    effectText: '전군 행군 속도 +8% · 공격력 +4%',
    bonuses: { marchSpeedPct: 8, atkPct: 4 },
  },
];

export function getHeroBondBonuses(state: GameState): {
  atkPct: number;
  defPct: number;
  lethalityPct: number;
  hpPct: number;
  marchSpeedPct: number;
  unlockedBondIds: string[];
  totalUnlockedHeroes: number;
  totalHeroes: number;
  collectionPct: number;
} {
  const totalHeroes = HERO_LIST.length;
  const totalUnlockedHeroes = HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked).length;
  // Passive collection bonus: +0.5% atk & def per owned hero
  const collectionPct = Number((totalUnlockedHeroes * 0.5).toFixed(1));

  let atkPct = collectionPct;
  let defPct = collectionPct;
  let lethalityPct = 0;
  let hpPct = 0;
  let marchSpeedPct = 0;
  const unlockedBondIds: string[] = [];

  for (const bond of HERO_BONDS) {
    const allOwned = bond.heroIds.every((id) => Boolean(state.heroes[id]?.unlocked));
    if (allOwned) {
      unlockedBondIds.push(bond.id);
      atkPct += bond.bonuses.atkPct || 0;
      defPct += bond.bonuses.defPct || 0;
      lethalityPct += bond.bonuses.lethalityPct || 0;
      hpPct += bond.bonuses.hpPct || 0;
      marchSpeedPct += bond.bonuses.marchSpeedPct || 0;
    }
  }

  return {
    atkPct: Number(atkPct.toFixed(1)),
    defPct: Number(defPct.toFixed(1)),
    lethalityPct: Number(lethalityPct.toFixed(1)),
    hpPct: Number(hpPct.toFixed(1)),
    marchSpeedPct: Number(marchSpeedPct.toFixed(1)),
    unlockedBondIds,
    totalUnlockedHeroes,
    totalHeroes,
    collectionPct,
  };
}
