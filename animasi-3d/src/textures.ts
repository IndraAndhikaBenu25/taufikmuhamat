import * as THREE from "three";

// Deterministic canvas textures (no randomness, so every render frame is identical).
const make = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

export const woodTexture = (base = "#7A4A2C", repeatX = 1, repeatY = 1) => {
  const t = make(512, 512, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
      const x = i * 64;
      c.fillStyle = `rgba(0,0,0,${0.06 + hash(i) * 0.12})`;
      c.fillRect(x, 0, 64, 512);
      c.fillStyle = "rgba(30,15,5,0.55)";
      c.fillRect(x, 0, 4, 512);
      for (let k = 0; k < 14; k++) {
        c.strokeStyle = `rgba(40,20,8,${0.12 + hash(i * 31 + k) * 0.15})`;
        c.lineWidth = 2;
        c.beginPath();
        const gx = x + 8 + hash(i * 7 + k * 3) * 50;
        c.moveTo(gx, 0);
        c.bezierCurveTo(gx + 6, 170, gx - 6, 340, gx + 3, 512);
        c.stroke();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  return t;
};

export const stoneTexture = () => {
  const t = make(512, 512, (c) => {
    c.fillStyle = "#A9A39A";
    c.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++)
      for (let k = 0; k < 4; k++) {
        const off = r % 2 ? 64 : 0;
        const v = 150 + Math.round(hash(r * 13 + k) * 30);
        c.fillStyle = `rgb(${v},${v - 6},${v - 14})`;
        c.fillRect(k * 128 + off + 3, r * 64 + 3, 122, 58);
      }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  return t;
};

export const plaidTexture = (a = "#D63B3B", b = "#F06060") => {
  const t = make(256, 256, (c) => {
    c.fillStyle = a;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = b;
    for (let i = 0; i < 256; i += 64) {
      c.globalAlpha = 0.55;
      c.fillRect(i, 0, 22, 256);
      c.fillRect(0, i, 256, 22);
    }
    c.globalAlpha = 0.35;
    c.fillStyle = "#ffffff";
    for (let i = 32; i < 256; i += 64) {
      c.fillRect(i, 0, 4, 256);
      c.fillRect(0, i, 256, 4);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
};

export const signTexture = (text: string) =>
  make(1024, 256, (c) => {
    c.fillStyle = "#FFF8EC";
    c.fillRect(0, 0, 1024, 256);
    c.strokeStyle = "#3A2418";
    c.lineWidth = 18;
    c.strokeRect(9, 9, 1006, 238);
    c.fillStyle = "#3A2418";
    c.font = "900 120px 'DejaVu Sans', Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, 512, 136);
  });

export const skyTexture = () =>
  make(16, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#C9D3DE");
    g.addColorStop(0.45, "#E9E4DA");
    g.addColorStop(0.62, "#F5D6B0");
    g.addColorStop(1, "#E8B48A");
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 512);
  });
