import { Mic } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { beginRecording, type ActiveRecording } from "../lib/speech";

const LIMIT = 60;

export function VoiceRecorder({
  disabled,
  starting,
}: {
  disabled: boolean;
  starting: { current: boolean };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-fg glass-thin disabled:opacity-50"
        onClick={() => {
          if (starting.current) return;
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <Mic className="size-4" aria-hidden="true" />
        Record voice
      </button>
      <dialog
        ref={dialog}
        aria-label="Voice recorder"
        onClose={() => setOpen(false)}
        className="m-auto w-[min(92vw,24rem)] rounded-3xl bg-neutral-950 p-6 text-white backdrop:bg-black/70"
      >
        {open && <Session close={() => dialog.current?.close()} />}
      </dialog>
    </>
  );
}

function Session({ close }: { close: () => void }) {
  const [phase, setPhase] = useState<"ready" | "waiting" | "live" | "saving">(
    "ready",
  );
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [clip, setClip] = useState<{ url: string; extension: string } | null>(
    null,
  );
  const active = useRef<ActiveRecording | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      void active.current?.stop();
      active.current = null;
    };
  }, []);
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip.url);
    },
    [clip],
  );
  useEffect(() => {
    if (phase !== "live") return;
    const start = Date.now();
    const timer = window.setInterval(
      () =>
        setSeconds(Math.min(LIMIT, Math.floor((Date.now() - start) / 1000))),
      250,
    );
    return () => window.clearInterval(timer);
  }, [phase]);

  async function finish() {
    const recording = active.current;
    if (!recording) return;
    active.current = null;
    setPhase("saving");
    try {
      const { blob, mimeType } = await recording.stop();
      if (!alive.current) return;
      if (!blob.size) throw new Error("Empty clip");
      const extension = mimeType.includes("mp4")
        ? "m4a"
        : mimeType.includes("ogg")
          ? "ogg"
          : "webm";
      setClip({ url: URL.createObjectURL(blob), extension });
    } catch {
      setError("No audio captured. Check your microphone and try again.");
    } finally {
      setPhase("ready");
    }
  }
  async function start() {
    setPhase("waiting");
    setError("");
    setSeconds(0);
    try {
      const recording = await beginRecording({
        voice: true,
        maxMs: LIMIT * 1000,
        onAutoStop: () => void finish(),
      });
      if (!alive.current) {
        await recording.stop();
        return;
      }
      active.current = recording;
      setPhase("live");
    } catch (err) {
      setPhase("ready");
      setError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Allow microphone access in your browser and try again."
          : "Recording unavailable. Check your microphone and use a supported browser over HTTPS.",
      );
    }
  }
  const primary =
    "rounded-full bg-accent px-5 py-3 font-medium text-accent-fg disabled:opacity-60";
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold">Voice recorder</h2>
      <p className="text-sm text-neutral-300">
        Up to 1 minute. Audio stays on this device. Download before closing to
        keep it.
      </p>
      {error && <p role="alert">{error}</p>}
      {clip ? (
        <>
          <audio
            controls
            src={clip.url}
            className="w-full"
            aria-label="Voice recording"
          />
          <div className="flex items-center gap-5">
            <a
              className={primary}
              href={clip.url}
              download={"aural-voice." + clip.extension}
            >
              Download
            </a>
            <button type="button" onClick={() => setClip(null)}>
              Discard
            </button>
          </div>
        </>
      ) : (
        <>
          {phase === "live" && (
            <p className="text-xl tabular-nums">
              <span className="text-red-400">●</span> Recording · {seconds}s /{" "}
              {LIMIT}s
            </p>
          )}
          <button
            type="button"
            className={primary}
            disabled={phase === "waiting" || phase === "saving"}
            onClick={phase === "live" ? finish : start}
          >
            {
              {
                ready: "Start recording",
                waiting: "Waiting for microphone…",
                live: "Stop recording",
                saving: "Preparing audio…",
              }[phase]
            }
          </button>
        </>
      )}
      <button
        type="button"
        className="block min-h-11 text-sm text-neutral-300"
        onClick={close}
      >
        {phase === "ready" ? "Close" : "Cancel"}
      </button>
    </div>
  );
}
