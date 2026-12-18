/**
 * Protsedural teksturalar — tashqi rasm fayllarisiz.
 * Mahsulot yorliqlari bitta atlasga yig'iladi (bitta draw call uchun).
 */
import * as THREE from 'three';

const ATLAS_COLS = 16;
const ATLAS_ROWS = 16;
const CELL_W = 80;
const CELL_H = 100;

const cache = new Map();

function hexToRgb(hex) {
  const clean = String(hex || '#E30613').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function shade(hex, percent) {
  const { r, g, b } = hexToRgb(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + (percent / 100) * 255)));
  return `rgb(${f(r)}, ${f(g)}, ${f(b)})`;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.length) {
    const last = lines[maxLines - 1];
    if (ctx.measureText(last).width > maxWidth) {
      let trimmed = last;
      while (trimmed.length > 4 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
        trimmed = trimmed.slice(0, -1);
      }
      lines[maxLines - 1] = `${trimmed}…`;
    }
  }
  return lines;
}

/** Bitta mahsulot yorlig'i (paket old tomoni). */
export function drawLabel(ctx, x, y, w, h, product, category) {
  const color = product.rang || category?.rang || '#E30613';
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, shade(color, 14));
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, shade(color, -18));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // nozik diagonal chiziq
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.32);
  ctx.lineTo(x + w, y + h * 0.16);
  ctx.stroke();

  // yuqori lenta — kategoriya
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillRect(x + w * 0.04, y + h * 0.035, w * 0.92, h * 0.15);
  ctx.fillStyle = shade(color, -45);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.max(5, Math.round(h * 0.075))}px Arial, sans-serif`;
  const short = String(category?.qisqa || 'TEZ BOZOR').toUpperCase();
  ctx.fillText(short.length > 16 ? `${short.slice(0, 15)}…` : short, x + w / 2, y + h * 0.11);

  // emoji / belgi
  ctx.font = `${Math.round(h * 0.24)}px "Apple Color Emoji", "Segoe UI Emoji", serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(category?.emoji || '🛒', x + w / 2, y + h * 0.42);

  // nom lentasi
  const nameY = y + h * 0.52;
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fillRect(x + w * 0.04, nameY, w * 0.92, h * 0.34);
  ctx.fillStyle = '#1A1A1A';
  ctx.font = `bold ${Math.max(5, Math.round(h * 0.078))}px Arial, sans-serif`;
  const lines = wrapLines(ctx, product.nom, w * 0.84, 3);
  const lineH = h * 0.105;
  const startY = nameY + h * 0.1 + (lines.length === 1 ? h * 0.07 : 0);
  lines.forEach((line, i) => {
    ctx.fillText(line, x + w / 2, startY + i * lineH);
  });

  // pastki lenta
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x, y + h * 0.9, w, h * 0.1);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.max(4, Math.round(h * 0.055))}px Arial, sans-serif`;
  ctx.fillText('TEZ BOZOR', x + w / 2, y + h * 0.952);
}

/** Barcha mahsulot yorliqlari bitta atlasda. */
export function buildProductAtlas(products, categories) {
  const bySlug = new Map((categories || []).map((c) => [c.slug, c]));
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * CELL_W;
  canvas.height = ATLAS_ROWS * CELL_H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#9aa3ad';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cells = new Map();
  products.slice(0, ATLAS_COLS * ATLAS_ROWS).forEach((product, index) => {
    const col = index % ATLAS_COLS;
    const row = Math.floor(index / ATLAS_COLS);
    const x = col * CELL_W;
    const y = row * CELL_H;
    drawLabel(ctx, x, y, CELL_W, CELL_H, product, bySlug.get(product.kategoriya));
    // UV: WebGL pastdan yuqoriga sanaydi
    cells.set(String(product.id), [col / ATLAS_COLS, 1 - (row + 1) / ATLAS_ROWS]);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return { texture, cells };
}

/** Savat va admin uchun kichik rasm (data URL). */
export function productThumbUrl(product, category) {
  if (product.rasm) return product.rasm;
  const key = `thumb:${product.id}:${product.nom}:${product.rang}:${category?.rang}`;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 120;
  canvas.height = 150;
  const ctx = canvas.getContext('2d');
  drawLabel(ctx, 0, 0, canvas.width, canvas.height, product, category);
  const url = canvas.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

/* --------------------------------- lavhalar -------------------------------- */

function canvasTexture(key, width, height, draw) {
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  cache.set(key, texture);
  return texture;
}

export function aisleSignTexture(category) {
  return canvasTexture(`aisle:${category.slug}:${category.nom}:${category.rang}`, 512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 0, 0, w, h, 26);
    ctx.fill();
    ctx.fillStyle = category.rang || '#E30613';
    roundRect(ctx, 0, 0, w * 0.16, h, 26);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 74px "Apple Color Emoji", "Segoe UI Emoji", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(category.emoji || '🛒', w * 0.08, h * 0.53);
    ctx.fillStyle = '#1A1A1A';
    ctx.textAlign = 'left';
    ctx.font = 'bold 44px Arial, sans-serif';
    const name = String(category.nom || '');
    ctx.fillText(name.length > 22 ? `${name.slice(0, 21)}…` : name, w * 0.21, h * 0.43);
    ctx.fillStyle = '#6b7280';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('TEZ BOZOR · 30 daqiqada eshigingda', w * 0.21, h * 0.72);
  });
}

export function promoTexture(sign) {
  const red = sign.rang !== 'yellow';
  const bg = red ? '#E30613' : '#FFD400';
  const fg = red ? '#FFFFFF' : '#1A1A1A';
  return canvasTexture(`promo:${sign.id}:${sign.matn}:${sign.rang}`, 640, 260, (ctx, w, h) => {
    ctx.fillStyle = bg;
    roundRect(ctx, 0, 0, w, h, 26);
    ctx.fill();
    ctx.strokeStyle = red ? '#FFD400' : '#E30613';
    ctx.lineWidth = 12;
    roundRect(ctx, 10, 10, w - 20, h - 20, 20);
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 66px Arial, sans-serif';
    const text = String(sign.matn || '');
    const lines = wrapLines(ctx, text, w - 80, 2);
    const startY = h / 2 - (lines.length - 1) * 38;
    lines.forEach((line, i) => ctx.fillText(line, w / 2, startY + i * 76));
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.globalAlpha = 0.8;
    ctx.fillText('TEZ BOZOR', w / 2, h - 34);
    ctx.globalAlpha = 1;
  });
}

export function checkoutSignTexture(text) {
  return canvasTexture(`checkout:${text}`, 640, 220, (ctx, w, h) => {
    ctx.fillStyle = '#FFD400';
    roundRect(ctx, 0, 0, w, h, 22);
    ctx.fill();
    ctx.strokeStyle = '#1A1A1A';
    ctx.lineWidth = 10;
    roundRect(ctx, 10, 10, w - 20, h - 20, 16);
    ctx.stroke();
    ctx.fillStyle = '#1A1A1A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 64px Arial, sans-serif';
    ctx.fillText(text, w / 2, h / 2 - 8);
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('KASSA', w / 2, h - 38);
  });
}

export function bubbleTexture(text) {
  return canvasTexture(`bubble:${text}`, 320, 160, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 4, 4, w - 8, h - 46, 28);
    ctx.fill();
    ctx.strokeStyle = '#E30613';
    ctx.lineWidth = 6;
    roundRect(ctx, 4, 4, w - 8, h - 46, 28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 22, h - 44);
    ctx.lineTo(w / 2 + 22, h - 44);
    ctx.lineTo(w / 2 + 6, h - 8);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#E30613';
    ctx.stroke();
    ctx.fillStyle = '#1A1A1A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px Arial, sans-serif';
    ctx.fillText(text, w / 2, h / 2 - 16);
  });
}

export function badgeTexture(name, role) {
  return canvasTexture(`badge:${name}:${role}`, 300, 150, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 2, 2, w - 4, h - 4, 18);
    ctx.fill();
    ctx.strokeStyle = '#E30613';
    ctx.lineWidth = 6;
    roundRect(ctx, 2, 2, w - 4, h - 4, 18);
    ctx.stroke();
    ctx.fillStyle = '#E30613';
    ctx.fillRect(14, 14, w - 28, 38);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('TEZ BOZOR', w / 2, 34);
    ctx.fillStyle = '#1A1A1A';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(name, w / 2, 84);
    ctx.fillStyle = '#6b7280';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(role, w / 2, 116);
  });
}

export function boardTexture(text, bg, fg) {
  return canvasTexture(`board:${text}:${bg}:${fg}`, 512, 200, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 50px Arial, sans-serif';
    const lines = wrapLines(ctx, text, w - 60, 2);
    lines.forEach((line, i) => ctx.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 56));
  });
}

/* ------------------------------- fon teksturalari --------------------------- */

export function floorTexture() {
  return canvasTexture('floor', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d9dee4';
    ctx.fillRect(0, 0, w, h);
    const tile = 64;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const light = (x / tile + y / tile) % 2 === 0 ? '#dde2e8' : '#d5dae1';
        ctx.fillStyle = light;
        ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }
    ctx.strokeStyle = '#c2c8d0';
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += tile) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
    for (let i = 0; i < 220; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.16})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
}

export function streetTexture() {
  return canvasTexture('street', 1024, 512, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#9fd0f5');
    sky.addColorStop(1, '#e8f4ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.72);
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.18, 46, 0, Math.PI * 2);
    ctx.fill();

    const buildings = [
      { x: 20, w: 180, h: 210, c: '#b8c4d1' },
      { x: 220, w: 150, h: 300, c: '#a7b5c4' },
      { x: 390, w: 210, h: 170, c: '#c2ccd7' },
      { x: 620, w: 160, h: 260, c: '#9fadbd' },
      { x: 800, w: 200, h: 220, c: '#b4c0cd' },
    ];
    for (const b of buildings) {
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, h * 0.72 - b.h, b.w, b.h);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let y = h * 0.72 - b.h + 18; y < h * 0.72 - 24; y += 34) {
        for (let x = b.x + 14; x < b.x + b.w - 20; x += 32) {
          ctx.fillRect(x, y, 16, 18);
        }
      }
    }
    ctx.fillStyle = '#8e979f';
    ctx.fillRect(0, h * 0.72, w, h * 0.06);
    ctx.fillStyle = '#5c646b';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    ctx.fillStyle = '#e9edf0';
    for (let x = 40; x < w; x += 140) {
      ctx.fillRect(x, h * 0.89, 70, 10);
    }
  });
}

export function pegboardTexture() {
  return canvasTexture('pegboard', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#17191c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2a2d31';
    for (let y = 10; y < h; y += 20) {
      for (let x = 10; x < w; x += 20) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

export function disposeTexture(texture) {
  if (texture && texture.dispose) texture.dispose();
}
