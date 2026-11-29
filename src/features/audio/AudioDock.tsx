import * as Popover from "@radix-ui/react-popover";
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { audio, getAudioPrefs, sceneForPath, subscribeAudio } from "./engine";
import { cn } from "@/lib/utils";

const SERVER = { music: false, effects: false, volume: 0.5 };

/** Site-wide sound control: opt-in music and effects, with one volume. */
export function AudioDock() {
  const prefs = useSyncExternalStore(subscribeAudio, getAudioPrefs, () => SERVER);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const on = prefs.music || prefs.effects;

  // The ambience follows the real page, so each section sounds like itself.
  useEffect(() => {
    audio.setScene(sceneForPath(pathname));
  }, [pathname]);

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label="Sound settings"
          className={cn(
            "relative flex size-9 items-center justify-center rounded-full border transition-colors",
            on
              ? "border-sprout/50 bg-sprout/10 text-sprout"
              : "border-hairline text-lichen hover:border-sprout/40 hover:text-bone",
          )}
        >
          {on ? (
            <Volume2 className="size-4" aria-hidden />
          ) : (
            <VolumeX className="size-4" aria-hidden />
          )}
          {prefs.music && (
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-sprout"
            />
          )}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={10}
          align="end"
          className="z-[75] w-72 rounded-sm border border-hairline bg-void/97 p-4 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.95)] backdrop-blur-md"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sprout">Sound</p>
          <p className="mt-2 text-xs leading-relaxed text-lichen">
            Synthesised in your browser — nothing is downloaded and nothing plays until you choose
            it.
          </p>

          <div className="mt-4 space-y-2">
            <button
              type="button"
              aria-pressed={prefs.music}
              onClick={() => {
                audio.setPrefs({ music: !prefs.music });
                audio.setScene(sceneForPath(pathname));
              }}
              className="flex w-full items-center justify-between gap-3 rounded-sm border border-hairline px-3 py-2 text-left text-sm text-bone transition-colors hover:border-sprout/50"
            >
              <span>Ambient music</span>
              <span
                aria-hidden
                className={cn(
                  "relative h-4 w-8 shrink-0 rounded-full border transition-colors",
                  prefs.music ? "border-sprout/60 bg-sprout/30" : "border-hairline bg-graphite",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 size-3 rounded-full transition-all",
                    prefs.music ? "left-4 bg-sprout" : "left-0.5 bg-lichen",
                  )}
                />
              </span>
            </button>

            <button
              type="button"
              aria-pressed={prefs.effects}
              onClick={() => audio.setPrefs({ effects: !prefs.effects })}
              className="flex w-full items-center justify-between gap-3 rounded-sm border border-hairline px-3 py-2 text-left text-sm text-bone transition-colors hover:border-sprout/50"
            >
              <span>Interface sounds</span>
              <span
                aria-hidden
                className={cn(
                  "relative h-4 w-8 shrink-0 rounded-full border transition-colors",
                  prefs.effects ? "border-sprout/60 bg-sprout/30" : "border-hairline bg-graphite",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 size-3 rounded-full transition-all",
                    prefs.effects ? "left-4 bg-sprout" : "left-0.5 bg-lichen",
                  )}
                />
              </span>
            </button>
          </div>

          <label htmlFor="audio-volume" className="mt-4 block">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-lichen">
              Volume · {Math.round(prefs.volume * 100)}%
            </span>
            <input
              id="audio-volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(prefs.volume * 100)}
              onChange={(e) => audio.setPrefs({ volume: Number(e.target.value) / 100 })}
              className="mt-2 w-full accent-[var(--sprout)]"
            />
          </label>

          <p className="mt-3 text-[11px] leading-relaxed text-lichen/70">
            The intro film has its own sound control. Music follows the page you are on.
          </p>
          <Popover.Close className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-lichen hover:text-bone">
            Done
          </Popover.Close>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
