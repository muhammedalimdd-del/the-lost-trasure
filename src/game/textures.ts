import * as THREE from 'three';

const STONE_TEX_URL = '/src/assets/images/tex_ancient_stone_1795535601938.jpg';
const GROUND_TEX_URL = '/src/assets/images/tex_jungle_ground_1795535606887.jpg';
const BARK_TEX_URL = '/src/assets/images/tex_ancient_bark_1795535602143.jpg';
const FABRIC_TEX_URL = '/src/assets/images/tex_weathered_fabric_1795538942318.jpg';
const LEATHER_TEX_URL = '/src/assets/images/tex_aged_leather_1795538941912.jpg';
const WATER_PHOTO_TEX_URL = '/src/assets/images/tex_river_water_1795538943177.jpg';

export interface ProceduralTexturePack {
  stoneMap: THREE.Texture;
  stoneBump: THREE.CanvasTexture;
  groundMap: THREE.Texture;
  groundBump: THREE.CanvasTexture;
  barkMap: THREE.Texture;
  barkBump: THREE.CanvasTexture;
  fabricMap: THREE.Texture;
  fabricBump: THREE.CanvasTexture;
  leatherMap: THREE.Texture;
  leatherBump: THREE.CanvasTexture;
  waterPhotoMap: THREE.Texture;
  waterMap: THREE.CanvasTexture;
  leafClusterMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureCanvasTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function loadSeamlessTexture(
  loader: THREE.TextureLoader,
  url: string,
  anisotropy: number,
  repeatX: number,
  repeatY: number
): THREE.Texture {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Combines our 6 photorealistic seamless PBR image tiles (ancient mossy sandstone,
 * damp jungle floor, gnarled banyan bark, weathered expedition cloth, distressed
 * full-grain leather, natural emerald river water) with calibrated procedural bump maps,
 * realistic alpha-cutout tropical leaf clusters, and contact shadows.
 */
export function createProceduralTexturePack(renderer: THREE.WebGLRenderer): ProceduralTexturePack {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loader = new THREE.TextureLoader();

  // Photorealistic seamless image albedo maps (hosted local assets)
  const stoneMap = loadSeamlessTexture(loader, STONE_TEX_URL, maxAniso, 2, 2);
  const groundMap = loadSeamlessTexture(loader, GROUND_TEX_URL, maxAniso, 22, 22);
  const barkMap = loadSeamlessTexture(loader, BARK_TEX_URL, maxAniso, 2, 3);
  const fabricMap = loadSeamlessTexture(loader, FABRIC_TEX_URL, maxAniso, 2, 2);
  const leatherMap = loadSeamlessTexture(loader, LEATHER_TEX_URL, maxAniso, 2, 2);
  const waterPhotoMap = loadSeamlessTexture(loader, WATER_PHOTO_TEX_URL, maxAniso, 2, 10);

  // 1. High-relief stone masonry bump map
  const [stoneBumpCanvas, sbCtx] = makeCanvas(512);
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 4;
    const colW = 512 / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const v = 148 + ((r * 19 + c * 31) % 40);
      sbCtx.fillStyle = `rgb(${v},${v},${v})`;
      sbCtx.fillRect(x + 4, y + 4, colW - 8, rowH - 8);
      sbCtx.fillStyle = '#1f1f1f';
      sbCtx.fillRect(x, y, colW, 4);
      sbCtx.fillRect(x, y, 4, rowH);
    }
  }
  for (let i = 0; i < 900; i++) {
    const px = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * 512;
    const py = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * 512;
    const rad = 1 + (i % 5);
    sbCtx.fillStyle = i % 2 === 0 ? 'rgba(230,230,230,0.22)' : 'rgba(35,35,35,0.24)';
    sbCtx.fillRect(px, py, rad, rad);
  }

