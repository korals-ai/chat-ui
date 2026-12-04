import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAui } from "@assistant-ui/react";
import { AlertCircle, Loader2, Mic, Square } from "lucide-react";
import { useAuth } from "react-oidc-context";

import { Button } from "@/components/ui/Button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";
import { useCurrentChatActor } from "@/hooks/useChatActor";
import { appendToComposer } from "@/lib/appendToComposer";
import { cn } from "@/lib/utils";
import {
  captureMicPCM,
  openDictateWS,
  type DictateClient,
  type MicCapture,
} from "@/lib/voice";

const VoiceChatIdContext = createContext<string | null>(null);

export function VoiceChatIdProvider({
  chatId,
  children,
}: {
  chatId: string;
  children: React.ReactNode;
}) {
  return (
    <VoiceChatIdContext.Provider value={chatId}>
      {children}
    </VoiceChatIdContext.Provider>
  );
}

type Mode = "idle" | "starting" | "recording" | "finalizing" | "error";

interface VoiceMicButtonProps {
  chatId: string;
  onTranscript: (text: string) => void;
  className?: string;
  requireAuth?: () => boolean;
  disabled?: boolean;
}

export function VoiceMicButton({
  chatId,
  onTranscript,
  className,
  requireAuth,
  disabled = false,
}: VoiceMicButtonProps) {
  const [mode, setMode] = useState<Mode>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const captureRef = useRef<MicCapture | null>(null);
  const wsRef = useRef<DictateClient | null>(null);
  const wsFailedRef = useRef(false);
  const auth = useAuth();
  const accessToken = auth.user?.access_token ?? null;

  const stop = useCallback(async () => {
    captureRef.current?.stop();
    captureRef.current = null;
    if (wsRef.current) {
      await wsRef.current.stop();
      wsRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => void stop();
  }, [stop]);
  useEffect(() => {
    void stop();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode("idle");
  }, [chatId, stop]);

  const start = useCallback(async () => {
    setMode("starting");
    setErrorMsg(null);
    wsFailedRef.current = false;
    try {
      const ws = await openDictateWS(chatId, {
        accessToken,
        onFinal: (t) => onTranscript(t),
        onError: (m) => {
          wsFailedRef.current = true;
          setErrorMsg(m);
          setMode("error");
          void stop();
        },
      });
      wsRef.current = ws;
      const cap = await captureMicPCM({
        onChunk: (pcm) => ws.sendAudio(pcm),
        onError: (err) => {
          setErrorMsg(err.message);
          setMode("error");
          void stop();
        },
      });
      if (wsFailedRef.current) {
        cap.stop();
        return;
      }
      captureRef.current = cap;
      setMode("recording");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not start microphone.";
      setErrorMsg(msg);
      setMode("error");
      captureRef.current?.stop();
      captureRef.current = null;
      wsRef.current?.stop().catch(() => {});
      wsRef.current = null;
    }
  }, [chatId, accessToken, onTranscript, stop]);

  const stopRecording = useCallback(async () => {
    if (mode !== "recording" && mode !== "starting") return;
    setMode("finalizing");
    await stop();
    setMode("idle");
  }, [mode, stop]);

  const onClick = () => {
    if (mode === "idle" || mode === "error") {
      if (disabled) return;
      if (requireAuth && !requireAuth()) return;
      void start();
    } else if (mode === "recording") {
      void stopRecording();
    }
  };

  const tooltip =
    mode === "recording"
      ? "Stop recording"
      : mode === "error"
        ? `Error: ${errorMsg ?? "unknown"} — click to retry`
        : mode === "finalizing"
          ? "Finalizing…"
          : mode === "starting"
            ? "Starting microphone…"
            : "Voice input";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          data-testid="voice-mic-button"
          variant="ghost"
          size="icon"
          className={cn(
            "size-9 rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            mode === "recording" &&
              "bg-red-500/10 text-red-500 hover:bg-red-500/15 hover:text-red-500",
            mode === "error" && "text-amber-500",
            className,
          )}
          onClick={onClick}
          disabled={
            (disabled && mode !== "recording") ||
            mode === "finalizing" ||
            mode === "starting"
          }
          aria-label={tooltip}
        >
          {mode === "recording" ? (
            <Square className="h-3.5 w-3.5 fill-current" />
          ) : mode === "starting" || mode === "finalizing" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : mode === "error" ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export function ComposerVoiceButton() {
  const aui = useAui();
  const chatId = useContext(VoiceChatIdContext);
  const actor = useCurrentChatActor();

  const onTranscript = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      appendToComposer(aui.composer, `${trimmed} `);
    },
    [aui],
  );

  if (!chatId) return null;
  return (
    <VoiceMicButton
      chatId={chatId}
      onTranscript={onTranscript}
      disabled={!actor.canAct}
    />
  );
}
