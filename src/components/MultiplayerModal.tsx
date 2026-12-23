import { useEffect, useState } from 'react';
import { X, Users, Send, Copy, Globe, Lock } from 'lucide-react';
import type { ChatMessage, RemotePlayer } from '../game/types';

interface Props {
  netStatus: 'connecting' | 'online' | 'offline';
  roomInfo: { roomId: string; roomName: string; isPrivate: boolean; playerCount: number };
  chat: ChatMessage[];
  remotePlayers: RemotePlayer[];
  onJoinRoom: (roomId: string, isPrivate: boolean, name?: string) => void;
  onSendChat: (text: string) => void;
  onSendEmote: (emote: string) => void;
  onClose: () => void;
}

interface PublicRoom {
  id: string;
  name: string;
  players: number;
  maxPlayers: number;
  weather: string;
}

export function MultiplayerModal({
  netStatus,
  roomInfo,
  chat,
  remotePlayers,
  onJoinRoom,
  onSendChat,
  onSendEmote,
  onClose,
}: Props) {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [privateCode, setPrivateCode] = useState('');
  const [draft, setDraft] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/rooms')
      .then((r) => r.json())
      .then((d) => setRooms(d.rooms || []))
      .catch(() => {});
  }, [roomInfo.roomId]);

  const copyCode = () => {
    navigator.clipboard?.writeText(roomInfo.roomId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const submitChat = () => {
    if (!draft.trim()) return;
    onSendChat(draft);
    setDraft('');
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl bg-[#181410] border border-[#e59a34]/35 text-[#f6efe2] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#f4be55]" />
            <h2 className="font-display text-xl font-semibold">Online Multiplayer</h2>
            <span className="text-xs text-[#cbbda6]">
              · {netStatus === 'online' ? 'Connected' : netStatus === 'connecting' ? 'Connecting' : 'Offline'} · {roomInfo.playerCount}/24 players
            </span>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          {/* Servers & Room Controls */}
          <div className="w-full md:w-80 p-4 border-b md:border-b-0 md:border-r border-white/10 overflow-y-auto space-y-4">
            <div className="p-3 rounded-lg bg-white/[0.05] border border-white/10">
              <div className="text-xs text-[#cbbda6]">Current Room</div>
              <div className="text-sm font-semibold text-[#fff9ec] mt-0.5 flex items-center justify-between">
                <span>{roomInfo.roomName}</span>
                {roomInfo.isPrivate ? <Lock className="w-3.5 h-3.5 text-[#f4be55]" /> : <Globe className="w-3.5 h-3.5 text-[#6dd486]" />}
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs font-mono-num text-[#f4be55]">{roomInfo.roomId}</span>
                <button
                  onClick={copyCode}
                  className="flex items-center gap-1 text-xs text-[#e8decc] hover:text-[#f4be55] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'Copied' : 'Copy Code'}
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#cbbda6] mb-2">Public Servers</h3>
              <div className="space-y-1.5">
                {rooms.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => onJoinRoom(r.id, false, r.name)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                      roomInfo.roomId === r.id
                        ? 'bg-[#2a2219] border-[#e59a34]/60 text-[#fff9ec]'
                        : 'bg-white/[0.03] border-white/10 text-[#d8cdbb] hover:bg-white/[0.07]'
                    }`}
                  >
                    <span className="font-medium">{r.name}</span>
                    <span className="font-mono-num text-[#f4be55]">
                      {r.players}/{r.maxPlayers}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#cbbda6] mb-2">Private Room</h3>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={privateCode}
                  onChange={(e) => setPrivateCode(e.target.value.toUpperCase())}
                  placeholder="ROOM CODE"
                  className="flex-1 h-9 px-2.5 rounded-lg bg-[#110e0b] border border-white/15 font-mono-num text-xs text-[#fff9ec]"
                />
                <button
                  onClick={() => {
                    const code = privateCode.trim() || `KRL-${Math.floor(1000 + Math.random() * 8999)}`;
                    onJoinRoom(code, true, `Private ${code}`);
                  }}
                  className="px-3 h-9 rounded-lg bg-[#e59a34] text-[#17120c] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Join / Create
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#cbbda6] mb-2">Emotes</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {['Wave', 'Namaste', 'Chaya!', 'Cheers'].map((em) => (
                  <button
                    key={em}
                    onClick={() => onSendEmote(em)}
                    className="py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#cbbda6] mb-2">Other Players ({remotePlayers.length})</h3>
              {remotePlayers.length === 0 ? (
                <p className="text-xs text-[#a59884]">Share the room code to invite friends into your Kerala village.</p>
              ) : (
                <div className="space-y-1">
                  {remotePlayers.map((p) => (
                    <div key={p.id} className="text-xs flex items-center justify-between py-1 text-[#ede4d4]">
                      <span>{p.name}</span>
                      <span className="text-[#cbbda6]">{p.job.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Live Room Chat */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {chat.map((m) => (
                <div key={m.id} className={`text-sm ${m.system ? 'text-[#f4be55]/90 italic' : 'text-[#f4ede0]'}`}>
                  <span className="font-semibold text-[#f4be55] mr-1.5">{m.system ? '' : `${m.senderName}:`}</span>
                  <span>{m.text}</span>
                </div>
              ))}
            </div>
            <div className="p-3 border-t border-white/10 flex gap-2">
              <input
                type="text"
                maxLength={180}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitChat()}
                placeholder="Type a message to the village..."
                className="flex-1 h-10 px-3 rounded-lg bg-[#110e0b] border border-white/15 text-sm text-[#fff9ec] focus:outline-none focus:border-[#f4be55]"
              />
              <button
                onClick={submitChat}
                className="px-4 h-10 rounded-lg bg-[#e59a34] hover:bg-[#f0a943] text-[#17120c] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
