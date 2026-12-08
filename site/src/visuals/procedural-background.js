import { VERTEX_SHADER, FRAGMENT_SHADER } from "./background-shaders.js";

export function backgroundSeed(data) {
  const signature = [
    data?.year || 2026,
    data?.totals?.minutes || 0,
    ...(data?.topArtists || []).slice(0, 5).map((item) => item?.name || ""),
  ].join("|");
  let hash = 2166136261;
  for (const char of signature)
    hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return (hash >>> 0) / 4294967295;
}
export function drawingSize(width, height, dpr = 1) {
  const w = Math.max(1, width),
    h = Math.max(1, height);
  const ratio = Math.min(Math.max(1, dpr), 1.3, Math.sqrt(1100000 / (w * h)));
  return {
    width: Math.max(1, Math.round(w * ratio)),
    height: Math.max(1, Math.round(h * ratio)),
  };
}
const color = (value, fallback) => {
  const hex = value.trim().match(/^#([a-f\d]{6})$/i);
  if (hex)
    return [0, 2, 4].map(
      (index) => parseInt(hex[1].slice(index, index + 2), 16) / 255,
    );
  const rgb = value.match(/[\d.]+/g);
  return rgb?.length >= 3
    ? rgb
        .slice(0, 3)
        .map(Number)
        .map((n) => n / 255)
    : fallback;
};
const strengthFor = (scene) =>
  ["home", "opening", "lineup"].includes(scene)
    ? 0.9
    : [
          "song",
          "artists",
          "albums",
          "genres",
          "playlists",
          "thread",
          "yearbook",
        ].includes(scene)
      ? 0.38
      : 0.62;

export function createProceduralBackground(canvas, initial = {}) {
  let gl;
  try {
    gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: "low-power",
    });
  } catch {
    return null;
  }
  if (!gl) return null;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const connection = navigator.connection;
  let program,
    buffer,
    locations,
    frame = 0,
    disposed = false,
    lost = false,
    last = 0,
    elapsed = 0,
    lastDraw = 0;
  let options = { scene: "home", seed: 0, ...initial },
    strength = strengthFor(options.scene),
    seed = options.seed;
  let pointer = [0.5, 0.5],
    targetPointer = [0.5, 0.5],
    palette,
    nextPalette,
    styleUntil = performance.now() + 1800,
    lastStyle = 0;
  const animate = () => !motion.matches && !connection?.saveData;
  const readPalette = () => {
    const css = getComputedStyle(canvas.parentElement);
    return [
      color(css.getPropertyValue("--glow-a"), [0.45, 0.34, 0.6]),
      color(css.getPropertyValue("--glow-b"), [0.52, 0.33, 0.5]),
      color(css.getPropertyValue("--glow-c"), [0.22, 0.3, 0.47]),
      color(css.getPropertyValue("--accent"), [0.9, 0.83, 1]),
    ];
  };
  const release = () => {
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
    buffer = program = null;
  };
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    if (!shader) throw Error("Shader allocation failed");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      throw Error("Shader compilation failed");
    }
    return shader;
  };
  const allocate = () => {
    const vertex = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    let fragment;
    try {
      fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    } catch (error) {
      gl.deleteShader(vertex);
      throw error;
    }
    program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error("Shader link failed");
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    locations = Object.fromEntries(
      [
        "resolution",
        "pointer",
        "time",
        "seed",
        "strength",
        "a",
        "b",
        "c",
        "accent",
      ].map((name) => [name, gl.getUniformLocation(program, `u_${name}`)]),
    );
    palette = readPalette();
    nextPalette = palette.map((values) => [...values]);
  };
  const resize = () => {
    const rect = canvas.parentElement.getBoundingClientRect();
    const size = drawingSize(
      rect.width,
      rect.height,
      window.devicePixelRatio || 1,
    );
    if (canvas.width !== size.width || canvas.height !== size.height) {
      canvas.width = size.width;
      canvas.height = size.height;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const draw = (now) => {
    if (disposed || lost) return;
    if (now < styleUntil && now - lastStyle > 100) {
      nextPalette = readPalette();
      lastStyle = now;
    }
    palette = palette.map((values, i) =>
      values.map((value, j) => value + (nextPalette[i][j] - value) * 0.12),
    );
    strength += (strengthFor(options.scene) - strength) * 0.08;
    seed += (options.seed - seed) * 0.04;
    pointer = pointer.map(
      (value, i) => value + (targetPointer[i] - value) * 0.045,
    );
    gl.useProgram(program);
    gl.uniform2f(locations.resolution, canvas.width, canvas.height);
    gl.uniform2f(locations.pointer, ...pointer);
    gl.uniform1f(locations.time, elapsed / 1000);
    gl.uniform1f(locations.seed, seed);
    gl.uniform1f(locations.strength, strength);
    ["a", "b", "c", "accent"].forEach((name, i) =>
      gl.uniform3fv(locations[name], palette[i]),
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.renderer = "webgl";
  };
  const tick = (now) => {
    frame = 0;
    if (disposed || lost || document.hidden) return;
    if (last) elapsed += Math.min(100, now - last);
    last = now;
    if (now - lastDraw >= 1000 / 30) {
      draw(now);
      lastDraw = now;
    }
    frame = requestAnimationFrame(tick);
  };
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    canvas.dataset.motion = document.hidden
      ? "paused"
      : animate()
        ? "animated"
        : "still";
    if (disposed || lost || document.hidden) return;
    if (animate()) frame = requestAnimationFrame(tick);
    else {
      palette = readPalette();
      nextPalette = palette;
      strength = strengthFor(options.scene);
      seed = options.seed;
      draw(performance.now());
    }
  };
  const onResize = () => {
    if (disposed || lost) return;
    resize();
    if (!animate() && !document.hidden) draw(performance.now());
  };
  const onPointer = (event) => {
    if (animate() && event.pointerType === "mouse")
      targetPointer = [
        event.clientX / window.innerWidth,
        1 - event.clientY / window.innerHeight,
      ];
  };
  const onLost = (event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(frame);
    frame = 0;
    canvas.dataset.renderer = "fallback";
  };
  const onRestored = () => {
    if (disposed) return;
    try {
      allocate();
      lost = false;
      resize();
      schedule();
    } catch {
      canvas.dataset.renderer = "fallback";
    }
  };
  try {
    allocate();
    resize();
  } catch {
    release();
    return null;
  }
  const observer = new ResizeObserver(onResize);
  observer.observe(canvas.parentElement);
  motion.addEventListener("change", schedule);
  connection?.addEventListener?.("change", schedule);
  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("pointermove", onPointer, { passive: true });
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  schedule();
  return {
    update(next) {
      options = { ...options, ...next };
      styleUntil = performance.now() + 2000;
      nextPalette = readPalette();
      schedule();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", schedule);
      connection?.removeEventListener?.("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      release();
    },
  };
}
