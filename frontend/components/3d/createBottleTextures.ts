import * as THREE from "three";

interface LabelTextureOptions {
  brand?: string;
  name?: string;
  subtext?: string;
  volume?: string;
  liquidColor?: string;
}

const textureCache = new Map<string, THREE.CanvasTexture>();
const MAX_TEXTURE_CACHE_SIZE = 8;

let cachedLogoImage: HTMLImageElement | null = null;
let logoLoading = false;
const onLogoLoadCallbacks: Array<() => void> = [];

function getLogoImage(): HTMLImageElement | null {
  if (typeof window === "undefined") return null;
  if (cachedLogoImage && cachedLogoImage.complete && cachedLogoImage.naturalWidth > 0) {
    return cachedLogoImage;
  }

  if (!logoLoading) {
    logoLoading = true;
    const img = new Image();
    img.src = "/logo-rindi-healthy.webp";
    img.onload = () => {
      cachedLogoImage = img;
      onLogoLoadCallbacks.splice(0).forEach((callback) => callback());
    };
    img.onerror = () => {
      logoLoading = false;
      onLogoLoadCallbacks.splice(0);
    };
  }
  return cachedLogoImage;
}

function drawLabelOnCanvas(ctx: CanvasRenderingContext2D, width: number, height: number, options: LabelTextureOptions) {
  const {
    volume = "30 ML",
  } = options;

  const logo = getLogoImage();

  // --- 1. CRISP WHITE ARTISANAL PAPER LABEL BACKGROUND ---
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  // Soft subtle paper lighting & shadow gradient
  const bgGradient = ctx.createLinearGradient(0, 0, width, 0);
  bgGradient.addColorStop(0, "rgba(240, 236, 228, 0.6)");
  bgGradient.addColorStop(0.25, "rgba(255, 255, 255, 0.98)");
  bgGradient.addColorStop(0.5, "rgba(255, 255, 255, 1)");
  bgGradient.addColorStop(0.75, "rgba(255, 255, 255, 0.98)");
  bgGradient.addColorStop(1, "rgba(240, 236, 228, 0.6)");
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, width, height);

  // Top & bottom subtle border lines on the white paper label
  ctx.save();
  ctx.strokeStyle = "rgba(20, 83, 45, 0.18)";
  ctx.lineWidth = 4;
  ctx.strokeRect(width * 0.02, height * 0.03, width * 0.96, height * 0.94);
  ctx.restore();

  const centerX = width * 0.5;
  const centerY = height * 0.5;

  // --- 2. LUXURY TOP BOTANICAL FRAMING & SUB-MARK ---
  ctx.save();

  // Top bold framing rule
  ctx.strokeStyle = "#0A381E";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(centerX - 360, height * 0.12);
  ctx.lineTo(centerX - 170, height * 0.12);
  ctx.moveTo(centerX + 170, height * 0.12);
  ctx.lineTo(centerX + 360, height * 0.12);
  ctx.stroke();

  // Top diamond accent
  ctx.fillStyle = "#D97706";
  ctx.beginPath();
  ctx.arc(centerX, height * 0.12, 7, 0, Math.PI * 2);
  ctx.fill();

  type ExtendedContext = CanvasRenderingContext2D & { letterSpacing?: string };
  const extCtx = ctx as ExtendedContext;

  // Top prominent header text
  ctx.fillStyle = "#072B16";
  ctx.font = "900 36px 'Be Vietnam Pro', -apple-system, sans-serif";
  extCtx.letterSpacing = "6px";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("COLD PRESSED SHOT", centerX, height * 0.17);

  ctx.restore();

  // --- 3. PROMINENT LOGO RINDI HEALTHY WITH EXACT 1:1 TRUE 3D ASPECT RATIO ---
  ctx.save();
  if (logo && logo.complete && logo.naturalWidth > 0) {
    const naturalAspect = logo.naturalWidth / logo.naturalHeight;
    const uvCorrection = (1.48 / 1024) / ((2 * Math.PI * 0.966) / 2048) * 1.05;
    const logoH = 480;
    const logoW = logoH * naturalAspect * uvCorrection;

    ctx.drawImage(
      logo,
      centerX - logoW / 2,
      centerY - logoH / 2 - 5,
      logoW,
      logoH
    );
  } else {
    // Elegant fallback text until image loads
    ctx.fillStyle = "#072B16";
    ctx.font = "900 80px 'Impact', 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("RINDI HEALTHY", centerX, centerY - 10);
  }

  // --- 4. BOTTOM BOLD ARTISANAL DETAILS & DIVIDER ---
  // Bold gold divider with center diamond
  ctx.strokeStyle = "#D97706";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(centerX - 320, height * 0.76);
  ctx.lineTo(centerX - 30, height * 0.76);
  ctx.moveTo(centerX + 30, height * 0.76);
  ctx.lineTo(centerX + 320, height * 0.76);
  ctx.stroke();

  ctx.fillStyle = "#072B16";
  ctx.beginPath();
  ctx.arc(centerX, height * 0.76, 6, 0, Math.PI * 2);
  ctx.fill();

  // Bold Main Volume & Organic Claim
  ctx.fillStyle = "#072B16";
  ctx.font = "900 38px 'Be Vietnam Pro', -apple-system, sans-serif";
  extCtx.letterSpacing = "4px";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`100% ORGANIC · ${volume} · RAW`, centerX, height * 0.82);

  // Bold Tagline
  ctx.fillStyle = "#1E293B";
  ctx.font = "800 24px 'Be Vietnam Pro', -apple-system, sans-serif";
  extCtx.letterSpacing = "3px";
  ctx.fillText("GỪNG TƯƠI ÉP LẠNH NGUYÊN CHẤT", centerX, height * 0.88);

  ctx.restore();

  // --- 5. LEFT SIDE PANEL (Thành phần rõ nét, dễ đọc) ---
  const leftPanelX = width * 0.16;
  ctx.save();
  ctx.fillStyle = "#072B16";
  ctx.font = "900 28px 'Be Vietnam Pro', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("THÀNH PHẦN NGUYÊN BẢN", leftPanelX, height * 0.18);

  ctx.strokeStyle = "#0A381E";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(leftPanelX - 140, height * 0.22);
  ctx.lineTo(leftPanelX + 140, height * 0.22);
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = "700 22px 'Be Vietnam Pro', sans-serif";
  ctx.textAlign = "left";
  const nutX = leftPanelX - 145;
  const items = [
    "• 50% Gừng già tươi ép lạnh",
    "• 25% Chanh vàng tươi",
    "• 15% Nghệ tươi & Curcumin",
    "• 10% Bạc hà & Thảo mộc",
    "• 100% Không thêm đường",
    "• Không chất bảo quản",
  ];
  items.forEach((item, i) => {
    ctx.fillText(item, nutX, height * 0.30 + i * 48);
  });

  // Stamp badge on left
  ctx.fillStyle = "#072B16";
  ctx.beginPath();
  ctx.arc(leftPanelX, height * 0.78, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 16px 'Be Vietnam Pro', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ÉP TƯƠI", leftPanelX, height * 0.76);
  ctx.fillText("100% RAW", leftPanelX, height * 0.81);

  ctx.restore();

  // --- 6. RIGHT SIDE PANEL (Hướng dẫn rõ nét, dễ đọc) ---
  const rightPanelX = width * 0.84;
  ctx.save();
  ctx.fillStyle = "#072B16";
  ctx.font = "900 28px 'Be Vietnam Pro', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HƯỚNG DẪN THƯỞNG THỨC", rightPanelX, height * 0.18);

  ctx.strokeStyle = "#0A381E";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rightPanelX - 140, height * 0.22);
  ctx.lineTo(rightPanelX + 140, height * 0.22);
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = "700 22px 'Be Vietnam Pro', sans-serif";
  ctx.textAlign = "left";
  const useX = rightPanelX - 145;
  const useItems = [
    "✓ Lắc đều trước khi uống",
    "✓ Uống 01 shot mỗi buổi sáng",
    "✓ Ngon nhất khi uống lạnh 4°C",
    "✓ Hạn sử dụng: 10 ngày",
    "✓ Sản xuất tươi tại Việt Nam",
  ];
  useItems.forEach((item, i) => {
    ctx.fillText(item, useX, height * 0.30 + i * 48);
  });

  // Barcode on right
  const barcodeX = rightPanelX - 100;
  const barcodeY = height * 0.68;
  const barWidth = 200;
  const barHeight = 55;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(barcodeX - 6, barcodeY - 6, barWidth + 12, barHeight + 26);
  ctx.fillStyle = "#0F172A";
  const barPattern = [3, 2, 4, 1, 5, 2, 2, 4, 1, 3, 2, 5, 2, 1, 4, 3, 2, 4, 2, 5, 1, 3, 2, 4];
  let curX = barcodeX;
  for (const b of barPattern) {
    ctx.fillRect(curX, barcodeY, b * 2, barHeight);
    curX += b * 2 + 4;
  }
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "center";
  ctx.fillText("8 936184 029147", rightPanelX, barcodeY + barHeight + 16);

  ctx.restore();
}

