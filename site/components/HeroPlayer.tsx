"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";

const DemoPlayer = dynamic(() => import("./DemoPlayer"), { ssr: false });

/**
 * The hero demo. A pre-rendered poster of the final frame paints first (good LCP, no layout shift);
 * the Remotion Player loads after the page is idle and fades in on top. With reduced motion the
 * animation never starts by itself: a button starts it on request.
 */
const RM_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeRM(cb: () => void) {
  const mq = window.matchMedia(RM_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function HeroPlayer() {
  const reduced = useSyncExternalStore(
    subscribeRM,
    () => window.matchMedia(RM_QUERY).matches,
    () => false,
  );
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (reduced) return;
    const start = () => setMounted(true);
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const id = idle ? idle(start, { timeout: 1500 }) : window.setTimeout(start, 400);
    return () => {
      if (idle) (window as unknown as { cancelIdleCallback: (n: number) => void }).cancelIdleCallback(id);
      else clearTimeout(id);
    };
  }, [reduced]);

  useEffect(() => {
    if (!mounted) return;
    const t = window.setTimeout(() => setReady(true), 350);
    return () => clearTimeout(t);
  }, [mounted]);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#050d0a] shadow-[0_0_120px_-30px_rgba(52,211,153,0.55),0_30px_80px_-20px_rgba(0,0,0,0.8)]">
      <Image
        src="/poster.webp"
        alt="Gadget Security Check scanning a wireless CarPlay adapter listing: four risk signals, three CVE IDs and a risk score of 74 out of 100, high risk."
        width={1080}
        height={1080}
        priority
        unoptimized
        sizes="(min-width: 1024px) 560px, 92vw"
        className="absolute inset-0 h-full w-full object-cover"
      />
      {mounted && (
        <div className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`} aria-hidden="true">
          <DemoPlayer reducedMotion={false} />
        </div>
      )}
      {reduced && !mounted && (
        <button
          type="button"
          onClick={() => setMounted(true)}
          className="absolute bottom-4 right-4 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white shadow-lg hover:bg-brand-hover"
        >
          ▶ Play the animation
        </button>
      )}
    </div>
  );
}
