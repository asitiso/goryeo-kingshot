import React from 'react';
import {
  CheckCircle2,
  Clock,
  FlaskConical,
  Hammer,
  HandHelping,
  HeartPulse,
  Landmark,
  Shield,
  Undo2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  HEROES,
  createInitialEmbassyState,
  formatNum,
  formatSec,
  getAllianceTechBonuses,
} from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface EmbassyModalProps {
  state: GameState;
  onClose: () => void;
  onHelpAll: () => void;
  onHelpOne: (reqId: string) => void;
  onRequestReinforcement: () => void;
  onSendBackReinforcement: (reinfId: string) => void;
}

export const EmbassyModal: React.FC<EmbassyModalProps> = ({
  state,
  onClose,
  onHelpAll,
  onHelpOne,
  onRequestReinforcement,
  onSendBackReinforcement,
}) => {
  const emb = state.embassy || createInitialEmbassyState();
  const bonuses = getAllianceTechBonuses(state);
  const embLv = Math.max(emb.level, state.buildings.gwana.level);

  const maxHelpCount = 12 + embLv + bonuses.helpCountBonus;
  const secPerHelp = 60 + embLv * 15 + bonuses.helpSecBonus;
  const maxTotalSec = maxHelpCount * secPerHelp;
  const maxReinfCap = 2500 + embLv * 1200;

  const stationedTroops = emb.reinforcements.reduce(
    (sum, r) => sum + r.infantry + r.cavalry + r.archer,
    0
  );
  const pendingHelps = emb.helpRequests.filter((r) => !r.helpedByMe && r.currentHelps < r.maxHelps);
  const dailyPct = Math.min(100, Math.round((emb.dailyHelpCoins / 10000) * 100));

  return (
    <div
      className="fixed inset-0 z-[96] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-2.5 animate-fade-up"
      onClick={onClose}
      data-testid="embassy-modal"
    >
      <div
        className="w-full max-w-[408px] max-h-[90dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Wood Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#d99b38] to-[#7c460a] border-2 border-[#ffd95e] flex items-center justify-center shrink-0 shadow">
              <Landmark className="w-4.5 h-4.5 text-[#fff6df]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-serif-kr text-[14.5px] font-black text-[#fff6df] game-outline-sm truncate">
                  개경 사신관
                </h2>
                <span className="px-1.5 py-0.5 rounded-md bg-[#3a1d08] border border-[#ffd95e] text-[9px] font-black text-[#ffe478] shrink-0">
                  Lv.{embLv}
                </span>
              </div>
              <div className="text-[9.5px] font-bold text-[#f3dfb8] truncate">
                고려 연맹 상호 도움 · 아군 지원군 주둔소
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="embassy-modal-close"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 ks-parchment-bg">
          {/* 1. 사신관 능력치 요약 카드 */}
          <div className="ks-card rounded-2xl p-3 border-2 border-[#c8a873] space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11.5px] font-black text-[#4a2b13]">
                <Shield className="w-4 h-4 text-[#9a5c18]" />
                <span>사신관 능력치 요약</span>
              </div>
              {bonuses.helpSecBonus > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-[#e8f6e1] border border-[#65a84e] text-[9px] font-black text-[#21692d]">
                  협력 규약 +{bonuses.helpSecBonus}초 반영
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div className="ks-card-inset rounded-xl px-2.5 py-2">
                <div className="text-[9px] font-bold text-[#755336]">최대 도움 횟수</div>
                <div className="text-[13px] font-black text-[#2d1b0e] tabular-nums mt-0.5">
                  {maxHelpCount}회
                </div>
              </div>
              <div className="ks-card-inset rounded-xl px-2.5 py-2">
                <div className="text-[9px] font-bold text-[#755336]">회당 단축 시간</div>
                <div className="text-[13px] font-black text-[#248732] tabular-nums mt-0.5">
                  {secPerHelp}초/회
                </div>
              </div>
              <div className="ks-card-inset rounded-xl px-2.5 py-2">
                <div className="text-[9px] font-bold text-[#755336]">최대 총 단축 시간</div>
                <div className="text-[13px] font-black text-[#9a5c18] tabular-nums mt-0.5">
                  {formatSec(maxTotalSec)}
                </div>
              </div>
              <div className="ks-card-inset rounded-xl px-2.5 py-2">
                <div className="text-[9px] font-bold text-[#755336]">주둔 지원 병력 수용량</div>
                <div className="text-[13px] font-black text-[#2d1b0e] tabular-nums mt-0.5">
                  {formatNum(stationedTroops)} / {formatNum(maxReinfCap)}
                </div>
              </div>
            </div>
          </div>

          {/* 2. 연맹원 도움 요청 목록 + 일괄 도움 */}
          <div className="ks-panel rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <HandHelping className="w-4 h-4 text-[#248732] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[12px] font-black text-[#2d1b0e] truncate">
                    연맹원 도움 요청 ({pendingHelps.length}건 대기)
                  </div>
                  <div className="text-[9.5px] font-bold text-[#63452a]">
                    도움 시 연맹 주화 +200 · 건설·연구·치료 즉시 가속
                  </div>
                </div>
              </div>
              <button
                data-testid="embassy-help-all-btn"
                disabled={pendingHelps.length === 0}
                onClick={onHelpAll}
                className="px-3 py-2 rounded-xl ks-btn-green text-[11px] font-black shrink-0 cursor-pointer disabled:opacity-45 flex items-center gap-1"
              >
                <HandHelping className="w-3.5 h-3.5" />
                <span>모두 돕기</span>
              </button>
            </div>

            {/* Daily Coin Cap Progress */}
            <div className="ks-card-inset rounded-xl px-2.5 py-1.5 space-y-1">
              <div className="flex items-center justify-between text-[9.5px] font-bold text-[#5c3a1e]">
                <span className="flex items-center gap-1">
                  <AssetImg assetKey="icon_eunbyeong" alt="연맹 주화" className="w-3.5 h-3.5 object-contain" />
                  일일 도움 연맹 주화 한도
                </span>
                <span className="font-black text-[#9a5c18] tabular-nums">
                  {emb.dailyHelpCoins.toLocaleString()} / 10,000
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#3a2210] overflow-hidden border border-[#7c4c1b]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5bd948] to-[#248732] transition-all"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
            </div>

            {/* Request Items */}
            <div className="space-y-1.5">
              {emb.helpRequests.map((req) => {
                const pct = Math.min(100, Math.round((req.currentHelps / Math.max(1, req.maxHelps)) * 100));
                const KindIcon =
                  req.taskKind === 'build'
                    ? Hammer
                    : req.taskKind === 'research'
                      ? FlaskConical
                      : HeartPulse;
                const kindLabel =
                  req.taskKind === 'build' ? '건설' : req.taskKind === 'research' ? '국자감' : '혜민국';

                return (
                  <div
                    key={req.id}
                    className="ks-card rounded-xl p-2.5 border border-[#c8a873] flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-lg bg-[#4a2b13] border border-[#d6a244] flex items-center justify-center shrink-0">
                        <KindIcon className="w-4 h-4 text-[#ffd95e]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="px-1.5 py-0.2 rounded bg-[#e8d3a3] border border-[#b89254] text-[8.5px] font-black text-[#5c3a1e] shrink-0">
                            {kindLabel}
                          </span>
                          <span className="text-[11px] font-black text-[#2d1b0e] truncate">
                            {req.lordName}
                          </span>
                        </div>
                        <div className="text-[9.5px] font-bold text-[#63452a] truncate mt-0.5">
                          {req.taskName}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <div className="flex-1 h-1.5 rounded-full ks-card-inset overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#5bd948] to-[#248732]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[9px] font-black text-[#5c3a1e] tabular-nums">
                            {req.currentHelps}/{req.maxHelps}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      disabled={req.helpedByMe || req.currentHelps >= req.maxHelps}
                      onClick={() => onHelpOne(req.id)}
                      className={[
                        'px-2.5 py-1.5 rounded-xl text-[10px] font-black shrink-0 cursor-pointer flex items-center gap-1',
                        req.helpedByMe
                          ? 'ks-card-inset text-[#248732]'
                          : 'ks-btn-green',
                      ].join(' ')}
                    >
                      {req.helpedByMe ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>완료</span>
                        </>
                      ) : (
                        <span>돕기</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. 내 주둔 지원군 현황 */}
          <div className="ks-panel rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Users className="w-4 h-4 text-[#9a5c18] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[12px] font-black text-[#2d1b0e]">
                    내 주둔 지원군 ({emb.reinforcements.length}/4 부대)
                  </div>
                  <div className="text-[9.5px] font-bold text-[#63452a]">
                    연맹 지원군이 개경 성벽 방어에 함께 참전합니다
                  </div>
                </div>
              </div>
              <button
                data-testid="embassy-request-reinf-btn"
                onClick={onRequestReinforcement}
                className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black shrink-0 cursor-pointer flex items-center gap-1"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>지원군 요청</span>
              </button>
            </div>

            {emb.reinforcements.length === 0 ? (
              <div className="ks-card-inset rounded-xl p-4 text-center text-[11px] font-bold text-[#63452a]">
                현재 주둔 중인 아군 지원 부대가 없습니다. 상단 버튼으로 연맹 지원을 요청해 보세요.
              </div>
            ) : (
              <div className="space-y-1.5">
                {emb.reinforcements.map((reinf) => {
                  const heroDef = HEROES[reinf.heroId];
                  const totalCount = reinf.infantry + reinf.cavalry + reinf.archer;
                  return (
                    <div
                      key={reinf.id}
                      className="ks-card rounded-xl p-2.5 border border-[#c8a873] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#4a2b13] border-2 border-[#d6a244] overflow-hidden shrink-0">
                          <AssetImg
                            assetKey={heroDef?.assetKey || 'hero_gang_gamchan'}
                            alt={reinf.lordName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-black text-[#2d1b0e] truncate">
                            [{reinf.allianceTag}] {reinf.lordName}
                          </div>
                          <div className="text-[9.5px] font-bold text-[#63452a] tabular-nums">
                            병력 {formatNum(totalCount)} (신보 {reinf.infantry} · 신기 {reinf.cavalry} · 궁병 {reinf.archer})
                          </div>
                          <div className="flex items-center gap-1 text-[9px] font-black text-[#9a5c18] mt-0.5">
                            <Clock className="w-3 h-3" />
                            <span>전투력 {formatNum(reinf.totalPower)} · 방어 주둔 중</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => onSendBackReinforcement(reinf.id)}
                        className="px-2 py-1.5 rounded-lg ks-btn-wood text-[9.5px] font-black text-[#fff5dc] shrink-0 cursor-pointer flex items-center gap-0.5"
                      >
                        <Undo2 className="w-3 h-3" />
                        <span>복귀</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
