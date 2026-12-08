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
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 p = (gl_FragCoord.xy - .5 * u_resolution) / min(u_resolution.x, u_resolution.y);
  float t = u_time * .045;
  float angle = -.52 + .2 * sin(u_seed * 6.28);
  p = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p;
  p += (u_pointer - .5) * .09;
  p += vec2(u_seed * 8.1, u_seed * 3.4);
  vec2 warp = vec2(field(p * 1.35 + vec2(t, -t * .42)),
                   field(p * 1.35 + vec2(13.7 - t * .34, 6.2)));
  vec2 q = p + .7 * (warp - .5);
  float flow = q.x * 2.0 + q.y * 1.1 + .52 * sin(q.y * 2.1 + t) + warp.y;
  float fold = .5 + .5 * sin(flow * 3.5 + t * .6);
  float light = pow(fold, 3.0);
  float edge = pow(fold, 25.0);
  float lower = .5 + .5 * sin(q.y * 1.7 - q.x * .6 + u_seed * 9.0);
  vec3 tint = mix(u_a, u_b, smoothstep(.15, .85, warp.x));
  tint = mix(tint, u_c, lower * .55);
  float quiet = .67 + .33 * smoothstep(.05, .66, length(uv - .5));
  vec3 color = vec3(.075, .055, .115) + tint * (.24 + .63 * light * u_strength * quiet);
  color += mix(u_accent, u_c, lower) * edge * .105 * u_strength;
  color += (hash(gl_FragCoord.xy + u_seed * 100.0) - .5) * .008;
  gl_FragColor = vec4(color, 1.0);
}
`;
