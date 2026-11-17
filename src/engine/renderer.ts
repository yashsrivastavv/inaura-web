/**
 * Minimal WebGL 1 renderer: one context, one program, one fullscreen triangle,
 * a texture cache that survives context loss. No per-frame allocation.
 */
import vertSrc from '../shaders/quad.vert?raw';
import fragSrc from '../shaders/scene.frag?raw';

const UNIFORMS = [
  'uRes', 'uTime', 'uReveal', 'uDrift', 'uModeA', 'uModeB', 'uMix', 'uBaseA', 'uBaseB', 'uLight',
  'uFloor', 'uScrim', 'uGrain', 'uSeed', 'uTexA', 'uTexB', 'uTexMix', 'uJarOn', 'uJar',
] as const;
export type UniformName = (typeof UNIFORMS)[number];

interface TexEntry { tex: WebGLTexture | null; img: HTMLImageElement; ready: boolean; aspect: number }

export class Renderer {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext | null = null;
  u = {} as Record<UniformName, WebGLUniformLocation | null>;
  lost = false;
  program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private blank: WebGLTexture | null = null;
  private textures = new Map<string, TexEntry>();
  private octaves: number;
  onRestore: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement, opts: { lowPower: boolean }) {
    this.canvas = canvas;
    this.octaves = opts.lowPower ? 4 : 5;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      document.documentElement.classList.add('no-gl');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false;
      if (this.init()) {
        document.documentElement.classList.remove('no-gl');
        this.onRestore?.();
      }
    });
  }

  /** Returns false when WebGL is unavailable. */
  init(): boolean {
    const gl = this.canvas.getContext('webgl', {
      alpha: true, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance',
    }) as WebGLRenderingContext | null;
    if (!gl) return false;
    this.gl = gl;

    const vs = this.compile(gl.VERTEX_SHADER, vertSrc);
    const fs = this.compile(gl.FRAGMENT_SHADER, `#define OCT ${this.octaves}\n${fragSrc}`);
    if (!vs || !fs) return false;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs); gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'aPos');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) {
      console.error('[gl] link failed', gl.getProgramInfoLog(prog));
      return false;
    }
    gl.deleteShader(vs); gl.deleteShader(fs);
    this.program = prog;
    gl.useProgram(prog);
    for (const name of UNIFORMS) this.u[name] = gl.getUniformLocation(prog, name);

    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.uniform1i(this.u.uTexA, 0);
    gl.uniform1i(this.u.uTexB, 1);
    gl.enable(gl.SCISSOR_TEST);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    this.blank = this.createTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    // Re-upload anything that was loaded before a context loss.
    this.textures.forEach((t) => { t.tex = null; if (t.ready) this.upload(t); });
    return true;
  }

  private compile(type: number, src: string) {
    const gl = this.gl!;
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      console.error('[gl] shader compile failed', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  private createTexture() {
    const gl = this.gl!;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  private upload(t: TexEntry) {
    const gl = this.gl;
    if (!gl || this.lost) return;
    t.tex = this.createTexture();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.img);
  }

  /** Loads (once) and returns a texture entry. Safe to call every frame. */
  texture(url: string): TexEntry {
    let t = this.textures.get(url);
    if (t) return t;
    const img = new Image();
    img.decoding = 'async';
    t = { tex: null, img, ready: false, aspect: 0.45 };
    this.textures.set(url, t);
    const entry = t;
    img.onload = () => {
      entry.ready = true;
      entry.aspect = img.naturalWidth / img.naturalHeight;
      this.upload(entry);
    };
    img.src = url;
    return t;
  }

  bindTextures(a: TexEntry | null, b: TexEntry | null) {
    const gl = this.gl!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a?.tex ?? this.blank);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b?.tex ?? this.blank);
  }

  resize(w: number, h: number, dpr: number) {
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W; this.canvas.height = H;
    }
  }

  clear() {
    const gl = this.gl!;
    gl.scissor(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /** `clip` (0..1) reveals the rect from the bottom up, mirroring a CSS clip-path wipe. */
  draw(x: number, y: number, w: number, h: number, clip = 1) {
    const gl = this.gl!;
    gl.viewport(x, y, w, h);
    const sx = Math.max(0, x), sy = Math.max(0, y);
    const top = y + Math.round(h * clip);
    const sw = Math.min(this.canvas.width, x + w) - sx, sh = Math.min(this.canvas.height, top) - sy;
    if (sw <= 0 || sh <= 0) return;
    gl.scissor(sx, sy, sw, sh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
