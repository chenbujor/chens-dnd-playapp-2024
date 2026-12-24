export const SKETCH_PEN_COLORS = [
  { label: 'Ink', value: '#2a1f16' },
  { label: 'Oxblood', value: '#8b2635' },
  { label: 'Royal', value: '#254e7a' },
  { label: 'Forest', value: '#2f5d3a' },
  { label: 'Gold', value: '#b8860b' },
  { label: 'Parchment (Background)', value: '#f8f2e4' },
];

export const SKETCH_BRUSH_SIZES = [2, 4, 8, 14];

/** Compresses/downscales an image Blob/File to a lean dataUrl (max 1280px wide) so local storage stays fast. */
export function compressImageBlob(blob: Blob, maxWidth = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const isPng = blob.type === 'image/png' && blob.size < 250_000;
        resolve(isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(blob);
  });
}
