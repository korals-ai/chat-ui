import { t } from "@/i18n";
import { logger } from "@/lib/log";
import { wsBase } from "@/lib/runtimeConfig";
import { tenantSubprotocols } from "@/auth/activeTenant";

const TARGET_RATE = 16000;

const log = logger("voice");

const WORKLET_SOURCE = `
class PCMWorklet extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const { targetRate, frameMs } = options.processorOptions || {};
    this.targetRate = targetRate || 16000;
    this.frameSamples = Math.round((this.targetRate * (frameMs || 20)) / 1000);
    this.outBuffer = new Int16Array(this.frameSamples);
    this.outIndex = 0;
    this.inRate = sampleRate; // AudioWorkletGlobalScope.sampleRate
    this.ratio = this.inRate / this.targetRate;
    // Cross-buffer state for the resampler. 'phase' is the fractional
    // position in input-sample space where the NEXT output sample should
    // be read. 'prev' is the last input sample of the previous buffer,
    // used as the left operand when the next output sample straddles
    // the buffer boundary.
    this.phase = 0;
    this.prev = 0;
    this.sumSq = 0;
    this.sumN = 0;
  }

  _emit() {
    const rms = this.sumN > 0 ? Math.sqrt(this.sumSq / this.sumN) : 0;
    const copy = new Int16Array(this.outBuffer);
    this.port.postMessage({ pcm: copy.buffer, rms }, [copy.buffer]);
    this.outBuffer = new Int16Array(this.frameSamples);
    this.outIndex = 0;
    this.sumSq = 0;
    this.sumN = 0;
  }

  _pushSample(sample) {
    let s = sample;
    if (s > 1) s = 1;
    else if (s < -1) s = -1;
    this.outBuffer[this.outIndex++] = s < 0 ? s * 0x8000 : s * 0x7fff;
    this.sumSq += s * s;
    this.sumN += 1;
    if (this.outIndex >= this.frameSamples) this._emit();
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const ch0 = input[0];
    const ch1 = input.length > 1 ? input[1] : null;
    if (!ch0 || ch0.length === 0) return true;

    // Mono-mix.
    const N = ch0.length;
    let mono;
    if (ch1) {
      mono = new Float32Array(N);
      for (let i = 0; i < N; i++) mono[i] = 0.5 * (ch0[i] + ch1[i]);
    } else {
      mono = ch0;
    }

    // Fast path: context rate == target rate. No interpolation.
    if (this.ratio === 1) {
      for (let i = 0; i < N; i++) this._pushSample(mono[i]);
      this.prev = mono[N - 1];
      return true;
    }

    // General linear resample. For each output sample whose phase lies
    // in [0, N), pick left = (phase < 0 ? prev : mono[floor(phase)]),
    // right = mono[floor(phase)+1] or prev-extension at boundary.
    // phase is relative to the start of THIS buffer; negative means we
    // still need to emit the interpolation that straddled the previous
    // boundary.
    let phase = this.phase;
    while (phase < N) {
      const i = Math.floor(phase);
      const frac = phase - i;
      const left = i < 0 ? this.prev : mono[i];
      const right = i + 1 < N ? mono[i + 1] : mono[N - 1];
      this._pushSample(left * (1 - frac) + right * frac);
      phase += this.ratio;
    }
    // Carry remaining phase past the end of this buffer into the next.
    this.phase = phase - N;
    this.prev = mono[N - 1];
    return true;
  }
}
registerProcessor("pcm-worklet", PCMWorklet);
`;

export interface MicCapture {
  stop: () => void;
}

interface CaptureOptions {
  onChunk: (pcm: ArrayBuffer) => void;
  onLevel?: (rms: number) => void;
  onError?: (err: Error) => void;
}

