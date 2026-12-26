/** Software renderer for browsers without WebGL: SoftCore draws into an ImageData, a 2D canvas shows it. Fog formula: see softcore.ts. */
import type { Frame, MeshChunk, ModelMesh, Renderer, SceneTheme, Skin } from '../types.ts';
import { SoftCore } from './softcore.ts';

export function createSoftRenderer(canvas: HTMLCanvasElement): Renderer {
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true }); // CPU-side canvas: we only ever upload pixels
  if (!ctx) throw new Error('This browser cannot draw to a canvas');
  const core = new SoftCore(); let image: ImageData | null = null;
  let cost = 0, frames = 0; // smoothed ms per frame; outline smoothing goes first when this machine is too slow
  return {
    kind: 'software',
    setScene(theme: SceneTheme, chunks: MeshChunk[]) { core.setScene(theme, chunks); },
    setModels(models: ModelMesh[]) { core.setModels(models); },
    setSkins(skins: Skin[]) { core.setSkins(skins); },
    resize(cssW: number, cssH: number, scale: number) {
      const w = Math.max(16, Math.round(cssW * scale)), h = Math.max(16, Math.round(cssH * scale));
      if (image && image.width === w && image.height === h) return;
      canvas.width = w; canvas.height = h; image = ctx.createImageData(w, h);
      core.resize(w, h); core.target(new Int32Array(image.data.buffer));
      core.aa = true; cost = frames = 0;
    },
    render(f: Frame) {
      if (!image) return;
      const t = performance.now(); core.render(f); ctx.putImageData(image, 0, 0);
      cost += (performance.now() - t - cost) * 0.03;
      if (++frames > 240 && core.aa && cost > 17) core.aa = false; // stays off until the next resize, so it never flickers
    },
    dispose() { image = null; core.setScene(core.sceneTheme, []); core.setModels([]); core.setSkins([]); core.resize(0, 0); },
  };
}
