import { ITEMS, targetText } from './store.js';

// 그림: '목표를 행동으로' 양식과 같은 크기·색으로, 행동목표 3가지만 크게 그린다.
export const W = 1369, H = 753;
const SCALE = 2;
const FONT = 'GmarketSans, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
const BG = '#F9F0E9', GREEN = '#1F463B', YELLOW = '#FFB900', DASH = '#EBC75A', INK = '#1B1B1B', RED = '#D8231A';

export async function ensureFonts() {
  try {
    await Promise.race([
      Promise.all([300, 500, 700].map(w => document.fonts.load(`${w} 20px GmarketSans`, '가A1'))),
      new Promise(r => setTimeout(r, 6000)),
    ]);
  } catch { /* 글꼴을 못 받으면 기본 글꼴로 그린다 */ }
}

// 낱말 단위로 줄을 나누고, 한 낱말이 너무 길면 글자 단위로 자른다
function wrap(ctx, text, width) {
  const lines = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const next = cur ? cur + ' ' + word : word;
    if (ctx.measureText(next).width <= width) { cur = next; continue; }
    if (cur) lines.push(cur);
    cur = '';
    for (const ch of word) {
      if (cur && ctx.measureText(cur + ch).width > width) { lines.push(cur); cur = ch; } else cur += ch;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// cy를 가운데로 글을 놓는다. 길면 여러 줄로 나누고, 그래도 넘치면 글자를 줄인다
function block(ctx, text, x, cy, width, height, max, color) {
  let size = max, lines;
  for (; ; size--) {
    ctx.font = `500 ${size}px ${FONT}`;
    lines = wrap(ctx, text, width);
    if (lines.length * size * 1.35 <= height || size <= 9) break;
  }
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => ctx.fillText(l, x, cy + size * 0.36 + (i - (lines.length - 1) / 2) * size * 1.35));
}

export function draw(day, dateLabel, scale = SCALE) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);

  const text = (s, x, y, size, weight, color, align = 'left') => {
    ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = align;
    ctx.fillText(s, x, y);
  };
  const box = (x, y, w, h) => {
    ctx.save();
    ctx.shadowColor = 'rgba(90,60,40,.16)'; ctx.shadowBlur = 8 * scale; ctx.shadowOffsetY = 3 * scale;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
    ctx.restore();
  };
  const dash = (x1, x2, y) => {
    ctx.strokeStyle = DASH; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.setLineDash([]);
  };

  text('매일 행동목표', 66, 98, 58, 700, GREEN);

  // 노란 알약 = 날짜
  ctx.font = `500 24px ${FONT}`;
  const pw = ctx.measureText(dateLabel).width + 56;
  ctx.fillStyle = YELLOW; ctx.beginPath(); ctx.roundRect(1304 - pw, 51, pw, 54, 27); ctx.fill();
  text(dateLabel, 1304 - pw / 2, 87, 24, 500, GREEN, 'center');

  box(66, 138, 1238, 548);
  text('행동목표 3가지 (일 단위)', 102, 194, 30, 700, GREEN);

  // 한 줄 = 목표(빨강) + 그날 적은 것(검정)
  ITEMS.forEach((_, i) => {
    const top = 214 + i * 150, cy = top + 75;
    block(ctx, `${i + 1}.`, 102, cy, 50, 60, 40, INK);
    block(ctx, targetText(i, day.goals.acts[i]), 152, cy, 330, 120, 40, RED);
    block(ctx, day.acts[i].trim(), 506, cy, 762, 130, 40, INK);
    if (i < 2) dash(102, 1268, top + 150);
  });

  text('열심히만 해서는 성공할 수 없다', 66, 728, 22, 500, GREEN);
  return canvas;
}

export const toBlob = canvas => new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('이미지를 만들지 못했어요')), 'image/png'));
