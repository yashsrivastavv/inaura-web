// InAura scene shader — WebGL 1 / GLSL ES 1.00
// One program renders every scene. Materials:
//   0 LIGHT   sunlit plaster wall + window light + dappled leaf shadows (+ optional floor ledge)
//   1 GLASS   caustic light on a parchment surface
//   2 POWDER  macro ingredient powder (lit heightfield + particle grain)
//   3 STEEL   brushed stainless with anisotropic highlights
// Two materials (A → B) blend through an organic displacement mask driven by uMix.
// A product-jar texture pair (uTexA → uTexB) can be composited on top with its own transition.

#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

#ifndef OCT
#define OCT 5
#endif

varying vec2 vUv;

uniform vec2  uRes;       // scene size in device px
uniform float uTime;
uniform float uReveal;    // 0..1 intro reveal
uniform float uDrift;     // scroll-linked offset (parallax of light)
uniform float uModeA;
uniform float uModeB;
uniform float uMix;       // 0 → A, 1 → B
uniform vec3  uBaseA;
uniform vec3  uBaseB;
uniform vec3  uLight;     // light colour
uniform float uFloor;     // uv.y of a floor ledge, < 0 disables
uniform float uScrim;     // left-side darkening for text legibility
uniform float uGrain;
uniform float uSeed;

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uTexMix;
uniform float uJarOn;
uniform vec4  uJar;       // x: centre-x (uv), y: bottom (uv), z: height (uv), w: texture aspect (w/h)

/* ── noise ─────────────────────────────────────────────────────────── */
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 19.19)); }

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < OCT; i++) { v += a * noise(p); p = r * p * 2.02 + 17.1; a *= 0.5; }
  return v;
}

float fbm3(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = r * p * 2.03 + 7.7; a *= 0.5; }
  return v;
}

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

/* ── 0 · LIGHT ─────────────────────────────────────────────────────── */
float windowLight(vec2 p) {
  vec2 q = p - vec2(0.24 + uDrift * 0.22, 0.07);
  q.x -= q.y * 0.55;                        // sunlight raking from the upper left
  vec2 d = abs(q) - vec2(0.44, 0.52);
  float box = 1.0 - smoothstep(-0.07, 0.09, max(d.x, d.y));
  // window mullions (cross shadow), soft like a real penumbra
  float mx = smoothstep(0.010, 0.032, abs(q.x - 0.02));
  float my = smoothstep(0.010, 0.032, abs(q.y + 0.10));
  return box * mx * my;
}

float leafShadow(vec2 p) {
  float t = uTime * 0.11;
  vec2 lp = p * 2.4 + vec2(1.3 + uSeed, 0.4);
  vec2 sway = vec2(sin(t * 1.3) * 0.06, cos(t * 0.9) * 0.03);
  vec2 w = vec2(fbm3(lp * 0.9 + vec2(t, 0.0)), fbm3(lp * 0.9 + vec2(5.2, -t * 0.8)));
  // clustered foliage: a broad mass carved by finer leaf-scale detail
  float mass = fbm3(lp * 0.55 + w * 0.6 + 3.0);
  float lf = fbm(lp * 2.1 + w * 1.5 + sway) * 0.7 + fbm3(lp * 5.5 + w * 2.0 + sway * 2.0) * 0.3;
  lf += (mass - 0.5) * 0.55;
  float pen = 0.03 + 0.045 * smoothstep(-0.5, 0.5, p.y);   // softer penumbra further from the foliage
  return smoothstep(0.52 - pen, 0.52 + pen, lf);
}

vec3 matLight(vec2 p, vec3 base) {
  float aspect = uRes.x / uRes.y;
  float fy = (uFloor - 0.5);               // floor line in p-space
  bool onFloor = uFloor > 0.0 && p.y < fy;

  vec2 lp = p;
  if (onFloor) {
    // project the wall's light pattern onto the ledge, stretched towards the viewer
    float k = fy - p.y;
    lp = vec2(p.x + k * 1.5, fy + k * 2.4);
  }

  float pl = fbm3(p * 4.0 + uSeed);
  float pore = noise(p * uRes.y * 0.33);
  vec3 col = base * (0.95 + 0.07 * pl + 0.025 * pore);
  if (onFloor) col *= 1.06;

  float lum = luma(base);
  float light = windowLight(lp) * (1.0 - 0.9 * leafShadow(lp)) * uReveal;

  vec3 shade = col * mix(0.80, 0.86, lum);
  vec3 lit = col * (1.0 + uLight * mix(0.95, 0.12, lum)) + uLight * mix(0.22, 0.02, lum);
  col = mix(shade, lit, light);

  if (uFloor > 0.0) {
    float dy = p.y - fy;
    col *= 1.0 - 0.28 * exp(-abs(dy) * 34.0);                         // contact occlusion at the junction
    col += uLight * 0.05 * smoothstep(0.004, 0.0, abs(dy + 0.003));   // catch-light on the ledge edge
    if (onFloor) col *= 1.0 - 0.35 * smoothstep(0.0, 0.5, fy - p.y);    // ledge falls into shade
  }
  // broad warm falloff from the light source
  col *= 0.9 + 0.12 * smoothstep(1.1, -0.2, length(p - vec2(-0.25 * aspect, 0.6)));
  return col;
}

