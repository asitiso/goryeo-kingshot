import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark, CheckCircle2, ChevronDown, CloudFog, RotateCcw, Trash2, Compass, Crown, Eye, Flag, Flame, Navigation, Shield, Home, Lock, MapPin, Minus, Plus, ScrollText, Search, ShieldAlert, Sparkles, Swords, Trophy, Users, X, Zap,
} from 'lucide-react';
import { HEROES, WORLD_TILES, WORLD_ZONES, formatNum, formatSec, getActivePetSkill } from '../data/gameData';
import type { GameState, MarchReport, WorldTile } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';
import { playWoodClick } from '../utils/sound';
import { IntelModal } from './IntelModal';
import { WorldMarchModal } from './WorldMarchModal';
import { createInitialIntelMissions } from '../data/gameData';

interface WorldMapViewProps {
  state: GameState;
  onDispatchMarch: (
    tile: WorldTile,
    config?: {
      heroes?: string[];
      troopMix?: { infantry: number; cavalry: number; archer: number };
      ratioLabel?: string;
      isRally?: boolean;
    }
  ) => void;
  onSpeedupMarch: (marchId: string) => void;
  onHalveMarch?: (marchId: string) => void;
  onRecallMarch?: (marchId: string) => void;
  onMarkReportsRead: () => void;
  onOpenCastleBattle: () => void;
  onOpenSwordland?: () => void;
  onSaveMarchPreset?: (slot: 1 | 2 | 3 | 4 | 5 | 6, payload: { name?: string; heroes: string[]; infPct: number; cavPct: number; arcPct: number }) => void;
  onOpenPets?: () => void;
  onExpandZone: () => void;
  onRefillStamina: (mode: 'item' | 'eunbyeong') => void;
  onRunIntelMission: (missionId: string) => void;
  onClaimAllIntel: () => void;
  onDeliverScoutReport?: (tile: WorldTile) => void;
  onTogglePeaceShield?: () => void;
  onOpenMail?: () => void;
}

const MAP_SIZE = 2000;

type BookmarkTag = 'important' | 'ally' | 'enemy';
interface WorldBookmark {
  id: string;
  name: string;
  tag: BookmarkTag;
  x: number;
  y: number;
  coordX: number;
  coordY: number;
  fixed?: boolean;
}

const BOOKMARK_STORAGE_KEY = 'goryeo_kingshot_world_bookmarks_v28';
const DEFAULT_BOOKMARKS: WorldBookmark[] = [
  { id: 'bm_own_castle', name: '내 개경 성채', tag: 'ally', x: 1000, y: 1000, coordX: 420, coordY: 618, fixed: true },
  { id: 'bm_manwoldae', name: '만월대 왕성', tag: 'important', x: 320, y: 320, coordX: 168, coordY: 224, fixed: true },
];

const BOOKMARK_TAG_META: Record<BookmarkTag, { label: string; badge: string }> = {
  important: { label: '중요', badge: 'bg-[#ffe478] text-[#4a2604] border-[#c98b18]' },
  ally: { label: '아군', badge: 'bg-[#c8f7dc] text-[#115e2a] border-[#2da14f]' },
  enemy: { label: '적군', badge: 'bg-[#ffd3ce] text-[#8f1d14] border-[#d64538]' },
};

// Stylized cartoon cloud positions placed around rings 2..5
const CLOUD_CLUSTERS = [
  { x: 24, y: 24, r: 170, zone: 3 }, { x: 76, y: 22, r: 180, zone: 3 },
  { x: 18, y: 52, r: 165, zone: 3 }, { x: 83, y: 52, r: 175, zone: 3 },
  { x: 22, y: 78, r: 170, zone: 3 }, { x: 78, y: 78, r: 180, zone: 3 },
  { x: 50, y: 15, r: 190, zone: 4 }, { x: 50, y: 86, r: 190, zone: 4 },
  { x: 12, y: 14, r: 200, zone: 5 }, { x: 88, y: 14, r: 200, zone: 5 },
  { x: 12, y: 86, r: 200, zone: 5 }, { x: 88, y: 86, r: 200, zone: 5 },
  { x: 32, y: 34, r: 135, zone: 2 }, { x: 68, y: 34, r: 135, zone: 2 },
  { x: 32, y: 66, r: 135, zone: 2 }, { x: 68, y: 66, r: 135, zone: 2 },
];

type SearchTargetId = 'khitan' | 'bandit' | 'mongol' | 'boss' | 'wood' | 'iron' | 'rice' | 'stone';

const ENEMY_SEARCH_CARDS: { id: SearchTargetId; label: string; sub: string; assetKey: string; tileTypes: WorldTile['type'][] }[] = [
  { id: 'khitan', label: '거란 순찰대', sub: '기병 · 보병 토벌', assetKey: 'enemy_khitan_infantry', tileTypes: ['khitan'] },
  { id: 'bandit', label: '왜구 약탈단', sub: '해적 · 도적 소굴', assetKey: 'enemy_wokou_raider', tileTypes: ['bandit'] },
  { id: 'mongol', label: '홍건 · 몽골 척후', sub: '정예 기마대', assetKey: 'enemy_red_turban', tileTypes: ['mongol'] },
  { id: 'boss', label: '거란 대군 보스', sub: '연맹 집결 목표', assetKey: 'enemy_khitan_boss', tileTypes: ['boss'] },
];

const RESOURCE_SEARCH_CARDS: { id: SearchTargetId; label: string; sub: string; assetKey: string; tileTypes: WorldTile['type'][] }[] = [
  { id: 'wood', label: '벌목지', sub: '송악산 적송림', assetKey: 'icon_wood', tileTypes: ['wood'] },
  { id: 'iron', label: '철광맥', sub: '황해도 · 태백 철산', assetKey: 'icon_iron', tileTypes: ['iron'] },
  { id: 'rice', label: '미곡 평야', sub: '예성강 비옥 농토', assetKey: 'icon_rice', tileTypes: ['rice'] },
  { id: 'stone', label: '화강암 채석지', sub: '석재 채굴지', assetKey: 'icon_stone', tileTypes: ['stone'] },
];