export function createBottleLabelTexture(options: LabelTextureOptions): THREE.CanvasTexture {
  const {
    volume = "30 ML",
  } = options;

  const cacheKey = `rindi_bold_${volume}`;
  const cached = textureCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const width = 1024;
  const height = 512;
  const logicalWidth = 2048;
  const logicalHeight = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: false });

  if (!ctx) {
    const fallbackTexture = new THREE.CanvasTexture(canvas);
    return fallbackTexture;
  }

  ctx.scale(width / logicalWidth, height / logicalHeight);
  drawLabelOnCanvas(ctx, logicalWidth, logicalHeight, options);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  // Re-draw and update texture when logo finishes loading
  const logo = getLogoImage();
  if (!logo || !logo.complete) {
    onLogoLoadCallbacks.push(() => {
      if (ctx) {
        drawLabelOnCanvas(ctx, logicalWidth, logicalHeight, options);
        texture.needsUpdate = true;
      }
    });
  }

  textureCache.set(cacheKey, texture);
  if (textureCache.size > MAX_TEXTURE_CACHE_SIZE) {
    const oldestKey = textureCache.keys().next().value as string | undefined;
    if (oldestKey && oldestKey !== cacheKey) {
      textureCache.get(oldestKey)?.dispose();
      textureCache.delete(oldestKey);
    }
  }
  return texture;
}
