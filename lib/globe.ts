import { dot, pixelRatio } from "./canvas";
import { isLand } from "./land-mask";
import { seededRandom } from "./random";
import { prefersReducedMotion, runWhileVisible } from "./scene";

/**
 * A dotted globe that follows the trading day west, one exchange opening at a time.
 * Visitors can spin it; it finds its way back to the route afterwards.
 */
type Vector = [number, number, number];

interface Exchange {
  city: string;
  longitude: number;
  latitude: number;
  /** Local opening time. */
  opens: string;
  position: Vector;
}

interface Leg {
  from: Exchange;
  to: Exchange;
  /** Degrees travelled west. */
  distance: number;
  arc: Vector[];
  flightSeconds: number;
}

interface LandDot {
  position: Vector;
  length: number;
  brightness: number;
}

const DEGREE = Math.PI / 180;
const ARC_POINTS = 72;
const REST_SECONDS = 1.9;
/** Longitude turned per second when a drag is let go, at most. */
const MAX_SPIN = 240;
const FIRST_LEG = 2;

const toVector = (longitude: number, latitude: number): Vector => [
  Math.cos(latitude * DEGREE) * Math.sin(longitude * DEGREE),
  Math.sin(latitude * DEGREE),
  Math.cos(latitude * DEGREE) * Math.cos(longitude * DEGREE),
];

const wrap = (degrees: number) => ((degrees % 360) + 360) % 360;
const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

/* longitudes always go down: the day moves west */
const EXCHANGES = (
  [
    ["Sydney", 151.2, -33.9, "10:00"],
    ["Tokyo", 139.7, 35.7, "09:00"],
    ["Singapore", 103.8, 1.3, "09:00"],
    ["London", -0.1, 51.5, "08:00"],
    ["São Paulo", -46.6, -23.5, "10:00"],
    ["New York", -74, 40.7, "09:30"],
  ] as const
).map(([city, longitude, latitude, opens]): Exchange => ({
  city,
  longitude,
  latitude,
  opens,
  position: toVector(longitude, latitude),
}));

const LEGS = EXCHANGES.map((from, i): Leg => {
  const to = EXCHANGES[(i + 1) % EXCHANGES.length];
  const distance = wrap(from.longitude - to.longitude);
  const angle = Math.acos(from.position.reduce((total, value, axis) => total + value * to.position[axis], 0));
  const arc = Array.from({ length: ARC_POINTS + 1 }, (_, k) => {
    const share = k / ARC_POINTS;
    const fromWeight = Math.sin((1 - share) * angle) / Math.sin(angle);
    const toWeight = Math.sin(share * angle) / Math.sin(angle);
    const altitude = 1 + Math.min(0.2, 0.05 + 0.1 * angle) * Math.sin(Math.PI * share);
    return from.position.map(
      (value, axis) => (value * fromWeight + to.position[axis] * toWeight) * altitude,
    ) as Vector;
  });
  return { from, to, distance, arc, flightSeconds: 1.5 + distance / 75 };
});

/** Dots spread evenly over the sphere, keeping only the ones on land. */
function landDots(count: number): LandDot[] {
  const random = seededRandom(9);
  const dots: LandDot[] = [];
  for (let i = 0; i < count; i++) {
    const height = 1 - (2 * (i + 0.5)) / count;
    const longitude = wrap(i * 137.50776 + random() * 1.1) - 180;
    const latitude = Math.asin(height) / DEGREE + (random() - 0.5) * 0.7;
    if (!isLand(longitude, latitude)) continue;
    dots.push({
      position: toVector(longitude, latitude),
      length: random() < 0.74 ? 1.6 : 2.8 + random() * 2.4,
      brightness: random(),
    });
  }
  return dots;
}

type Stops = [number, string][];

const INK: Stops = [
  [0, "#6f7f9f"],
  [0.34, "#a9c7ff"],
  [0.56, "#3a72f0"],
  [0.73, "#4fc38a"],
  [0.86, "#f2c46d"],
  [0.97, "#f0717d"],
];
const RIM: Stops = [
  [0, "rgba(169,199,255,0)"],
  [0.16, "rgba(169,199,255,.75)"],
  [0.27, "rgba(58,114,240,.95)"],
  [0.35, "rgba(79,195,138,.95)"],
  [0.42, "rgba(242,196,109,.95)"],
  [0.49, "rgba(240,113,125,.9)"],
  [0.6, "rgba(240,113,125,0)"],
  [1, "rgba(169,199,255,0)"],
];
const SPHERE: Stops = [
  [0, "#14161c"],
  [0.6, "#0d0e12"],
  [1, "#0a0a0d"],
];