  // 2. Ground micro-relief bump map
  const [groundBumpCanvas, gbCtx] = makeCanvas(512);
  gbCtx.fillStyle = '#787878';
  gbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const rx = Math.abs((Math.sin(i * 91.7) * 43758.5) % 1) * 512;
    const ry = Math.abs((Math.sin(i * 37.3) * 19384.2) % 1) * 512;
    const r = 3 + (i % 12);
    gbCtx.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.22)' : 'rgba(50,50,50,0.22)';
    gbCtx.beginPath();
    gbCtx.arc(rx, ry, r, 0, Math.PI * 2);
    gbCtx.fill();
  }

  // 3. Vertical bark fissure bump map
  const [barkBumpCanvas, bbCtx] = makeCanvas(256);
  bbCtx.fillStyle = '#777777';
  bbCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 5) {
    const v = 50 + ((x * 29) % 165);
    bbCtx.fillStyle = `rgb(${v},${v},${v})`;
    bbCtx.fillRect(x, 0, 3, 256);
  }

  // 4. Woven fabric & creased cloth micro-bump map
  const [fabricBumpCanvas, fbCtx] = makeCanvas(256);
  fbCtx.fillStyle = '#7c7c7c';
  fbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    fbCtx.fillStyle = y % 6 === 0 ? 'rgba(210,210,210,0.26)' : 'rgba(40,40,40,0.22)';
    fbCtx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 3) {
    fbCtx.fillStyle = x % 6 === 0 ? 'rgba(200,200,200,0.2)' : 'rgba(45,45,45,0.2)';
    fbCtx.fillRect(x, 0, 1, 256);
  }

  // 5. Full-grain leather crease & pore bump map
  const [leatherBumpCanvas, lbCtx] = makeCanvas(256);
  lbCtx.fillStyle = '#7a7a7a';
  lbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const lx = Math.abs((Math.sin(i * 63.1) * 18341.7) % 1) * 256;
    const ly = Math.abs((Math.cos(i * 27.9) * 12491.3) % 1) * 256;
    lbCtx.fillStyle = i % 2 === 0 ? 'rgba(215,215,215,0.22)' : 'rgba(35,35,35,0.24)';
    lbCtx.fillRect(lx, ly, 2 + (i % 5), 2 + (i % 4));
  }

  // 6. Shimmering river ripple normal/bump & waterfall foam texture
  const [waterCanvas, wCtx] = makeCanvas(256);
  const grad = wCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#5a9488');
  grad.addColorStop(0.5, '#86bfb3');
  grad.addColorStop(1, '#5a9488');
  wCtx.fillStyle = grad;
  wCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    const wx = Math.abs((Math.sin(i * 41.2) * 9823.1) % 1) * 256;
    const wy = Math.abs((Math.cos(i * 19.8) * 5182.7) % 1) * 256;
    wCtx.fillStyle = i % 3 === 0 ? 'rgba(240, 252, 250, 0.36)' : 'rgba(180, 228, 220, 0.22)';
    wCtx.fillRect(wx, wy, 3 + (i % 8), 20 + (i % 28));
  }

  // 7. Realistic Alpha-Tested Tropical Foliage Leaf Cluster Card (no blobby spheres!)
  const [leafCanvas, lCtx] = makeCanvas(512);
  lCtx.clearRect(0, 0, 512, 512);

  lCtx.strokeStyle = '#3c3120';
  lCtx.lineWidth = 7;
  lCtx.lineCap = 'round';
  const twigs = [
    [256, 460, 256, 120],
    [256, 360, 120, 220],
    [256, 340, 395, 210],
    [256, 250, 145, 130],
    [256, 240, 370, 125],
  ];
  for (const [x1, y1, x2, y2] of twigs) {
    lCtx.beginPath();
    lCtx.moveTo(x1, y1);
    lCtx.lineTo(x2, y2);
    lCtx.stroke();
  }

  let leafSeed = 7731;
  const lRand = () => {
    leafSeed = (leafSeed * 16807) % 2147483647;
    return (leafSeed - 1) / 2147483646;
  };
  const leafPalette = ['#26421d', '#345824', '#46702d', '#588235', '#6e943f', '#2d4d21'];
  for (let i = 0; i < 135; i++) {
    const angle = lRand() * Math.PI * 2;
    const dist = Math.sqrt(lRand()) * 195;
    const lx = 256 + Math.cos(angle) * dist;
    const ly = 248 + Math.sin(angle) * dist * 0.88;
    const len = 34 + lRand() * 38;
    const wid = 13 + lRand() * 14;
    const rot = angle + (lRand() - 0.5) * 1.1;

    lCtx.save();
    lCtx.translate(lx, ly);
    lCtx.rotate(rot);

    lCtx.fillStyle = leafPalette[Math.floor(lRand() * leafPalette.length)];
    lCtx.beginPath();
    lCtx.moveTo(0, -len * 0.5);
    lCtx.quadraticCurveTo(wid, 0, 0, len * 0.5);
    lCtx.quadraticCurveTo(-wid, 0, 0, -len * 0.5);
    lCtx.fill();

    lCtx.strokeStyle = 'rgba(182, 214, 118, 0.35)';
    lCtx.lineWidth = 1.4;
    lCtx.beginPath();
    lCtx.moveTo(0, -len * 0.42);
    lCtx.lineTo(0, len * 0.42);
    lCtx.stroke();
    lCtx.restore();
  }

  // 8. Soft Radial Contact Shadow Disc
  const [shadowCanvas, shCtx] = makeCanvas(128);
  const radGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  radGrad.addColorStop(0, 'rgba(6, 10, 6, 0.78)');
  radGrad.addColorStop(0.55, 'rgba(6, 10, 6, 0.36)');
  radGrad.addColorStop(1, 'rgba(6, 10, 6, 0.0)');
  shCtx.fillStyle = radGrad;
  shCtx.fillRect(0, 0, 128, 128);

  const stoneBump = configureCanvasTexture(stoneBumpCanvas, false, maxAniso, 2, 2);
  const groundBump = configureCanvasTexture(groundBumpCanvas, false, maxAniso, 22, 22);
  const barkBump = configureCanvasTexture(barkBumpCanvas, false, maxAniso, 2, 3);
  const fabricBump = configureCanvasTexture(fabricBumpCanvas, false, maxAniso, 2, 2);
  const leatherBump = configureCanvasTexture(leatherBumpCanvas, false, maxAniso, 2, 2);
  const waterMap = configureCanvasTexture(waterCanvas, true, maxAniso, 2, 10);
  const leafClusterMap = configureCanvasTexture(leafCanvas, true, maxAniso, 1, 1);
  leafClusterMap.wrapS = THREE.ClampToEdgeWrapping;
  leafClusterMap.wrapT = THREE.ClampToEdgeWrapping;
  const contactShadowMap = configureCanvasTexture(shadowCanvas, false, maxAniso, 1, 1);
  contactShadowMap.wrapS = THREE.ClampToEdgeWrapping;
  contactShadowMap.wrapT = THREE.ClampToEdgeWrapping;

  return {
    stoneMap,
    stoneBump,
    groundMap,
    groundBump,
    barkMap,
    barkBump,
    fabricMap,
    fabricBump,
    leatherMap,
    leatherBump,
    waterPhotoMap,
    waterMap,
    leafClusterMap,
    contactShadowMap,
    dispose: () => {
      stoneMap.dispose();
      stoneBump.dispose();
      groundMap.dispose();
      groundBump.dispose();
      barkMap.dispose();
      barkBump.dispose();
      fabricMap.dispose();
      fabricBump.dispose();
      leatherMap.dispose();
      leatherBump.dispose();
      waterPhotoMap.dispose();
      waterMap.dispose();
      leafClusterMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
