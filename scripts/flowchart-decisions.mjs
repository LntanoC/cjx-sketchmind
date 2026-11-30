// Work on the converter's native elements while their coordinates and bindings
// are still in the same units. Hand-edited scenes bypass this step.
const words = new Intl.Segmenter('zh', { granularity: 'word' });
const units = text => Array.from(text).reduce((sum, ch) =>
  sum + (/\s/u.test(ch) ? 0.32 : /[\x21-\x7e]/.test(ch) ? 0.64 : 1), 0);

function balancedLines(paragraph) {
  const total = units(paragraph);
  const count = Math.ceil(total / Math.max(10, Math.sqrt(total * 3)));
  if (count < 2) return [paragraph];
  const tokens = [];
  for (const { segment } of words.segment(paragraph)) {
    // Keep closing punctuation and Chinese particles off the start of a line.
    if (tokens.length && /^(?:[\s\p{Pe}\p{Pf}，。！？、：；,.!?:;]+|[的地得])$/u.test(segment)) {
      tokens[tokens.length - 1] += segment;
    } else tokens.push(segment);
  }
  const lines = [];
  let row = '', used = 0, remaining = total;
  for (const token of tokens) {
    const size = units(token);
    const target = remaining / (count - lines.length);
    if (row && lines.length + 1 < count && used + size / 2 > target) {
      lines.push(row.trimEnd());
      remaining -= used;
      row = ''; used = 0;
    }
    row += token;
    used += size;
  }
  return [...lines, row.trimEnd()];
}

function fitDecision(shape, label) {
  const font = label.fontSize;
  const source = label.originalText || label.text;
  if (!source?.trim() || !font || shape.angle) return false;
  const lines = source.split('\n').flatMap(balancedLines);
  // Calibrate the estimate against the converter's measured label. A bound
  // Excalidraw label gets half the diamond's width and height, less padding.
  const measured = Math.max(...label.text.split('\n').map(units));
  const advance = Math.max(font, measured ? label.width / measured : font);
  const width = Math.ceil(Math.max(...lines.map(units)) * advance);
  const height = lines.length * font * (label.lineHeight || 1.25);
  const ratio = Math.max(0.75, 2 * (width + 12) / shape.width, 2 * (height + 10) / shape.height);
  if (ratio > 0.95) return false;
  const w = shape.width * ratio, h = shape.height * ratio;
  const cx = shape.x + shape.width / 2, cy = shape.y + shape.height / 2;
  Object.assign(shape, { x: cx - w / 2, y: cy - h / 2, width: w, height: h });
  const text = lines.join('\n');
  Object.assign(label, { x: cx - width / 2, y: cy - height / 2, width, height, text, originalText: text });
  return true;
}

// Keep the existing route. Extend its terminal segment to the new outline,
// preserving an orthogonal approach whenever it intersects that outline.
function attach(shape, point, neighbor, binding) {
  const rx = shape.width / 2, ry = shape.height / 2;
  const cx = shape.x + rx, cy = shape.y + ry;
  let x = point[0] - cx, y = point[1] - cy;
  const dx = neighbor[0] - point[0], dy = neighbor[1] - point[1];
  let gx = dx, gy = dy;
  if (Math.abs(dx) <= Math.abs(dy) && Math.abs(dx) < 1 && Math.abs(x) < rx && (y || dy)) {
    gy = Math.sign(y || dy); gx = 0;
    y = gy * ry * (1 - Math.abs(x) / rx);
  } else if (Math.abs(dy) < 1 && Math.abs(y) < ry && (x || dx)) {
    gx = Math.sign(x || dx); gy = 0;
    x = gx * rx * (1 - Math.abs(y) / ry);
  } else {
    if (!x && !y) { x = dx; y = dy; }
    const distance = Math.abs(x) / rx + Math.abs(y) / ry;
    if (!distance) return point;
    x /= distance; y /= distance;
    gx = x; gy = y;
  }
  binding.fixedPoint = [(x / rx + 1) / 2, (y / ry + 1) / 2];
  const length = Math.hypot(gx, gy) || 1;
  const gap = binding.gap ?? 5;
  return [cx + x + gap * gx / length, cy + y + gap * gy / length];
}

export function compactFlowchartDecisions(scene) {
  const live = scene.elements.filter(e => !e.isDeleted);
  const labels = new Map(live.filter(e => e.type === 'text').map(e => [e.containerId, e]));
  const resized = new Map();
  for (const shape of live) {
    const label = labels.get(shape.id);
    if (shape.type === 'diamond' && label && fitDecision(shape, label)) resized.set(shape.id, shape);
  }
  for (const arrow of live) {
    if (arrow.type !== 'arrow' || !(arrow.points?.length >= 2)) continue;
    const start = resized.get(arrow.startBinding?.elementId), end = resized.get(arrow.endBinding?.elementId);
    if (!start && !end) continue;
    const points = arrow.points.map(([x, y]) => [arrow.x + x, arrow.y + y]);
    const last = points.length - 1;
    const firstPoint = start && attach(start, points[0], points[1], arrow.startBinding);
    if (end) points[last] = attach(end, points[last], points[last - 1], arrow.endBinding);
    if (start) points[0] = firstPoint;
    [arrow.x, arrow.y] = points[0];
    arrow.points = points.map(([x, y]) => [x - arrow.x, y - arrow.y]);
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    arrow.width = Math.max(...xs) - Math.min(...xs);
    arrow.height = Math.max(...ys) - Math.min(...ys);
    for (const segment of arrow.fixedSegments || []) {
      segment.start = [...arrow.points[segment.index - 1]];
      segment.end = [...arrow.points[segment.index]];
    }
  }
}
