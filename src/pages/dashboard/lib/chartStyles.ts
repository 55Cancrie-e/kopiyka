/** Tooltip colours from the theme tokens, so charts follow light and dark mode. */
export const tooltipStyle = {
  contentStyle: {
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: 10,
    color: 'var(--ink)',
    fontSize: 13,
  },
  labelStyle: { color: 'var(--muted)', marginBottom: 2 },
  itemStyle: { color: 'var(--ink)', padding: 0 },
  cursor: { fill: 'var(--sunken)' },
}

/** Quiet axes: muted labels, no lines. */
export const axisProps = {
  stroke: 'var(--muted)',
  tickLine: false,
  axisLine: false,
  fontSize: 12,
}