/* ── 1 · GLASS (caustics) ──────────────────────────────────────────── */
float voroEdge(vec2 p, float t) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++)
  for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = hash2(i + g);
    o = 0.5 + 0.42 * sin(t + 6.2831 * o);
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  return d2 - d1;
}

vec3 matGlass(vec2 p, vec3 base) {
  float t = uTime * 0.45;
  vec2 w = p * 3.4 + vec2(0.0, uDrift * 1.2);
  w += (vec2(fbm3(w * 0.7 + t * 0.1), fbm3(w * 0.7 + 4.0 - t * 0.1)) - 0.5) * 0.9;
  float c1 = 1.0 - smoothstep(0.0, 0.22, voroEdge(w, t));
  float c2 = 1.0 - smoothstep(0.0, 0.16, voroEdge(w * 1.9 + 3.3, t * 1.3));
  float c = pow(c1, 3.2) * 0.55 + pow(c2, 3.5) * 0.3;
  c *= 0.55 + 0.45 * fbm3(p * 2.2 - t * 0.05);          // uneven, like light through thick glass
  // the caustic pool, refracted through an unseen vessel
  float pool = smoothstep(0.85, 0.05, length((p - vec2(0.12, -0.02)) * vec2(0.85, 1.25)));
  float tex = fbm3(p * 5.0) * 0.06;
  vec3 col = base * (0.9 + tex);
  col *= 0.86 + 0.14 * pool;
  col += uLight * c * pool * 0.42 * uReveal;
  col += uLight * 0.05 * pool * uReveal;
  // the vessel's soft shadow
  col *= 1.0 - 0.16 * smoothstep(0.42, 0.0, length((p - vec2(-0.32, 0.12)) * vec2(1.1, 0.7)));
  return col;
}

/* ── 2 · POWDER ────────────────────────────────────────────────────── */
float powderH(vec2 p) {
  return 0.62 * fbm(p * 1.25 + 3.1) + 0.38 * fbm3(p * 4.6 - 1.7);
}

vec3 matPowder(vec2 p, vec3 base) {
  vec2 pp = p + vec2(0.0, uDrift * 0.5) + vec2(uTime * 0.004, 0.0);
  float e = 0.0035;
  float h  = powderH(pp);
  float hx = powderH(pp + vec2(e, 0.0));
  float hy = powderH(pp + vec2(0.0, e));
  vec3 n = normalize(vec3((h - hx) * 0.20 / e, (h - hy) * 0.20 / e, 1.0));
  vec3 l = normalize(vec3(-0.62, 0.66, 0.55));
  float diff = max(dot(n, l), 0.0);

  // macro depth of field: crisp band through the middle, soft above and below
  float focus = smoothstep(0.55, 0.05, abs(p.y + 0.04));
  vec2 px = gl_FragCoord.xy;
  float g1 = hash(floor(px / 1.6));
  float g2 = hash(floor(px / 3.2) + 7.0);
  float grain = mix(0.5, g1 * 0.6 + g2 * 0.4, focus);

  vec3 col = base * (0.42 + 0.78 * diff);
  col *= 0.86 + 0.28 * grain;
  col *= 0.72 + 0.38 * smoothstep(0.2, 0.8, h);                // cavities fall into shade
  // herb flecks and bright crystalline particles
  float fl = step(0.9925, hash(floor(pp * 240.0)));
  float sp = step(0.9965, hash(floor(pp * 310.0) + 3.0));
  col *= 1.0 - 0.42 * fl * focus;
  col += (uLight * 0.22) * sp * focus * diff;
  col += uLight * 0.06 * pow(diff, 6.0);
  return col;
}

