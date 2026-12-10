"use client";

import { useEffect, useRef } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import { ScanDemo } from "@/remotion/ScanDemo";
import { DURATION, FPS, H, POSTER_FRAME, W } from "@/remotion/theme";

/** The Remotion composition from /remotion, running in the page. Pauses when scrolled out of view. */
export default function DemoPlayer({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<PlayerRef>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const player = ref.current;
    if (!el || !player || reducedMotion || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) player.play();
      else player.pause();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  return (
    <div ref={box} className="absolute inset-0">
      <Player
        ref={ref}
        component={ScanDemo}
        durationInFrames={DURATION}
        compositionWidth={W}
        compositionHeight={H}
        fps={FPS}
        loop
        autoPlay={!reducedMotion}
        initialFrame={reducedMotion ? POSTER_FRAME : 0}
        initiallyMuted
        controls={false}
        clickToPlay={false}
        doubleClickToFullscreen={false}
        spaceKeyToPlayOrPause={false}
        numberOfSharedAudioTags={0}
        acknowledgeRemotionLicense
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
