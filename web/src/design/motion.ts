export const durations = {
  hero: 600,
  hover: 200,
  purchase: 250,
  quantity: 150,
  balance: 400,
  grid: 350,
  filter: 250,
  drawer: 300,
  milestone: 350,
  personality: 600,
  receipt: 450,
};
export function transition(event: keyof typeof durations, reduced: boolean) {
  return {
    duration: reduced ? 0 : durations[event] / 1000,
    ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
  };
}
export const tapSpring = {
  type: "spring",
  stiffness: 380,
  damping: 28,
  mass: 0.7,
} as const;
// Retarget from the displayed amount. Never use this output for orders.
export function counter(initial: number, paint: (value: number) => void) {
  let current = initial,
    frame = 0;
  function cancel() {
    cancelAnimationFrame(frame);
  }
  function update(goal: number, reduced = false) {
    cancel();
    const start = current,
      t = performance.now();
    function tick(now: number) {
      const u = reduced
        ? 1
        : Math.min(1, Math.max(0, (now - t) / durations.balance));
      current = Math.round(start + (goal - start) * (1 - (1 - u) ** 3));
      paint(current);
      if (u < 1) frame = requestAnimationFrame(tick);
    }
    tick(t);
  }
  return { update, cancel };
}