export async function captureMicPCM(opts: CaptureOptions): Promise<MicCapture> {
  let stream: MediaStream | null = null;
  let ctx: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let node: AudioWorkletNode | null = null;
  let stopped = false;

  try {
    log.info("capture: requested", {
      secureContext: window.isSecureContext,
      origin: location.origin,
      hasMediaDevices: !!navigator.mediaDevices,
    });
    if (!window.isSecureContext) {
      throw new Error(t("chatVoiceNeedsHttps", { host: location.hostname }));
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error(t("chatVoiceNoMicrophoneApi"));
    }
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    log.info("capture: mic granted", {
      tracks: stream.getAudioTracks().map((t) => ({
        label: t.label,
        enabled: t.enabled,
        muted: t.muted,
        settings: t.getSettings(),
      })),
    });
    ctx = new AudioContext({ sampleRate: TARGET_RATE });
    log.info("capture: audio context", {
      requestedRate: TARGET_RATE,
      actualRate: ctx.sampleRate,
      state: ctx.state,
    });
    const blob = new Blob([WORKLET_SOURCE], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    log.info("capture: worklet loaded");
    node = new AudioWorkletNode(ctx, "pcm-worklet", {
      numberOfInputs: 1,
      numberOfOutputs: 0,
      processorOptions: { targetRate: TARGET_RATE, frameMs: 20 },
    });
    let frames = 0;
    let bytes = 0;
    let lastLog = performance.now();
    node.port.onmessage = (ev) => {
      if (stopped) return;
      const { pcm, rms } = ev.data as { pcm: ArrayBuffer; rms: number };
      frames += 1;
      bytes += pcm.byteLength;
      const now = performance.now();
      if (now - lastLog >= 1000) {
        log.info("capture: frames", {
          framesPerSec: frames,
          bytesPerSec: bytes,
          rms: Number(rms.toFixed(4)),
        });
        frames = 0;
        bytes = 0;
        lastLog = now;
      }
      opts.onChunk(pcm);
      opts.onLevel?.(rms);
    };
    source = ctx.createMediaStreamSource(stream);
    source.connect(node);
    log.info("capture: pipeline connected");
  } catch (err) {
    log.error("capture: failed", err);
    opts.onError?.(err instanceof Error ? err : new Error(String(err)));
    stream?.getTracks().forEach((t) => t.stop());
    await ctx?.close();
    throw err;
  }

  return {
    stop() {
      if (stopped) return;
      stopped = true;
      log.info("capture: stop");
      try {
        source?.disconnect();
      } catch {
        /* ignore */
      }
      try {
        node?.disconnect();
      } catch {
        /* ignore */
      }
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    },
  };
}

export interface DictateClient {
  sendAudio: (pcm: ArrayBuffer) => void;
  stop: () => Promise<void>;
}

export interface DictateOptions {
  language?: string;
  accessToken?: string | null;
  onFinal?: (text: string) => void;
  onError?: (message: string) => void;
  onClose?: () => void;
}

function buildDictateWsUrl(chatId: string): string {
  return `${wsBase()}/transcribe/chats/${chatId}/dictate`;
}

export async function openDictateWS(
  chatId: string,
  opts: DictateOptions,
): Promise<DictateClient> {
  const url = buildDictateWsUrl(chatId);
  log.info("dictate: opening ws", url);
  const subprotocols = opts.accessToken
    ? [`bearer.${opts.accessToken}`, ...tenantSubprotocols()]
    : undefined;

  const connect = (protocols: string[] | undefined): Promise<WebSocket> => {
    const sock = new WebSocket(url, protocols);
    sock.binaryType = "arraybuffer";
    return new Promise<WebSocket>((resolve, reject) => {
      sock.onopen = () => {
        log.info("dictate: ws open");
        resolve(sock);
      };
      sock.onerror = (ev) => {
        log.error("dictate: ws error on open", ev);
        reject(new Error("dictate websocket failed to open"));
      };
    });
  };

  let ws: WebSocket;
  try {
    ws = await connect(subprotocols);
  } catch (err) {
    if (!subprotocols) throw err;
    log.warn("dictate: tokened open failed, retrying without subprotocol");
    ws = await connect(undefined);
  }

  const startMsg: Record<string, unknown> = { type: "start" };
  if (opts.language) startMsg.language = opts.language;
  log.info("dictate: start ->", startMsg);
  ws.send(JSON.stringify(startMsg));

  let audioSent = 0;
  ws.onmessage = (ev) => {
    if (typeof ev.data !== "string") return;
    try {
      const payload = JSON.parse(ev.data);
      if (payload.type === "final") {
        log.info("dictate: <- final", payload.text);
        opts.onFinal?.(payload.text || "");
      } else if (payload.type === "error") {
        log.error("dictate: <- error", payload.message);
        opts.onError?.(payload.message || "error");
      } else {
        log.info("dictate: <-", payload);
      }
    } catch {
      log.warn("dictate: non-JSON text frame", ev.data);
    }
  };
  ws.onclose = (ev) => {
    log.info("dictate: ws close", {
      code: ev.code,
      reason: ev.reason,
      wasClean: ev.wasClean,
      audioFramesSent: audioSent,
    });
    if (ev.code === 4401) {
      opts.onError?.(t("chatVoiceNotAuthorized"));
    }
    opts.onClose?.();
  };
  ws.onerror = (ev) => {
    log.error("dictate: ws error", ev);
    opts.onError?.("websocket error");
  };

  return {
    sendAudio(pcm: ArrayBuffer) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(pcm);
        audioSent += 1;
      } else {
        log.warn("dictate: drop audio, ws state=", ws.readyState);
      }
    },
    async stop() {
      log.info("dictate: stop", { audioFramesSent: audioSent });
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "stop" }));
        }
      } catch {
        /* ignore */
      }
      if (
        ws.readyState !== WebSocket.CLOSED &&
        ws.readyState !== WebSocket.CLOSING
      ) {
        await new Promise<void>((resolve) => {
          const t = setTimeout(() => {
            log.warn("dictate: stop timed out waiting for close");
            resolve();
          }, 5000);
          ws.addEventListener(
            "close",
            () => {
              clearTimeout(t);
              resolve();
            },
            { once: true },
          );
        });
      }
      try {
        ws.close();
      } catch {
        /* ignore */
      }
    },
  };
}
