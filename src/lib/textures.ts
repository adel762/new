import * as THREE from 'three';

// Procedural herringbone parquet with subtle wood grain.
export function makeParquetTexture(): THREE.Texture {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b98d5f';
  ctx.fillRect(0, 0, S, S);

  const plankW = S / 8;
  const plankL = plankW * 4;
  const drawPlank = (x: number, y: number, w: number, h: number, horizontal: boolean, tone: number) => {
    ctx.save();
    ctx.translate(x, y);
    if (!horizontal) {
      ctx.rotate(Math.PI / 2);
      ctx.translate(-w, 0);
    }
    const base = 178 + tone * 40;
    ctx.fillStyle = `rgb(${base + 26}, ${base - 12}, ${base - 62})`;
    ctx.fillRect(0, 0, w, h);
    // grain lines
    ctx.strokeStyle = `rgba(90, 60, 35, ${0.12 + tone * 0.08})`;
    ctx.lineWidth = 1.2;
    for (let g = 4; g < h; g += 7) {
      ctx.beginPath();
      ctx.moveTo(0, g + Math.sin(x * 0.01 + g) * 1.5);
      ctx.bezierCurveTo(w * 0.3, g + 2, w * 0.7, g - 2, w, g + Math.sin(g) * 1.2);
      ctx.stroke();
    }
    // edge shadow
    ctx.strokeStyle = 'rgba(70, 45, 25, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    ctx.restore();
  };

  let seed = 7;
  const tone = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed % 100) / 100;
  };

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * plankW * 2;
      const y = row * plankW * 2;
      const t = tone();
      // herringbone: two planks per cell forming an L
      drawPlank(x, y, plankL, plankW, true, t);
      drawPlank(x, y, plankW, plankL, false, 1 - t);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft wall texture with a faint warm plaster feel.
export function makeWallTexture(): THREE.Texture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f3ecdd';
  ctx.fillRect(0, 0, S, S);
  let seed = 13;
  const rnd = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed % 1000) / 1000;
  };
  for (let i = 0; i < 2600; i++) {
    const a = 0.02 + rnd() * 0.03;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(180, 150, 110, ${a})` : `rgba(255, 255, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(rnd() * S, rnd() * S, 1 + rnd() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
