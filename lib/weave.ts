import { pixelRatio } from "./canvas";
import { prefersReducedMotion, runWhileVisible } from "./scene";

/**
 * Carbon weave behind the panels: one small shader, drawn off screen and copied to a
 * plain canvas in each card, so the page needs a single WebGL context.
 */
const VERTEX_SHADER = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0., 1.); }`;

const FRAGMENT_SHADER = `
precision highp float;
uniform vec2 resolution;
uniform vec3 pointer; // x, y and how present it is
uniform float time, ratio, seed;

float threads(vec2 w) {
  float row = floor(w.y / 4.), x = w.x / 5. + .5 * mod(row, 2.);
  vec2 f = vec2(fract(x), fract(w.y / 4.)) - .5;
  float twill = .62 + .38 * step(1.5, mod(floor(x) + floor(row * .5), 3.));
  return smoothstep(.4, .2, abs(f.x)) * smoothstep(.42, .14, abs(f.y)) * twill;
}
float spot(vec2 p, vec2 centre, float radius) {
  vec2 d = (p - centre) / radius;
  return exp(-dot(d, d));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / ratio, size = resolution / ratio;
  float reach = max(size.x, size.y * 1.3), strength = mix(.5, 1., smoothstep(320., 760., size.x));
  vec2 cloth = p + vec2(
    sin(p.y * .015 + time * .16 + seed) * 8. + sin(p.x * .007 + time * .07) * 11.,
    cos(p.x * .012 - time * .13 + seed) * 8. + sin((p.x - p.y) * .009 + time * .1) * 6.);

  float waves = sin(p.x * .0078 + time * .23 + seed) + sin(p.y * .0115 - time * .18 + seed * 2.1)
    + sin((p.x + p.y) * .0058 + time * .14) + sin(length(p - size * vec2(.85, -.3)) * .0105 - time * .26);
  float lit = smoothstep(-.1, 2.3, waves), near = spot(p, pointer.xy, 190.) * pointer.z;

  float ice = spot(p, size * vec2(.12 + .08 * sin(time * .19 + seed), .02 + .1 * cos(time * .15)), reach * .42);
  float blue = spot(p, size * vec2(.86 + .07 * cos(time * .17), .1 + .12 * sin(time * .21 + seed)), reach * .4);
  float red = spot(p, size * vec2(.62 + .12 * sin(time * .13 + seed), 1.08), reach * .34);
  vec3 glow = vec3(.663, .78, 1.) * ice * .062 + vec3(.227, .447, .941) * blue * .15
    + vec3(.941, .443, .49) * red * .045 + vec3(.45, .6, 1.) * near * .075;
  glow *= strength;

  float top = threads(cloth), shadow = threads(cloth - vec2(0., 1.3));
  float light = (.1 + .9 * lit + near * 1.1) * strength;
  vec3 color = vec3(.055, .059, .067) + glow
    + (top * (vec3(.5, .58, .72) * .26 + glow * 1.5) - shadow * (1. - top) * .028) * light * .62;
  color *= 1. - .22 * smoothstep(.3, 1., p.y / size.y);
  // a little noise hides the steps between very close dark tones
  color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;
  gl_FragColor = vec4(color, 1.);
}`;

const FRAME_SECONDS = 0.03;

interface WeaveFrame {
  width: number;
  height: number;
  ratio: number;
  time: number;
  seed: number;
  pointer: { x: number; y: number; presence: number };
}

type DrawWeave = (target: CanvasRenderingContext2D, frame: WeaveFrame) => void;

function createRenderer(): DrawWeave | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  const program = gl?.createProgram();
  if (!gl || !program) return null;

  const addShader = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  };
  addShader(gl.VERTEX_SHADER, VERTEX_SHADER);
  addShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    resolution: uniform("resolution"),
    pointer: uniform("pointer"),
    time: uniform("time"),
    ratio: uniform("ratio"),
    seed: uniform("seed"),
  };

  return (target, { width, height, ratio, time, seed, pointer }) => {
    if (canvas.width < width) canvas.width = width;
    if (canvas.height < height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(uniforms.resolution, width, height);
    gl.uniform3f(uniforms.pointer, pointer.x, pointer.y, pointer.presence);
    gl.uniform1f(uniforms.time, time);
    gl.uniform1f(uniforms.ratio, ratio);
    gl.uniform1f(uniforms.seed, seed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    target.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  };
}

let renderer: DrawWeave | null | undefined;

/** Paints the weave on a canvas that fills `host`. Without WebGL the card keeps its plain background. */
export function mountWeave(canvas: HTMLCanvasElement, host: HTMLElement, index: number) {
  if (renderer === undefined) renderer = createRenderer();
  if (!renderer) return () => {};
  const drawWeave = renderer;
  const ctx = canvas.getContext("2d")!;
  const still = prefersReducedMotion();

  let width = 0;
  let height = 0;
  let ratio = 0;
  let time = index * 7;
  let sinceFrame = 0;
  let hovering = false;
  const target = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0, presence: 0 };

  const onMove = (event: PointerEvent) => {
    const bounds = host.getBoundingClientRect();
    target.x = event.clientX - bounds.left;
    target.y = event.clientY - bounds.top;
    if (!hovering && pointer.presence < 0.05) Object.assign(pointer, target);
    hovering = true;
  };
  const onLeave = () => {
    hovering = false;
  };
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerleave", onLeave);

  const stop = runWhileVisible(host, (seconds) => {
    const nextRatio = pixelRatio();
    const nextWidth = Math.round(host.clientWidth * nextRatio);
    const nextHeight = Math.round(host.clientHeight * nextRatio);
    const resized = nextWidth !== width || nextHeight !== height || nextRatio !== ratio;
    if (still && !resized) return;

    time += seconds;
    sinceFrame += seconds;
    const follow = 1 - Math.exp(-seconds * 7);
    pointer.x += (target.x - pointer.x) * follow;
    pointer.y += (target.y - pointer.y) * follow;
    pointer.presence += (Number(hovering) - pointer.presence) * (1 - Math.exp(-seconds * 4));
    if (!resized && sinceFrame < FRAME_SECONDS) return;

    sinceFrame = 0;
    if (resized) {
      width = canvas.width = nextWidth;
      height = canvas.height = nextHeight;
      ratio = nextRatio;
    }
    drawWeave(ctx, { width, height, ratio, time, seed: index * 1.7, pointer });
  });

  return () => {
    stop();
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerleave", onLeave);
  };
}
