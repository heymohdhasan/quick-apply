"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

const DEFAULT_ACCENT = "#4f46e5";
const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Loads an image with CORS enabled so it can be exported from a canvas. */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3)
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

/** Blends a hex color toward a target rgb by ratio t (0..1) and returns rgb(). */
function mix(hex: string, target: [number, number, number], t: number): string {
  const [r, g, b] = hexToRgb(hex);
  const m = (a: number, c: number) => Math.round(a + (c - a) * t);
  return `rgb(${m(r, target[0])}, ${m(g, target[1])}, ${m(b, target[2])})`;
}

/** Returns black or white — whichever is more readable on the given hex color. */
function readableText(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#111111" : "#ffffff";
}

/** Largest font size (weight `weight`) that fits `text` within `maxWidth`. */
function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxPx: number,
  minPx: number,
  weight: string,
  family: string
): number {
  let px = maxPx;
  while (px > minPx) {
    ctx.font = `${weight} ${px}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    px -= 2;
  }
  return px;
}

/** Greedily wraps `text` into lines that each fit within `maxWidth`. */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Renders the QR to a canvas (error correction "H") and, if a logo is
 * available and CORS-exportable, composites it into the center behind a white
 * safe zone. Returns the PNG data URL and whether the logo was embedded.
 */
async function buildLogoQr(
  value: string,
  pixels: number,
  logoUrl?: string | null
): Promise<{ url: string; logoOk: boolean }> {
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, value, {
    width: pixels,
    margin: 2,
    errorCorrectionLevel: "H",
    color: { dark: "#000000", light: "#ffffff" },
  });
  const plain = canvas.toDataURL("image/png");
  const ctx = canvas.getContext("2d");
  if (!logoUrl || !ctx) return { url: plain, logoOk: false };

  try {
    const logo = await loadImage(logoUrl);
    const safe = Math.round(canvas.width * 0.22);
    const sx = (canvas.width - safe) / 2;
    const sy = (canvas.height - safe) / 2;
    const pad = Math.round(safe * 0.12);

    ctx.fillStyle = "#ffffff";
    roundedRect(ctx, sx, sy, safe, safe, safe * 0.18);
    ctx.fill();

    const box = safe - pad * 2;
    const scale = Math.min(box / logo.width, box / logo.height);
    const lw = logo.width * scale;
    const lh = logo.height * scale;
    ctx.drawImage(logo, sx + (safe - lw) / 2, sy + (safe - lh) / 2, lw, lh);

    // Throws if the logo host didn't send CORS headers (tainted canvas).
    const url = canvas.toDataURL("image/png");
    return { url, logoOk: true };
  } catch {
    return { url: plain, logoOk: false };
  }
}

const SANS = "system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
const INK = "#2b2b2b";
const MUTED = "#8a8a8a";

/** Draws an L-shaped corner bracket with rounded caps. */
function cornerBracket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  dirX: number,
  dirY: number
) {
  ctx.beginPath();
  ctx.moveTo(x, y + dirY * len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + dirX * len, y);
  ctx.stroke();
}

/** Composites a printable "scan me" poster: framed, headline, accent QR panel. */
async function buildCard(opts: {
  qrDataUrl: string;
  value: string;
  businessName: string;
  accent: string;
  logoUrl?: string | null;
  logoOk: boolean;
  phone?: string | null;
}): Promise<string> {
  const { qrDataUrl, value, businessName, accent, logoUrl, logoOk } = opts;
  const phone = opts.phone?.trim();
  const W = 840;
  const H = 1160;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return qrDataUrl;
  const cx = W / 2;
  const accentText = readableText(accent);

  // Paper
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // Decorative frame + accent corner brackets
  const fm = 46;
  ctx.strokeStyle = "rgba(43, 43, 43, 0.18)";
  ctx.lineWidth = 1.5;
  roundedRect(ctx, fm, fm, W - fm * 2, H - fm * 2, 26);
  ctx.stroke();

  const bi = fm + 18;
  const bl = 58;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  cornerBracket(ctx, bi, bi, bl, 1, 1);
  cornerBracket(ctx, W - bi, bi, bl, -1, 1);
  cornerBracket(ctx, bi, H - bi, bl, 1, -1);
  cornerBracket(ctx, W - bi, H - bi, bl, -1, -1);
  ctx.lineCap = "butt";

  ctx.textAlign = "center";
  const innerW = W - bi * 2 - 24;

  // Headline (business name)
  const headline = businessName.toUpperCase();
  const hpx = fitFont(ctx, headline, innerW, 96, 40, "800", SANS);
  ctx.font = `800 ${hpx}px ${SANS}`;
  ctx.fillStyle = INK;
  ctx.textBaseline = "middle";
  ctx.fillText(headline, cx, 176, innerW);

  // Accent panel holding the QR
  const panelX = bi + 26;
  const panelW = W - panelX * 2;
  const panelY = 262;
  const panelH = 700;
  ctx.fillStyle = accent;
  roundedRect(ctx, panelX, panelY, panelW, panelH, 40);
  ctx.fill();

  // White QR card inset in the panel
  const cardM = 40;
  const cardX = panelX + cardM;
  const cardY = panelY + cardM;
  const cardS = panelW - cardM * 2;
  ctx.fillStyle = "#ffffff";
  roundedRect(ctx, cardX, cardY, cardS, cardS, 26);
  ctx.fill();

  const qrPad = 30;
  const qrDraw = cardS - qrPad * 2;
  const qr = await loadImage(qrDataUrl);
  ctx.save();
  roundedRect(ctx, cardX + qrPad, cardY + qrPad, qrDraw, qrDraw, 14);
  ctx.clip();
  ctx.drawImage(qr, cardX + qrPad, cardY + qrPad, qrDraw, qrDraw);
  ctx.restore();

  // Caption inside the accent panel, below the QR card
  const capTop = cardY + cardS;
  const capBottom = panelY + panelH;
  ctx.font = `800 30px ${SANS}`;
  ctx.fillStyle = accentText;
  const lines = wrapText(ctx, "SCAN THIS QR CODE TO VIEW OUR PROFILE", cardS);
  const lineH = 38;
  let ly = (capTop + capBottom) / 2 - ((lines.length - 1) * lineH) / 2;
  ctx.textBaseline = "middle";
  for (const line of lines) {
    ctx.fillText(line, cx, ly);
    ly += lineH;
  }

  // Footer: address (left) · logo (center) · phone (right)
  const footY = (panelY + panelH + (H - fm)) / 2;
  if (logoUrl && logoOk) {
    try {
      const logo = await loadImage(logoUrl);
      const boxH = 72;
      const boxW = 200;
      const scale = Math.min(boxW / logo.width, boxH / logo.height);
      const lw = logo.width * scale;
      const lh = logo.height * scale;
      ctx.drawImage(logo, cx - lw / 2, footY - lh / 2, lw, lh);
    } catch {
      // ignore
    }
  }

  ctx.font = `600 18px ${SANS}`;
  ctx.fillStyle = MUTED;
  ctx.textBaseline = "middle";
  const contact = phone || value.replace(/^https?:\/\//, "");
  ctx.textAlign = "right";
  ctx.fillText(contact, W - panelX, footY, 210);

  return canvas.toDataURL("image/png");
}

export function QrCode({
  value,
  fileName = "qr-code",
  size = 220,
  logoUrl,
  businessName,
  themeColor,
  phone,
}: {
  value: string;
  fileName?: string;
  size?: number;
  logoUrl?: string | null;
  businessName?: string;
  themeColor?: string | null;
  phone?: string | null;
}) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [cardUrl, setCardUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setQrUrl(null);
    setCardUrl(null);

    (async () => {
      try {
        const { url, logoOk } = await buildLogoQr(value, 640, logoUrl);
        if (cancelled) return;
        setQrUrl(url);

        const accent =
          themeColor && HEX_RE.test(themeColor) ? themeColor : DEFAULT_ACCENT;
        const card = await buildCard({
          qrDataUrl: url,
          value,
          businessName: businessName ?? value,
          accent,
          logoUrl,
          logoOk,
          phone,
        });
        if (!cancelled) setCardUrl(card);
      } catch {
        if (!cancelled) {
          setQrUrl(null);
          setCardUrl(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [value, size, logoUrl, businessName, themeColor, phone]);

  if (!qrUrl) {
    return (
      <div
        className="animate-pulse rounded-lg bg-muted"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qrUrl}
        alt="QR code"
        width={size}
        height={size}
        className="rounded-lg border border-border bg-white p-2"
      />
      <div className="flex flex-wrap justify-center gap-2">
        <a href={qrUrl} download={`${fileName}.png`}>
          <Button variant="outline" size="sm">
            <Download />
            Download QR
          </Button>
        </a>
        {cardUrl && (
          <a href={cardUrl} download={`${fileName}-card.png`}>
            <Button variant="outline" size="sm">
              <Download />
              Download card
            </Button>
          </a>
        )}
      </div>
    </div>
  );
}
