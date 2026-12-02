import React, { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Video, Volume2, VolumeX } from 'lucide-react';
import { UserProfile } from '../types';
import { ringtoneManager } from '../utils/ringtoneAudio';
import { stopNativeCallRingingLoop } from '../utils/nativeNotifications';

export interface IncomingCallData {
  id: string;
  callerId: string;
  callerName: string;
  callerPhone?: string;
  callerAvatar?: string;
  isVideo?: boolean;
  isGroup?: boolean;
  chatId?: string;
}

interface IncomingCallModalProps {
  call: IncomingCallData | null;
  user?: UserProfile;
  onAccept: (call: IncomingCallData) => void;
  onDecline: (call: IncomingCallData) => void;
  isNightMode?: boolean;
}

export const IncomingCallModal: React.FC<IncomingCallModalProps> = ({
  call,
  user,
  onAccept,
  onDecline,
}) => {
  const userRef = useRef<UserProfile | undefined>(user);
  userRef.current = user;

  const [isSilenced, setIsSilenced] = useState(false);
  const [wakeFlashActive, setWakeFlashActive] = useState(false);

  const activeCallId = call?.id;
  const activeRingtoneId = user?.callRingtoneId || 'pidgex_melody';
  const activeCustomUrl = user?.customCallRingtoneUrl || '';
  const shouldWakeScreen = !user || user.wakeScreenOnCall !== false;

  // Start ringtone, continuous WhatsApp-style hardware vibration, and screen wake lock per incoming call
  useEffect(() => {
    if (!activeCallId) return;

    setIsSilenced(false);
    ringtoneManager.startIncomingCallAlert(userRef.current);

    let flashTimer: ReturnType<typeof setTimeout> | null = null;
    if (!userRef.current || userRef.current.wakeScreenOnCall !== false) {
      setWakeFlashActive(true);
      flashTimer = setTimeout(() => setWakeFlashActive(false), 900);
    }

    return () => {
      if (flashTimer) clearTimeout(flashTimer);
      ringtoneManager.stopIncomingCallAlert();
      stopNativeCallRingingLoop(activeCallId);
    };
  }, [activeCallId, activeRingtoneId, activeCustomUrl]);

  if (!call) return null;

  const handleToggleSilence = () => {
    if (!isSilenced) {
      ringtoneManager.silenceIncomingCallAlert();
      stopNativeCallRingingLoop(call.id);
      setIsSilenced(true);
    } else {
      ringtoneManager.startIncomingCallAlert(userRef.current);
      setIsSilenced(false);
    }
  };

  return (
    <div
      onPointerDown={() => ringtoneManager.unlockAudioOnGesture()}
      onClick={() => ringtoneManager.unlockAudioOnGesture()}
      className="fixed inset-0 z-50 w-full h-full flex flex-col justify-between bg-[#09121a] text-white overflow-hidden select-none animate-in fade-in duration-200"
    >
      {/* Blurred Caller Portrait Atmospheric Backdrop (WhatsApp-style depth) */}
      {call.callerAvatar && (
        <div
          className="absolute inset-0 bg-cover bg-center scale-110 blur-3xl opacity-30 pointer-events-none"
          style={{ backgroundImage: `url(${call.callerAvatar})` }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b1922]/85 via-[#09121a]/80 to-[#060b10]/95 pointer-events-none" />

      {/* Initial Screen Wake-Up Illumination Burst (visibly lights up the screen on call arrival) */}
      {shouldWakeScreen && wakeFlashActive && (
        <div className="fixed inset-0 bg-white/65 pointer-events-none z-40 transition-opacity duration-700 animate-pulse" />
      )}

      {/* Subtle Ambient Screen-On Breathing Glow */}
      {shouldWakeScreen && !isSilenced && (
        <div className="absolute inset-0 pointer-events-none z-0">
          <div
            className="absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-emerald-400/20 blur-3xl animate-pulse"
            style={{ animationDuration: '1.6s' }}
          />
        </div>
      )}

      {/* Top Section: Call Type + Caller Name */}
      <div className="relative z-10 flex flex-col items-center text-center pt-14 sm:pt-16 px-6">
        <div className="flex items-center gap-2 text-emerald-300/95 text-xs sm:text-sm font-semibold tracking-wide">
          {call.isVideo ? <Video className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
          <span>
            {call.isGroup
              ? 'Llamada grupal de PidgeX'
              : call.isVideo
              ? 'Videollamada entrante de PidgeX'
              : 'Llamada de voz de PidgeX'}
          </span>
        </div>

        <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-white max-w-md truncate">
          {call.callerName}
        </h2>

        {call.callerPhone && (
          <p className="mt-1 text-sm text-white/65 font-mono">{call.callerPhone}</p>
        )}
      </div>

      {/* Center Section: Large Caller Portrait with Vibration-Synced Sonar Ripples */}
      <div className="relative z-10 flex flex-col items-center justify-center my-auto px-6">
        <div className="relative flex items-center justify-center">
          {!isSilenced && (
            <>
              <div
                className="absolute -inset-8 rounded-full border-2 border-emerald-400/35 animate-ping pointer-events-none"
                style={{ animationDuration: '1.35s' }}
              />
              <div
                className="absolute -inset-4 rounded-full border-2 border-emerald-400/60 animate-ping pointer-events-none"
                style={{ animationDuration: '1.85s' }}
              />
            </>
          )}

          <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full overflow-hidden border-4 border-emerald-400/90 shadow-2xl shadow-emerald-950/80 relative z-10 bg-slate-800">
            {call.callerAvatar ? (
              <img
                src={call.callerAvatar}
                alt={call.callerName}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-5xl font-black text-white bg-gradient-to-tr from-blue-600 to-emerald-500">
                {call.callerName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>

        <p className="mt-8 text-sm text-white/75 font-medium">
          {isSilenced ? 'Tono silenciado' : 'Sonando...'}
        </p>
      </div>

      {/* Bottom Section: WhatsApp-Style Thumb-Reach Decline / Silence / Answer Controls */}
      <div className="relative z-10 w-full max-w-md mx-auto px-8 pb-12 sm:pb-16 flex flex-col items-center gap-6">
        <button
          type="button"
          onClick={handleToggleSilence}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 active:scale-95 text-white/90 text-xs font-semibold transition cursor-pointer backdrop-blur-md"
        >
          {isSilenced ? <VolumeX className="w-4 h-4 text-amber-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
          <span>{isSilenced ? 'Reactivar tono y vibración' : 'Silenciar'}</span>
        </button>

        <div className="w-full flex items-center justify-between px-4 sm:px-8">
          {/* Decline Button */}
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                ringtoneManager.stopIncomingCallAlert();
                stopNativeCallRingingLoop(call.id);
                onDecline(call);
              }}
              className="w-[68px] h-[68px] sm:w-[74px] sm:h-[74px] rounded-full bg-red-600 hover:bg-red-500 active:scale-95 text-white flex items-center justify-center shadow-xl shadow-red-950/70 transition-all cursor-pointer"
              title="Rechazar llamada"
            >
              <PhoneOff className="w-7 h-7 sm:w-8 sm:h-8" />
            </button>
            <span className="text-xs font-semibold text-white/85">Rechazar</span>
          </div>

          {/* Accept Button */}
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                ringtoneManager.stopIncomingCallAlert();
                stopNativeCallRingingLoop(call.id);
                try {
                  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
                  if (AudioCtx) {
                    const ctx = new AudioCtx();
                    ctx.resume().then(() => ctx.close()).catch(() => {});
                  }
                } catch {}
                onAccept(call);
              }}
              className="w-[68px] h-[68px] sm:w-[74px] sm:h-[74px] rounded-full bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-white flex items-center justify-center shadow-xl shadow-emerald-950/70 transition-all cursor-pointer animate-bounce"
              title="Contestar llamada"
            >
              {call.isVideo ? (
                <Video className="w-7 h-7 sm:w-8 sm:h-8" />
              ) : (
                <Phone className="w-7 h-7 sm:w-8 sm:h-8" />
              )}
            </button>
            <span className="text-xs font-semibold text-emerald-300">Contestar</span>
          </div>
        </div>
      </div>
    </div>
  );
};
