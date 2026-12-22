export function plot(values: number[], width: number, height: number, pad = 0) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  return values.map((v, i) => ({
    x: values.length > 1 ? pad + i * step : width / 2,
    y: max === min ? height / 2 : pad + (1 - (v - min) / (max - min)) * (height - pad * 2),
  }));
}
