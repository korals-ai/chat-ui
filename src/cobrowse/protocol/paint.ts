const paintSeq = new WeakMap<
  HTMLCanvasElement,
  { next: number; painted: number }
>();

export function paintFrame(
  canvas: HTMLCanvasElement | null,
  base64Jpeg: string,
  metaW: number,
  metaH: number,
): void {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let state = paintSeq.get(canvas);
  if (!state) {
    state = { next: 0, painted: 0 };
    paintSeq.set(canvas, state);
  }
  const seq = ++state.next;
  const seqState = state;

  decodeJpeg(base64Jpeg)
    .then((src) => {
      if (seq <= seqState.painted) {
        release(src);
        return;
      }
      seqState.painted = seq;
      const { w, h } = intrinsicSize(src);
      const cw = w > 0 ? w : metaW;
      const ch = h > 0 ? h : metaH;
      if (cw > 0 && ch > 0) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
      release(src);
    })
    .catch(() => {
      // Decode failed (corrupt frame) — skip it, keep the last good frame up.
    });
}

type DecodedFrame = ImageBitmap | HTMLImageElement;

async function decodeJpeg(base64Jpeg: string): Promise<DecodedFrame> {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(base64ToJpegBlob(base64Jpeg));
  }
  return decodeViaImage(base64Jpeg);
}

function decodeViaImage(base64Jpeg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image decode failed"));
    img.src = `data:image/jpeg;base64,${base64Jpeg}`;
  });
}

function intrinsicSize(src: DecodedFrame): { w: number; h: number } {
  return "naturalWidth" in src
    ? { w: src.naturalWidth, h: src.naturalHeight }
    : { w: src.width, h: src.height };
}

function release(src: DecodedFrame): void {
  if ("close" in src && typeof src.close === "function") src.close();
}

function base64ToJpegBlob(base64Jpeg: string): Blob {
  const binary = atob(base64Jpeg);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: "image/jpeg" });
}
