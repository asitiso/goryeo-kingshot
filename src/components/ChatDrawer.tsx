import React, { useEffect, useRef, useState } from 'react';
import { Globe, MessageCircle, Send, Swords, Users, X } from 'lucide-react';
import { formatNum } from '../data/gameData';
import type { ChatChannel, GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

const QUICK_PRESETS = [
  '도움 감사합니다!',
  '집결 갑니다!',
  '축하합니다!',
  '대호 화이팅!',
];

function formatTime(ts: number) {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const ChatDrawer: React.FC<{
  state: GameState;
  onClose: () => void;
  onSendMessage: (channel: ChatChannel, text: string) => void;
  onJoinRally: (messageId: string) => void;
}> = ({ state, onClose, onSendMessage, onJoinRally }) => {
  const [channel, setChannel] = useState<ChatChannel>('world');
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  const messages = (state.chatMessages || []).filter((m) => m.channel === channel);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length, channel]);

  const handleSend = () => {
    if (!draft.trim()) return;
    onSendMessage(channel, draft);
    setDraft('');
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-[#1a0d04]/65 flex flex-col justify-end animate-fade-up"
      data-testid="chat-drawer"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[76dvh] rounded-t-2xl overflow-hidden flex flex-col border-t-2 border-x-2 border-[#d4a254] shadow-[0_-10px_30px_rgba(0,0,0,0.65)] bg-[#f4e6c8]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Wood Drawer Header */}
        <div className="px-3.5 py-2.5 ks-wood-bar rounded-none border-x-0 border-t-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#ffd95e]" />
            <h2 className="font-serif-kr text-sm font-black text-[#fff3d1] game-outline-sm">
              고려 대화창
            </h2>
            <span className="px-1.5 py-0.5 rounded-md bg-black/35 text-[9px] font-bold text-[#7bf28a]">
              ● 실시간 접속 1,420명
            </span>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="chat-close-btn"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center text-[#fff3d1] cursor-pointer active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Channel Tabs: 전체 (고려 서버) · 맹약 ([고려] 개경 의병단) */}
        <div className="grid grid-cols-2 gap-1.5 p-2 bg-[#ebd6ad] border-b-2 border-[#c8a368]">
          <button
            onClick={() => {
              sound.tap();
              setChannel('world');
            }}
            data-testid="chat-tab-world"
            className={`py-1.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
              channel === 'world'
                ? 'ks-btn-gold shadow-sm'
                : 'bg-[#f6ead0] border border-[#c8a368] text-[#5c3a1e]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>전체 (고려 서버)</span>
          </button>
          <button
            onClick={() => {
              sound.tap();
              setChannel('alliance');
            }}
            data-testid="chat-tab-alliance"
            className={`py-1.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
              channel === 'alliance'
                ? 'ks-btn-gold shadow-sm'
                : 'bg-[#f6ead0] border border-[#c8a368] text-[#5c3a1e]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span className="truncate">맹약 ({state.alliance.name})</span>
          </button>
        </div>

        {/* Chat Messages Stream */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5 ks-parchment-bg min-h-[240px]"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-2 ${msg.isSelf ? 'flex-row-reverse' : ''}`}
            >
              <div className="w-9 h-9 rounded-xl overflow-hidden border-2 border-[#a87539] bg-[#3a200c] shrink-0 shadow-sm">
                <AssetImg assetKey={msg.avatarKey} alt={msg.sender} className="w-full h-full object-cover" />
              </div>

              <div className={`max-w-[78%] flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'}`}>
                <div className="flex items-center gap-1 mb-0.5">
                  {msg.allianceTag && (
                    <span className="text-[9.5px] font-black text-[#945314]">[{msg.allianceTag}]</span>
                  )}
                  <span className="text-[10.5px] font-black text-[#3b200a]">{msg.sender}</span>
                  <span className="text-[9px] font-bold text-[#917452]">{formatTime(msg.timestamp)}</span>
                </div>

                <div
                  className={`rounded-2xl px-3 py-2 text-[11.5px] leading-snug shadow-sm border ${
                    msg.isSelf
                      ? 'bg-[#e3f2d5] border-[#78b867] text-[#1e3d19] rounded-tr-sm'
                      : 'bg-[#fff8e6] border-[#d4b682] text-[#3b200a] rounded-tl-sm'
                  }`}
                >
                  {msg.text}

                  {/* Interactive Rally Share Card */}
                  {msg.rally && (
                    <div className="mt-2 rounded-xl p-2 bg-gradient-to-b from-[#5c3012] to-[#3a1c08] border-2 border-[#ffd95e] text-[#fff5dc] shadow">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#ffd95e]">
                          <Swords className="w-3 h-3" />
                          [집결 공유] {msg.rally.target}
                        </span>
                        <span className="px-1.5 py-0.2 rounded bg-black/40 text-[9.5px] font-black text-[#7bf28a] tabular-nums">
                          {msg.rally.currentMembers}/{msg.rally.maxMembers}명 참여 중
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1.5 gap-2">
                        <span className="text-[9.5px] text-[#f0d8a8] font-bold">
                          집결장 {msg.rally.leader} · 전력 {formatNum(msg.rally.power)}
                        </span>
                        <button
                          onClick={() => onJoinRally(msg.id)}
                          data-testid={`chat-rally-join-${msg.id}`}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer active:scale-95 ${
                            msg.rally.joined
                              ? 'bg-[#5d4732] text-[#d6c3a5]'
                              : 'ks-btn-green'
                          }`}
                        >
                          {msg.rally.joined ? '참여 완료' : '집결 참여'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick-Chat Preset Pills */}
        <div className="px-2.5 pt-2 pb-1 bg-[#f0dec0] border-t border-[#d4b682] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset}
              onClick={() => onSendMessage(channel, preset)}
              className="px-2.5 py-1 rounded-full bg-[#fff7e2] border border-[#c8a368] text-[10px] font-black text-[#5c3a1e] whitespace-nowrap shrink-0 cursor-pointer active:scale-95 hover:bg-[#ffeec2]"
            >
              {preset}
            </button>
          ))}
        </div>

        {/* Live Text Input */}
        <div className="p-2.5 bg-[#ebd6ad] flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
            placeholder={channel === 'world' ? '고려 서버 전체 대화 입력...' : '개경 의병단 맹약 대화 입력...'}
            data-testid="chat-input"
            className="flex-1 h-9 px-3 rounded-xl bg-[#fff9eb] border-2 border-[#c8a368] text-xs font-bold text-[#3b200a] placeholder:text-[#9c7f5b] focus:outline-none focus:border-[#d98c1c]"
          />
          <button
            onClick={handleSend}
            data-testid="chat-send-btn"
            className="h-9 px-3.5 rounded-xl ks-btn-green text-xs font-black flex items-center gap-1 cursor-pointer active:scale-95 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>전송</span>
          </button>
        </div>
      </div>
    </div>
  );
};
