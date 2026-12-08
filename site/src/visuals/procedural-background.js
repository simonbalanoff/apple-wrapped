import { sceneAppearance } from "./background-scenes.js";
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
export function drawingSize(width, height, dpr = 1, quality = 1) {
  const w = Math.max(1, width),
    h = Math.max(1, height);
  const ratio =
    Math.min(Math.max(1, dpr), 1.3, Math.sqrt(1100000 / (w * h))) *
    Math.max(0.65, Math.min(1, quality));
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
    lastDraw = 0,
    quality = 1,
    sampleTime = 0,
    sampleFrames = 0;
  let options = { scene: "home", seed: 0, ...initial },
    appearance = sceneAppearance(options.scene),
    strength = appearance.strength,
    shape = [...appearance.shape],
    modes = [0, 1, 2, 3].map((index) => (index === appearance.form ? 1 : 0)),
    speed = appearance.speed,
    seed = options.seed + appearance.offset;
  let pointer = [0.5, 0.5],
    targetPointer = [0.5, 0.5],
    palette,
    nextPalette,
    styleUntil = performance.now() + 1800,
    lastStyle = 0,
    reading = [0.5, 0.5, 0.45, 0.4],
    nextReading = [...reading];
  const readReadingZone = () => {
    const element = canvas.parentElement.querySelector(
      ".home-intro,.opening-copy,.ranking-layout,.listening-thread-layout,.yearbook-layout,.lineup-copy,.slide-copy",
    );
    if (!element) return [0.5, 0.5, 0.45, 0.4];
    const area = element.getBoundingClientRect(),
      frame = canvas.parentElement.getBoundingClientRect();
    return [
      (area.left - frame.left + area.width / 2) / Math.max(1, frame.width),
      1 - (area.top - frame.top + area.height / 2) / Math.max(1, frame.height),
      Math.max(0.15, (area.width + 60) / Math.max(1, frame.width)),
      Math.max(0.15, (area.height + 80) / Math.max(1, frame.height)),
    ];
  };
  const animate = () => !motion.matches && !connection?.saveData;
  const readPalette = () => {
    nextReading = readReadingZone();
    const css = getComputedStyle(canvas.parentElement);
    const colors = [
      color(css.getPropertyValue("--glow-a"), [0.45, 0.34, 0.6]),
      color(css.getPropertyValue("--glow-b"), [0.52, 0.33, 0.5]),
      color(css.getPropertyValue("--glow-c"), [0.22, 0.3, 0.47]),
      color(css.getPropertyValue("--accent"), [0.9, 0.83, 1]),
    ];
    return colors.map((values, index) =>
      index === 3
        ? values
        : values.map((value, channel) =>
            Math.max(0, Math.min(1, value + appearance.tint[channel])),
          ),
    );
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
    if (!program) {
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      throw Error("Program allocation failed");
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error("Shader link failed");
    buffer = gl.createBuffer();
    if (!buffer) throw Error("Buffer allocation failed");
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
        "shape",
        "modes",
        "reading",
        "a",
        "b",
        "c",
        "accent",
      ].map((name) => [name, gl.getUniformLocation(program, `u_${name}`)]),
    );
    palette = readPalette();
    reading = [...nextReading];
    nextPalette = palette.map((values) => [...values]);
  };
  const resize = () => {
    const rect = canvas.parentElement.getBoundingClientRect();
    const size = drawingSize(
      rect.width,
      rect.height,
      window.devicePixelRatio || 1,
      quality,
    );
    if (canvas.width !== size.width || canvas.height !== size.height) {
      canvas.width = size.width;
      canvas.height = size.height;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    nextReading = readReadingZone();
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
    reading = reading.map(
      (value, i) => value + (nextReading[i] - value) * 0.12,
    );
    strength += (appearance.strength - strength) * 0.08;
    shape = shape.map(
      (value, i) => value + (appearance.shape[i] - value) * 0.065,
    );
    modes = modes.map((value, index) => {
      const target = index === appearance.form ? 1 : 0;
      const next = value + (target - value) * 0.065;
      return Math.abs(target - next) < 0.0005 ? target : next;
    });
    const total = modes.reduce((sum, value) => sum + value, 0);
    modes = modes.map((value) => value / total);
    speed += (appearance.speed - speed) * 0.06;
    seed += (options.seed + appearance.offset - seed) * 0.04;
    pointer = pointer.map(
      (value, i) => value + (targetPointer[i] - value) * 0.045,
    );
    gl.useProgram(program);
    gl.uniform2f(locations.resolution, canvas.width, canvas.height);
    gl.uniform2f(locations.pointer, ...pointer);
    gl.uniform1f(locations.time, elapsed / 1000);
    gl.uniform1f(locations.seed, seed);
    gl.uniform1f(locations.strength, strength);
    gl.uniform4fv(locations.shape, shape);
    gl.uniform4fv(locations.modes, modes);
    gl.uniform4fv(locations.reading, reading);
    ["a", "b", "c", "accent"].forEach((name, i) =>
      gl.uniform3fv(locations[name], palette[i]),
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.renderer = "webgl";
  };
  const tick = (now) => {
    frame = 0;
    if (disposed || lost || document.hidden) return;
    if (last) {
      const delta = now - last;
      elapsed += Math.min(100, delta) * speed;
      sampleTime += Math.min(150, delta);
      sampleFrames++;
      // Lower pixel density after sustained frame pressure, never on one slow
      // frame. Geometry, colors, and motion remain the same; no oscillation.
      if (sampleFrames >= 60) {
        if (sampleTime / sampleFrames > 38 && quality > 0.65) {
          quality = Math.max(0.65, quality * 0.8);
          resize();
        }
        sampleFrames = sampleTime = 0;
      }
    }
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
    sampleTime = sampleFrames = 0;
    styleUntil = performance.now() + 1800;
    lastStyle = 0;
    canvas.dataset.motion = document.hidden
      ? "paused"
      : animate()
        ? "animated"
        : "still";
    if (disposed || lost || document.hidden) return;
    if (animate()) frame = requestAnimationFrame(tick);
    else {
      palette = readPalette();
      reading = [...nextReading];
      nextPalette = palette;
      strength = appearance.strength;
      shape = [...appearance.shape];
      modes = [0, 1, 2, 3].map((index) => (index === appearance.form ? 1 : 0));
      speed = appearance.speed;
      seed = options.seed + appearance.offset;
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
      appearance = sceneAppearance(options.scene);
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
