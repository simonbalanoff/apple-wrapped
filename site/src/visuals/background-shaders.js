export const VERTEX_SHADER = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`;

// A domain-warped field folded into soft, pearlescent ribbons. Every pixel is
// generated here: no textures, images, videos, random network inputs or assets.
export const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_time;
uniform float u_seed;
uniform float u_strength;
uniform vec4 u_shape;
uniform vec4 u_modes;
uniform vec4 u_reading;
uniform vec3 u_a;
uniform vec3 u_b;
uniform vec3 u_c;
uniform vec3 u_accent;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y);
}
float field(vec2 p) {
  float n = 0.0, amplitude = .5;
  mat2 turn = mat2(.8, -.6, .6, .8);
  for (int i = 0; i < 4; i++) {
    n += amplitude * noise(p);
    p = turn * p * 2.03 + vec2(7.1, 3.7);
    amplitude *= .5;
  }
  return n;
}
float bell(float x) { return exp(-x * x); }
float stars(vec2 p, float time, float layer) {
  vec2 cell = floor(p), local = fract(p) - .5;
  vec2 center = (vec2(hash(cell + layer), hash(cell + layer + 7.1)) - .5) * .5;
  float d = length(local - center);
  float visible = step(.83, hash(cell + 23.4 + layer));
  float twinkle = .78 + .22 * sin(time * .4 + hash(cell + 9.7) * 6.28);
  return visible * twinkle * (bell(d * 38.0) * 1.15 + bell(d * 8.0) * .18);
}
// Broad, overlapping currents rather than hard facets. The highlight follows
// the middle of each veil, keeping this softer than the sharper ribbon folds.
vec3 silk(vec2 p, vec2 warp, float time, float quiet) {
  // Keep the folds in view for every personal seed. Noise wrinkles the fabric,
  // while three broad currents provide a visible, continuous silhouette.
  vec2 fabric = p - vec2(u_seed * 8.1, u_seed * 3.4);
  float wrinkle = (warp.x - .5) * .12;
  float sweepA = fabric.y + .28 * sin(fabric.x * 1.8 + time * .55 + u_seed * 2.0) + wrinkle;
  float sweepB = fabric.y - .34 + .24 * cos(fabric.x * 1.35 - time * .42 + .8) - wrinkle;
  float sweepC = fabric.y + .34 + .19 * sin(fabric.x * 2.2 + time * .32 - 1.2) + wrinkle;
  float foldA = bell(sweepA * 3.4);
  float foldB = bell(sweepB * 4.0);
  float foldC = bell(sweepC * 4.3);
  float luminous = clamp(foldA * .7 + foldB * .5 + foldC * .38, 0.0, 1.0);
  float sheen = max(bell((sweepA - .045) * 14.0) * .8,
                    bell((sweepB + .035) * 16.0) * .65 + bell(sweepC * 17.0) * .4);
  vec3 tint = mix(u_a, u_b, smoothstep(.1, .9, foldB));
  tint = mix(tint, u_c, foldC * .55);
  vec3 material = vec3(.065, .045, .105) + tint * (.2 + luminous * .78 * u_strength * quiet);
  material += mix(u_accent, u_c, foldB) * sheen * .18 * u_strength * quiet;
  return material;
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  // The quiet region follows the actual reading area as the layout changes.
  vec2 readingDistance = (uv - u_reading.xy) / max(u_reading.zw, vec2(.05));
  float readingMask = exp(-dot(readingDistance, readingDistance) * 1.6);
  vec2 p = (gl_FragCoord.xy - .5 * u_resolution) / min(u_resolution.x, u_resolution.y);
  float t = u_time * .045;
  float angle = u_shape.x + .12 * sin(u_seed * 6.28);
  p = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p;
  p *= u_shape.y;
  p += (u_pointer - .5) * .09;
  p += vec2(u_seed * 8.1, u_seed * 3.4);
  vec2 warp = vec2(field(p * 1.35 + vec2(t, -t * .42)),
                   field(p * 1.35 + vec2(13.7 - t * .34, 6.2)));
  vec2 q = p + .7 * (warp - .5);
  float flow = q.x * 2.0 + q.y * 1.1 + u_shape.w * sin(q.y * 2.1 + t) + warp.y;
  float fold = clamp(.5 + .5 * sin(flow * u_shape.z + t * .6), 0.0, 1.0);
  float light = pow(fold, 3.0);
  float edge = pow(fold, 25.0);
  float lower = .5 + .5 * sin(q.y * 1.7 - q.x * .6 + u_seed * 9.0);
  vec3 tint = mix(u_a, u_b, smoothstep(.15, .85, warp.x));
  tint = mix(tint, u_c, lower * .55);
  float quiet = .67 + .33 * smoothstep(.05, .66, length(uv - .5));
  vec3 color = vec3(.075, .055, .115) + tint * (.24 + .63 * light * u_strength * quiet);
  color += mix(u_accent, u_c, lower) * edge * .105 * u_strength;
  color *= u_modes.x;
  // A second field uses warped radial distances: liquid lenses with soft
  // interiors and refracted rims. The same palette/noise make the transition
  // feel like one material changing shape, rather than a new background cut.
  if (u_modes.y > .001) {
    vec2 lensSpace = p - vec2(u_seed * 8.1, u_seed * 3.4) + .18 * (warp - .5);
    vec2 centerA = vec2(.38 + .10 * sin(t * .5), .10 + .08 * cos(t * .4));
    vec2 centerB = vec2(-.52 + .08 * cos(t * .35), -.24 + .06 * sin(t * .6));
    float distanceA = length(lensSpace - centerA);
    float distanceB = length(lensSpace - centerB);
    float radiusA = .39 * (3.2 / u_shape.z) + .035 * sin(u_seed * 6.28 + t * .35);
    float radiusB = .28 + .025 * cos(u_seed * 4.0 - t * .25);
    float poolA = exp(-pow(distanceA / radiusA, 2.0) * 1.7);
    float poolB = exp(-pow(distanceB / radiusB, 2.0) * 1.8);
    float rimA = bell((distanceA - radiusA) * 18.0);
    float rimB = bell((distanceB - radiusB) * 22.0);
    float caustic = pow(clamp(.5 + .5 * sin(distanceA * 16.0 + warp.x * 3.0 - t), 0.0, 1.0), 6.0) * poolA;
    vec3 glassTint = mix(u_c, u_a, .5 + .5 * sin(lensSpace.y * 1.8 + u_seed * 5.0));
    glassTint = mix(glassTint, u_b, warp.y * .65);
    vec3 glass = vec3(.075, .055, .115) + glassTint * (.25 + .85 * (poolA + poolB * .7) * u_strength * quiet);
    glass += mix(u_accent, u_a, lower) * (rimA * .24 + rimB * .18 + caustic * .16) * u_strength;
    color += glass * u_modes.y;
  }
  if (u_modes.z > .001) color += silk(p, warp, t, quiet) * u_modes.z;
  if (u_modes.w > .001) {
    float nearStars = stars(p * 11.0 + vec2(t * .14, -t * .07), t, 4.7);
    float farStars = stars(p * 19.0 - vec2(t * .06, t * .03), t, 19.3);
    float margins = .38 + .62 * smoothstep(.12, .65, length(uv - .5));
    float nebula = pow(max(0.0, warp.x * .75 + warp.y * .25), 3.0);
    vec3 dust = vec3(.065, .05, .105) + mix(u_a, u_c, warp.y) * (.22 + nebula * .7);
    dust += (u_accent * nearStars * 1.05 + mix(u_accent, u_c, .3) * farStars * .8) * u_strength * margins * (1.0 - .7 * readingMask);
    color += dust * u_modes.w;
  }
  color *= 1.0 - .18 * readingMask;
  color += (hash(gl_FragCoord.xy + u_seed * 100.0) - .5) * .008;
  gl_FragColor = vec4(color, 1.0);
}
`;
