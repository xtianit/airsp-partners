import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send, Pin, Trash2, Lock, Unlock, Megaphone,
  Reply, X, MessageSquare, ShieldAlert, AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuthStore } from '../context/authStore';
import api from '../lib/api';

// ── Helpers ───────────────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60)    return 'just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(dateStr).toLocaleDateString('en-NG', { day: '2-digit', month: 'short' });
}

const ROLE_COLORS = {
  super_admin: 'bg-red-100 text-red-700',
  manager:     'bg-purple-100 text-purple-700',
  agent:       'bg-yellow-100 text-yellow-700',
  member:      'bg-blue-100 text-blue-700',
};
const ROLE_LABELS = {
  super_admin: 'Admin', manager: 'Manager', agent: 'Agent', member: 'Member',
};
const ROOMS = [
  { id: 'general',       label: 'General',       icon: '💬', desc: 'Open discussion' },
  { id: 'investments',   label: 'Investments',   icon: '📈', desc: 'Investment talk'  },
  { id: 'announcements', label: 'Announcements', icon: '📢', desc: 'Admin updates'    },
];

// ── Merge helper: replace existing by id, append new ones ─────────
function mergeMessages(existing, incoming) {
  if (!incoming.length) return existing;
  const map = new Map(existing.map(m => [m.id, m]));
  // Update existing + add new — preserve optimistic messages (negative ids)
  incoming.forEach(m => map.set(m.id, m));
  return Array.from(map.values()).sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  );
}

