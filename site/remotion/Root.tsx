import { Composition } from "remotion";
import { loadFont as loadGeist } from "@remotion/google-fonts/Geist";
import { loadFont as loadGeistMono } from "@remotion/google-fonts/GeistMono";
import { OgImage } from "./OgImage";
import { ScanDemo } from "./ScanDemo";
import { DURATION, FPS, H, W } from "./theme";

// Only the render/Studio entry loads fonts; on the site, next/font provides the same families.
loadGeist("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] });
loadGeistMono("normal", { weights: ["400", "500", "600"], subsets: ["latin"] });

export const RemotionRoot = () => (
  <>
    <Composition id="ScanDemo" component={ScanDemo} durationInFrames={DURATION} fps={FPS} width={W} height={H} />
    <Composition id="OgImage" component={OgImage} durationInFrames={1} fps={FPS} width={1200} height={630} />
  </>
);
