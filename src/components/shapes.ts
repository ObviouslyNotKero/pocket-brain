export type Arc = { from: number; to: number };

const clamp = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

export function gaugeArcs(value: number, weights: number[], sweep: number, gap: number) {
  const total = weights.reduce((a, w) => a + w, 0);
  const usable = sweep - gap * (weights.length - 1);
  const at = clamp(value) * total;
  let before = 0;
  let angle = -sweep / 2;
  let knob: number | null = null;
  const arcs = weights.map((w) => {
    const arc: Arc = { from: angle, to: angle + (usable * w) / total };
    const on = at > before + 1e-9;
    if (on) knob = arc.from + (arc.to - arc.from) * Math.min(1, (at - before) / w);
    before += w;
    angle = arc.to + gap;
    return { ...arc, on };
  });
  return { arcs, knob: knob as number | null };
}

export function arcPath(cx: number, cy: number, r: number, { from, to }: Arc) {
  const point = (deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  };
  return `M ${point(from)} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;
}

export function plot(values: number[], width: number, height: number, pad = 0) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  return values.map((v, i) => ({
    x: values.length > 1 ? pad + i * step : width / 2,
    y: max === min ? height / 2 : pad + (1 - (v - min) / (max - min)) * (height - pad * 2),
  }));
}

export function curve(points: { x: number; y: number }[]) {
  return points
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const last = points[i - 1];
      const mid = (last.x + p.x) / 2;
      return `C ${mid} ${last.y} ${mid} ${p.y} ${p.x} ${p.y}`;
    })
    .join(' ');
}