function getRegionName(cx: number, cy: number): string {
  const dist = Math.hypot(cx - 1000, cy - 1000);
  if (dist < 260) return '개경 외곽';
  if (cx < 600 && cy < 600) return '만월대 방면';
  if (cy < 650) return '북계 국경';
  if (cy > 1350) return '남해 연안';
  if (cx < 650) return '서해도 평야';
  return '동계 산맥';
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  state, onDispatchMarch,
  onSpeedupMarch,
  onHalveMarch,
  onRecallMarch,
  onMarkReportsRead, onOpenCastleBattle, onOpenSwordland, onSaveMarchPreset, onOpenPets, onExpandZone, onRefillStamina, onRunIntelMission, onClaimAllIntel,
  onDeliverScoutReport, onTogglePeaceShield, onOpenMail,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [cam, setCam] = useState({ x: MAP_SIZE * 0.5, y: MAP_SIZE * 0.5, zoom: 0.56 });
  const [smoothPan, setSmoothPan] = useState(false);
  const [selectedTile, setSelectedTile] = useState<WorldTile | null>(null);
  const [marchModalTile, setMarchModalTile] = useState<WorldTile | null>(null);
  const [marchModalInitialRally, setMarchModalInitialRally] = useState<boolean>(false);
  const [showIntelModal, setShowIntelModal] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeReport, setActiveReport] = useState<MarchReport | null>(null);
  const [showReportsDrawer, setShowReportsDrawer] = useState(false);
  const [showSearchDrawer, setShowSearchDrawer] = useState(false);
  const [showRegionSheet, setShowRegionSheet] = useState(false);
  const [focusedMarchId, setFocusedMarchId] = useState<{ id: string; until: number } | null>(null);
  const [searchTab, setSearchTab] = useState<'enemies' | 'resources'>('enemies');
  const [searchTarget, setSearchTarget] = useState<SearchTargetId>('khitan');
  const [searchLevel, setSearchLevel] = useState<number>(3);
  const [searchPingTileId, setSearchPingTileId] = useState<string | null>(null);
  const [marchBoostIds, setMarchBoostIds] = useState<Record<string, number>>({});
  const [revealFlash, setRevealFlash] = useState(false);
  const [clashEffects, setClashEffects] = useState<{ id: string; x: number; y: number; label: string }[]>([]);
  const [floatingLoots, setFloatingLoots] = useState<{ id: string; x: number; y: number; text: string; sub?: string }[]>([]);
  const [activeScouts, setActiveScouts] = useState<
    { id: number; tile: WorldTile; startAt: number; arriveAt: number }[]
  >([]);
  const [scoutRadars, setScoutRadars] = useState<
    { id: number; x: number; y: number; tileName: string }[]
  >([]);
  const [showOwnCastleModal, setShowOwnCastleModal] = useState(false);

  const handleLaunchScout = (tile: WorldTile) => {
    sound.tap();
    const id = Date.now() + Math.random();
    const startAt = Date.now();
    const arriveAt = startAt + 1600;
    setSelectedTile(null);
    panToSmooth(tile.x * 20, tile.y * 20, Math.max(cam.zoom, 0.62));
    setActiveScouts((prev) => [...prev, { id, tile, startAt, arriveAt }]);
    window.setTimeout(() => {
      setActiveScouts((prev) => prev.filter((s) => s.id !== id));
      setScoutRadars((prev) => [...prev, { id, x: tile.x * 20, y: tile.y * 20, tileName: tile.name }]);
      onDeliverScoutReport?.(tile);
      window.setTimeout(() => {
        setScoutRadars((prev) => prev.filter((r) => r.id !== id));
      }, 2800);
    }, 1600);
  };

  const [tapRipples, setTapRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const rippleIdRef = useRef(1);
  const camRef = useRef(cam);
  camRef.current = cam;
  const lastSeenReportIdRef = useRef<string | null>(state.marchReports?.[0]?.id || null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef<{
    sx: number; sy: number; cx: number; cy: number;
    lastX: number; lastY: number; lastT: number;
    vx: number; vy: number; moved: boolean; startedOnTile: boolean;
  } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number; worldX: number; worldY: number } | null>(null);
  const inertiaRafRef = useRef<number | null>(null);
  const suppressClickUntilRef = useRef(0);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const smoothTimerRef = useRef<number | null>(null);

  // Progressive unlocked zone: advances automatically with 관아 level / wave clears OR manual scout expansion
  const unlockedZone = useMemo(() => {
    let z = state.worldUnlockedZone || 1;
    for (const def of WORLD_ZONES) {
      if (state.buildings.gwana.level >= def.reqGwanaLv || state.defenseWave >= def.reqWave) {
        z = Math.max(z, def.zone);
      }
    }
    return Math.min(5, z);
  }, [state.worldUnlockedZone, state.buildings.gwana.level, state.defenseWave]);

  const currentZoneDef = WORLD_ZONES[unlockedZone - 1] || WORLD_ZONES[0];
  const nextZoneDef = unlockedZone < 5 ? WORLD_ZONES[unlockedZone] : null;
  const unlockedRadiusPx = (currentZoneDef.radiusPct / 100) * MAP_SIZE;

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 120);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const latest = state.marchReports?.[0];
    if (latest && latest.id !== lastSeenReportIdRef.current) {
      lastSeenReportIdRef.current = latest.id;
      if (!latest.read) { sound.victory(); setActiveReport(latest); }
      const matchedTile = WORLD_TILES.find((t) => t.name === latest.tileName);
      if (matchedTile) {
        const cid = latest.id;
        setClashEffects((prev) => [...prev, { id: cid, x: matchedTile.x * 20, y: matchedTile.y * 20, label: latest.kind === 'gather' ? '채집 완료!' : '교전 승리!' }]);
        const lootParts: string[] = [];
        if (latest.rewards?.rice) lootParts.push(`+미곡 ${formatNum(latest.rewards.rice)}`);
        if (latest.rewards?.wood) lootParts.push(`+목재 ${formatNum(latest.rewards.wood)}`);
        if (latest.rewards?.stone) lootParts.push(`+석재 ${formatNum(latest.rewards.stone)}`);
        if (latest.rewards?.iron) lootParts.push(`+철광 ${formatNum(latest.rewards.iron)}`);
        if (latest.rewards?.eunbyeong) lootParts.push(`+은병 ${formatNum(latest.rewards.eunbyeong)}`);
        const lootText = lootParts.length > 0 ? lootParts.slice(0, 2).join(' · ') : (latest.kind === 'gather' ? '자원 수확 완료!' : '토벌 완료!');
        const lootSub = latest.kind === 'gather' ? '채집 수확' : '토벌 완료!';
        setFloatingLoots((prev) => [...prev, { id: cid, x: matchedTile.x * 20, y: matchedTile.y * 20, text: lootText, sub: lootSub }]);
        window.setTimeout(() => {
          setClashEffects((prev) => prev.filter((c) => c.id !== cid));
          setFloatingLoots((prev) => prev.filter((f) => f.id !== cid));
        }, 2800);
      }
    }
  }, [state.marchReports]);

  const unreadCount = (state.marchReports || []).filter((r) => !r.read).length;

  const [bookmarks, setBookmarks] = useState<WorldBookmark[]>(() => {
    try {
      const raw = window.localStorage.getItem(BOOKMARK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorldBookmark[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
    return DEFAULT_BOOKMARKS;
  });
  const [showBookmarksModal, setShowBookmarksModal] = useState(false);
  const [showCoordSheet, setShowCoordSheet] = useState(false);
  const [coordInputX, setCoordInputX] = useState('420');
  const [coordInputY, setCoordInputY] = useState('618');
  const [bookmarkFilter, setBookmarkFilter] = useState<'all' | BookmarkTag>('all');
  const [bookmarkPulse, setBookmarkPulse] = useState<{ id: number; x: number; y: number; name: string } | null>(null);
  const [bookmarkSaveTag, setBookmarkSaveTag] = useState<BookmarkTag>('important');
  const [bookmarkToast, setBookmarkToast] = useState<string | null>(null);
  const bmPulseTimerRef = useRef<number | null>(null);
  const bmToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(bookmarks));
    } catch {
      /* ignore */
    }
  }, [bookmarks]);

  useEffect(() => {
    const onJumpManwoldae = () => {
      panToSmooth(320, 320, 0.62);
      setBookmarkPulse({ id: Date.now(), x: 320, y: 320, name: '만월대 왕성' });
      if (bmPulseTimerRef.current) window.clearTimeout(bmPulseTimerRef.current);
      bmPulseTimerRef.current = window.setTimeout(() => setBookmarkPulse(null), 2400);
    };
    window.addEventListener('goryeo:world-jump-manwoldae', onJumpManwoldae);
    return () => window.removeEventListener('goryeo:world-jump-manwoldae', onJumpManwoldae);
  }, []);

  const jumpToBookmark = (bm: WorldBookmark) => {
    sound.tap();
    setShowBookmarksModal(false);
    panToSmooth(bm.x, bm.y, 0.65);
    setBookmarkPulse({ id: Date.now(), x: bm.x, y: bm.y, name: bm.name });
    if (bmPulseTimerRef.current) window.clearTimeout(bmPulseTimerRef.current);
    bmPulseTimerRef.current = window.setTimeout(() => setBookmarkPulse(null), 3200);
  };

  const handleSaveTileBookmark = (tile: WorldTile, tag: BookmarkTag) => {
    sound.victory();
    const wx = tile.x * 20;
    const wy = tile.y * 20;
    const cx = Math.round(wx * 0.42);
    const cy = Math.round(wy * 0.618);
    setBookmarks((prev) => {
      const exists = prev.find((b) => Math.abs(b.x - wx) < 8 && Math.abs(b.y - wy) < 8);
      if (exists) {
        return prev.map((b) => (b.id === exists.id ? { ...b, tag, name: tile.name } : b));
      }
      return [
        {
          id: 'bm_' + Date.now(),
          name: tile.name,
          tag,
          x: wx,
          y: wy,
          coordX: cx,
          coordY: cy,
        },
        ...prev,
      ];
    });
    setBookmarkToast('책갈피 저장 완료: ' + tile.name + ' (' + BOOKMARK_TAG_META[tag].label + ')');
    if (bmToastTimerRef.current) window.clearTimeout(bmToastTimerRef.current);
    bmToastTimerRef.current = window.setTimeout(() => setBookmarkToast(null), 2200);
  };

  const handleDeleteBookmark = (id: string) => {
    sound.tap();
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const stopInertia = () => {
    if (inertiaRafRef.current !== null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  };

  useEffect(() => () => stopInertia(), []);

  const clampCam = (x: number, y: number, zoom: number) => {
    const vw = viewportRef.current?.clientWidth || 390;
    const vh = viewportRef.current?.clientHeight || 620;
    const z = Math.max(0.38, Math.min(1.45, zoom));
    const halfW = vw / (2 * z);
    const halfH = vh / (2 * z);
    return {
      x: Math.max(Math.min(MAP_SIZE / 2, halfW), Math.min(Math.max(MAP_SIZE / 2, MAP_SIZE - halfW), x)),
      y: Math.max(Math.min(MAP_SIZE / 2, halfH), Math.min(Math.max(MAP_SIZE / 2, MAP_SIZE - halfH), y)),
      zoom: z,
    };
  };

  const panToSmooth = (x: number, y: number, zoom?: number) => {
    stopInertia();
    setSmoothPan(true);
    setCam((p) => clampCam(x, y, zoom ?? p.zoom));
    if (smoothTimerRef.current) window.clearTimeout(smoothTimerRef.current);
    smoothTimerRef.current = window.setTimeout(() => setSmoothPan(false), 520);
  };

  const spawnTapRipple = (clientX: number, clientY: number) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const id = rippleIdRef.current++;
    setTapRipples((prev) => [...prev.slice(-5), { id, x: clientX - rect.left, y: clientY - rect.top }]);
    window.setTimeout(() => {
      setTapRipples((prev) => prev.filter((r) => r.id !== id));
    }, 400);
  };

  const startInertia = (vxWorldPerFrame: number, vyWorldPerFrame: number) => {
    stopInertia();
    let vx = vxWorldPerFrame;
    let vy = vyWorldPerFrame;
    let lastT = performance.now();
    const step = (now: number) => {
      const dtFrames = Math.min(2.5, Math.max(0.25, (now - lastT) / 16.67));
      lastT = now;
      const decay = Math.pow(0.92, dtFrames);
      vx *= decay;
      vy *= decay;
      if (Math.hypot(vx, vy) < 0.2) {
        inertiaRafRef.current = null;
        return;
      }
      setCam((prev) => clampCam(prev.x + vx * dtFrames, prev.y + vy * dtFrames, prev.zoom));
      inertiaRafRef.current = requestAnimationFrame(step);
    };
    inertiaRafRef.current = requestAnimationFrame(step);
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const targetEl = e.target as HTMLElement;
    const nonTileBtn = targetEl.closest('button:not([data-map-tile])');
    if (nonTileBtn) return;
    const startedOnTile = Boolean(targetEl.closest('button[data-map-tile]'));
    stopInertia();
    setSmoothPan(false);
    if (!startedOnTile) {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c = camRef.current;
    if (pointersRef.current.size === 1) {
      dragRef.current = {
        sx: e.clientX, sy: e.clientY, cx: c.x, cy: c.y,
        lastX: e.clientX, lastY: e.clientY, lastT: performance.now(),
        vx: 0, vy: 0, moved: false, startedOnTile,
      };
      pinchRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const rect = viewportRef.current?.getBoundingClientRect();
      const vwCur = rect?.width || 390;
      const vhCur = rect?.height || 620;
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left || 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top || 0);
      pinchRef.current = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        zoom: c.zoom,
        worldX: c.x + (midX - vwCur / 2) / c.zoom,
        worldY: c.y + (midY - vhCur / 2) / c.zoom,
      };
      dragRef.current = null;
    }
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const rect = viewportRef.current?.getBoundingClientRect();
      const vwCur = rect?.width || 390;
      const vhCur = rect?.height || 620;
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left || 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top || 0);
      const nextZ = Math.max(0.38, Math.min(1.45, pinchRef.current.zoom * (dist / Math.max(10, pinchRef.current.dist))));
      const nextX = pinchRef.current.worldX - (midX - vwCur / 2) / nextZ;
      const nextY = pinchRef.current.worldY - (midY - vhCur / 2) / nextZ;
      setCam(clampCam(nextX, nextY, nextZ));
    } else if (dragRef.current) {
      const d = dragRef.current;
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      if (!d.moved && Math.hypot(dx, dy) > 8) {
        d.moved = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      if (!d.moved) return;
      const nowT = performance.now();
      const dtMs = Math.max(4, nowT - d.lastT);
      const c = camRef.current;
      const instVx = (-(e.clientX - d.lastX) / c.zoom) * (16.67 / dtMs);
      const instVy = (-(e.clientY - d.lastY) / c.zoom) * (16.67 / dtMs);
      d.vx = d.vx * 0.45 + instVx * 0.55;
      d.vy = d.vy * 0.45 + instVy * 0.55;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.lastT = nowT;
      setCam((p) => clampCam(d.cx - dx / p.zoom, d.cy - dy / p.zoom, p.zoom));
    }
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) {
      if (d) {
        if (d.moved) {
          suppressClickUntilRef.current = performance.now() + 260;
          if (Math.hypot(d.vx, d.vy) > 1.2) {
            startInertia(d.vx, d.vy);
          }
        } else if (!d.startedOnTile) {
          // Clean ground tap: golden ripple + double-tap zoom
          spawnTapRipple(e.clientX, e.clientY);
          const nowT = performance.now();
          const prev = lastTapRef.current;
          if (prev && nowT - prev.time < 300 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 28) {
            lastTapRef.current = null;
            const rect = viewportRef.current?.getBoundingClientRect();
            const c = camRef.current;
            const vwCur = rect?.width || 390;
            const vhCur = rect?.height || 620;
            const tapWorldX = c.x + (e.clientX - (rect?.left || 0) - vwCur / 2) / c.zoom;
            const tapWorldY = c.y + (e.clientY - (rect?.top || 0) - vhCur / 2) / c.zoom;
            const targetZ = c.zoom < 0.78 ? 0.96 : 0.54;
            sound.tap();
            panToSmooth(tapWorldX, tapWorldY, targetZ);
          } else {
            lastTapRef.current = { time: nowT, x: e.clientX, y: e.clientY };
          }
        }
      }
      dragRef.current = null;
    }
  };

  const handleExpandClick = () => {
    onExpandZone();
    setRevealFlash(true);
    window.setTimeout(() => setRevealFlash(false), 750);
  };

  const handleExecuteSearch = () => {
    const cards = searchTab === 'enemies' ? ENEMY_SEARCH_CARDS : RESOURCE_SEARCH_CARDS;
    const card = cards.find((c) => c.id === searchTarget) || cards[0];
    const candidates = WORLD_TILES.filter((t) => card.tileTypes.includes(t.type));
    const pool = candidates.length > 0 ? candidates : WORLD_TILES;
    // Prefer unlocked tiles first, then closest to chosen searchLevel, then closest to home (50,50)
    const sorted = [...pool].sort((a, b) => {
      const aUnl = (a.zone || 1) <= unlockedZone ? 0 : 1;
      const bUnl = (b.zone || 1) <= unlockedZone ? 0 : 1;
      if (aUnl !== bUnl) return aUnl - bUnl;
      const aLvDiff = Math.abs(a.level - searchLevel);
      const bLvDiff = Math.abs(b.level - searchLevel);
      if (aLvDiff !== bLvDiff) return aLvDiff - bLvDiff;
      const aDist = Math.hypot(a.x - 50, a.y - 50);
      const bDist = Math.hypot(b.x - 50, b.y - 50);
      return aDist - bDist;
    });
    const best = sorted[0];
    if (!best) return;
    sound.tap();
    setShowSearchDrawer(false);
    setSearchPingTileId(best.id);
    panToSmooth(best.x * 20, best.y * 20, 0.74);
    window.setTimeout(() => {
      setSelectedTile(best);
    }, 320);
    window.setTimeout(() => setSearchPingTileId(null), 2400);
  };

  const getTileAsset = (t: WorldTile): string => {
    if (t.type === 'capital') return 'building_royal_palace';
    if (t.type === 'fortress') return 'building_watchtower';
    if (t.type === 'rice') return 'icon_rice';
    if (t.type === 'wood') return 'icon_wood';
    if (t.type === 'stone') return 'icon_stone';
    if (t.type === 'iron') return 'icon_iron';
    if (t.type === 'boss') return 'enemy_khitan_boss';
    if (t.type === 'mongol') return 'enemy_red_turban';
    if (t.type === 'bandit') return 'enemy_wokou_raider';
    return 'enemy_khitan_infantry';
  };

  const vw = viewportRef.current?.clientWidth || 390;
  const vh = viewportRef.current?.clientHeight || 620;
  const tx = vw / 2 - cam.x * cam.zoom;
  const ty = vh / 2 - cam.y * cam.zoom;

  // Kingshot-style live coordinates centered at X:420 Y:618 when cam is at (1000, 1000)
  const coordX = Math.max(1, Math.min(999, Math.round(420 + (cam.x - 1000) * 0.25)));
  const coordY = Math.max(1, Math.min(999, Math.round(618 - (cam.y - 1000) * 0.25)));
  const regionName = getRegionName(cam.x, cam.y);
  const leadHero = HEROES[state.squad[0]] || HEROES.gang_gamchan;

  // v36 Off-screen Home Citadel (1000, 1000) directional indicator
  const homeDx = 1000 - cam.x;
  const homeDy = 1000 - cam.y;
  const homeDistPx = Math.hypot(homeDx, homeDy);
  const homeDistUnits = Math.max(1, Math.round(homeDistPx * 0.25));
  const homeAngleDeg = (Math.atan2(homeDy, homeDx) * 180) / Math.PI + 90;
  const showHomeDirectionPill = homeDistPx > 260;

  return (
    <div
      ref={viewportRef}
      className="relative w-full h-full overflow-hidden bg-[#3c6e32] touch-none cursor-grab active:cursor-grabbing"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {/* ============================================================
          2000 x 2000 4-DIRECTIONAL PANNABLE & ZOOMABLE 4X WORLD MAP
         ============================================================ */}
      <div
        className={'absolute top-0 left-0 origin-top-left will-change-transform ' + (smoothPan ? 'transition-transform duration-500 ease-out' : '')}
        style={{ width: MAP_SIZE, height: MAP_SIZE, transform: 'translate3d(' + tx + 'px, ' + ty + 'px, 0) scale(' + cam.zoom + ')' }}
      >
        <AssetImg assetKey="bg_world_map" alt="고려 5도 양계 월드맵" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />

        {/* Expansion Territory Ring Guides + Animated Dotted March Lines SVG */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10" viewBox="0 0 2000 2000">
          {/* Golden Dashed Current Unlocked Frontier */}
          <circle
            cx="1000" cy="1000" r={unlockedRadiusPx}
            fill="none" stroke="#ffd95e" strokeWidth="6" strokeDasharray="18 12" opacity="0.92"
          />
          {/* Next Zone Preview Ring */}
          {nextZoneDef && (
            <circle
              cx="1000" cy="1000" r={(nextZoneDef.radiusPct / 100) * MAP_SIZE}
              fill="none" stroke="rgba(255,244,212,0.45)" strokeWidth="4" strokeDasharray="12 14"
            />
          )}
          {/* Animated Dotted March Lines from Center 개경 성채 (1000,1000) */}
          {state.marches.map((m) => {
            const tile = WORLD_TILES.find((t) => t.id === m.tileId);
            if (!tile) return null;
            const x1 = m.status === 'marching' ? 1000 : tile.x * 20;
            const y1 = m.status === 'marching' ? 1000 : tile.y * 20;
            const x2 = m.status === 'marching' ? tile.x * 20 : 1000;
            const y2 = m.status === 'marching' ? tile.y * 20 : 1000;
            const strokeColor = m.status === 'marching' ? '#ffd95e' : '#54e0c8';
            return (
              <g key={m.id}>
                <line
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke={m.status === 'marching' ? 'rgba(255, 196, 46, 0.35)' : 'rgba(84, 224, 200, 0.35)'}
                  strokeWidth="14" strokeLinecap="round"
                />
                <line
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke={strokeColor} strokeWidth="6.5" strokeDasharray="14 10" strokeLinecap="round"
                  className="animate-march-dash"
                />
                <circle cx={x2} cy={y2} r="12" fill={strokeColor} opacity="0.85" />
              </g>
            );
          })}
          {/* v29 Active Rally Converging Allied Joiner Arcs (맹약 합류 부대) */}
          {state.marches
            .filter((m) => m.isRally || (m.rallyJoiners && m.rallyJoiners.length > 0))
            .map((m) => {
              const tile = WORLD_TILES.find((t) => t.id === m.tileId);
              if (!tile) return null;
              const total = Math.max(
                1,
                m.status === 'marching' ? m.arriveAt - m.startAt : m.returnAt - m.arriveAt
              );
              const elapsed = m.status === 'marching' ? nowMs - m.startAt : nowMs - m.arriveAt;
              const frac = Math.max(0, Math.min(1, elapsed / total));
              const sx = m.status === 'marching' ? 1000 : tile.x * 20;
              const sy = m.status === 'marching' ? 1000 : tile.y * 20;
              const ex = m.status === 'marching' ? tile.x * 20 : 1000;
              const ey = m.status === 'marching' ? tile.y * 20 : 1000;
              const mx = sx + (ex - sx) * frac;
              const my = sy + (ey - sy) * frac;
              const alliedOrigins = [
                { id: 'ally-1', x: 790, y: 865, name: '서경 맹약군' },
                { id: 'ally-2', x: 1215, y: 880, name: '동경 맹약군' },
                { id: 'ally-3', x: 845, y: 1175, name: '남경 맹약군' },
              ];
              const pulseT = ((nowMs % 2400) / 2400);
              return (
                <g key={'rally-arcs-' + m.id} data-testid="world-rally-joiner-arcs">
                  {alliedOrigins.map((orig, idx) => {
                    const cpx = (orig.x + mx) / 2 + (idx === 1 ? 55 : -55);
                    const cpy = (orig.y + my) / 2 - 48;
                    const t = (pulseT + idx * 0.33) % 1;
                    const inv = 1 - t;
                    const px = inv * inv * orig.x + 2 * inv * t * cpx + t * t * mx;
                    const py = inv * inv * orig.y + 2 * inv * t * cpy + t * t * my;
                    return (
                      <g key={orig.id}>
                        <path
                          d={`M ${orig.x} ${orig.y} Q ${cpx} ${cpy} ${mx} ${my}`}
                          fill="none"
                          stroke="rgba(52, 232, 158, 0.32)"
                          strokeWidth="12"
                          strokeLinecap="round"
                        />
                        <path
                          d={`M ${orig.x} ${orig.y} Q ${cpx} ${cpy} ${mx} ${my}`}
                          fill="none"
                          stroke="#4ef2ad"
                          strokeWidth="5"
                          strokeDasharray="12 10"
                          strokeLinecap="round"
                          className="animate-march-dash"
                        />
                        {/* Allied Keep Crest */}
                        <circle cx={orig.x} cy={orig.y} r="14" fill="#175c42" stroke="#9effd2" strokeWidth="3.5" />
                        <circle cx={orig.x} cy={orig.y} r="5" fill="#ffe478" />
                        {/* Converging Allied Joiner Column Dot */}
                        <circle cx={px} cy={py} r="10" fill="#2bd989" stroke="#ffffff" strokeWidth="3" />
                      </g>
                    );
                  })}
                </g>
              );
            })}
          {/* v27 Cyan Dashed Scouting Lines */}
          {activeScouts.map((sc) => (
            <g key={'scout-line-' + sc.id}>
              <line
                x1={1000}
                y1={1000}
                x2={sc.tile.x * 20}
                y2={sc.tile.y * 20}
                stroke="rgba(56, 232, 255, 0.35)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <line
                x1={1000}
                y1={1000}
                x2={sc.tile.x * 20}
                y2={sc.tile.y * 20}
                stroke="#4ff2ff"
                strokeWidth="5.5"
                strokeDasharray="12 10"
                strokeLinecap="round"
                className="animate-march-dash"
              />
            </g>
          ))}
        </svg>

        {/* Center Player Home Citadel (개경 성채) + v27 Translucent Celadon Peace Shield Dome */}
        {(() => {
          const shieldActive = (state.peaceShieldUntil || 0) > nowMs;
          return (
            <button
              type="button"
              data-testid="world-own-castle"
              data-map-tile="true"
              onClick={(e) => {
                e.stopPropagation();
                if (performance.now() < suppressClickUntilRef.current) return;
                sound.tap();
                setShowOwnCastleModal(true);
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center cursor-pointer active:scale-95 transition-transform bg-transparent border-0 p-0"
              style={{ left: 1000, top: 1000 }}
            >
              <div className="relative w-28 h-28 flex items-center justify-center">
                {/* v32 Warm-Gold & Celadon Pulsing Home Territory Aura */}
                <div
                  data-testid="world-home-aura"
                  className="pointer-events-none absolute -inset-5 rounded-full border-2 border-[#ffe27a]/80 animate-ks-home-aura"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,226,122,0.22) 0%, rgba(76,212,194,0.16) 58%, rgba(76,212,194,0) 76%)',
                    boxShadow: '0 0 24px rgba(255,214,94,0.45), inset 0 0 14px rgba(108,235,218,0.35)',
                  }}
                />
                {shieldActive && (
                  <div
                    data-testid="world-peace-shield-dome"
                    className="pointer-events-none absolute -inset-3 rounded-full border-[4px] border-[#7af7e6] animate-ks-shield-shimmer"
                    style={{
                      background:
                        'radial-gradient(circle at 35% 30%, rgba(190,255,248,0.48) 0%, rgba(62,216,198,0.28) 55%, rgba(25,138,128,0.42) 100%)',
                      boxShadow: '0 0 28px rgba(84,235,216,0.75), inset 0 0 22px rgba(210,255,249,0.65)',
                    }}
                  />
                )}
                <div className="w-24 h-24 rounded-full bg-[#38b849]/25 border-4 border-[#ffd95e] flex items-center justify-center shadow-xl">
                  <AssetImg assetKey="building_town_center" alt="내 영지" className="w-20 h-20 object-contain drop-shadow-lg" />
                </div>
                {shieldActive && (
                  <span className="absolute -top-2 -right-1 px-2 py-0.5 rounded-full bg-[#157a6e] border-2 border-[#a8fff2] text-[9.5px] font-black text-[#e6fffb] shadow flex items-center gap-0.5">
                    <Shield className="w-3 h-3 text-[#7af7e6]" />
                    <span>보호막</span>
                  </span>
                )}
              </div>
              <div className="-mt-1 px-3 py-0.5 rounded-full ks-btn-green text-xs font-black whitespace-nowrap">
                내 개경 성채 Lv.{state.buildings.gwana.level}
              </div>
            </button>
          );
        })()}

        {/* 20 World Map Tiles across 5 Progressive Rings */}
        {WORLD_TILES.map((tile) => {
          const tileZone = tile.zone || 1;
          const isUnlocked = tileZone <= unlockedZone;
          const isCapital = tile.type === 'capital';
          const isEnemy = tile.type === 'bandit' || tile.type === 'khitan' || tile.type === 'mongol' || tile.type === 'boss';
          const isPinged = searchPingTileId === tile.id;
          const isResourceNode = tile.type === 'rice' || tile.type === 'wood' || tile.type === 'stone' || tile.type === 'iron';
          const activeGatherMarch = isResourceNode ? state.marches.find((m) => m.tileId === tile.id) : undefined;
          const gatherProgress = activeGatherMarch
            ? (() => {
                const totalSpan = Math.max(1, activeGatherMarch.returnAt - activeGatherMarch.startAt);
                const elapsed = Math.max(0, Math.min(totalSpan, nowMs - activeGatherMarch.startAt));
                const pct = Math.min(100, Math.max(4, Math.round((elapsed / totalSpan) * 100)));
                const remSec = Math.max(0, Math.ceil((activeGatherMarch.returnAt - nowMs) / 1000));
                return { pct, remSec, status: activeGatherMarch.status };
              })()
            : null;
          return (
            <button
              key={tile.id}
              data-map-tile="true"
              onClick={(e) => {
                e.stopPropagation();
                if (performance.now() < suppressClickUntilRef.current) return;
                if (!isUnlocked) { sound.tap(); handleExpandClick(); return; }
                sound.tap();
                panToSmooth(tile.x * 20, tile.y * 20, Math.max(camRef.current.zoom, 0.72));
                setSelectedTile(tile);
              }}
              className={'absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-20 transition-transform active:scale-95 cursor-pointer ' + (isUnlocked ? '' : 'opacity-55')}
              style={{ left: tile.x * 20, top: tile.y * 20 }}
            >
              <div
                className={'relative flex items-center justify-center rounded-full shadow-lg ' + (
                  isCapital ? 'w-28 h-28 bg-[#ffd95e]/30 border-4 border-[#ffd95e]'
                    : isEnemy ? 'w-20 h-20 bg-[#3e2412]/88 border-4 border-[#e04338]'
                    : tile.type === 'fortress' ? 'w-22 h-22 bg-[#3e2412]/88 border-4 border-[#54c4b4]'
                    : 'w-16 h-16 bg-[#3e2412]/88 border-3 border-[#ffd95e]'
                ) + (isPinged ? ' ring-4 ring-[#ffd95e] shadow-[0_0_28px_rgba(255,217,94,0.95)]' : '')}
              >
                {isPinged && (
                  <div
                    data-testid="world-search-reticle"
                    className="pointer-events-none absolute -inset-6 z-40 flex items-center justify-center"
                  >
                    <svg viewBox="0 0 120 120" className="w-full h-full animate-spin" style={{ animationDuration: '5s' }}>
                      <circle cx="60" cy="60" r="46" fill="none" stroke="#ffd95e" strokeWidth="3.5" strokeDasharray="16 10" />
                      <path d="M16 36 V16 H36 M84 16 H104 V36 M104 84 V104 H84 M36 104 H16 V84" fill="none" stroke="#fff2a6" strokeWidth="5" strokeLinecap="round" />
                    </svg>
                    <span className="absolute inset-2 rounded-full border-2 border-[#56e86b]/85 animate-ping" />
                  </div>
                )}
                {/* v33 Celadon Circular Gathering Progress Ring on Active Resource Node */}
                {gatherProgress && (
                  <div
                    data-testid="world-gather-ring"
                    className="pointer-events-none absolute -inset-3.5 z-30 flex items-center justify-center"
                  >
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 drop-shadow-[0_0_8px_rgba(84,224,200,0.85)]">
                      <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(16, 48, 44, 0.78)" strokeWidth="7" />
                      <circle
                        cx="50"
                        cy="50"
                        r="44"
                        fill="none"
                        stroke="#54e0c8"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 44}
                        strokeDashoffset={2 * Math.PI * 44 * (1 - gatherProgress.pct / 100)}
                      />
                    </svg>
                    <span className="absolute -top-4 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#104740]/95 border border-[#7af7e6] text-[10px] font-black text-[#e6fffb] whitespace-nowrap shadow-md tabular-nums">
                      채집 {gatherProgress.pct}% · {formatSec(gatherProgress.remSec)}
                    </span>
                  </div>
                )}
                <AssetImg assetKey={getTileAsset(tile)} alt={tile.name} className={(isCapital ? 'w-24 h-24' : 'w-14 h-14') + ' object-contain drop-shadow-md'} />
                {!isUnlocked && (
                  <span className="absolute inset-0 rounded-full bg-[#24160b]/55 flex items-center justify-center">
                    <Lock className="w-6 h-6 text-[#ffe478]" />
                  </span>
                )}
                {/* v27 Burning Embers & Rising Smoke on Recently Raided Enemy Camps */}
                {isEnemy && state.raidedTiles?.[tile.id] && nowMs - state.raidedTiles[tile.id] < 600_000 && (
                  <div
                    data-testid="world-camp-smoke-vfx"
                    className="pointer-events-none absolute -inset-2 flex items-center justify-center"
                  >
                    <span className="absolute -top-3 left-3 w-5 h-5 rounded-full bg-[#3a332d]/75 blur-[1px] animate-ks-smoke-rise" />
                    <span
                      className="absolute -top-4 right-3 w-6 h-6 rounded-full bg-[#4a4038]/70 blur-[1px] animate-ks-smoke-rise"
                      style={{ animationDelay: '0.6s' }}
                    />
                    <span className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-[#ff6a1a]/90 border border-[#ffe478] flex items-center justify-center shadow-[0_0_12px_rgba(255,110,20,0.9)] animate-pulse">
                      <Flame className="w-3.5 h-3.5 text-[#fff6c2]" />
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-1 px-2.5 py-0.5 rounded-lg bg-[#3e2412]/95 border-2 border-[#c99652] text-xs font-black text-[#fff5dc] game-outline-sm whitespace-nowrap shadow-md">
                {isCapital ? '개경 만월대 왕성' : tile.type === 'boss' ? '연맹 보스 Lv.' + tile.level : tile.name.split(' ')[0] + ' Lv.' + tile.level}
              </div>
            </button>
          );
        })}

        {/* v26 Animated Real-Time Marching Column Sprites & Sword-Clash Shockwave VFX */}
        {state.marches.map((m) => {
          const tile = WORLD_TILES.find((t) => t.id === m.tileId);
          if (!tile) return null;
          const total = Math.max(1, m.status === 'marching' ? m.arriveAt - m.startAt : m.returnAt - m.arriveAt);
          const elapsed = m.status === 'marching' ? nowMs - m.startAt : nowMs - m.arriveAt;
          const frac = Math.max(0, Math.min(1, elapsed / total));
          const sx = m.status === 'marching' ? 1000 : tile.x * 20;
          const sy = m.status === 'marching' ? 1000 : tile.y * 20;
          const ex = m.status === 'marching' ? tile.x * 20 : 1000;
          const ey = m.status === 'marching' ? tile.y * 20 : 1000;
          const mx = sx + (ex - sx) * frac;
          const my = sy + (ey - sy) * frac;
          const dx = ex - sx;
          const dy = ey - sy;
          const len = Math.max(1, Math.hypot(dx, dy));
          const ux = dx / len;
          const uy = dy / len;
          const facingLeft = dx < 0;
          const marchHero = HEROES[m.heroes?.[0]] || leadHero;
          const rem = Math.max(0, Math.ceil(((m.status === 'marching' ? m.arriveAt : m.returnAt) - nowMs) / 1000));
          const isClashing = m.status === 'marching' && frac >= 0.78 && (tile.type === 'bandit' || tile.type === 'khitan' || tile.type === 'mongol' || tile.type === 'boss' || tile.type === 'fortress');
          return (
            <React.Fragment key={m.id}>
              {/* Trailing Animated Column Sprites (Cavalry + Infantry) */}
              <div
                data-testid="world-march-column"
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-[28]"
                style={{ left: mx - ux * 42, top: my - uy * 42 }}
              >
                <div className="w-11 h-11 animate-ks-march-bob" style={{ transform: facingLeft ? 'scaleX(-1)' : undefined }}>
                  <AssetImg assetKey="unit_cavalry" alt="신기군 행군" className="w-full h-full object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.65)]" />
                </div>
              </div>
              <div
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-[27]"
                style={{ left: mx - ux * 74, top: my - uy * 74 }}
              >
                <div className="w-10 h-10 animate-ks-march-bob" style={{ animationDelay: '0.18s', transform: facingLeft ? 'scaleX(-1)' : undefined }}>
                  <AssetImg assetKey="unit_infantry" alt="신보군 행군" className="w-full h-full object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.65)]" />
                </div>
              </div>

              {/* Lead Hero March Medallion */}
              <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center" style={{ left: mx, top: my }}>
                {(m.isRally || (m.rallyJoiners && m.rallyJoiners.length > 0)) && (
                  <>
                    <span
                      data-testid="world-rally-ripple"
                      className="absolute left-1/2 top-1/2 w-24 h-24 rounded-full border-4 border-[#4ef2ad] animate-ks-rally-ripple"
                    />
                    <span
                      className="absolute left-1/2 top-1/2 w-24 h-24 rounded-full border-4 border-[#ffd95e] animate-ks-rally-ripple"
                      style={{ animationDelay: '0.75s' }}
                    />
                    <div className="mb-1 px-2.5 py-0.5 rounded-full bg-[#14593f]/95 border-2 border-[#7ff5c2] text-[10px] font-black text-[#e6fff4] shadow-md whitespace-nowrap">
                      맹약 합류 {Math.max(2, (m.rallyJoiners || []).length)}부대 집결 중
                    </div>
                  </>
                )}
                {focusedMarchId && focusedMarchId.id === m.id && nowMs < focusedMarchId.until && (
                  <>
                    <span
                      data-testid="world-march-focus-ring"
                      className="pointer-events-none absolute left-1/2 top-1/2 w-24 h-24 rounded-full border-4 border-[#ffd95e] shadow-[0_0_18px_rgba(255,217,94,0.9)] animate-ks-march-focus"
                    />
                    <span
                      className="pointer-events-none absolute left-1/2 top-1/2 w-16 h-16 rounded-full border-[3px] border-[#fff5b8] animate-ks-march-focus"
                      style={{ animationDelay: '0.28s' }}
                    />
                  </>
                )}
                {marchBoostIds[m.id] && nowMs - marchBoostIds[m.id] < 1300 && (
                  <div
                    data-testid="world-march-speed-spark"
                    className="pointer-events-none absolute -inset-6 z-40 flex items-center justify-center"
                  >
                    <span className="absolute inset-0 rounded-full border-4 border-[#ffe478] shadow-[0_0_24px_rgba(255,224,92,0.95)] animate-ping" />
                    <span className="px-2 py-0.5 rounded-full bg-[#4a2806]/95 border border-[#ffe478] text-[10px] font-black text-[#ffe478] shadow-lg -mt-16 whitespace-nowrap">
                      가속 -50%!
                    </span>
                  </div>
                )}
                <div className="relative flex items-center justify-center animate-ks-march-bob">
                  <div className="w-16 h-16 rounded-full border-4 border-[#ffd95e] bg-[#3e2412] overflow-hidden shadow-[0_6px_16px_rgba(0,0,0,0.6)]">
                    <AssetImg assetKey={marchHero.assetKey} alt={marchHero.name} className="w-full h-full object-cover" />
                  </div>
                  <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#e04338] border-2 border-[#fff5dc] flex items-center justify-center shadow">
                    <Swords className="w-3.5 h-3.5 text-[#ffe478]" />
                  </span>
                </div>
                <span className={'mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-black whitespace-nowrap shadow-md ' + (m.status === 'marching' ? 'ks-btn-gold' : 'ks-btn-celadon')}>
                  {m.status === 'marching' ? '출정' : '귀환'} {formatSec(rem)}
                </span>
              </div>

              {/* Live Sword-Clash Spark Burst & Shockwave Ring on Target Impact */}
              {isClashing && (
                <div
                  data-testid="world-clash-vfx"
                  className="pointer-events-none absolute z-[34]"
                  style={{ left: tile.x * 20, top: tile.y * 20 }}
                >
                  <div className="absolute w-28 h-28 rounded-full border-4 border-[#ffd95e] animate-ks-clash-ring" />
                  <div className="absolute w-20 h-20 rounded-full border-4 border-[#ff5a36] animate-ks-clash-ring" style={{ animationDelay: '0.28s' }} />
                  <div className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-[#e04338]/90 border-2 border-[#ffe885] flex items-center justify-center shadow-[0_0_24px_rgba(255,190,60,0.95)]">
                    <Swords className="w-6 h-6 text-[#fff5c2]" />
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}

        {/* v27 Animated Scout Flyer (척후병 비행) */}
        {activeScouts.map((sc) => {
          const frac = Math.max(0, Math.min(1, (nowMs - sc.startAt) / Math.max(1, sc.arriveAt - sc.startAt)));
          const sx = 1000 + (sc.tile.x * 20 - 1000) * frac;
          const sy = 1000 + (sc.tile.y * 20 - 1000) * frac;
          return (
            <div
              key={'scout-fly-' + sc.id}
              data-testid="world-scout-flyer"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-[36] flex flex-col items-center"
              style={{ left: sx, top: sy }}
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#3ae0f5] to-[#0f748a] border-[3px] border-[#d9fcff] shadow-[0_0_20px_rgba(56,232,255,0.9)] flex items-center justify-center animate-ks-march-bob">
                <Eye className="w-6 h-6 text-[#ffffff]" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded-full bg-[#0c3f4d]/95 border border-[#72f5ff] text-[10px] font-black text-[#d9fcff] whitespace-nowrap shadow">
                척후 정찰 중
              </span>
            </div>
          );
        })}

        {/* v27 Expanding Cyan Scouting Radar Rings on Target Arrival */}
        {scoutRadars.map((r) => (
          <div
            key={'radar-' + r.id}
            data-testid="world-scout-radar-vfx"
            className="pointer-events-none absolute z-[36]"
            style={{ left: r.x, top: r.y }}
          >
            <div className="absolute w-32 h-32 rounded-full border-[4px] border-[#4ff2ff] animate-ks-scout-radar" />
            <div
              className="absolute w-24 h-24 rounded-full border-[4px] border-[#a8fcff] animate-ks-scout-radar"
              style={{ animationDelay: '0.35s' }}
            />
            <div className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
              <div className="w-11 h-11 rounded-full bg-[#0d6f85]/95 border-2 border-[#b8fcff] flex items-center justify-center shadow-[0_0_22px_rgba(79,242,255,0.95)]">
                <Eye className="w-5 h-5 text-[#e6feff]" />
              </div>
              <span className="mt-1 px-2.5 py-0.5 rounded-full bg-[#093642]/95 border border-[#6ef2ff] text-[10.5px] font-black text-[#d9fcff] whitespace-nowrap shadow-lg">
                정찰 완료 · {r.tileName}
              </span>
            </div>
          </div>
        ))}

        {/* Post-Impact Sword-Clash Shockwave Bursts */}
        {/* v28 Golden Bookmark Target Pulse Ring */}
          {bookmarkPulse && (
            <div
              key={bookmarkPulse.id}
              data-testid="world-bookmark-pulse"
              className="pointer-events-none absolute z-[34]"
              style={{ left: bookmarkPulse.x, top: bookmarkPulse.y }}
            >
              <div className="w-28 h-28 rounded-full border-[5px] border-[#ffe478] shadow-[0_0_24px_rgba(255,217,94,0.95)] animate-ks-bookmark-pulse" />
              <div
                className="w-20 h-20 rounded-full border-[4px] border-[#fff5c4] animate-ks-bookmark-pulse"
                style={{ animationDelay: '0.35s' }}
              />
              <div className="absolute -translate-x-1/2 -translate-y-[66px] px-2.5 py-1 rounded-full bg-[#3a1f0b]/95 border-2 border-[#ffd95e] text-[13px] font-black text-[#ffe478] whitespace-nowrap shadow-lg">
                {bookmarkPulse.name}
              </div>
            </div>
          )}

          {/* v33 Floating Golden Loot Popups on March Completion */}
          {floatingLoots.map((fl) => (
            <div
              key={'loot-' + fl.id}
              data-testid="world-float-loot"
              className="pointer-events-none absolute z-[38] animate-ks-float-loot flex flex-col items-center"
              style={{ left: fl.x, top: fl.y - 36 }}
            >
              {fl.sub && (
                <span className="px-2 py-0.5 rounded-full bg-[#5a3108]/95 border border-[#ffe478] text-[10px] font-black text-[#ffe999] whitespace-nowrap shadow mb-0.5">
                  {fl.sub}
                </span>
              )}
              <div className="px-3 py-1 rounded-full bg-gradient-to-b from-[#ffe26b] to-[#d9890d] border-2 border-[#fff7cf] text-[13px] font-black text-[#2e1604] whitespace-nowrap shadow-[0_6px_18px_rgba(0,0,0,0.55)]">
                {fl.text}
              </div>
            </div>
          ))}

          {clashEffects.map((c) => (
          <div
            key={c.id}
            data-testid="world-clash-vfx"
            className="pointer-events-none absolute z-[35]"
            style={{ left: c.x, top: c.y }}
          >
            <div className="absolute w-32 h-32 rounded-full border-4 border-[#ffe066] animate-ks-clash-ring" />
            <div className="absolute w-24 h-24 rounded-full border-4 border-[#ff5a36] animate-ks-clash-ring" style={{ animationDelay: '0.25s' }} />
            <div className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#ff7a33] to-[#b51f14] border-2 border-[#fff0a8] flex items-center justify-center shadow-[0_0_24px_rgba(255,180,50,0.95)]">
                <Swords className="w-6 h-6 text-[#fff9d6]" />
              </div>
              <span className="mt-1 px-2.5 py-0.5 rounded-full bg-[#3b1c08]/95 border border-[#ffd95e] text-[11px] font-black text-[#ffe478] whitespace-nowrap shadow-lg">
                {c.label}
              </span>
            </div>
          </div>
        ))}

        {/* ============================================================
            PROGRESSIVE FOG-OF-WAR & STYLIZED CARTOON CLOUDS LAYER
           ============================================================ */}
        {unlockedZone < 5 && (
          <svg className="pointer-events-none absolute inset-0 w-full h-full z-25" viewBox="0 0 2000 2000">
            <defs>
              <mask id="goryeo-fog-mask">
                <rect width="2000" height="2000" fill="white" />
                <circle cx="1000" cy="1000" r={unlockedRadiusPx} fill="black" />
              </mask>
            </defs>
            <rect width="2000" height="2000" fill="rgba(235, 226, 204, 0.72)" mask="url(#goryeo-fog-mask)" />
            {CLOUD_CLUSTERS.filter((c) => c.zone > unlockedZone).map((c, idx) => (
              <g key={idx} transform={'translate(' + (c.x * 20) + ',' + (c.y * 20) + ')'} opacity="0.92">
                <ellipse cx="0" cy="18" rx={c.r * 0.95} ry={c.r * 0.42} fill="#cbbba0" />
                <circle cx={-c.r * 0.42} cy="0" r={c.r * 0.44} fill="#fdf6e6" stroke="#c8b38c" strokeWidth="5" />
                <circle cx={c.r * 0.38} cy="4" r={c.r * 0.40} fill="#fdf6e6" stroke="#c8b38c" strokeWidth="5" />
                <circle cx="0" cy={-c.r * 0.16} r={c.r * 0.52} fill="#fffdf7" stroke="#c8b38c" strokeWidth="5" />
              </g>
            ))}
          </svg>
        )}
      </div>

      {/* Golden Reveal Flash when Fog Clears */}
      {revealFlash && <div className="pointer-events-none absolute inset-0 z-40 bg-[#ffd95e]/35 animate-pulse" />}

      {/* ============================================================
          FIXED VIEWPORT KINGSHOT 4X WORLD MAP HUD
         ============================================================ */}
      {/* Top-Left: Stamina + March Queue + Territory Expansion Progress */}
      <div className="absolute top-2 left-2 z-30 flex flex-col gap-1.5 max-w-[235px]">
        {/* Kingshot Governor Stamina & March Queue Ribbon */}
        <div className="flex items-center gap-1">
          <div className="px-2 py-1 rounded-xl ks-wood-bar flex items-center gap-1 text-[10px] font-black text-[#ffe478] tabular-nums">
            <Zap className="w-3.5 h-3.5 text-[#7bf28a]" />
            <span>{typeof state.stamina === 'number' ? state.stamina : 120}/120</span>
            <button
              onClick={() => onRefillStamina((state.bag.stamina_tonic || 0) > 0 ? 'item' : 'eunbyeong')}
              className="ml-0.5 px-1.5 py-0.5 rounded bg-[#f5b427] text-[#2e1603] text-[8.5px] font-black cursor-pointer active:scale-95"
              title="성주 체력 보충"
            >
              +보충
            </button>
          </div>
          <div className="px-2 py-1 rounded-xl ks-wood-bar text-[10px] font-black text-[#f5e2bf] tabular-nums">
            행군 {state.marches.length}/4
          </div>
        </div>
        <button
          type="button"
          data-testid="world-region-chip"
          onClick={() => {
            sound.tap();
            setShowRegionSheet(true);
          }}
          className="min-h-[44px] px-2.5 py-1.5 rounded-xl ks-wood-bar border-2 border-[#d4a353]/85 hover:border-[#ffd95e] flex items-center gap-1.5 text-left cursor-pointer active:scale-[0.98] transition-all shadow-md"
        >
          <Compass className="w-4 h-4 text-[#ffd95e] shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-[10.5px] font-black text-[#ffe478] game-outline-sm truncate flex items-center gap-1">
              <span className="truncate">{currentZoneDef.name} ({unlockedZone}/5)</span>
            </div>
            <div className="text-[9px] font-bold text-[#f5e2bf] truncate">{currentZoneDef.subtitle}</div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-[#ffe478] shrink-0" />
        </button>

        {nextZoneDef ? (
          <button
            onClick={handleExpandClick}
            className="px-2.5 py-1.5 rounded-xl ks-btn-green text-[10px] font-black flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <CloudFog className="w-3.5 h-3.5 text-[#ffe478] shrink-0" />
            <span className="truncate">척후 파견 · {nextZoneDef.zone}구역 안개 개척</span>
          </button>
        ) : (
          <button
            onClick={() => { sound.tap(); onOpenCastleBattle(); }}
            className="px-2.5 py-1.5 rounded-xl ks-btn-red text-[10px] font-black flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <Crown className="w-3.5 h-3.5 text-[#ffe478]" />
            <span>개경 황성 · 성역 쟁탈전 ({state.castleBattle.captureProgress}%)</span>
          </button>
        )}
      </div>

      {(() => {
        const ap = getActivePetSkill(state, Date.now());
        if (!ap) return null;
        return (
          <button
            type="button"
            data-testid="world-pet-buff-badge"
            onClick={() => { sound.tap(); onOpenPets?.(); }}
            className="absolute top-[98px] left-2 z-30 px-2.5 py-1 rounded-xl bg-[#492710]/95 border-2 border-[#ffd95e] text-[9.5px] font-black text-[#ffe68a] flex items-center gap-1.5 shadow-lg cursor-pointer tabular-nums"
          >
            <Sparkles className="w-3 h-3 text-[#7bf28a]" />
            <span>{ap.def.skillName}</span>
            <span className="text-[#7bf28a]">{formatSec(ap.remainingSec)}</span>
          </button>
        );
      })()}

      {/* v36 Off-Screen Home Citadel Directional Guide Pill */}
      {showHomeDirectionPill && (
        <button
          type="button"
          data-testid="world-home-direction-pill"
          onClick={() => {
            sound.tap();
            panToSmooth(1000, 1000, 0.72);
          }}
          className="absolute bottom-[132px] left-1/2 -translate-x-1/2 z-[32] min-h-[44px] px-3.5 py-2 rounded-full bg-gradient-to-b from-[#693b16]/95 to-[#3d200a]/95 border-2 border-[#ffd95e] shadow-[0_6px_18px_rgba(0,0,0,0.55),0_0_14px_rgba(255,217,94,0.35)] flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
        >
          <span className="w-6 h-6 rounded-full bg-[#ffd95e] flex items-center justify-center shrink-0 shadow-inner">
            <Navigation
              className="w-3.5 h-3.5 text-[#381904] fill-[#381904]"
              style={{ transform: `rotate(${Math.round(homeAngleDeg)}deg)` }}
            />
          </span>
          <span className="text-[11px] font-black text-[#fff3d1] whitespace-nowrap">
            개경 성채 · 거리 <span className="text-[#ffe478] tabular-nums">{homeDistUnits}</span>
          </span>
        </button>
      )}

      {/* Top-Right: Reports & Castle Battle Shortcut (uniform width lane, zero overlap) */}
      <div className="absolute top-2 right-2 z-30 flex flex-col items-end gap-1.5">
        <button
          onClick={() => { sound.tap(); setShowReportsDrawer(true); onMarkReportsRead(); }}
          className="min-w-[82px] min-h-[34px] px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer shadow-md active:scale-95 transition-transform"
        >
          <ScrollText className="w-3.5 h-3.5 shrink-0" />
          <span>보고서</span>
          {unreadCount > 0 && <span className="px-1.5 rounded-full bg-[#e04338] text-white text-[9px]">{unreadCount}</span>}
        </button>
        <button
          data-testid="world-kingcastle-btn"
          onClick={() => { sound.tap(); onOpenCastleBattle(); }}
          className="min-w-[82px] min-h-[34px] px-2.5 py-1.5 rounded-xl ks-btn-red text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer shadow-md active:scale-95 transition-transform"
        >
          <Crown className="w-3.5 h-3.5 text-[#ffe478] shrink-0" />
          <span>왕성전</span>
        </button>
        {onOpenSwordland && (
          <button
            data-testid="world-swordland-btn"
            onClick={() => { sound.tap(); onOpenSwordland(); }}
            className="min-w-[82px] min-h-[34px] px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer shadow-md active:scale-95 transition-transform"
          >
            <Swords className="w-3.5 h-3.5 text-[#5a2208] shrink-0" />
            <span>검역전</span>
          </button>
        )}
        {onOpenPets && (
          <button
            data-testid="world-pets-btn"
            onClick={() => { sound.tap(); onOpenPets(); }}
            className="min-w-[82px] min-h-[34px] px-2.5 py-1.5 rounded-xl ks-btn-green text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer shadow-md active:scale-95 transition-transform"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#ffe478] shrink-0" />
            <span>영수</span>
          </button>
        )}

        {/* Floating Kingshot Watchtower Intel Medallion (정찰탑 첩보) */}
        {(() => {
          const missions = state.intelMissions || createInitialIntelMissions();
          const pending = missions.filter((m) => m.status !== 'claimed').length;
          return (
            <button
              data-testid="world-intel-btn"
              onClick={() => {
                sound.tap();
                setShowIntelModal(true);
              }}
              className="relative px-2.5 py-1.5 rounded-xl ks-wood-bar border-2 border-[#ffd95e] text-[10px] font-black text-[#ffe478] flex items-center gap-1.5 cursor-pointer shadow-lg active:scale-95"
            >
              <Compass className="w-3.5 h-3.5 text-[#7bf28a]" />
              <span>첩보 {pending}/{missions.length}</span>
              {pending > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#e04338] border border-[#fff5dc] animate-pulse" />
              )}
            </button>
          );
        })()}
      </div>

      {/* v20 Live Alliance Rally & March Banner (Top Overlay) */}
      {state.marches.length > 0 && (() => {
        const primary = state.marches.find((m) => m.isRally) || state.marches[0];
        const targetTs = primary.status === 'marching' ? primary.arriveAt : primary.returnAt;
        const totalMs = Math.max(1000, primary.arriveAt - primary.startAt);
        const elapsedMs = Math.max(0, nowMs - primary.startAt);
        const progressPct = primary.status === 'returning'
          ? 100
          : Math.min(98, Math.max(8, Math.round((elapsedMs / totalMs) * 100)));
        const remSec = Math.max(0, Math.ceil((targetTs - nowMs) / 1000));
        const joinedAllies = (primary.rallyJoiners || []).filter((j) => j.joinedAt <= nowMs);
        const maxMembers = primary.rallyMaxMembers || 4;
        const currentMembers = 1 + joinedAllies.length;
        const joinerLine = joinedAllies.length > 0
          ? joinedAllies.map((j) => `[${j.allianceTag || '고려'}] ${j.name}`).join(' · ') + ' 합류!'
          : '연맹원 집결 합류 대기 중...';

        const focusPrimaryTarget = () => {
          const targetTile = WORLD_TILES.find((t) => t.id === primary.tileId);
          if (targetTile) {
            sound.tap();
            setCam((p) => clampCam(targetTile.x, targetTile.y, Math.max(p.zoom, 0.72)));
            setBookmarkPulse({ id: Date.now(), x: targetTile.x, y: targetTile.y, name: primary.tileName });
            window.setTimeout(() => setBookmarkPulse(null), 1650);
          }
        };

        return (
          <div
            data-testid="world-live-rally-banner"
            className="absolute top-[134px] left-2 right-[96px] z-35 ks-wood-bar rounded-2xl p-2.5 border-2 border-[#ffd95e] shadow-[0_8px_22px_rgba(0,0,0,0.6)] space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-[#b52a20] border border-[#ff9d94] text-[9px] font-black text-[#fff5dc] shrink-0">
                    {primary.isRally ? '연맹 집결' : '토벌 출정'}
                  </span>
                  <span className="text-[11px] font-black text-[#ffe478] game-outline-sm truncate">
                    {primary.tileName} {primary.isRally ? '집결' : ''}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[9.5px] font-bold text-[#fff3d6]">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#1a4d2c] border border-[#6be078]/70 text-[#88ff9c] font-black tabular-nums shrink-0">
                    <Users className="w-3 h-3" />
                    {currentMembers}/{maxMembers} 합류
                  </span>
                  <span className="truncate text-[#f5e2bf]">{joinerLine}</span>
                </div>
              </div>
              <div className="px-2 py-1 rounded-xl bg-[#261306]/90 border border-[#b98a4a] text-right shrink-0">
                <div className="text-[8px] font-bold text-[#e6c993] leading-none">
                  {primary.status === 'marching' ? '집결 도착' : '부대 귀환'}
                </div>
                <div className="text-[11px] font-black text-[#ffe478] tabular-nums leading-tight mt-0.5">
                  {formatSec(remSec)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex-1 h-2.5 rounded-full bg-[#241306] border border-[#8f6439] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#2ea84e] via-[#6be078] to-[#ffe078] transition-all duration-300"
                  style={{ width: progressPct + '%' }}
                />
              </div>
              <span className="text-[9.5px] font-black text-[#ffe478] tabular-nums shrink-0">
                {progressPct}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="world-rally-focus-btn"
                onClick={focusPrimaryTarget}
                className="min-h-[44px] px-2.5 py-1.5 rounded-xl ks-btn-celadon text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform"
              >
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>집결지 이동</span>
              </button>
              <button
                type="button"
                data-testid="world-march-speedup-btn"
                onClick={() => {
                  playWoodClick();
                  onSpeedupMarch(primary.id);
                }}
                className="min-h-[44px] px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform"
              >
                <Zap className="w-3.5 h-3.5 text-[#361c04] fill-[#361c04] shrink-0" />
                <span>즉시 도착</span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Active March Tracker (Above Bottom-Left Search Button) — v30 1-Tap 가속 (-50%) & 회군 */}
      {state.marches.length > 0 && (
        <div
          data-testid="world-march-tracker"
          className="absolute left-2 bottom-[92px] z-30 space-y-1.5 w-[216px]"
        >
          {state.marches.map((m) => {
            const targetTs = m.status === 'marching' ? m.arriveAt : m.returnAt;
            const totalMs = Math.max(1000, m.status === 'marching' ? m.arriveAt - m.startAt : m.returnAt - m.arriveAt);
            const elapsedMs = Math.max(0, Math.min(totalMs, nowMs - (m.status === 'marching' ? m.startAt : m.arriveAt)));
            const pct = Math.max(6, Math.min(100, Math.round((elapsedMs / totalMs) * 100)));
            const rem = Math.max(0, Math.ceil((targetTs - nowMs) / 1000));
            const isReturning = m.status === 'returning';
            return (
              <div
                key={m.id}
                data-testid={'world-march-pill-' + m.id}
                className={
                  'px-2.5 py-2 rounded-2xl ks-wood-bar border-2 shadow-xl text-[10px] text-[#fff5dc] ' +
                  (isReturning ? 'border-[#54e0c8]' : 'border-[#ffd95e]')
                }
              >
                <button
                  type="button"
                  data-testid={'world-march-track-btn-' + m.id}
                  onClick={() => {
                    const targetTile = WORLD_TILES.find((t) => t.id === m.tileId);
                    if (targetTile) {
                      sound.tap();
                      const nowT = Date.now();
                      const tot = Math.max(1, m.status === 'marching' ? m.arriveAt - m.startAt : m.returnAt - m.arriveAt);
                      const el = m.status === 'marching' ? nowT - m.startAt : nowT - m.arriveAt;
                      const fr = Math.max(0, Math.min(1, el / tot));
                      const sx = m.status === 'marching' ? 1000 : targetTile.x * 20;
                      const sy = m.status === 'marching' ? 1000 : targetTile.y * 20;
                      const ex = m.status === 'marching' ? targetTile.x * 20 : 1000;
                      const ey = m.status === 'marching' ? targetTile.y * 20 : 1000;
                      const curX = sx + (ex - sx) * fr;
                      const curY = sy + (ey - sy) * fr;
                      panToSmooth(curX, curY, 0.78);
                      setFocusedMarchId({ id: m.id, until: nowT + 2400 });
                    }
                  }}
                  className="w-full text-left cursor-pointer active:opacity-90"
                  title="행군 부대 위치로 카메라 이동"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-black text-[#ffe478] truncate">{m.tileName}</span>
                    <span
                      className={
                        'px-1.5 py-0.5 rounded-full text-[8.5px] font-black shrink-0 tabular-nums ' +
                        (isReturning
                          ? 'bg-[#135c50] text-[#7ff5e3] border border-[#54e0c8]'
                          : 'bg-[#7d4908] text-[#ffe478] border border-[#ffd95e]')
                      }
                    >
                      {isReturning ? '귀환 중' : '출정 중'} · {formatSec(rem)}
                    </span>
                  </div>
                  <div className="mt-1 mb-1.5 h-1.5 rounded-full bg-[#241306] overflow-hidden">
                    <div
                      className={
                        'h-full transition-all ' +
                        (isReturning
                          ? 'bg-gradient-to-r from-[#26a69a] to-[#7ff5e3]'
                          : 'bg-gradient-to-r from-[#2ea84e] to-[#ffe078]')
                      }
                      style={{ width: pct + '%' }}
                    />
                  </div>
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="march-halve-btn"
                    onClick={() => {
                      if (onHalveMarch) {
                        onHalveMarch(m.id);
                      } else {
                        onSpeedupMarch(m.id);
                      }
                      const ts = Date.now();
                      setMarchBoostIds((cur) => ({ ...cur, [m.id]: ts }));
                      window.setTimeout(() => {
                        setMarchBoostIds((cur) => {
                          if (cur[m.id] !== ts) return cur;
                          const next = { ...cur };
                          delete next[m.id];
                          return next;
                        });
                      }, 1350);
                    }}
                    className="flex-1 min-h-[44px] px-2 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>가속 -50%</span>
                  </button>
                  {!isReturning && (
                    <button
                      type="button"
                      data-testid="march-recall-btn"
                      onClick={() => {
                        onRecallMarch?.(m.id);
                      }}
                      className="min-h-[44px] px-2.5 py-1.5 rounded-xl ks-btn-green text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>회군</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom-Left: Kingshot Iconic Target Search Button (탐색) */}
      <button
        onClick={() => {
          sound.tap();
          setShowSearchDrawer(true);
        }}
        className="absolute left-2.5 bottom-3 z-30 flex flex-col items-center cursor-pointer active:scale-95 transition-transform"
      >
        <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#ffe478] via-[#e5a220] to-[#9b5b08] border-[3px] border-[#fff5d1] shadow-[0_4px_0_#4a2806,0_6px_14px_rgba(0,0,0,0.5)] flex items-center justify-center">
          <Search className="w-5 h-5 text-[#361c04] stroke-[2.8]" />
        </div>
        <span className="-mt-2 px-2.5 py-0.5 rounded-full bg-[#3e2412] border border-[#ffd95e] text-[9.5px] font-black text-[#ffe478] shadow">
          탐색
        </span>
      </button>

      {/* Bottom-Center: v35 Tappable 44px+ Coordinate Quick-Jump Pill */}
      <button
        type="button"
        data-testid="world-coord-pill"
        onClick={() => {
          sound.tap();
          setCoordInputX(String(coordX));
          setCoordInputY(String(coordY));
          setShowCoordSheet(true);
        }}
        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 min-h-[44px] max-w-[180px] px-3 py-1.5 rounded-full ks-wood-bar border-2 border-[#ffd95e] shadow-[0_4px_14px_rgba(0,0,0,0.5)] flex items-center gap-1 cursor-pointer active:scale-95 transition-transform whitespace-nowrap overflow-hidden"
        title="좌표 이동 · 주요 거점 열기"
      >
        <MapPin className="w-3.5 h-3.5 text-[#ffd95e] shrink-0" />
        <span className="text-[10.5px] font-black text-[#fff5dc] game-outline-sm tabular-nums">
          X:{coordX} Y:{coordY}
        </span>
        <span className="text-[10px] font-bold text-[#ffe478] truncate">· {regionName}</span>
      </button>

      {/* v35 Coordinate Quick-Jump & Key Landmarks Sheet */}
      {showCoordSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-2.5 animate-fade-in"
          onClick={() => setShowCoordSheet(false)}
        >
          <div
            data-testid="world-coord-sheet"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[368px] rounded-3xl overflow-hidden border-[3px] border-[#d6a34a] shadow-[0_14px_38px_rgba(0,0,0,0.7)] bg-[#fbf3df] animate-ks-modal-pop"
          >
            {/* Warm Oak Header */}
            <div className="ks-wood-bar px-3.5 py-2.5 border-b-2 border-[#c68f35] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#3c210e] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5 text-[#ffd95e]" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif-kr text-[14px] font-black text-[#ffe478] game-outline-sm truncate">
                    좌표 이동 · 주요 거점
                  </h3>
                  <p className="text-[10px] font-bold text-[#f5e2bf] truncate">
                    현재 위치 X:{coordX} Y:{coordY} ({regionName})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  setShowCoordSheet(false);
                }}
                className="w-9 h-9 rounded-full ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="닫기"
              >
                <X className="w-4 h-4 text-[#ffe8a3]" />
              </button>
            </div>

            <div className="p-3.5 space-y-3 bg-gradient-to-b from-[#fbf3df] to-[#f1dfba]">
              {/* Numeric Coordinate Jump Form */}
              <div className="ks-card rounded-2xl p-3 border-2 border-[#c59a55] space-y-2.5">
                <div className="text-[11px] font-black text-[#4d2809] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#b56608]" />
                  <span>좌표 직접 입력 (X: 170~670 · Y: 368~868)</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-1.5 rounded-xl bg-[#fffaf0] border-2 border-[#b98d4b] px-2.5 min-h-[44px]">
                    <span className="text-[11px] font-black text-[#7a4b16]">X</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      data-testid="world-coord-input-x"
                      min={1}
                      max={999}
                      value={coordInputX}
                      onChange={(e) => setCoordInputX(e.target.value)}
                      className="w-full bg-transparent text-[13px] font-black text-[#2d1b0e] tabular-nums outline-none"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 rounded-xl bg-[#fffaf0] border-2 border-[#b98d4b] px-2.5 min-h-[44px]">
                    <span className="text-[11px] font-black text-[#7a4b16]">Y</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      data-testid="world-coord-input-y"
                      min={1}
                      max={999}
                      value={coordInputY}
                      onChange={(e) => setCoordInputY(e.target.value)}
                      className="w-full bg-transparent text-[13px] font-black text-[#2d1b0e] tabular-nums outline-none"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  data-testid="world-coord-go-btn"
                  onClick={() => {
                    const nx = Math.max(1, Math.min(999, Number(coordInputX) || 420));
                    const ny = Math.max(1, Math.min(999, Number(coordInputY) || 618));
                    const targetMapX = Math.max(80, Math.min(MAP_SIZE - 80, 1000 + (nx - 420) * 4));
                    const targetMapY = Math.max(80, Math.min(MAP_SIZE - 80, 1000 - (ny - 618) * 4));
                    sound.tap();
                    setShowCoordSheet(false);
                    panToSmooth(targetMapX, targetMapY, 0.68);
                    setBookmarkPulse({ id: Date.now(), x: targetMapX, y: targetMapY, name: 'X:' + nx + ' Y:' + ny });
                    if (bmPulseTimerRef.current) window.clearTimeout(bmPulseTimerRef.current);
                    bmPulseTimerRef.current = window.setTimeout(() => setBookmarkPulse(null), 2600);
                  }}
                  className="w-full min-h-[46px] rounded-xl ks-btn-gold text-[12.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform"
                >
                  <Navigation className="w-4 h-4 text-[#361c04]" />
                  <span>좌표로 이동</span>
                </button>
              </div>

              {/* 1-Tap Quick-Jump Chips: 내 개경 성채, 만월대 왕성 & 저장된 책갈피 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[11px] font-black text-[#4d2809] flex items-center gap-1">
                    <Bookmark className="w-3.5 h-3.5 text-[#1d7366]" />
                    주요 거점 · 책갈피 바로가기
                  </span>
                  <span className="text-[10px] font-bold text-[#7c532c]">{bookmarks.length}곳 저장됨</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-[168px] overflow-y-auto no-scrollbar pr-0.5">
                  {bookmarks.map((bm) => {
                    const isHome = bm.id === 'bm_own_castle';
                    const isCapital = bm.id === 'bm_manwoldae';
                    return (
                      <button
                        key={bm.id}
                        type="button"
                        data-testid={'world-coord-jump-' + bm.id}
                        onClick={() => {
                          setShowCoordSheet(false);
                          jumpToBookmark(bm);
                        }}
                        className={
                          'min-h-[46px] px-2.5 py-2 rounded-xl border-2 text-left flex items-center gap-2 cursor-pointer active:scale-95 transition-transform ' +
                          (isHome
                            ? 'bg-gradient-to-b from-[#e1faf4] to-[#c3f0e5] border-[#2e8b7a] text-[#114a3f]'
                            : isCapital
                            ? 'bg-gradient-to-b from-[#fff5cf] to-[#f4d987] border-[#c4831b] text-[#4d2506]'
                            : 'bg-[#fff9eb] border-[#c7a163] text-[#3a200a]')
                        }
                      >
                        <div className="w-7 h-7 rounded-lg bg-[#3c210e]/10 flex items-center justify-center shrink-0">
                          {isHome ? (
                            <Home className="w-4 h-4 text-[#166b5b]" />
                          ) : isCapital ? (
                            <Crown className="w-4 h-4 text-[#b56608]" />
                          ) : (
                            <MapPin className="w-4 h-4 text-[#8f4c06]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-black truncate leading-tight">{bm.name}</div>
                          <div className="text-[9.5px] font-bold opacity-80 tabular-nums leading-tight mt-0.5">
                            X:{bm.coordX} Y:{bm.coordY}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* v28 Bookmark Saved Toast */}
      {bookmarkToast && (
        <div
          data-testid="world-bookmark-toast"
          className="absolute top-[74px] left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-[#248732] border-2 border-[#b5ffd0] text-[#fffdf5] text-[11px] font-black shadow-xl whitespace-nowrap animate-ks-modal-pop"
        >
          {bookmarkToast}
        </div>
      )}

      {/* v26/v28 Bottom-Right: 1-Tap 44px+ 책갈피 + 내 성채로 Floating Pill + 만월대 + Zoom (+/-) */}
      <div className="absolute right-2 bottom-3 z-30 flex flex-col items-end gap-1.5">
        <button
          type="button"
          data-testid="world-bookmark-btn"
          onClick={() => { sound.tap(); setShowBookmarksModal(true); }}
          className="min-h-[44px] px-3.5 py-2 rounded-full ks-btn-wood border-2 border-[#ffd95e] shadow-[0_3px_0_#2b1404,0_6px_14px_rgba(0,0,0,0.45)] text-[11px] font-black text-[#ffe478] flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
          title="월드맵 좌표 책갈피 열기"
        >
          <Bookmark className="w-4 h-4 text-[#ffd95e]" />
          <span>책갈피 ({bookmarks.length})</span>
        </button>
        <button
          type="button"
          data-testid="world-return-castle-btn"
          onClick={() => {
                  sound.tap();
                  panToSmooth(1000, 1000, 0.58);
                  setBookmarkPulse({ id: Date.now(), x: 1000, y: 1000, name: '내 개경 성채' });
                  if (bmPulseTimerRef.current) window.clearTimeout(bmPulseTimerRef.current);
                  bmPulseTimerRef.current = window.setTimeout(() => setBookmarkPulse(null), 2200);
                }}
          className="min-h-[44px] px-3.5 py-2 rounded-full ks-btn-celadon border-2 border-[#b5fff0] shadow-[0_3px_0_#134d44,0_6px_14px_rgba(0,0,0,0.45)] text-[11px] font-black flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
          title="내 성채 중심으로 즉시 이동"
        >
          <Home className="w-4 h-4" /><span>내 성채로</span>
        </button>
        <button
          type="button"
          onClick={() => { sound.tap(); panToSmooth(320, 320, 0.62); }}
          className="min-h-[38px] px-3 py-1.5 rounded-full ks-btn-gold text-[10.5px] font-black flex items-center gap-1 cursor-pointer active:scale-95 transition-transform shadow-md"
        >
          <Crown className="w-3.5 h-3.5" /><span>만월대</span>
        </button>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => { sound.tap(); setCam((p) => clampCam(p.x, p.y, p.zoom + 0.14)); }}
            className="w-10 h-10 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-md"
            title="지도 확대"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => { sound.tap(); setCam((p) => clampCam(p.x, p.y, p.zoom - 0.14)); }}
            className="w-10 h-10 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-md"
            title="지도 축소"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ============================================================
          KINGSHOT WARM PARCHMENT TARGET SEARCH DRAWER (탐색)
         ============================================================ */}
      {/* v34 고려 5구역 개척 현황 Bottom Sheet */}
      {showRegionSheet && (
        <div
          className="absolute inset-0 z-50 bg-[#261408]/65 backdrop-blur-[2px] flex items-end justify-center p-2"
          onClick={() => setShowRegionSheet(false)}
        >
          <div
            data-testid="world-region-sheet"
            className="w-full max-w-[420px] max-h-[82%] rounded-t-3xl rounded-b-2xl ks-parchment-panel border-[3px] border-[#6b411c] shadow-2xl overflow-hidden flex flex-col animate-ks-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-2.5 ks-wood-bar border-b-2 border-[#3b210d] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Compass className="w-5 h-5 text-[#ffd95e] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-black text-[#fff5dc] game-outline-sm truncate">
                    고려 5구역 개척 현황
                  </div>
                  <div className="text-[9.5px] font-bold text-[#f3dfb8] truncate">
                    현재 {unlockedZone}/5 구역 개척 완료 · 구역별 거점 이동 및 척후 파견
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="world-region-sheet-close"
                onClick={() => { sound.tap(); setShowRegionSheet(false); }}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#3d220e] border border-[#b58742] text-[#ffe478] flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-3.5 pt-2.5 pb-1.5 bg-[#f2e2be] border-b border-[#d4b681] shrink-0">
              <div className="flex items-center justify-between text-[10px] font-black text-[#4a2b13] mb-1">
                <span>고려 영토 개척 진행도</span>
                <span className="text-[#1b6e44] tabular-nums">{unlockedZone} / 5 구역 ({Math.round((unlockedZone / 5) * 100)}%)</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#d8c196] border border-[#a88248] overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#268c44] via-[#41b85c] to-[#ffd95e] transition-all duration-300"
                  style={{ width: Math.round((unlockedZone / 5) * 100) + '%' }}
                />
              </div>
            </div>

            <div className="p-3 space-y-2 overflow-y-auto">
              {WORLD_ZONES.map((z) => {
                const isUnlocked = z.zone <= unlockedZone;
                const isNextFog = z.zone === unlockedZone + 1;
                const zoneTiles = WORLD_TILES.filter((t) => (t.zone || 1) === z.zone);
                const focusTile = zoneTiles[0] || null;
                const canAffordScout =
                  state.resources.rice >= z.scoutCost.rice && state.resources.wood >= z.scoutCost.wood;
                return (
                  <div
                    key={z.zone}
                    data-testid={'world-region-row-' + z.zone}
                    className={[
                      'rounded-2xl p-2.5 border-2 transition-all',
                      isUnlocked
                        ? 'bg-[#fbf3df] border-[#cfa355] shadow-sm'
                        : isNextFog
                        ? 'bg-[#f6ead0] border-[#4ca864] shadow-sm'
                        : 'bg-[#eadbc0]/80 border-[#bfa274] opacity-85',
                    ].join(' ')}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[12px] font-black text-[#2d1b0e]">{z.name}</span>
                          {isUnlocked ? (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#1e7a48] text-[#ecfff3] text-[8.5px] font-black inline-flex items-center gap-0.5">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              개척 완료
                            </span>
                          ) : isNextFog ? (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#b8670a] text-[#fff8df] text-[8.5px] font-black inline-flex items-center gap-0.5">
                              <CloudFog className="w-2.5 h-2.5" />
                              개척 가능
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#7c5c34]/25 text-[#5c3c1e] text-[8.5px] font-black inline-flex items-center gap-0.5">
                              <Lock className="w-2.5 h-2.5" />
                              안개 봉쇄
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-bold text-[#5e3c1b] mt-0.5 leading-snug">
                          {z.subtitle}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[9px] font-black text-[#7d5529]">
                          <span>주요 거점 {zoneTiles.length}곳</span>
                          <span>·</span>
                          <span>해금 기준: 관아 Lv.{z.reqGwanaLv} 또는 제{z.reqWave}침공</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      {isUnlocked ? (
                        <button
                          type="button"
                          data-testid={'world-region-goto-' + z.zone}
                          onClick={() => {
                            sound.tap();
                            setShowRegionSheet(false);
                            if (z.zone === 1) {
                              panToSmooth(1000, 1000, 0.74);
                            } else if (focusTile) {
                              setSearchPingTileId(focusTile.id);
                              panToSmooth(focusTile.x * 20, focusTile.y * 20, 0.72);
                              window.setTimeout(() => setSearchPingTileId(null), 2200);
                            }
                          }}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl ks-btn-gold text-[11px] font-black text-[#2b1504] flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] shadow"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>구역 이동 ({z.zone === 1 ? '개경 성채' : focusTile?.name || z.name})</span>
                        </button>
                      ) : isNextFog ? (
                        <button
                          type="button"
                          data-testid={'world-region-scout-' + z.zone}
                          onClick={() => {
                            sound.tap();
                            handleExpandClick();
                            if (canAffordScout) {
                              setShowRegionSheet(false);
                            }
                          }}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl ks-btn-green text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] shadow"
                        >
                          <CloudFog className="w-4 h-4 text-[#ffe478] shrink-0" />
                          <span>
                            척후 파견 · {z.zone}구역 개척 (미곡 {formatNum(z.scoutCost.rice)} · 목재 {formatNum(z.scoutCost.wood)})
                          </span>
                        </button>
                      ) : (
                        <div className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#dfd0b3] border border-[#b89b6a] text-[10px] font-black text-[#6a4826] flex items-center justify-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>{z.zone - 1}구역 안개 개척 후 척후 파견 가능</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showSearchDrawer && (
        <div
          className="absolute inset-0 z-50 bg-[#261408]/65 flex items-end justify-center p-2.5"
          onClick={() => setShowSearchDrawer(false)}
        >
          <div
            data-testid="world-search-modal"
            className="w-full ks-panel rounded-2xl p-3 animate-ks-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <Search className="w-4 h-4 text-[#8a4706]" />
                <h3 className="font-serif-kr text-[13.5px] font-black text-[#2d1b0e]">월드맵 목표 탐색</h3>
              </div>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setShowSearchDrawer(false)}
                className="w-9 h-9 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4 text-[#ffe478]" />
              </button>
            </div>

            {/* v30 5-Category Quick Filter Strip (도적 소굴 · 미곡지 · 벌목지 · 채석장 · 철광산) */}
            <div className="grid grid-cols-5 gap-1 mb-2.5">
              {(
                [
                  { id: 'bandit' as const, tab: 'enemies' as const, label: '도적 소굴', assetKey: 'enemy_wokou_raider' },
                  { id: 'rice' as const, tab: 'resources' as const, label: '미곡지', assetKey: 'icon_rice' },
                  { id: 'wood' as const, tab: 'resources' as const, label: '벌목지', assetKey: 'icon_wood' },
                  { id: 'stone' as const, tab: 'resources' as const, label: '채석장', assetKey: 'icon_stone' },
                  { id: 'iron' as const, tab: 'resources' as const, label: '철광산', assetKey: 'icon_iron' },
                ] as const
              ).map((cat) => {
                const active = searchTarget === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`search-cat-${cat.id}`}
                    onClick={() => {
                      sound.tap();
                      setSearchTab(cat.tab);
                      setSearchTarget(cat.id);
                    }}
                    className={
                      'min-h-[44px] px-1 py-1 rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer active:scale-95 ' +
                      (active
                        ? 'bg-[#fff7e2] border-[#e59a0c] ring-2 ring-[#ffd95e] shadow-md'
                        : 'bg-[#ecdbb7] border-[#c8a873] text-[#5e4126]')
                    }
                  >
                    <AssetImg assetKey={cat.assetKey} alt={cat.label} className="w-5 h-5 object-contain" />
                    <span className="text-[9px] font-black text-[#2d1b0e] leading-none whitespace-nowrap">{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Sub-Group Tabs + Detailed Target Cards */}
            <div className="flex gap-1.5 mb-2">
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  setSearchTab('enemies');
                  setSearchTarget('khitan');
                }}
                className={'flex-1 min-h-[36px] py-1 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer ' + (searchTab === 'enemies' ? 'ks-btn-red' : 'bg-[#e7d4ad] text-[#63452a] border border-[#c8a873]')}
              >
                <Swords className="w-3.5 h-3.5" />
                야수 · 적군
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  setSearchTab('resources');
                  setSearchTarget('wood');
                }}
                className={'flex-1 min-h-[36px] py-1 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer ' + (searchTab === 'resources' ? 'ks-btn-gold' : 'bg-[#e7d4ad] text-[#63452a] border border-[#c8a873]')}
              >
                <Flag className="w-3.5 h-3.5" />
                자원지
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5 mb-2.5">
              {(searchTab === 'enemies' ? ENEMY_SEARCH_CARDS : RESOURCE_SEARCH_CARDS).map((card) => {
                const active = searchTarget === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      sound.tap();
                      setSearchTarget(card.id);
                    }}
                    className={
                      'rounded-xl p-1.5 flex flex-col items-center text-center border-2 transition-all cursor-pointer ' +
                      (active
                        ? 'bg-[#fff7e2] border-[#e59a0c] ring-2 ring-[#ffd95e] shadow-md scale-[1.02]'
                        : 'bg-[#ecdbb7] border-[#c8a873] opacity-85')
                    }
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#3e2412]/15 flex items-center justify-center p-0.5">
                      <AssetImg assetKey={card.assetKey} alt={card.label} className="w-8 h-8 object-contain drop-shadow" />
                    </div>
                    <span className="mt-1 text-[9px] font-black text-[#2d1b0e] leading-tight line-clamp-1">{card.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Level Selector (Lv.1 ~ Lv.15) with 44x44px - / + Steppers */}
            <div className="ks-card-inset rounded-xl px-2.5 py-2 mb-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10.5px] font-black text-[#4a2e16]">탐색 목표 레벨</span>
                <span
                  data-testid="search-level-value"
                  className="px-2.5 py-0.5 rounded-full bg-[#4a2b12] text-[#ffe478] text-[11px] font-black tabular-nums"
                >
                  Lv.{searchLevel}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="search-level-minus"
                  onClick={() => { sound.tap(); setSearchLevel((l) => Math.max(1, l - 1)); }}
                  className="w-11 h-11 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer shrink-0 active:scale-95"
                >
                  <Minus className="w-4 h-4 text-[#ffe478]" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={15}
                  value={searchLevel}
                  onChange={(e) => setSearchLevel(Number(e.target.value))}
                  className="flex-1 accent-[#38b849] cursor-pointer h-2"
                />
                <button
                  type="button"
                  data-testid="search-level-plus"
                  onClick={() => { sound.tap(); setSearchLevel((l) => Math.min(15, l + 1)); }}
                  className="w-11 h-11 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer shrink-0 active:scale-95"
                >
                  <Plus className="w-4 h-4 text-[#ffe478]" />
                </button>
              </div>
            </div>

            {/* Chunky Emerald 탐색 이동 Button */}
            <button
              type="button"
              data-testid="search-execute-btn"
              onClick={handleExecuteSearch}
              className="w-full min-h-[46px] py-2.5 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-lg active:scale-98"
            >
              <Search className="w-4 h-4" />
              <span>탐색 이동</span>
            </button>
          </div>
        </div>
      )}

      {/* v28 World Map Coordinate Bookmarks Modal (책갈피) */}
      {showBookmarksModal && (
        <div
          className="absolute inset-0 z-40 bg-[#261408]/65 flex items-end justify-center p-3"
          onClick={() => setShowBookmarksModal(false)}
        >
          <div
            data-testid="world-bookmark-modal"
            className="w-full ks-panel rounded-2xl p-3.5 animate-ks-modal-pop max-h-[72dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-[#8f4c06]" />
                <h3 className="font-serif-kr text-sm font-black text-[#2d1b0e]">월드맵 좌표 책갈피</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBookmarksModal(false)}
                className="w-8 h-8 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tag Filter Tabs */}
            <div className="grid grid-cols-4 gap-1.5 mb-2.5">
              {(
                [
                  { id: 'all' as const, label: '전체' },
                  { id: 'important' as const, label: '중요' },
                  { id: 'ally' as const, label: '아군' },
                  { id: 'enemy' as const, label: '적군' },
                ] as const
              ).map((tab) => {
                const active = bookmarkFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => { sound.tap(); setBookmarkFilter(tab.id); }}
                    className={[
                      'min-h-[38px] py-1.5 rounded-xl text-[10.5px] font-black cursor-pointer transition-all',
                      active ? 'ks-btn-gold text-[#2b1504]' : 'ks-card-inset text-[#5c3b1a] border border-[#b98d4b]',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Bookmark Rows */}
            <div className="overflow-y-auto space-y-1.5 pr-0.5">
              {bookmarks
                .filter((bm) => bookmarkFilter === 'all' || bm.tag === bookmarkFilter)
                .map((bm) => (
                  <div
                    key={bm.id}
                    data-testid={'world-bookmark-row-' + bm.id}
                    className="min-h-[48px] px-2.5 py-2 rounded-xl ks-card border border-[#c8a873] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={'px-1.5 py-0.5 rounded-md text-[8.5px] font-black border shrink-0 ' + BOOKMARK_TAG_META[bm.tag].badge}>
                          {BOOKMARK_TAG_META[bm.tag].label}
                        </span>
                        <span className="text-[11.5px] font-black text-[#2d1b0e] truncate">{bm.name}</span>
                      </div>
                      <div className="text-[9.5px] font-bold text-[#6e4a23] mt-0.5 tabular-nums">
                        좌표 X:{bm.coordX} · Y:{bm.coordY}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-testid={'world-bookmark-jump-' + bm.id}
                        onClick={() => jumpToBookmark(bm)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl ks-btn-green text-[10.5px] font-black flex items-center gap-1 cursor-pointer active:scale-95"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>이동</span>
                      </button>
                      {!bm.fixed && (
                        <button
                          type="button"
                          onClick={() => handleDeleteBookmark(bm.id)}
                          className="w-9 h-9 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer active:scale-95"
                          title="책갈피 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-[#ffb4a8]" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              {bookmarks.filter((bm) => bookmarkFilter === 'all' || bm.tag === bookmarkFilter).length === 0 && (
                <div className="py-5 text-center text-[11px] font-bold text-[#7c5830]">
                  저장된 좌표가 없습니다. 지도 타일을 탭해 책갈피에 저장해 보세요!
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* v31 Kingshot-Style World Map Radial Action Ring (정찰 · 토벌/채집 · 집결 · 책갈피) */}
      {selectedTile && (() => {
        const isEnemyOrBoss = Boolean(selectedTile.power) && selectedTile.type !== 'capital';
        const isCapital = selectedTile.type === 'capital';
        const hasScout = Boolean(selectedTile.power) || isCapital;
        const hasRally = isEnemyOrBoss || isCapital;
        const primaryLabel = isCapital ? '왕성 쟁탈' : selectedTile.power ? '토벌' : '채집';
        const defaultTag: BookmarkTag = selectedTile.power ? 'enemy' : 'important';
        const isBookmarked = bookmarks.some(
          (bm) => Math.abs(bm.x - selectedTile.x * 20) < 12 && Math.abs(bm.y - selectedTile.y * 20) < 12
        );
        return (
          <div
            data-testid="world-radial-ring"
            className="absolute inset-0 z-40 bg-[#1a0d05]/42 flex items-center justify-center"
            onClick={() => {
              sound.tap();
              setSelectedTile(null);
            }}
          >
            <div
              className="relative w-[290px] h-[290px] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Clean Tile Info Chip Floating Above Radial Ring */}
              <div
                data-testid="world-radial-info-chip"
                className="absolute -top-[72px] left-1/2 -translate-x-1/2 w-[276px] ks-panel rounded-2xl px-3 py-2 shadow-[0_10px_24px_rgba(0,0,0,0.55)] border-2 border-[#c8964e] flex items-center justify-between gap-2 animate-ks-ring-pop"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-10 h-10 rounded-xl ks-card-inset flex items-center justify-center p-1 shrink-0">
                    <AssetImg assetKey={getTileAsset(selectedTile)} alt={selectedTile.name} className="w-full h-full object-contain" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-serif-kr text-[13px] font-black text-[#2d1b0e] truncate leading-tight">
                      {selectedTile.name}
                    </div>
                    <div className="text-[10.5px] font-bold text-[#6b4725] truncate mt-0.5">
                      {selectedTile.power
                        ? '적 전투력 ' + formatNum(selectedTile.power)
                        : '매장 자원 ' + formatNum(selectedTile.amount || 0)}
                      {selectedTile.owner ? ' · ' + selectedTile.owner : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="닫기"
                  onClick={() => {
                    sound.tap();
                    setSelectedTile(null);
                  }}
                  className="w-8 h-8 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer shrink-0 active:scale-95"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Center Glowing Selection Ring Around Focused Tile */}
              <div className="pointer-events-none relative w-[112px] h-[112px] rounded-full border-[3px] border-dashed border-[#ffd95e] bg-[#ffd95e]/12 shadow-[0_0_28px_rgba(255,217,94,0.55),inset_0_0_18px_rgba(255,217,94,0.28)] flex items-center justify-center animate-ks-ring-pop">
                <div className="w-[74px] h-[74px] rounded-full bg-[#361e0d]/85 border-2 border-[#ffe899] flex items-center justify-center p-2 shadow-inner">
                  <AssetImg assetKey={getTileAsset(selectedTile)} alt={selectedTile.name} className="w-full h-full object-contain drop-shadow" />
                </div>
              </div>

              {/* Outer Dashed Orbit Guide */}
              <div className="pointer-events-none absolute inset-[26px] rounded-full border border-[#ffe49e]/45 animate-ks-ring-pop" />

              {/* Left Radial Button: 정찰 (Scout) */}
              {hasScout && (
                <button
                  type="button"
                  data-testid="tile-scout-btn"
                  onClick={() => handleLaunchScout(selectedTile)}
                  className="absolute left-0 top-1/2 -translate-y-1/2 min-w-[68px] min-h-[54px] px-2.5 py-1.5 rounded-2xl ks-btn-celadon border-2 border-[#b5fff0] flex flex-col items-center justify-center gap-0.5 shadow-[0_8px_18px_rgba(0,0,0,0.48)] cursor-pointer active:scale-95 animate-ks-ring-pop"
                  style={{ animationDelay: '0.03s' }}
                >
                  <Eye className="w-4 h-4 text-[#eafffb]" />
                  <span className="text-[11px] font-black leading-none text-white">정찰</span>
                </button>
              )}

              {/* Right Radial Button: 토벌 / 채집 / 왕성 쟁탈 */}
              <button
                type="button"
                data-testid="tile-open-march-btn"
                onClick={() => {
                  sound.tap();
                  if (isCapital) {
                    setSelectedTile(null);
                    onOpenCastleBattle();
                  } else {
                    setMarchModalInitialRally(false);
                    setMarchModalTile(selectedTile);
                    setSelectedTile(null);
                  }
                }}
                className={
                  'absolute right-0 top-1/2 -translate-y-1/2 min-w-[68px] min-h-[54px] px-2.5 py-1.5 rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 shadow-[0_8px_18px_rgba(0,0,0,0.48)] cursor-pointer active:scale-95 animate-ks-ring-pop ' +
                  (isCapital
                    ? 'ks-btn-red border-[#ffc7b8]'
                    : 'ks-btn-green border-[#b8ffb8]')
                }
                style={{ animationDelay: '0.06s' }}
              >
                {isCapital ? (
                  <Crown className="w-4 h-4 text-[#fff3b0]" />
                ) : selectedTile.power ? (
                  <Swords className="w-4 h-4 text-white" />
                ) : (
                  <Flag className="w-4 h-4 text-white" />
                )}
                <span className="text-[11px] font-black leading-none text-white whitespace-nowrap">{primaryLabel}</span>
              </button>

              {/* Bottom-Left Radial Button: 집결 (Rally) */}
              {hasRally && (
                <button
                  type="button"
                  data-testid="tile-rally-btn"
                  onClick={() => {
                    sound.tap();
                    if (isCapital) {
                      setSelectedTile(null);
                      onOpenCastleBattle();
                    } else {
                      setMarchModalInitialRally(true);
                      setMarchModalTile(selectedTile);
                      setSelectedTile(null);
                    }
                  }}
                  className="absolute bottom-[6px] left-[40px] min-w-[74px] min-h-[54px] px-2.5 py-1.5 rounded-2xl ks-btn-red border-2 border-[#ffc9ba] flex flex-col items-center justify-center gap-0.5 shadow-[0_8px_18px_rgba(0,0,0,0.48)] cursor-pointer active:scale-95 animate-ks-ring-pop"
                  style={{ animationDelay: '0.09s' }}
                >
                  <Users className="w-4 h-4 text-[#ffe4b5]" />
                  <span className="text-[11px] font-black leading-none text-white">집결</span>
                </button>
              )}

              {/* Bottom-Right (or Bottom-Center for Resource Tiles) Radial Button: 책갈피 */}
              <button
                type="button"
                data-testid="tile-bookmark-save-btn"
                onClick={() => handleSaveTileBookmark(selectedTile, defaultTag)}
                className={
                  'absolute bottom-[6px] min-w-[74px] min-h-[54px] px-2.5 py-1.5 rounded-2xl ks-btn-gold border-2 border-[#fff3b8] flex flex-col items-center justify-center gap-0.5 shadow-[0_8px_18px_rgba(0,0,0,0.48)] cursor-pointer active:scale-95 animate-ks-ring-pop ' +
                  (hasRally ? 'right-[40px]' : 'left-1/2 -translate-x-1/2')
                }
                style={{ animationDelay: '0.12s' }}
              >
                <Bookmark className="w-4 h-4 text-[#3b1c04]" />
                <span className="text-[11px] font-black leading-none text-[#2b1504] whitespace-nowrap">
                  {isBookmarked ? '저장됨' : '책갈피'}
                </span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* v27 Own Castle Popup: 1-Tap 평화의 방패 Toggle */}
      {showOwnCastleModal && (() => {
        const shieldActive = (state.peaceShieldUntil || 0) > nowMs;
        const shieldRemSec = shieldActive ? Math.max(0, Math.ceil(((state.peaceShieldUntil || 0) - nowMs) / 1000)) : 0;
        return (
          <div className="absolute inset-0 z-40 bg-[#261408]/65 flex items-end justify-center p-3" onClick={() => setShowOwnCastleModal(false)}>
            <div className="w-full ks-panel rounded-2xl p-3.5 animate-ks-modal-pop" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-12 h-12 rounded-xl ks-card-inset flex items-center justify-center p-1">
                    <AssetImg assetKey="building_town_center" alt="내 개경 성채" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h3 className="font-serif-kr text-sm font-black text-[#2d1b0e]">
                      {state.lordName}의 개경 성채 Lv.{state.buildings.gwana.level}
                    </h3>
                    <div className="text-[11px] font-bold text-[#63452a]">
                      {shieldActive ? '평화의 방패 활성 중 · 남은 시간 ' + formatSec(shieldRemSec) : '현재 성채 보호막 비활성'}
                    </div>
                  </div>
                </div>
                <button onClick={() => setShowOwnCastleModal(false)} className="w-8 h-8 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  data-testid="world-shield-toggle-btn"
                  onClick={() => {
                    onTogglePeaceShield?.();
                    setShowOwnCastleModal(false);
                  }}
                  className={'flex-1 min-h-[44px] py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ' + (shieldActive ? 'ks-btn-red' : 'ks-btn-celadon border-2 border-[#b5fff0]')}
                >
                  <Shield className="w-4 h-4" />
                  <span>{shieldActive ? '평화의 방패 해제' : '평화의 방패 발동 (8시간)'}</span>
                </button>
                {onOpenMail && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowOwnCastleModal(false);
                      onOpenMail();
                    }}
                    className="min-h-[44px] px-3.5 py-2.5 rounded-xl ks-btn-gold text-xs font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 shrink-0"
                  >
                    <ScrollText className="w-4 h-4" />
                    <span>서신함</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Battle / Gather Report Popup */}
      {activeReport && (
        <div className="absolute inset-0 z-50 bg-[#261408]/70 flex items-center justify-center p-4" onClick={() => setActiveReport(null)}>
          <div className="w-full max-w-[340px] ks-panel rounded-2xl p-4 animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-sm font-black text-[#8f4c06]"><Trophy className="w-4 h-4 text-[#d4880c]" />원정 보고서</span>
              <button onClick={() => setActiveReport(null)} className="w-6 h-6 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
            <div className="text-xs font-black text-[#2d1b0e] mb-1">{activeReport.tileName}</div>
            <div className="text-[11px] font-semibold text-[#63452a] mb-3">
              출정 병력 {activeReport.troopsSent}명 · 획득 보상 합계 {formatNum(Object.values(activeReport.rewards).reduce((a, b) => a + (b || 0), 0))}
            </div>
            <button onClick={() => setActiveReport(null)} className="w-full py-2 rounded-xl ks-btn-green text-xs cursor-pointer">확인</button>
          </div>
        </div>
      )}

      {/* Reports History Drawer */}
      {showReportsDrawer && (
        <div className="absolute inset-0 z-50 bg-[#261408]/70 flex items-end justify-center p-3" onClick={() => setShowReportsDrawer(false)}>
          <div className="w-full max-h-[70%] ks-panel rounded-2xl p-3.5 flex flex-col animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-serif-kr text-sm font-black text-[#2d1b0e] flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-[#d4880c]" />원정 · 채집 보고서함</span>
              <button onClick={() => setShowReportsDrawer(false)} className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
              {(state.marchReports || []).length === 0 ? (
                <div className="ks-card-inset rounded-xl p-4 text-center text-xs font-bold text-[#63452a] flex flex-col items-center gap-1">
                  <ShieldAlert className="w-5 h-5 text-[#944d06]" /><span>아직 완료된 원정 보고서가 없습니다.</span>
                </div>
              ) : (
                state.marchReports.map((r) => (
                  <div key={r.id} className="ks-card rounded-xl p-2.5">
                    <div className="text-xs font-black text-[#2d1b0e]">{r.tileName}</div>
                    <div className="text-[10px] font-bold text-[#63452a]">병력 {r.troopsSent}명 · 보상 {Object.values(r.rewards).reduce((a, b) => a + (b || 0), 0)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* v15 Kingshot Watchtower Intel Modal (정찰탑 첩보 임무) */}
      {showIntelModal && (
        <IntelModal
          state={state}
          onClose={() => setShowIntelModal(false)}
          onRunMission={onRunIntelMission}
          onClaimAll={onClaimAllIntel}
          onRefillStamina={onRefillStamina}
        />
      )}

      {/* v15 Kingshot 3-Hero + Troop Ratio March Dispatch Modal */}
      {marchModalTile && (
        <WorldMarchModal
          state={state}
          tile={marchModalTile}
          initialRally={marchModalInitialRally}
          onClose={() => { setMarchModalTile(null); setMarchModalInitialRally(false); }}
          onSavePreset={onSaveMarchPreset}
          onConfirmMarch={(cfg) => onDispatchMarch(marchModalTile, cfg)}
        />
      )}
    </div>
  );
};
