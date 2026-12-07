// Procedural canvas textures for prints, paintings, screens and fabric patterns.
import * as THREE from 'three';

type Draw = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void;
const cache = new Map<string, THREE.CanvasTexture>();

function tex(key: string, w: number, h: number, draw: Draw, seed = 1) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  let s = seed;
  draw(c.getContext('2d')!, w, h, () => ((s = (s * 16807) % 2147483647) / 2147483647));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}

const stars = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`;
    g.fillRect(r() * w, r() * h, r() < 0.95 ? 1 : 2, r() < 0.95 ? 1 : 2);
  }
};

export const milkyWay = () => tex('milky', 1024, 720, (g, w, h, r) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#07080f'); sky.addColorStop(0.55, '#2a2338'); sky.addColorStop(0.85, '#a87a6a'); sky.addColorStop(1, '#d9a57a');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  stars(g, w, h * 0.8, r, 1400);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 1300; i++) { // the galactic band
    const t = r(), x = w * 0.35 + t * w * 0.25 + (r() - 0.5) * 120, y = h * (0.05 + t * 0.7);
    g.fillStyle = `rgba(${150 + r() * 60},${120 + r() * 60},${150 + r() * 60},0.018)`;
    g.beginPath(); g.arc(x, y, 6 + r() * 22, 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#050505';
  g.fillRect(0, h * 0.9, w, h * 0.1);
  for (let i = 0; i < 60; i++) { // tree silhouette
    g.beginPath(); g.arc(w * 0.66 + (r() - 0.5) * 140, h * 0.62 + r() * 0.25 * h, 25 + r() * 40, 0, Math.PI * 2); g.fill();
  }
  g.fillRect(w * 0.655, h * 0.7, 14, h * 0.25);
}, 3);

export const galaxy = () => tex('galaxy', 512, 512, (g, w, h, r) => {
  g.fillStyle = '#121433'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const t = r(), x = t * w + (r() - 0.5) * 120, y = h - t * h + (r() - 0.5) * 120;
    g.fillStyle = ['rgba(214,96,190,0.08)', 'rgba(120,90,220,0.08)', 'rgba(80,120,230,0.07)'][i % 3];
    g.beginPath(); g.arc(x, y, 10 + r() * 30, 0, Math.PI * 2); g.fill();
  }
  stars(g, w, h, r, 700);
}, 5);

export const sunset = () => tex('sunset', 1024, 800, (g, w, h, r) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#3d5ca8'); sky.addColorStop(0.35, '#c46aa0'); sky.addColorStop(0.5, '#f2a33a'); sky.addColorStop(0.62, '#f6c55a'); sky.addColorStop(1, '#5a74b8');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(w * 0.55, h * 0.52, 40, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 260; i++) { // dabs of paint
    const y = r() * h * 0.5, x = r() * w;
    g.fillStyle = ['#7d4f9a', '#e9e3f2', '#f08a3c', '#b13d4a', '#ffffff'][i % 5];
    g.globalAlpha = 0.25 + r() * 0.5;
    g.beginPath(); g.ellipse(x, y, 10 + r() * 40, 6 + r() * 16, r() * 3, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 160; i++) { // reflection on the water
    g.fillStyle = ['#f6b54a', '#8a6cb4', '#e45b3a'][i % 3];
    g.globalAlpha = 0.35;
    g.fillRect(w * 0.3 + r() * w * 0.5, h * 0.6 + r() * h * 0.35, 30 + r() * 80, 4);
  }
  g.globalAlpha = 1;
}, 9);

export const ship = () => tex('ship', 640, 480, (g, w, h, r) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#9a9a9a'); sky.addColorStop(1, '#e2e2e2');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#3b3b3b';
  for (let i = 0; i < 90; i++) { g.lineWidth = 1 + r() * 3; g.beginPath(); const y = h * 0.55 + r() * h * 0.45; g.arc(r() * w, y, 20 + r() * 50, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.fillStyle = '#1e1e1e';
  g.beginPath(); g.moveTo(w * 0.3, h * 0.62); g.lineTo(w * 0.62, h * 0.6); g.lineTo(w * 0.57, h * 0.7); g.lineTo(w * 0.34, h * 0.7); g.fill();
  g.fillRect(w * 0.42, h * 0.2, 4, h * 0.42); g.fillRect(w * 0.52, h * 0.25, 4, h * 0.37);
  g.fillStyle = '#d9d9d9';
  for (const [x, y] of [[0.36, 0.25], [0.46, 0.3], [0.36, 0.42], [0.46, 0.45]]) g.fillRect(w * x, h * y, w * 0.08, h * 0.1);
}, 13);

export const figure = () => tex('figure', 400, 760, (g, w, h) => {
  g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#e8e8e8'; g.lineCap = 'round';
  const curves = [[200, 80, 260, 200, 180, 320], [180, 320, 120, 460, 210, 600], [230, 330, 300, 470, 240, 640], [160, 150, 110, 260, 150, 380]];
  curves.forEach(([a, b, c, d, e, f], i) => { g.lineWidth = 10 - i * 2; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); });
});

export const raven = () => tex('raven', 400, 500, (g, w, h) => {
  g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#121216';
  g.beginPath(); g.ellipse(200, 260, 80, 140, 0.3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(160, 120, 45, 40, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(120, 110); g.lineTo(70, 130); g.lineTo(125, 135); g.fill();
  g.strokeStyle = '#5a3e2b'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 420); g.lineTo(400, 380); g.stroke();
});

export const mountain = () => tex('mountain', 500, 500, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1f4fa8'); sky.addColorStop(1, '#7fb0e6');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e9edf2'; g.beginPath(); g.moveTo(330, 120); g.lineTo(470, 420); g.lineTo(180, 420); g.fill();
  g.fillStyle = '#7d8590'; g.beginPath(); g.moveTo(330, 120); g.lineTo(380, 420); g.lineTo(300, 420); g.fill();
  g.fillStyle = '#4a5260'; g.fillRect(0, 420, w, 80);
});

export const abstractNude = () => tex('nude', 300, 400, (g, w, h, r) => {
  g.fillStyle = '#3a1830'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) { g.fillStyle = ['#8e2236', '#2c2a6a', '#5a1d3a'][i % 3]; g.globalAlpha = 0.4; g.fillRect(r() * w, r() * h, 20 + r() * 60, 6 + r() * 20); }
  g.globalAlpha = 1; g.strokeStyle = '#f0d6e4'; g.lineWidth = 22; g.lineCap = 'round';
  g.beginPath(); g.moveTo(190, 40); g.quadraticCurveTo(110, 180, 170, 360); g.stroke();
}, 21);

export const photo = () => tex('photo', 300, 400, (g, w, h, r) => {
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#d8c3a3'); bg.addColorStop(1, '#8a6c55');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) { g.fillStyle = ['#2a2522', '#c48f78', '#3d4a6a'][i % 3]; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(100 + r() * 100, 80 + r() * 260, 20 + r() * 25, 30 + r() * 50, 0, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
}, 31);

export const plaid = () => {
  const t = tex('plaid', 256, 256, (g, w, h) => {
    g.fillStyle = '#e9ebe6'; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.75;
    g.fillStyle = '#3f4b46'; g.fillRect(0, 60, w, 60); g.fillRect(60, 0, 60, h);
    g.fillStyle = '#8e9d93'; g.fillRect(0, 170, w, 20); g.fillRect(170, 0, 20, h);
    g.fillStyle = '#1e2422'; g.fillRect(0, 85, w, 8); g.fillRect(85, 0, 8, h);
    g.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export const screenVideo = () => tex('screenVideo', 1024, 600, (g, w, h, r) => {
  g.fillStyle = '#0f0f10'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1c1c1e'; g.fillRect(0, 0, w, 34);
  const v = g.createLinearGradient(30, 60, 700, 420);
  v.addColorStop(0, '#33435a'); v.addColorStop(1, '#a6845c');
  g.fillStyle = v; g.fillRect(30, 60, 690, 390);
  g.fillStyle = '#d9b089'; g.beginPath(); g.arc(380, 210, 55, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4a5a3a'; g.fillRect(300, 270, 160, 180);
  for (let i = 0; i < 7; i++) {
    g.fillStyle = ['#3d6b4f', '#7a3048', '#2f4f7a', '#8a6a2f'][i % 4]; g.fillRect(745, 60 + i * 76, 120, 66);
    g.fillStyle = '#8a8a8a'; g.fillRect(875, 66 + i * 76, 110 * (0.5 + r() * 0.5), 8); g.fillRect(875, 82 + i * 76, 80, 6);
  }
  g.fillStyle = '#e6e6e6'; g.fillRect(30, 470, 420, 14);
  g.fillStyle = '#8a8a8a'; g.fillRect(30, 495, 300, 9);
}, 41);

export const screenCode = () => tex('screenCode', 1024, 600, (g, w, h, r) => {
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0d1324'); bg.addColorStop(0.75, '#2a2440'); bg.addColorStop(1, '#a8673c');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  stars(g, w, h * 0.6, r, 300);
  g.fillStyle = 'rgba(18,20,26,0.92)'; g.fillRect(40, 40, 760, 500);
  g.fillStyle = 'rgba(28,30,38,0.95)'; g.fillRect(40, 40, 170, 500);
  for (let i = 0; i < 30; i++) {
    g.fillStyle = ['#c792ea', '#82aaff', '#c3e88d', '#89ddff', '#ffcb6b', '#9aa0aa'][Math.floor(r() * 6)];
    g.fillRect(230 + (i % 4) * 14, 60 + i * 15, 80 + r() * 380, 6);
    g.fillStyle = '#5a5f6a'; g.fillRect(55, 60 + i * 15, 60 + r() * 80, 5);
  }
  g.fillStyle = 'rgba(18,20,26,0.92)'; g.fillRect(820, 40, 170, 230);
}, 51);

export const laptopScreen = () => tex('laptop', 640, 400, (g, w, h) => {
  g.fillStyle = '#ece7df'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c99a62'; g.beginPath(); g.moveTo(0, 260); g.lineTo(w, 220); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.fillStyle = '#f7f5f0'; g.fillRect(230, 120, 190, 130);
  g.fillStyle = '#1d1c1a'; g.fillRect(250, 190, 150, 22);
  g.fillStyle = '#ffffff'; g.fillRect(520, 280, 100, 100);
});

export const clockFace = () => tex('clock', 256, 256, (g) => {
  g.fillStyle = '#f2ead8'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#222'; g.font = 'bold 22px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2;
    g.fillText(n, 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96);
  });
  g.strokeStyle = '#111'; g.lineCap = 'round';
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 45, 128 - 30); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 20, 128 + 70); g.stroke();
});
