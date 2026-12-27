import { SCHEMA_LIMITS } from '../types/collection';

export function brl(value: number | string | undefined | null): string {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatDateBR(isoDate: string | undefined | null): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatMonthBR(yearMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!match) return yearMonth;
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const idx = Number(match[2]) - 1;
  return `${months[idx] ?? match[2]}/${match[1].slice(2)}`;
}

export function uid(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${Date.now().toString(36)}_${rand}`;
}

export function isValidId(id: string | undefined | null): id is string {
  if (!id || typeof id !== 'string') return false;
  return id.length >= 1 && id.length <= SCHEMA_LIMITS.ID_MAX && SCHEMA_LIMITS.ID_PATTERN.test(id);
}

export function safeImageSrc(src: string | undefined | null): string | null {
  if (!src || typeof src !== 'string') return null;
  return SCHEMA_LIMITS.IMAGE_DATA_URL_PATTERN.test(src) ? src : null;
}

export function clampString(value: unknown, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

export function clampMoney(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(SCHEMA_LIMITS.MONEY_MAX, Math.round(n * 100) / 100);
}

/**
 * Compresses an image file or data URL on an HTML canvas to a JPEG data URL
 * strictly bounded below `maxChars` bytes/characters.
 */
export function compressImageFile(file: File, maxDimension: number, maxChars: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        let scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        let quality = 0.82;
        let dataUrl = '';
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Não foi possível processar a imagem neste navegador.'));
          return;
        }

        let attempts = 0;
        do {
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          canvas.width = w;
          canvas.height = h;
          ctx.fillStyle = '#050a15';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          scale *= 0.84;
          quality = Math.max(0.45, quality - 0.07);
          attempts += 1;
        } while (dataUrl.length > maxChars && attempts < 14);

        URL.revokeObjectURL(objectUrl);
        if (dataUrl.length > maxChars) {
          reject(new Error('Imagem muito grande mesmo após compressão. Tente outra foto.'));
          return;
        }
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Arquivo de imagem inválido ou corrompido.'));
    };

    img.src = objectUrl;
  });
}

export function compressDataUrlIfNeeded(dataUrl: string, maxDimension: number, maxChars: number): Promise<string> {
  if (
    SCHEMA_LIMITS.IMAGE_DATA_URL_PATTERN.test(dataUrl) &&
    dataUrl.length <= maxChars
  ) {
    return Promise.resolve(dataUrl);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        let scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        let quality = 0.8;
        let out = '';
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Falha ao comprimir imagem do backup.'));
          return;
        }
        let attempts = 0;
        do {
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          canvas.width = w;
          canvas.height = h;
          ctx.fillStyle = '#050a15';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          out = canvas.toDataURL('image/jpeg', quality);
          scale *= 0.84;
          quality = Math.max(0.45, quality - 0.08);
          attempts += 1;
        } while (out.length > maxChars && attempts < 14);
        resolve(out.length <= maxChars ? out : '');
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => resolve('');
    img.src = dataUrl;
  });
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
