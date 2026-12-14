/**
 * One animation loop for the whole page. A scene only runs while its element is on
 * (or close to) the screen, and the loop stops when there is nothing left to run.
 */
type Tick = (seconds: number) => void;

interface Scene {
  element: Element;
  tick: Tick;
  visible: boolean;
}

const MAX_STEP = 0.06;
const scenes = new Set<Scene>();
let observer: IntersectionObserver | undefined;
let frame = 0;
let lastTime = 0;

function loop(time: number) {
  const seconds = Math.max(0, Math.min(MAX_STEP, (time - lastTime) / 1e3));
  lastTime = time;
  for (const scene of scenes) if (scene.visible) scene.tick(seconds);
  frame = scenes.size ? requestAnimationFrame(loop) : 0;
}

/** Calls `tick` on every frame while `element` is visible. Returns the function that stops it. */
export function runWhileVisible(element: Element, tick: Tick) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        for (const scene of scenes) if (scene.element === entry.target) scene.visible = entry.isIntersecting;
    },
    { rootMargin: "80px" },
  );

  const scene: Scene = { element, tick, visible: false };
  scenes.add(scene);
  /* observing again makes the observer report the current state, also when another scene uses the element */
  observer.unobserve(element);
  observer.observe(element);
  if (!frame) frame = requestAnimationFrame(loop);

  return () => {
    scenes.delete(scene);
    if (![...scenes].some((other) => other.element === element)) observer?.unobserve(element);
  };
}

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
