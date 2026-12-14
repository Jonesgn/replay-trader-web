import { pixelRatio } from "./canvas";
import { BRAND } from "./palette";
import { prefersReducedMotion, runWhileVisible } from "./scene";

/** One twisting sheet of fine lines behind the hero, lit in the brand colours. */
const SEGMENTS = 52;
const COLOR_STOPS = [0, 0.17, 0.35, 0.46, 0.54, 0.62, 0.69, 0.77, 0.88, 1];
/* control points of the curve the sheet follows, as shares of the canvas */
const CURVE_X = [0.53, 0.6, 0.88, 0.83];
const CURVE_Y = [-0.12, 0.3, 0.22, 1.02];
const FADE_WIDE = [1, 1, 0.55, 0].map((alpha, i) => [[0, 0.5, 0.78, 1][i], alpha]);
const FADE_NARROW = [1, 1, 0.24, 0].map((alpha, i) => [[0, 0.46, 0.7, 0.92][i], alpha]);

type ControlPoints = number[];

const bezier = ([a, b, c, d]: ControlPoints, t: number) => {
  const s = 1 - t;
  return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d;
};
const bezierSlope = ([a, b, c, d]: ControlPoints, t: number) => {
  const s = 1 - t;
  return 3 * s * s * (b - a) + 6 * s * t * (c - b) + 3 * t * t * (d - c);
};

/** A colour along the brand gradient. */
function brandColor(position: number, alpha: number) {
  const scaled = Math.max(0, Math.min(0.9999, position)) * (BRAND.length - 1);
  const index = Math.floor(scaled);
  const share = scaled - index;
  const channels = BRAND[index].map((from, i) => Math.round(from + (BRAND[index + 1][i] - from) * share));
  return `rgba(${channels},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

/** A cross-section of the sheet: its centre, the direction it spreads in, its half width and how far it's twisted. */
interface Section {
  x: number;
  y: number;
  normalX: number;
  normalY: number;
  halfWidth: number;
  twist: number;
}

export function mountRibbon(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const still = prefersReducedMotion();
  let width = 0;
  let height = 0;
  let ratio = 1;
  let time = 0;
  let fade: CanvasGradient;

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === width && clientHeight === height && pixelRatio() === ratio) return false;
    width = clientWidth;
    height = clientHeight;
    ratio = pixelRatio();
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    fade = ctx.createLinearGradient(0, 0, 0, height);
    for (const [stop, alpha] of width > 320 ? FADE_WIDE : FADE_NARROW)
      fade.addColorStop(stop, `rgba(0,0,0,${alpha})`);
    return true;
  };

  const draw = () => {
    const curveX = CURVE_X.map((share) => share * width);
    const curveY = CURVE_Y.map((share) => share * height);
    const lines = Math.round(Math.max(44, Math.min(150, width / 7.2)));
    const sway = Math.sin(time * 0.31) * 0.14;
    const roll = 0.3 + 0.7 * Math.sin(time * 0.24);

    const sections: Section[] = [];
    for (let k = 0; k <= SEGMENTS; k++) {
      const t = k / SEGMENTS;
      const slopeX = bezierSlope(curveX, t);
      const slopeY = bezierSlope(curveY, t);
      const length = Math.hypot(slopeX, slopeY);
      sections.push({
        x: bezier(curveX, t),
        y: bezier(curveY, t),
        normalX: -slopeY / length,
        normalY: slopeX / length,
        halfWidth: width * (0.22 - 0.07 * t),
        twist: -0.3 + 2.75 * t + sway,
      });
    }
    /* `across` goes from -1 to 1, one edge of the sheet to the other */
    const pointOn = ({ x, y, normalX, normalY, halfWidth, twist }: Section, across: number) => {
      const offset =
        halfWidth * (across * Math.cos(twist) + 0.3 * Math.sin(twist * 1.7 + across * 1.5 + roll));
      return { x: x + normalX * offset, y: y + normalY * offset };
    };

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "round";

    for (let i = 0; i < lines; i++) {
      const across = (i / (lines - 1)) * 2 - 1;
      const top = pointOn(sections[0], across).y;
      const bottom = pointOn(sections[SEGMENTS], across).y;
      const ink = ctx.createLinearGradient(0, top, 0, bottom);
      let stop = 0;
      for (const t of COLOR_STOPS) {
        const section = sections[Math.round(t * SEGMENTS)];
        const sheen = Math.pow(Math.abs(Math.sin(across * 1.9 + section.twist * 0.9 + 0.5)), 3);
        const facing = 0.16 + 0.84 * Math.min(1, Math.abs(Math.cos(section.twist)) * 1.3);
        stop = Math.max(stop, Math.min(1, (pointOn(section, across).y - top) / (bottom - top)));
        const position = 0.04 + Math.pow((1 - across) / 2, 0.8) * 0.96 + t * 0.1;
        ink.addColorStop(stop, brandColor(position, (0.34 + 0.66 * sheen) * facing));
      }

      ctx.beginPath();
      sections.forEach((section, k) => {
        const { x, y } = pointOn(section, across);
        if (k) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.strokeStyle = ink;
      if (i % 6 === 0) {
        ctx.globalAlpha = 0.13;
        ctx.lineWidth = width * 0.02;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
  };

  return runWhileVisible(canvas, (seconds) => {
    const resized = resize();
    if (still && !resized) return;
    time += seconds;
    draw();
  });
}
