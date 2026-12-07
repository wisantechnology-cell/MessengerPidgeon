import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Shield,
  Megaphone,
  Users,
  ShoppingBag,
  Sparkles,
  Ghost,
  BadgeCheck,
  Ban,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Send,
  AlertTriangle,
  PartyPopper,
  Info,
  Wrench,
  Trophy,
  Search,
  Radio,
  MessageSquare,
  BellRing,
} from 'lucide-react';
import {
  db,
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
} from '../firebase';
import { GlobalAnnouncement, MaintenanceState, UserProfile } from '../types';

interface SecretAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminToken: string | null;
  currentUser: UserProfile;
  onUpdateCurrentUser: (updated: Partial<UserProfile>) => void;
  onSystemStateSynced?: (state: {
    globalAnnouncement: GlobalAnnouncement | null;
    maintenanceMode: MaintenanceState;
    verifiedUsers: Record<string, boolean>;
  }) => void;
  onTriggerLocalEffect?: (effect: 'confetti' | 'hearts' | 'fireworks' | 'stars', label?: string) => void;
}

interface DirectoryUser {
  id: string;
  name: string;
  username: string;
  phone: string;
  avatarUrl?: string;
  gamePoints?: number;
  isVerified?: boolean;
}

interface DirectoryProduct {
  id: string;
  title: string;
  price: number;
  sellerName: string;
  sellerId: string;
  imageUrl?: string;
}

interface DirectoryChat {
  id: string;
  name: string;
  type: string;
  lastMessageText?: string;
}

interface ServerStats {
  onlineSockets: number;
  activeRooms: number;
  activeCalls: number;
  pushDevices: number;
  serverAccounts: number;
  bannedCount: number;
  verifiedCount: number;
}

interface BannedEntry {
  userId: string;
  name?: string;
  phone?: string;
  reason: string;
  bannedAt: number;
}

type AdminTab = 'broadcast' | 'users' | 'moderation' | 'powers';

const ALL_SECRET_ACHIEVEMENTS = [
  'Primer Chat',
  'Maestro de Juegos',
  'Creador de Stickers',
  'Leyenda PidgeX',
  'Súper Conectado',
  'Vendedor Estrella',
  'Insignia Dorada',
];

