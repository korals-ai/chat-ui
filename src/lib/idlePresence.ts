export type PrewarmTrigger = "visible_input" | "post_idle_input";

export const EMBEDDED_FRAME_INPUT_EVENT = "embedded-frame-input";

const RETURN_INPUT_WINDOW_MS = 10_000;

interface PresenceEffects {
  sendPresence(): void;
  hasPausedSessions(): boolean;
  reconnectPaused(): void;
  probeParked(): void;
  resumeBackgroundPolls(): void;
  prewarm(trigger: PrewarmTrigger): void;
}

let effects: PresenceEffects | null = null;
let returnedAt: number | null = null;
let backgroundParked = false;
let humanInputs = 0;

export function installEffects(fx: PresenceEffects | null): void {
  effects = fx;
}

export function humanInputCount(): number {
  return humanInputs;
}

export function noteHumanInput(): void {
  humanInputs += 1;
  const returned =
    returnedAt !== null && Date.now() - returnedAt <= RETURN_INPUT_WINDOW_MS;
  returnedAt = null;
  const wasBackgroundParked = backgroundParked;
  backgroundParked = false;
  const fx = effects;
  if (!fx) return;
  fx.sendPresence();
  if (fx.hasPausedSessions()) {
    fx.reconnectPaused();
    wake(fx);
    return;
  }
  if (wasBackgroundParked) {
    wake(fx);
    return;
  }
  if (returned) fx.prewarm("visible_input");
}

function wake(fx: PresenceEffects): void {
  fx.resumeBackgroundPolls();
  fx.prewarm("post_idle_input");
}

export function noteVisible(): void {
  returnedAt = Date.now();
  effects?.probeParked();
}

export function noteBackgroundParked(humanInputsAtSend: number): void {
  if (humanInputsAtSend !== humanInputs) return;
  backgroundParked = true;
}

export function backgroundPollsHeld(): boolean {
  return backgroundParked || (effects?.hasPausedSessions() ?? false);
}

export function shouldPollNow(): boolean {
  return document.visibilityState === "visible" && !backgroundPollsHeld();
}

export function __resetForTests(): void {
  effects = null;
  returnedAt = null;
  backgroundParked = false;
  humanInputs = 0;
}