/* ── 3 · STEEL ─────────────────────────────────────────────────────── */
vec3 matSteel(vec2 p, vec3 base) {
  float b = noise(vec2(p.x * 2.2, p.y * 420.0)) * 0.6 + noise(vec2(p.x * 9.0 + 3.0, p.y * 1150.0)) * 0.4;
  float x = p.x * 0.85 + p.y * 0.22 - uDrift * 1.1 + sin(uTime * 0.15) * 0.04;
  float band = exp(-pow((x - 0.18) * 2.8, 2.0)) + 0.5 * exp(-pow((x + 0.6) * 5.0, 2.0));
  vec3 col = base * (0.76 + 0.2 * b);
  col += vec3(0.96, 0.94, 0.89) * band * (0.30 + 0.22 * b) * uReveal;
  // panel seams
  float sd = abs(fract(p.y * 1.15 + 0.31) - 0.5) * 2.0;
  col *= 1.0 - 0.38 * smoothstep(0.992, 0.999, sd);
  col += 0.05 * smoothstep(0.982, 0.991, sd) * (1.0 - smoothstep(0.991, 0.993, sd));
  // broad environment reflection
  col *= 0.86 + 0.18 * smoothstep(-0.6, 0.6, p.y);
  return col;
}

vec3 material(float m, vec2 p, vec3 base) {
  if (m < 0.5) return matLight(p, base);
  if (m < 1.5) return matGlass(p, base);
  if (m < 2.5) return matPowder(p, base);
  return matSteel(p, base);
}

/* ── jar compositing ───────────────────────────────────────────────── */
vec4 texSafe(sampler2D s, vec2 uv) {
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  return texture2D(s, clamp(uv, 0.0, 1.0)) * inside;
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);

  // transition mask: diagonal sweep with an organic, fbm-shaped edge
  float v = 0.62 * fbm3(p * 2.4 + 11.0) + 0.38 * (vUv.x * 0.55 + (1.0 - vUv.y) * 0.45);
  float m = smoothstep(v - 0.1, v + 0.1, uMix * 1.24 - 0.12);
  vec2 dp = (vec2(fbm3(p * 3.0), fbm3(p * 3.0 + 5.0)) - 0.5) * 0.14 * sin(3.14159 * uMix);
  vec2 q = p + dp;

  vec3 col;
  if (abs(uModeA - uModeB) < 0.5) {
    col = material(uModeA, q, mix(uBaseA, uBaseB, m));
  } else {
    col = mix(material(uModeA, q, uBaseA), material(uModeB, q, uBaseB), m);
  }

  // jar
  if (uJarOn > 0.5) {
    vec2 size = vec2(uJar.z * uJar.w / aspect, uJar.z);
    vec2 lo = (vUv - vec2(uJar.x - size.x * 0.5, uJar.y)) / size;
    float tm = uTexMix;
    float edge = lo.y * 0.75 + 0.25 * noise(lo * vec2(5.0, 9.0) + 2.0);
    float jm = smoothstep(edge - 0.09, edge + 0.09, tm * 1.2 - 0.1);
    vec2 drift = vec2(0.0, 0.05);
    vec4 a = texSafe(uTexA, lo - drift * tm + (noise(lo * 7.0) - 0.5) * 0.05 * tm);
    vec4 b = texSafe(uTexB, lo + drift * (1.0 - tm) + (noise(lo * 7.0 + 3.0) - 0.5) * 0.05 * (1.0 - tm));
    vec4 jar = mix(a, b, jm);

    // soft cast shadow (light from upper-left → shadow falls right) and contact shadow
    vec2 so = vec2(0.045, 0.012);
    float sh = (texSafe(uTexA, lo - so).a * (1.0 - jm) + texSafe(uTexB, lo - so).a * jm) * 0.5
             + (texSafe(uTexA, lo - so * 1.8).a * (1.0 - jm) + texSafe(uTexB, lo - so * 1.8).a * jm) * 0.3;
    float contact = exp(-pow(length(vec2((lo.x - 0.5) * 1.1, lo.y * 9.0)), 2.0) * 2.2);
    col *= 1.0 - 0.32 * sh - 0.45 * contact;
    col = col * (1.0 - jar.a) + jar.rgb;   // textures are uploaded premultiplied
  }

  // legibility scrim and vignette
  col *= 1.0 - uScrim * 0.6 * smoothstep(0.78, 0.0, vUv.x);
  float vig = smoothstep(1.25, 0.25, length((vUv - 0.5) * vec2(aspect * 0.55, 1.0)));
  col *= mix(0.84, 1.0, vig);

  // intro reveal: rises out of the base tone
  float r = smoothstep(0.0, 1.0, uReveal * 1.35 - fbm3(p * 2.0) * 0.35);
  col = mix(uBaseA * 0.9, col, r);

  // film grain (12 fps so it reads as texture, not flicker)
  col += (hash(gl_FragCoord.xy + floor(uTime * 12.0) * 13.7) - 0.5) * uGrain;

  gl_FragColor = vec4(col, 1.0);
}