export const SecretAdminModal: React.FC<SecretAdminModalProps> = ({
  isOpen,
  onClose,
  adminToken,
  currentUser,
  onUpdateCurrentUser,
  onSystemStateSynced,
  onTriggerLocalEffect,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('broadcast');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Server overview state
  const [stats, setStats] = useState<ServerStats | null>(null);
  const [activeAnnouncement, setActiveAnnouncement] = useState<GlobalAnnouncement | null>(null);
  const [maintenance, setMaintenance] = useState<MaintenanceState>({
    enabled: false,
    message: 'PidgeX está en mantenimiento breve. Vuelve en unos minutos.',
    updatedAt: 0,
  });
  const [bannedMap, setBannedMap] = useState<Record<string, BannedEntry>>({});
  const [verifiedMap, setVerifiedMap] = useState<Record<string, boolean>>({});

  // Broadcast form
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastLevel, setBroadcastLevel] = useState<'info' | 'alert' | 'celebration'>('info');
  const [broadcastPush, setBroadcastPush] = useState(true);
  const [maintenanceInput, setMaintenanceInput] = useState('PidgeX está en mantenimiento breve. Vuelve en unos minutos.');

  // Directory state
  const [usersList, setUsersList] = useState<DirectoryUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [productsList, setProductsList] = useState<DirectoryProduct[]>([]);
  const [chatsList, setChatsList] = useState<DirectoryChat[]>([]);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  const flash = useCallback((type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  const adminFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'pidgex',
        ...((init.headers as Record<string, string>) || {}),
      };
      if (adminToken) {
        headers.Authorization = `Bearer ${adminToken}`;
      }
      const res = await fetch(url, {
        ...init,
        credentials: 'same-origin',
        headers,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Operación rechazada por el servidor.');
      }
      return data;
    },
    [adminToken]
  );

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const overview = await adminFetch('/api/admin/overview', { method: 'GET' });
      setStats(overview.stats || null);
      setActiveAnnouncement(overview.globalAnnouncement || null);
      if (overview.maintenanceMode) {
        setMaintenance(overview.maintenanceMode);
        setMaintenanceInput(overview.maintenanceMode.message || '');
      }
      const nextBanned: Record<string, BannedEntry> = {};
      if (Array.isArray(overview.bannedUsers)) {
        overview.bannedUsers.forEach((b: BannedEntry) => {
          if (b?.userId) nextBanned[b.userId] = b;
        });
      }
      setBannedMap(nextBanned);
      setVerifiedMap(overview.verifiedUsers || {});

      onSystemStateSynced?.({
        globalAnnouncement: overview.globalAnnouncement || null,
        maintenanceMode: overview.maintenanceMode || {
          enabled: false,
          message: '',
          updatedAt: 0,
        },
        verifiedUsers: overview.verifiedUsers || {},
      });

      // Load Firestore directory (users, marketplace products, chats)
      try {
        const [usersSnap, productsSnap, chatsSnap] = await Promise.all([
          getDocs(collection(db, 'users')),
          getDocs(collection(db, 'marketplaceProducts')),
          getDocs(collection(db, 'chats')),
        ]);

        const uList: DirectoryUser[] = [];
        usersSnap.forEach((d) => {
          const data = d.data() as any;
          uList.push({
            id: d.id,
            name: data.name || 'Usuario',
            username: data.username || '@usuario',
            phone: data.phone || '',
            avatarUrl: data.avatarUrl || '',
            gamePoints: Number(data.gamePoints || 0),
            isVerified: Boolean(data.isVerified || overview.verifiedUsers?.[d.id]),
          });
        });
        setUsersList(uList);

        const pList: DirectoryProduct[] = [];
        productsSnap.forEach((d) => {
          const data = d.data() as any;
          pList.push({
            id: d.id,
            title: data.title || 'Producto sin título',
            price: Number(data.price || 0),
            sellerName: data.sellerName || 'Vendedor',
            sellerId: data.sellerId || '',
            imageUrl: data.imageUrl || '',
          });
        });
        setProductsList(pList);

        const cList: DirectoryChat[] = [];
        chatsSnap.forEach((d) => {
          const data = d.data() as any;
          cList.push({
            id: d.id,
            name: data.name || d.id,
            type: data.type || 'direct',
            lastMessageText: data.lastMessageText || '',
          });
        });
        setChatsList(cList);
      } catch (err) {
        console.warn('Directory load notice:', err);
      }
    } catch (err: any) {
      flash('err', err?.message || 'No se pudo cargar la bóveda de control.');
    } finally {
      setLoading(false);
    }
  }, [adminFetch, flash, onSystemStateSynced]);

  useEffect(() => {
    if (isOpen) {
      loadAllData();
    }
  }, [isOpen, loadAllData]);

  if (!isOpen) return null;

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastText.trim()) return;
    setBusyActionId('broadcast');
    try {
      const res = await adminFetch('/api/admin/broadcast', {
        method: 'POST',
        body: JSON.stringify({
          text: broadcastText.trim(),
          level: broadcastLevel,
          authorName: currentUser.name || 'PidgeX',
          sendPush: broadcastPush,
        }),
      });
      setActiveAnnouncement(res.announcement);
      setBroadcastText('');
      flash(
        'ok',
        broadcastPush
          ? `Anuncio publicado a todos (+${res.pushSent || 0} notificaciones push).`
          : 'Anuncio global publicado en vivo.'
      );
    } catch (err: any) {
      flash('err', err?.message || 'No se pudo enviar el anuncio.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleClearBroadcast = async () => {
    setBusyActionId('clear_broadcast');
    try {
      await adminFetch('/api/admin/broadcast', { method: 'DELETE' });
      setActiveAnnouncement(null);
      flash('ok', 'Anuncio global eliminado.');
    } catch (err: any) {
      flash('err', err?.message || 'Error al quitar el anuncio.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleGlobalEffect = async (effect: 'confetti' | 'hearts' | 'fireworks' | 'stars', label: string) => {
    setBusyActionId(`effect_${effect}`);
    try {
      await adminFetch('/api/admin/effect', {
        method: 'POST',
        body: JSON.stringify({ effect, label }),
      });
      onTriggerLocalEffect?.(effect, label);
      flash('ok', `Efecto global "${label}" enviado a todos los usuarios conectados.`);
    } catch (err: any) {
      flash('err', err?.message || 'Error al activar el efecto.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleToggleMaintenance = async (nextEnabled: boolean) => {
    setBusyActionId('maintenance');
    try {
      const res = await adminFetch('/api/admin/maintenance', {
        method: 'POST',
        body: JSON.stringify({
          enabled: nextEnabled,
          message: maintenanceInput.trim() || 'PidgeX está en mantenimiento breve.',
        }),
      });
      setMaintenance(res.maintenanceMode);
      flash(
        'ok',
        nextEnabled
          ? 'Modo Mantenimiento ACTIVADO para cuentas normales (tú mantienes acceso total).'
          : 'Modo Mantenimiento desactivado.'
      );
    } catch (err: any) {
      flash('err', err?.message || 'Error al cambiar el modo mantenimiento.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleToggleBan = async (target: DirectoryUser) => {
    const currentlyBanned = Boolean(bannedMap[target.id]);
    setBusyActionId(`ban_${target.id}`);
    try {
      const res = await adminFetch('/api/admin/ban', {
        method: 'POST',
        body: JSON.stringify({
          userId: target.id,
          banned: !currentlyBanned,
          name: target.name,
          phone: target.phone,
          reason: 'Acceso suspendido por moderación de PidgeX.',
        }),
      });
      const nextMap: Record<string, BannedEntry> = {};
      (res.bannedUsers || []).forEach((b: BannedEntry) => {
        if (b?.userId) nextMap[b.userId] = b;
      });
      setBannedMap(nextMap);
      try {
        await setDoc(doc(db, 'users', target.id), { isBanned: !currentlyBanned }, { merge: true });
      } catch {}
      flash(
        'ok',
        !currentlyBanned
          ? `${target.name} fue suspendido en tiempo real.`
          : `${target.name} fue reactivado.`
      );
    } catch (err: any) {
      flash('err', err?.message || 'No se pudo actualizar la suspensión.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleToggleVerify = async (target: DirectoryUser) => {
    const currentlyVerified = Boolean(verifiedMap[target.id] || target.isVerified);
    setBusyActionId(`verify_${target.id}`);
    try {
      const res = await adminFetch('/api/admin/verify-user', {
        method: 'POST',
        body: JSON.stringify({
          userId: target.id,
          verified: !currentlyVerified,
        }),
      });
      setVerifiedMap(res.verifiedUsers || {});
      setUsersList((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, isVerified: !currentlyVerified } : u))
      );
      try {
        await setDoc(doc(db, 'users', target.id), { isVerified: !currentlyVerified }, { merge: true });
      } catch {}
      if (target.id === currentUser.id) {
        onUpdateCurrentUser({ isVerified: !currentlyVerified });
      }
      flash(
        'ok',
        !currentlyVerified
          ? `Insignia oficial otorgada a ${target.name}.`
          : `Insignia retirada de ${target.name}.`
      );
    } catch (err: any) {
      flash('err', err?.message || 'No se pudo cambiar la verificación.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleGiftPoints = async (target: DirectoryUser, amount: number) => {
    setBusyActionId(`pts_${target.id}`);
    try {
      const nextPts = (target.gamePoints || 0) + amount;
      await setDoc(doc(db, 'users', target.id), { gamePoints: nextPts }, { merge: true });
      setUsersList((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, gamePoints: nextPts } : u))
      );
      if (target.id === currentUser.id) {
        onUpdateCurrentUser({ gamePoints: nextPts });
      }
      flash('ok', `+${amount.toLocaleString()} puntos otorgados a ${target.name}.`);
    } catch {
      flash('err', 'No se pudieron actualizar los puntos.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDeleteUserAccount = async (target: DirectoryUser) => {
    if (target.id === currentUser.id) {
      flash('err', 'No puedes eliminar tu propia cuenta desde aquí.');
      return;
    }
    setBusyActionId(`deluser_${target.id}`);
    try {
      await Promise.allSettled([
        deleteDoc(doc(db, 'users', target.id)),
        deleteDoc(doc(db, 'accountCredentials', target.id)),
        deleteDoc(doc(db, 'userStates', target.id)),
      ]);
      setUsersList((prev) => prev.filter((u) => u.id !== target.id));
      flash('ok', `Cuenta de ${target.name} eliminada permanentemente.`);
    } catch {
      flash('err', 'Error al eliminar la cuenta.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDeleteProduct = async (prod: DirectoryProduct) => {
    setBusyActionId(`prod_${prod.id}`);
    try {
      await deleteDoc(doc(db, 'marketplaceProducts', prod.id));
      setProductsList((prev) => prev.filter((p) => p.id !== prod.id));
      flash('ok', `Publicación "${prod.title}" eliminada del Marketplace.`);
    } catch {
      flash('err', 'No se pudo eliminar el producto.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDeleteCloudChat = async (chatItem: DirectoryChat) => {
    setBusyActionId(`chat_${chatItem.id}`);
    try {
      await deleteDoc(doc(db, 'chats', chatItem.id));
      setChatsList((prev) => prev.filter((c) => c.id !== chatItem.id));
      flash('ok', `Sala "${chatItem.name}" eliminada.`);
    } catch {
      flash('err', 'No se pudo eliminar la sala.');
    } finally {
      setBusyActionId(null);
    }
  };

  const filteredUsers = usersList.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.trim().toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q) ||
      u.id.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Centro de Control Privado"
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-3xl bg-[#0c1018] border border-amber-500/30 shadow-2xl shadow-black/80 text-slate-100 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-gradient-to-r from-[#131926] via-[#171d2c] to-[#1a1510] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
                Bóveda de Control Privado
              </h2>
              <p className="text-xs text-amber-300/80 truncate">
                Acceso exclusivo invisible para cuentas normales · Sesión verificada en servidor
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadAllData}
              disabled={loading}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 cursor-pointer transition"
              title="Actualizar datos en vivo"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 cursor-pointer transition"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Telemetry Summary Strip */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-3 bg-[#0f1420] border-b border-white/10 shrink-0">
            <div className="rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Conectados</span>
              <span className="text-lg font-black text-emerald-400 tabular-nums">{stats.onlineSockets}</span>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Usuarios Totales</span>
              <span className="text-lg font-black text-sky-400 tabular-nums">{usersList.length}</span>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Dispositivos Push</span>
              <span className="text-lg font-black text-amber-300 tabular-nums">{stats.pushDevices}</span>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Suspendidos</span>
              <span className="text-lg font-black text-rose-400 tabular-nums">{Object.keys(bannedMap).length}</span>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/10 bg-[#0d121c] overflow-x-auto shrink-0">
          {[
            { id: 'broadcast', label: 'Anuncios y Sistema', icon: <Megaphone className="w-4 h-4" /> },
            { id: 'users', label: `Usuarios (${usersList.length})`, icon: <Users className="w-4 h-4" /> },
            { id: 'moderation', label: 'Moderación Global', icon: <ShoppingBag className="w-4 h-4" /> },
            { id: 'powers', label: 'Superpoderes', icon: <Sparkles className="w-4 h-4" /> },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Inline Feedback Toast */}
        {feedback && (
          <div
            className={`mx-5 mt-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border shrink-0 ${
              feedback.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/15 border-red-500/40 text-red-300'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1: GLOBAL BROADCAST, LIVE EFFECTS & MAINTENANCE */}
          {activeTab === 'broadcast' && (
            <div className="space-y-5">
              {/* Global Announcement Composer */}
              <form
                onSubmit={handleSendBroadcast}
                className="rounded-2xl bg-[#131926] border border-white/10 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Radio className="w-4 h-4 text-amber-400" />
                    Anuncio Global en Vivo (para TODOS los usuarios)
                  </h3>
                  {activeAnnouncement && (
                    <button
                      type="button"
                      onClick={handleClearBroadcast}
                      disabled={busyActionId === 'clear_broadcast'}
                      className="px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-semibold cursor-pointer"
                    >
                      Quitar aviso activo
                    </button>
                  )}
                </div>

                {activeAnnouncement && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-xs text-amber-200">
                    <span className="font-bold">Aviso visible actualmente:</span> {activeAnnouncement.text}
                  </div>
                )}

                <textarea
                  value={broadcastText}
                  onChange={(e) => setBroadcastText(e.target.value)}
                  maxLength={280}
                  rows={2}
                  placeholder="Escribe un mensaje oficial que aparecerá en la pantalla de todos en tiempo real..."
                  className="w-full rounded-xl bg-[#0c1018] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/60 resize-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {[
                      { id: 'info', label: 'Info', icon: <Info className="w-3.5 h-3.5" /> },
                      { id: 'alert', label: 'Alerta', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
                      { id: 'celebration', label: 'Fiesta', icon: <PartyPopper className="w-3.5 h-3.5" /> },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBroadcastLevel(opt.id as any)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition ${
                          broadcastLevel === opt.id
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                            : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.icon}
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={broadcastPush}
                      onChange={(e) => setBroadcastPush(e.target.checked)}
                      className="rounded accent-amber-500"
                    />
                    <BellRing className="w-3.5 h-3.5 text-amber-400" />
                    <span>También enviar Push</span>
                  </label>

                  <button
                    type="submit"
                    disabled={!broadcastText.trim() || busyActionId === 'broadcast'}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Transmitir a todos</span>
                  </button>
                </div>
              </form>

              {/* Global Live Visual Effects */}
              <div className="rounded-2xl bg-[#131926] border border-white/10 p-4 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  Lanzar Efecto Global en Tiempo Real
                </h3>
                <p className="text-xs text-slate-400">
                  Dispara una lluvia animada instantánea en la pantalla de todas las personas conectadas ahora mismo.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: 'confetti', emoji: '🎉', label: 'Confeti' },
                    { id: 'hearts', emoji: '💖', label: 'Corazones' },
                    { id: 'fireworks', emoji: '🎆', label: 'Fuegos' },
                    { id: 'stars', emoji: '✨', label: 'Estrellas' },
                  ].map((eff) => (
                    <button
                      key={eff.id}
                      type="button"
                      disabled={busyActionId === `effect_${eff.id}`}
                      onClick={() => handleGlobalEffect(eff.id as any, eff.label)}
                      className="py-3 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
                    >
                      <span className="text-base">{eff.emoji}</span>
                      <span>{eff.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Maintenance Mode */}
              <div className="rounded-2xl bg-[#131926] border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-rose-400" />
                      Modo Mantenimiento Global
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Bloquea temporalmente la app para cuentas normales mientras tu cuenta sigue entrando sin restricciones.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyActionId === 'maintenance'}
                    onClick={() => handleToggleMaintenance(!maintenance.enabled)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition shrink-0 ${
                      maintenance.enabled
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-rose-600 hover:bg-rose-500 text-white'
                    }`}
                  >
                    {maintenance.enabled ? 'Desactivar mantenimiento' : 'Activar mantenimiento'}
                  </button>
                </div>

                <input
                  type="text"
                  value={maintenanceInput}
                  onChange={(e) => setMaintenanceInput(e.target.value)}
                  maxLength={220}
                  placeholder="Mensaje que verán las cuentas normales durante el mantenimiento..."
                  className="w-full rounded-xl bg-[#0c1018] border border-white/10 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-400/50"
                />
              </div>
            </div>
          )}

          {/* TAB 2: USERS DIRECTORY & ACTIONS */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Buscar por nombre, usuario o teléfono..."
                  className="w-full rounded-xl bg-[#131926] border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                />
              </div>

              <div className="space-y-2.5">
                {filteredUsers.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-8">No se encontraron cuentas.</p>
                ) : (
                  filteredUsers.map((u) => {
                    const isBanned = Boolean(bannedMap[u.id]);
                    const isVerified = Boolean(verifiedMap[u.id] || u.isVerified);
                    const isMe = u.id === currentUser.id;
                    return (
                      <div
                        key={u.id}
                        className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isBanned
                            ? 'bg-rose-950/25 border-rose-500/35'
                            : 'bg-[#131926] border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={u.avatarUrl || '/assets/aistudio/Logo_de_PidgeX_5e3aa7b3.PNG'}
                            alt={u.name}
                            className="w-11 h-11 rounded-full object-cover border border-white/15 shrink-0 bg-slate-800"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-bold text-white truncate">{u.name}</span>
                              {isVerified && <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />}
                              {isMe && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                                  Tú
                                </span>
                              )}
                              {isBanned && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300">
                                  Suspendido
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 truncate">
                              {u.username} · {u.phone || 'Sin teléfono'} · {(u.gamePoints || 0).toLocaleString()} pts
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                          <button
                            type="button"
                            disabled={busyActionId === `verify_${u.id}`}
                            onClick={() => handleToggleVerify(u)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition ${
                              isVerified
                                ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                                : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                            }`}
                            title="Otorgar o quitar insignia verificada"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" />
                            <span>{isVerified ? 'Verificado' : 'Verificar'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={busyActionId === `pts_${u.id}`}
                            onClick={() => handleGiftPoints(u, 1000)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                            title="Regalar 1,000 puntos de juego"
                          >
                            <Trophy className="w-3.5 h-3.5" />
                            <span>+1k</span>
                          </button>

                          {!isMe && (
                            <>
                              <button
                                type="button"
                                disabled={busyActionId === `ban_${u.id}`}
                                onClick={() => handleToggleBan(u)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                                  isBanned
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30'
                                }`}
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>{isBanned ? 'Reactivar' : 'Suspender'}</span>
                              </button>

                              <button
                                type="button"
                                disabled={busyActionId === `deluser_${u.id}`}
                                onClick={() => handleDeleteUserAccount(u)}
                                className="p-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/35 text-red-400 border border-red-500/30 cursor-pointer"
                                title="Eliminar cuenta permanentemente"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 3: MARKETPLACE & CHATS MODERATION */}
          {activeTab === 'moderation' && (
            <div className="space-y-5">
              {/* Marketplace listings */}
              <div className="rounded-2xl bg-[#131926] border border-white/10 p-4 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-amber-400" />
                  Publicaciones del Marketplace ({productsList.length})
                </h3>
                {productsList.length === 0 ? (
                  <p className="text-xs text-slate-400">No hay productos publicados en este momento.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {productsList.map((prod) => (
                      <div
                        key={prod.id}
                        className="rounded-xl bg-[#0c1018] border border-white/10 p-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {prod.imageUrl ? (
                            <img
                              src={prod.imageUrl}
                              alt={prod.title}
                              className="w-10 h-10 rounded-lg object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                              <ShoppingBag className="w-4 h-4 text-slate-500" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{prod.title}</p>
                            <p className="text-[11px] text-slate-400 truncate">
                              ${prod.price.toLocaleString()} · Vendedor: {prod.sellerName}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busyActionId === `prod_${prod.id}`}
                          onClick={() => handleDeleteProduct(prod)}
                          className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Borrar</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cloud Chats & Groups */}
              <div className="rounded-2xl bg-[#131926] border border-white/10 p-4 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-sky-400" />
                  Salas y Grupos en la Nube ({chatsList.length})
                </h3>
                {chatsList.length === 0 ? (
                  <p className="text-xs text-slate-400">No hay salas registradas.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {chatsList.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl bg-[#0c1018] border border-white/10 p-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {c.name}{' '}
                            <span className="text-[10px] font-normal text-sky-400">
                              ({c.type === 'group' ? 'Grupo' : 'Chat'})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {c.lastMessageText || 'Sin mensajes recientes'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busyActionId === `chat_${c.id}`}
                          onClick={() => handleDeleteCloudChat(c)}
                          className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: PERSONAL SECRET SUPERPOWERS */}
          {activeTab === 'powers' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Ghost Mode */}
              <div className="rounded-2xl bg-[#131926] border border-white/10 p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Ghost className="w-4 h-4 text-purple-400" />
                    <span>Modo Fantasma (Invisible)</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Navega por PidgeX sin aparecer en línea y sin delatar tu actividad a otros usuarios.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !currentUser.stealthGhostMode;
                    onUpdateCurrentUser({
                      stealthGhostMode: next,
                      status: next ? 'offline' : 'online',
                    });
                    flash('ok', next ? 'Modo Fantasma activado (ahora eres invisible).' : 'Modo Fantasma desactivado.');
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                    currentUser.stealthGhostMode
                      ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/25'
                      : 'bg-white/10 hover:bg-white/15 text-slate-200'
                  }`}
                >
                  {currentUser.stealthGhostMode ? 'Modo Fantasma ACTIVO (Desactivar)' : 'Activar Modo Fantasma'}
                </button>
              </div>

              {/* Own Verified Badge */}
              <div className="rounded-2xl bg-[#131926] border border-white/10 p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <BadgeCheck className="w-4 h-4 text-sky-400" />
                    <span>Insignia Oficial Verificada</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Activa o esconde el sello oficial azul en tu perfil cuando quieras mantener perfil bajo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleToggleVerify({
                      id: currentUser.id,
                      name: currentUser.name,
                      username: currentUser.username,
                      phone: currentUser.phone,
                      isVerified: Boolean(currentUser.isVerified || verifiedMap[currentUser.id]),
                    })
                  }
                  className={`w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                    currentUser.isVerified || verifiedMap[currentUser.id]
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-white/10 hover:bg-white/15 text-slate-200'
                  }`}
                >
                  {currentUser.isVerified || verifiedMap[currentUser.id]
                    ? 'Insignia ACTIVA (Ocultar)'
                    : 'Activar mi Insignia Oficial'}
                </button>
              </div>

              {/* Boost Own Game Points */}
              <div className="rounded-2xl bg-[#131926] border border-white/10 p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Puntos de Juego Exclusivos</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">
                    Saldo actual: <strong className="text-amber-300">{(currentUser.gamePoints || 0).toLocaleString()} pts</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextPts = (currentUser.gamePoints || 0) + 5000;
                    onUpdateCurrentUser({ gamePoints: nextPts });
                    flash('ok', '+5,000 puntos añadidos a tu cuenta.');
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer transition"
                >
                  Añadir +5,000 puntos ahora
                </button>
              </div>

              {/* Unlock All Achievements */}
              <div className="rounded-2xl bg-[#131926] border border-white/10 p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>Desbloquear Todos los Logros</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">
                    Logros actuales: <strong className="text-emerald-300">{(currentUser.achievements || []).length}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const merged = Array.from(
                      new Set([...(currentUser.achievements || []), ...ALL_SECRET_ACHIEVEMENTS])
                    );
                    onUpdateCurrentUser({ achievements: merged });
                    flash('ok', 'Todos los logros exclusivos desbloqueados.');
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer transition"
                >
                  Desbloquear colección completa
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