// ── Message bubble ────────────────────────────────────────────────
function MessageBubble({ msg, currentUser, isAdmin, onDelete, onPin, onReply }) {
  const isMe       = msg.sender_id?.toString() === currentUser?.id?.toString();
  const isAdminMsg = ['manager', 'super_admin'].includes(msg.sender_role);
  const isPending  = msg._pending;

  if (msg.is_deleted) {
    return (
      <div className="flex items-center gap-2 px-4 py-1 opacity-40">
        <Trash2 size={11} className="text-gray-400" />
        <span className="text-xs text-gray-400 italic">Message deleted</span>
      </div>
    );
  }

  return (
    <div className={`flex gap-2.5 px-4 py-1.5 hover:bg-gray-50/80 group relative
      ${isAdminMsg ? 'bg-amber-50/40 border-l-2 border-gold-400' : ''}
      ${isPending ? 'opacity-60' : ''}`}>
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5
        ${isAdminMsg ? 'bg-navy-800 text-gold-400' : 'bg-gray-200 text-gray-600'}`}>
        {msg.sender_name?.[0]?.toUpperCase() || '?'}
      </div>

      {/* Body */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
          <span className="text-sm font-semibold text-navy-900 leading-none">
            {isAdminMsg ? '🛡️ ' : ''}{msg.sender_name || 'Unknown'}
          </span>
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${ROLE_COLORS[msg.sender_role] || 'bg-gray-100 text-gray-600'}`}>
            {ROLE_LABELS[msg.sender_role] || 'User'}
          </span>
          {msg.pinned && (
            <span className="text-[10px] font-semibold text-gold-600 flex items-center gap-0.5">
              <Pin size={9}/> Pinned
            </span>
          )}
          <span className="text-[11px] text-gray-400">
            {isPending ? 'Sending…' : timeAgo(msg.created_at)}
          </span>
        </div>

        {msg.reply_preview && (
          <div className="text-xs bg-gray-100 border-l-2 border-navy-400 px-2 py-1 rounded mb-1 text-gray-500 truncate max-w-md">
            ↩ {msg.reply_preview}
          </div>
        )}

        <p className={`text-sm leading-relaxed break-words whitespace-pre-wrap
          ${isAdminMsg ? 'font-medium text-navy-900' : 'text-gray-800'}`}>
          {msg.content}
        </p>
      </div>

      {/* Hover actions */}
      {!isPending && (
        <div className="absolute right-4 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
          <button onClick={() => onReply(msg)}
            className="p-1.5 hover:bg-gray-200 rounded-lg text-gray-500 hover:text-navy-700" title="Reply">
            <Reply size={13}/>
          </button>
          {isAdmin && (
            <button onClick={() => onPin(msg)}
              className="p-1.5 hover:bg-gray-200 rounded-lg text-gray-500 hover:text-gold-600"
              title={msg.pinned ? 'Unpin' : 'Pin'}>
              <Pin size={13}/>
            </button>
          )}
          {(isMe || isAdmin) && (
            <button onClick={() => onDelete(msg.id)}
              className="p-1.5 hover:bg-red-100 rounded-lg text-gray-500 hover:text-red-600" title="Delete">
              <Trash2 size={13}/>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Admin bar ─────────────────────────────────────────────────────
function AdminBar({ roomInfo, onLock, onAnnounce }) {
  const [annText, setAnnText] = useState('');
  const [showAnn, setShowAnn] = useState(false);
  const isLocked = roomInfo?.room?.locked;

  return (
    <div className="bg-navy-900 px-4 py-2 flex items-center gap-2 flex-wrap border-b border-navy-700">
      <div className="flex items-center gap-1.5 mr-1">
        <ShieldAlert size={13} className="text-gold-500"/>
        <span className="text-gold-500 text-[11px] font-bold uppercase tracking-widest">Admin</span>
      </div>
      <button onClick={() => onLock(!isLocked)}
        className={`flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors
          ${isLocked ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-white/10 border-white/20 text-gray-200 hover:bg-white/20'}`}>
        {isLocked ? <><Lock size={11}/> Locked</> : <><Unlock size={11}/> Lock</>}
      </button>
      <button onClick={() => setShowAnn(!showAnn)}
        className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border bg-gold-500/10 border-gold-500/30 text-gold-400 hover:bg-gold-500/20 transition-colors">
        <Megaphone size={11}/> Announce
      </button>
      {showAnn && (
        <div className="w-full flex gap-2 mt-1.5">
          <input value={annText} onChange={e => setAnnText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && annText.trim()) { onAnnounce(annText); setAnnText(''); setShowAnn(false); }}}
            placeholder="Broadcast to all members…"
            className="flex-1 text-sm bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-gold-500"/>
          <button onClick={() => { onAnnounce(annText); setAnnText(''); setShowAnn(false); }}
            disabled={!annText.trim()}
            className="text-sm bg-gold-500 text-navy-900 font-semibold px-4 py-2 rounded-lg hover:bg-gold-400 disabled:opacity-50">
            Send
          </button>
          <button onClick={() => setShowAnn(false)} className="text-gray-400 hover:text-white p-1"><X size={16}/></button>
        </div>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────
export default function ChatPage() {
  const { user }                      = useAuthStore();
  const [activeRoom, setActiveRoom]   = useState('general');
  const [messages,   setMessages]     = useState([]);
  const [roomInfo,   setRoomInfo]     = useState(null);
  const [input,      setInput]        = useState('');
  const [replyTo,    setReplyTo]      = useState(null);
  const [sending,    setSending]      = useState(false);
  const [loading,    setLoading]      = useState(true);
  const [error,      setError]        = useState(null);
  const bottomRef                      = useRef(null);
  const inputRef                       = useRef(null);
  const pollRef                        = useRef(null);
  const knownIdsRef                    = useRef(new Set());
  const isAdmin = ['manager','super_admin'].includes(user?.role);

  // ── Fetch (silent = don't show loader, don't replace optimistic) ─
  const fetchMessages = useCallback(async (room, silent = false) => {
    if (!silent) { setLoading(true); setError(null); }
    try {
      const [msgRes, infoRes] = await Promise.all([
        api.get('/chat/messages', { params: { room, limit: 80 } }),
        api.get('/chat/room',     { params: { room } }),
      ]);
      const incoming = msgRes.data?.data || [];

      setMessages(prev => {
        if (!silent) return incoming;  // initial load — replace fully
        // During polling: merge to preserve optimistic messages
        return mergeMessages(
          prev.filter(m => !m._pending),  // drop pending; server has the real ones now
          incoming
        );
      });

      // Track known ids to detect new arrivals
      const newIds = incoming.map(m => m.id);
      const hasNew = newIds.some(id => !knownIdsRef.current.has(id));
      newIds.forEach(id => knownIdsRef.current.add(id));
      if (hasNew) setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);

      setRoomInfo(infoRes.data?.data || null);
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || err.message || 'Failed to load chat.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    clearInterval(pollRef.current);
    setMessages([]); setReplyTo(null); setError(null);
    knownIdsRef.current = new Set();
    fetchMessages(activeRoom, false);
    pollRef.current = setInterval(() => fetchMessages(activeRoom, true), 4000);
    return () => clearInterval(pollRef.current);
  }, [activeRoom, fetchMessages]);

  useEffect(() => {
    if (!loading) setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'auto' }), 80);
  }, [loading]);

  // ── Send — optimistic update ──────────────────────────────────
  const handleSend = async () => {
    const content = input.trim();
    if (!content || sending) return;
    setInput('');
    setSending(true);

    // Optimistic message shown immediately
    const optimisticId = -Date.now();
    const optimistic = {
      id:          optimisticId,
      room:        activeRoom,
      content,
      sender_id:   user?.id,
      sender_role: user?.role,
      sender_name: user?.firstname
        ? `${user.firstname} ${user.lastname}`
        : user?.email?.split('@')[0] || 'You',
      created_at:  new Date().toISOString(),
      is_deleted:  false,
      pinned:      false,
      reply_to_id: replyTo?.id || null,
      reply_preview: replyTo?.content || null,
      _pending:    true,
    };
    setMessages(prev => [...prev, optimistic]);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    setReplyTo(null);

    try {
      const { data } = await api.post('/chat/messages', {
        room:        activeRoom,
        content,
        reply_to_id: replyTo?.id || null,
      });
      const realMsg = data.data;
      // Replace optimistic with real message
      setMessages(prev => prev.map(m => m.id === optimisticId ? realMsg : m));
      knownIdsRef.current.add(realMsg.id);
    } catch (err) {
      // Remove optimistic on error
      setMessages(prev => prev.filter(m => m.id !== optimisticId));
      toast.error(err.response?.data?.message || 'Failed to send message.');
      setInput(content);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleDelete = async (msgId) => {
    setMessages(prev => prev.map(m => m.id === msgId ? { ...m, is_deleted: true, content: '[Message deleted]' } : m));
    try {
      await api.delete(`/chat/messages/${msgId}`);
    } catch {
      toast.error('Failed to delete.');
      fetchMessages(activeRoom, true); // revert
    }
  };

  const handlePin = async (msg) => {
    try {
      await api.patch(`/chat/messages/${msg.id}/pin`, { pinned: !msg.pinned });
      fetchMessages(activeRoom, true);
      toast.success(msg.pinned ? 'Unpinned.' : 'Pinned!');
    } catch { toast.error('Failed to pin.'); }
  };

  const handleLock = async (locked) => {
    try {
      await api.patch(`/chat/rooms/${activeRoom}/lock`, { locked });
      fetchMessages(activeRoom, true);
      toast.success(locked ? 'Room locked.' : 'Room unlocked.');
    } catch { toast.error('Failed.'); }
  };

  const handleAnnounce = async (content) => {
    if (!content?.trim()) return;
    try {
      await api.post('/chat/announce', { room: activeRoom, content });
      fetchMessages(activeRoom, true);
      toast.success('Announcement broadcast.');
    } catch { toast.error('Failed to broadcast.'); }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const isLocked = roomInfo?.room?.locked;
  const canType  = isAdmin || !isLocked;
  const pinned   = roomInfo?.pinned;

  return (
    <DashboardLayout title="Community Chat">
      <div className="flex gap-4 h-[calc(100vh-9rem)]">

        {/* Sidebar */}
        <div className="hidden md:flex w-52 flex-shrink-0 flex-col gap-3">
          <div className="card p-3 flex-shrink-0">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1 mb-2">Channels</p>
            {ROOMS.map(r => (
              <button key={r.id} onClick={() => setActiveRoom(r.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left mb-0.5
                  ${activeRoom === r.id ? 'bg-navy-800 text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-navy-900'}`}>
                <span>{r.icon}</span>
                <div className="min-w-0">
                  <div className="truncate">{r.label}</div>
                  <div className={`text-[10px] truncate ${activeRoom === r.id ? 'text-gray-300' : 'text-gray-400'}`}>{r.desc}</div>
                </div>
                {activeRoom === r.id && isLocked && <Lock size={10} className="ml-auto text-red-400"/>}
              </button>
            ))}
          </div>
          <div className="card p-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Rules</p>
            <ul className="text-[11px] text-gray-500 space-y-1.5">
              <li>✅ Be respectful</li><li>✅ Investment topics</li>
              <li>❌ No spam</li><li>❌ No personal info</li>
            </ul>
          </div>
        </div>

        {/* Chat */}
        <div className="flex-1 card flex flex-col overflow-hidden min-w-0">
          {/* Header */}
          <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">{ROOMS.find(r => r.id === activeRoom)?.icon}</span>
              <div>
                <h3 className="font-display font-bold text-navy-900 text-base leading-none">
                  #{ROOMS.find(r => r.id === activeRoom)?.label}
                </h3>
                <p className={`text-[11px] mt-0.5 ${isLocked ? 'text-red-500' : 'text-gray-400'}`}>
                  {isLocked ? '🔒 Locked by admin' : `${messages.filter(m => !m._pending).length} messages`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"/>
              <span className="text-xs text-gray-400">Live</span>
            </div>
          </div>

          {isAdmin && <AdminBar roomInfo={roomInfo} onLock={handleLock} onAnnounce={handleAnnounce}/>}

          {pinned && (
            <div className="mx-4 mt-3 px-3 py-2 bg-gold-500/5 border border-gold-500/20 rounded-xl flex items-start gap-2 flex-shrink-0">
              <Pin size={13} className="text-gold-500 mt-0.5"/>
              <div><p className="text-[10px] font-bold text-gold-600 uppercase mb-0.5">Pinned</p>
              <p className="text-xs text-navy-800">{pinned.content}</p></div>
            </div>
          )}
          {roomInfo?.room?.announcement && (
            <div className="mx-4 mt-2 px-3 py-2 bg-navy-50 border border-navy-200 rounded-xl flex items-start gap-2 flex-shrink-0">
              <Megaphone size={13} className="text-navy-600 mt-0.5"/>
              <p className="text-xs text-navy-800">{roomInfo.room.announcement}</p>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto py-3">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <div className="w-8 h-8 border-2 border-navy-800 border-t-gold-500 rounded-full animate-spin"/>
                <p className="text-sm text-gray-400">Loading messages…</p>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 px-8 text-center">
                <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center">
                  <AlertCircle size={28} className="text-red-400"/>
                </div>
                <div>
                  <p className="font-semibold text-navy-900 mb-1">Chat unavailable</p>
                  <p className="text-sm text-gray-500 mb-1">{error}</p>
                  <p className="text-xs text-gray-400">
                    Run <code className="bg-gray-100 px-1 rounded">002_chat.sql</code> in Supabase SQL Editor first.
                  </p>
                </div>
                <button onClick={() => fetchMessages(activeRoom)} className="btn-primary text-sm px-5 py-2">Retry</button>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center px-8">
                <div className="text-5xl">{ROOMS.find(r => r.id === activeRoom)?.icon}</div>
                <div>
                  <p className="font-display font-bold text-navy-900 text-lg mb-1">No messages yet</p>
                  <p className="text-sm text-gray-400">{canType ? `Start the conversation in #${ROOMS.find(r => r.id === activeRoom)?.label}` : 'This room is locked.'}</p>
                </div>
              </div>
            ) : (
              <div>
                {messages.map(msg => (
                  <MessageBubble key={msg.id} msg={msg}
                    currentUser={user} isAdmin={isAdmin}
                    onDelete={handleDelete} onPin={handlePin} onReply={setReplyTo}/>
                ))}
                <div ref={bottomRef} className="h-2"/>
              </div>
            )}
          </div>

          {/* Reply bar */}
          <AnimatePresence>
            {replyTo && (
              <motion.div initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }}
                exit={{ height:0, opacity:0 }} transition={{ duration:0.2 }}
                className="mx-4 px-3 py-2 bg-navy-50 border-l-2 border-navy-600 rounded-lg flex items-center justify-between flex-shrink-0">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-navy-700 mb-0.5">↩ Replying to {replyTo.sender_name}</p>
                  <p className="text-xs text-gray-500 truncate">{replyTo.content}</p>
                </div>
                <button onClick={() => setReplyTo(null)} className="text-gray-400 hover:text-navy-700 ml-2"><X size={15}/></button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Input */}
          <div className="px-4 py-3 border-t border-gray-100 flex-shrink-0">
            {!canType ? (
              <div className="flex items-center justify-center gap-2 py-2.5 text-gray-400 bg-gray-50 rounded-xl">
                <Lock size={15}/><span className="text-sm">Room locked — only admins can post.</span>
              </div>
            ) : (
              <div className="flex items-end gap-2">
                <div className="flex-1 relative">
                  <textarea ref={inputRef} value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={`Message #${ROOMS.find(r => r.id === activeRoom)?.label}…  (Enter to send)`}
                    rows={1} maxLength={2000}
                    className="w-full resize-none px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-navy-700 focus:ring-1 focus:ring-navy-700 text-sm text-navy-900 placeholder:text-gray-400 transition-all leading-relaxed"
                    style={{ maxHeight:'100px' }}
                    onInput={e => { e.target.style.height='auto'; e.target.style.height=Math.min(e.target.scrollHeight,100)+'px'; }}/>
                  {input.length > 1800 && <span className="absolute right-3 bottom-2 text-[10px] text-red-400">{input.length}/2000</span>}
                </div>
                <button onClick={handleSend} disabled={sending || !input.trim()}
                  className="w-10 h-10 bg-navy-800 text-white rounded-xl flex items-center justify-center hover:bg-navy-700 transition-colors disabled:opacity-40 flex-shrink-0 mb-0.5">
                  {sending
                    ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                    : <Send size={16}/>}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}