function withStops(gradient: CanvasGradient, stops: Stops) {
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

const offscreen = () => document.createElement("canvas").getContext("2d")!;

interface GlobeElements {
  canvas: HTMLCanvasElement;
  /** The section the canvas fills. */
  host: HTMLElement;
  /** Label that follows the exchange about to open. */
  label: HTMLElement;
  onArrive: (exchange: { city: string; opens: string }) => void;
}

export function mountGlobe({ canvas, host, label, onArrive }: GlobeElements) {
  const ctx = canvas.getContext("2d")!;
  const dotsLayer = offscreen();
  const sphereLayer = offscreen();
  const still = prefersReducedMotion();

  let width = 0;
  let height = 0;
  let ratio = 1;
  let radius = 0;
  let centreX = 0;
  let centreY = 0;
  let ink: CanvasGradient;
  let dots: LandDot[] = [];

  let legIndex = FIRST_LEG;
  let legTime = still ? LEGS[FIRST_LEG].flightSeconds + 1.3 : 0;
  let announced = "";

  /* the visitor's own turn, in degrees on top of the route */
  let turned = 0;
  let spin = 0;
  let idle = 9;
  let grabbed: { x: number; time: number } | null = null;

  /** The sphere, its rim and the glow never change, so they are drawn once per size. */
  const drawSphere = () => {
    const layer = sphereLayer;
    layer.setTransform(ratio, 0, 0, ratio, 0, 0);
    const rim = withStops(layer.createConicGradient(-Math.PI * 0.98, centreX, centreY), RIM);
    layer.strokeStyle = rim;
    layer.globalAlpha = 0.017;
    for (let k = 0; k < 22; k++) {
      layer.lineWidth = 2 + (k * k * 0.2 * radius) / 480;
      dot(layer, centreX, centreY, radius, "stroke");
    }
    layer.globalAlpha = 1;
    layer.fillStyle = withStops(
      layer.createRadialGradient(
        centreX + radius * 0.5,
        centreY - radius * 0.6,
        radius * 0.05,
        centreX,
        centreY,
        radius,
      ),
      SPHERE,
    );
    dot(layer, centreX, centreY, radius);
    layer.lineWidth = 1.2;
    dot(layer, centreX, centreY, radius, "stroke");
  };

  const resize = () => {
    if (host.clientWidth === width && host.clientHeight === height && pixelRatio() === ratio) return false;
    width = host.clientWidth;
    height = host.clientHeight;
    ratio = pixelRatio();
    const wide = width > 940;
    radius = wide ? Math.min(width * 0.32, 490) : Math.min(width * 0.62, 340);
    centreX = wide ? Math.min(width - radius - 40, width / 2 + 240) : width / 2;
    centreY = height - radius * 0.24;
    for (const surface of [canvas, dotsLayer.canvas, sphereLayer.canvas]) {
      surface.width = width * ratio;
      surface.height = height * ratio;
    }
    dots = landDots(Math.round(Math.min(4e4, Math.max(13e3, radius * radius * 0.17))));
    ink = withStops(
      ctx.createLinearGradient(centreX - radius, centreY, centreX + radius * 0.94, centreY - radius * 0.62),
      INK,
    );
    drawSphere();
    return true;
  };

  const draw = () => {
    const leg = LEGS[legIndex];
    const progress = smooth(legTime / leg.flightSeconds);
    const longitude = (leg.from.longitude - leg.distance * progress + turned) * DEGREE;
    const tilt =
      ((leg.from.latitude + (leg.to.latitude - leg.from.latitude) * progress) * 0.55 - 20) * DEGREE;
    const [sinLon, cosLon, sinTilt, cosTilt] = [
      Math.sin(longitude),
      Math.cos(longitude),
      Math.sin(tilt),
      Math.cos(tilt),
    ];
    /** Place on the canvas, and depth: above 0 is the side facing the visitor. */
    const project = ([x, y, z]: Vector) => {
      const turnedZ = x * sinLon + z * cosLon;
      return {
        x: centreX + radius * (x * cosLon - z * sinLon),
        y: centreY - radius * (y * cosTilt - turnedZ * sinTilt),
        depth: y * sinTilt + turnedZ * cosTilt,
      };
    };

    dotsLayer.setTransform(ratio, 0, 0, ratio, 0, 0);
    dotsLayer.globalCompositeOperation = "source-over";
    dotsLayer.clearRect(0, 0, width, height);
    dotsLayer.fillStyle = "#fff";
    for (const { position, length, brightness } of dots) {
      const { x, y, depth } = project(position);
      if (depth < 0.02) continue;
      dotsLayer.globalAlpha = (0.45 + 0.55 * brightness) * Math.min(1, 0.4 + depth * 1.3);
      dotsLayer.fillRect(x, y - length / 2, 1.5, length);
    }
    dotsLayer.globalAlpha = 1;
    dotsLayer.globalCompositeOperation = "source-in";
    dotsLayer.fillStyle = ink;
    dotsLayer.fillRect(0, 0, width, height);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sphereLayer.canvas, 0, 0);
    ctx.drawImage(dotsLayer.canvas, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.strokeStyle = ctx.fillStyle = ink;
    ctx.lineCap = "round";

    /* arcs fly above the surface, so they stay visible past the edge of the sphere */
    const drawArc = (arc: Vector[], until: number) => {
      let drawing = false;
      ctx.beginPath();
      for (let k = 0; k <= Math.ceil(until * ARC_POINTS); k++) {
        const { x, y, depth } = project(arc[Math.min(ARC_POINTS, k)]);
        const visible = depth > 0 || Math.hypot(x - centreX, y - centreY) > radius;
        if (visible && drawing) ctx.lineTo(x, y);
        else if (visible) ctx.moveTo(x, y);
        drawing = visible;
      }
      ctx.stroke();
    };
    LEGS.forEach(({ arc }, i) => {
      const age = (legIndex - i + LEGS.length) % LEGS.length;
      if (!age) return;
      ctx.globalAlpha = age < 4 ? 0.75 - age * 0.17 : 0.1;
      ctx.lineWidth = 1.2;
      drawArc(arc, 1);
    });
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 6;
    drawArc(leg.arc, progress);
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.7;
    drawArc(leg.arc, progress);

    const sinceArrival = legTime - leg.flightSeconds;
    for (const exchange of EXCHANGES) {
      const { x, y, depth } = project(exchange.position);
      if (depth < 0.04) continue;
      ctx.globalAlpha = 0.2;
      dot(ctx, x, y, 8);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.6;
      dot(ctx, x, y, 3.2, "stroke");
      if (exchange === leg.to && sinceArrival > 0 && sinceArrival < 1.2) {
        ctx.globalAlpha = 0.8 * (1 - sinceArrival / 1.2);
        ctx.lineWidth = 1.4;
        dot(ctx, x, y, 4 + sinceArrival * 26, "stroke");
      }
    }
    ctx.globalAlpha = 1;

    const destination = project(leg.to.position);
    const showLabel = sinceArrival > -0.05 && destination.depth > 0.05;
    label.style.opacity = showLabel ? "1" : "0";
    if (!showLabel) return;
    if (announced !== leg.to.city) {
      announced = leg.to.city;
      onArrive(leg.to);
    }
    const labelX = Math.min(width - label.offsetWidth - 12, Math.max(12, destination.x + 16));
    label.style.transform = `translate(${Math.round(labelX)}px, ${Math.round(destination.y - 50)}px)`;
  };

  const stop = runWhileVisible(host, (seconds) => {
    const resized = resize();
    if (still && !resized && !grabbed && !spin) return;
    if (!still && !grabbed) {
      legTime += seconds;
      if (legTime > LEGS[legIndex].flightSeconds + REST_SECONDS) {
        legTime = 0;
        legIndex = (legIndex + 1) % LEGS.length;
      }
    }
    if (!grabbed) {
      idle += seconds;
      turned += spin * seconds;
      spin *= Math.exp(-seconds * 2.6);
      if (Math.abs(spin) < 0.5) spin = 0;
      if (idle > 1.2) turned = (wrap(turned + 180) - 180) * Math.exp(-seconds * 1.6);
    }
    draw();
  });

  const overSphere = (event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();
    return Math.hypot(event.clientX - bounds.left - centreX, event.clientY - bounds.top - centreY) < radius;
  };
  const onDown = (event: PointerEvent) => {
    if (!overSphere(event)) return;
    grabbed = { x: event.clientX, time: event.timeStamp };
    spin = 0;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  };
  const onMove = (event: PointerEvent) => {
    if (!grabbed) {
      canvas.style.cursor = overSphere(event) ? "grab" : "";
      return;
    }
    const degrees = -(event.clientX - grabbed.x) / radius / DEGREE;
    const seconds = Math.max(8, event.timeStamp - grabbed.time) / 1e3;
    turned += degrees;
    spin = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, spin * 0.6 + (degrees / seconds) * 0.4));
    grabbed = { x: event.clientX, time: event.timeStamp };
  };
  const onUp = () => {
    if (!grabbed) return;
    grabbed = null;
    idle = 0;
    canvas.style.cursor = "grab";
  };
  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener("pointerdown", onDown, { signal });
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerup", onUp, { signal });
  canvas.addEventListener("pointercancel", onUp, { signal });

  return () => {
    stop();
    listeners.abort();
  };
}
