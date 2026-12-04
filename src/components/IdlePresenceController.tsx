import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { api } from "@/lib/api";
import {
  hasPausedSessions,
  probeAllParked,
  reconnectAllPaused,
  sendPresenceToOpenSessions,
} from "@/lib/chatSessionPool";
import * as idlePresence from "@/lib/idlePresence";
import { logger } from "@/lib/log";

const log = logger("idlePresence");

const INPUT_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "touchstart",
  "touchmove",
  idlePresence.EMBEDDED_FRAME_INPUT_EVENT,
] as const;
const INPUT_THROTTLE_MS = 500;
const INPUT_CHANNEL = "presence-input";
const INPUT_LISTENER_OPTIONS = { capture: true, passive: true } as const;

function prewarm(trigger: idlePresence.PrewarmTrigger): void {
  api.prewarmWorkspace(trigger).then(
    (r) => log.info("prewarm trigger=%s outcome=%s", trigger, r.outcome),
    (err) => log.warn("prewarm failed (advisory, not retried): %s", err),
  );
}

export function IdlePresenceController(): null {
  const queryClient = useQueryClient();

  useEffect(() => {
    idlePresence.installEffects({
      sendPresence: sendPresenceToOpenSessions,
      hasPausedSessions,
      reconnectPaused: reconnectAllPaused,
      probeParked: probeAllParked,
      resumeBackgroundPolls: () => {
        void queryClient.invalidateQueries({ queryKey: ["files"] });
        void queryClient.invalidateQueries({ queryKey: ["chats"] });
      },
      prewarm,
    });
    return () => idlePresence.installEffects(null);
  }, [queryClient]);

  useEffect(() => {
    const channel = new BroadcastChannel(INPUT_CHANNEL);
    let lastInputAt: number | null = null;
    const onInput = () => {
      const now = Date.now();
      if (lastInputAt !== null && now - lastInputAt < INPUT_THROTTLE_MS) return;
      lastInputAt = now;
      idlePresence.noteHumanInput();
      channel.postMessage("input");
    };
    const onBlur = () => {
      if (document.activeElement instanceof HTMLIFrameElement) onInput();
    };
    channel.onmessage = () => idlePresence.noteHumanInput();
    for (const type of INPUT_EVENTS)
      window.addEventListener(type, onInput, INPUT_LISTENER_OPTIONS);
    window.addEventListener("blur", onBlur);
    return () => {
      for (const type of INPUT_EVENTS)
        window.removeEventListener(type, onInput, INPUT_LISTENER_OPTIONS);
      window.removeEventListener("blur", onBlur);
      channel.close();
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") idlePresence.noteVisible();
    };
    const onPageShow = (ev: PageTransitionEvent) => {
      if (ev.persisted) idlePresence.noteVisible();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return null;
}
