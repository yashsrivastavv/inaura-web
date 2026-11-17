/**
 * Stage: maps DOM elements marked [data-scene] to WebGL draws on the single fixed canvas.
 * Components mutate a scene's `state`; the stage uploads it as uniforms each frame.
 */
import { Renderer } from './renderer';
import { ticker } from './timeline';
import { scroll } from './scroll';

export type Mode = 'light' | 'glass' | 'powder' | 'steel';
export const MODE: Record<Mode, number> = { light: 0, glass: 1, powder: 2, steel: 3 };
export type RGB = [number, number, number];

export interface SceneState {
  modeA: number; modeB: number; mix: number;
  baseA: RGB; baseB: RGB; light: RGB;
  floor: number; scrim: number; grain: number; seed: number;
  reveal: number; drift: number;
  texA: string | null; texB: string | null; texMix: number;
  /** [centre-x, bottom, height, (auto aspect)] in scene uv. null = no jar. */
  jar: [number, number, number] | null;
  /** When false, uTime is frozen for this scene (reduced motion / static). */
  animate: boolean;
}

export interface Scene {
  el: HTMLElement; state: SceneState; visible: boolean; rect: DOMRect | null;
  /** Ancestor with data-reveal="mask": the canvas mirrors its CSS clip-path wipe via scissor. */
  maskEl: HTMLElement | null; maskStart: number; clip: number;
}

const outExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const MASK_DURATION = 1.5; // keep in sync with --mask-dur in animations.css

export const rgb = (h: string): RGB => {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const palette = {
  ivory: rgb('#F4F0E7'), parchment: rgb('#E9E1D3'), forest: rgb('#172C24'), botanical: rgb('#30473A'),
  sage: rgb('#A8AD96'), bronze: rgb('#AA8D62'), steel: rgb('#8E948C'), sun: rgb('#FFE7C2'),
};

const scenes: Scene[] = [];
let renderer: Renderer | null = null;
let dpr = 1;
let quality = 1;          // adaptive resolution scale
let slowFrames = 0;
let reduced = false;
let frozenTime = 8.0;

export function defaults(partial: Partial<SceneState>): SceneState {
  return {
    modeA: 0, modeB: 0, mix: 0,
    baseA: palette.ivory, baseB: palette.ivory, light: palette.sun,
    floor: -1, scrim: 0, grain: 0.035, seed: 0, reveal: 1, drift: 0,
    texA: null, texB: null, texMix: 0, jar: null, animate: true,
    ...partial,
  };
}

export function addScene(el: HTMLElement, state: SceneState): Scene {
  const maskEl = reduced ? null : el.closest<HTMLElement>('[data-reveal="mask"]');
  const s: Scene = { el, state, visible: false, rect: null, maskEl, maskStart: -1, clip: maskEl ? 0 : 1 };
  scenes.push(s);
  return s;
}

export function sceneFor(name: string, state: Partial<SceneState>): Scene | null {
  const el = document.querySelector<HTMLElement>(`[data-scene="${name}"]`);
  return el ? addScene(el, defaults(state)) : null;
}

export const stage = {
  get enabled() { return !!renderer && !renderer.lost; },
  renderer: () => renderer,
};

export function initStage(opts: { reducedMotion: boolean; lowPower: boolean }): boolean {
  reduced = opts.reducedMotion;
  const canvas = document.getElementById('gl') as HTMLCanvasElement | null;
  if (!canvas) return false;
  const r = new Renderer(canvas, { lowPower: opts.lowPower });
  if (!r.init()) {
    document.documentElement.classList.add('no-gl');
    return false;
  }
  renderer = r;
  dpr = Math.min(window.devicePixelRatio || 1, opts.lowPower ? 1.25 : 1.5);
  document.documentElement.classList.add('has-gl');

  // Read phase: measure scene rects while layout is clean (before components write).
  ticker.add((t) => {
    for (const s of scenes) {
      const b = s.el.getBoundingClientRect();
      s.visible = b.bottom > 0 && b.top < scroll.vh && b.width > 0 && b.height > 0;
      s.rect = b;
      if (s.maskEl && s.clip < 1) {
        if (s.maskStart < 0 && s.maskEl.classList.contains('is-in')) s.maskStart = t;
        s.clip = s.maskStart < 0 ? 0 : outExpo(Math.min(1, (t - s.maskStart) / MASK_DURATION));
      }
    }
  }, -50);

  // Draw phase: last in the frame.
  ticker.add((t, dt) => {
    if (!renderer || renderer.lost) return;
    adapt(dt);
    const k = dpr * quality;
    renderer.resize(scroll.vw, scroll.vh, k);
    const gl = renderer.gl!;
    const u = renderer.u;
    renderer.clear();
    const H = renderer.canvas.height;
    const time = reduced ? frozenTime : t;

    for (const s of scenes) {
      if (!s.visible || !s.rect || s.clip <= 0) continue;
      const st = s.state;
      const b = s.rect;
      const x = Math.round(b.left * k), w = Math.round(b.width * k);
      const h = Math.round(b.height * k), y = Math.round(H - b.bottom * k);

      gl.uniform2f(u.uRes, w, h);
      gl.uniform1f(u.uTime, st.animate ? time : frozenTime);
      gl.uniform1f(u.uReveal, st.reveal);
      gl.uniform1f(u.uDrift, st.drift);
      gl.uniform1f(u.uModeA, st.modeA);
      gl.uniform1f(u.uModeB, st.modeB);
      gl.uniform1f(u.uMix, st.mix);
      gl.uniform3fv(u.uBaseA, st.baseA);
      gl.uniform3fv(u.uBaseB, st.baseB);
      gl.uniform3fv(u.uLight, st.light);
      gl.uniform1f(u.uFloor, st.floor);
      gl.uniform1f(u.uScrim, st.scrim);
      gl.uniform1f(u.uGrain, st.grain);
      gl.uniform1f(u.uSeed, st.seed);

      if (st.jar && st.texA) {
        const ta = renderer.texture(st.texA);
        const tb = st.texB ? renderer.texture(st.texB) : ta;
        renderer.bindTextures(ta, tb);
        const aspect = st.texMix < 0.5 ? ta.aspect : tb.aspect;
        gl.uniform1f(u.uJarOn, ta.ready ? 1 : 0);
        gl.uniform4f(u.uJar, st.jar[0], st.jar[1], st.jar[2], aspect);
        gl.uniform1f(u.uTexMix, st.texMix);
      } else {
        gl.uniform1f(u.uJarOn, 0);
      }
      renderer.draw(x, y, w, h, s.clip);
    }
  }, 100);

  return true;
}

/** Drops internal resolution if frames are consistently slow; recovers when fast. */
function adapt(dt: number) {
  if (dt > 0.026) slowFrames++;
  else slowFrames = Math.max(0, slowFrames - 1);
  if (slowFrames > 45 && quality > 0.6) { quality = Math.max(0.6, quality - 0.15); slowFrames = 0; }
}
