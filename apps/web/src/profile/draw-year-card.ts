import { coverColor } from '../books/cover-color';
import { servedCoverUrl } from '../books/cover-url';
import { drawAvatar } from './draw-avatar';
import type { YearInReview } from './types';

const WIDTH = 1080;
const HEIGHT = 1920;
const MARGIN = 96;
const COVER_WIDTH = 204;
const COVER_HEIGHT = 306;
const COVER_GAP = 24;
const COVER_COLUMNS = 4;
const COVERS_TOP = 960;
const SHOWN_COVERS = 8;
const AVATAR_SIZE = 112;
const DISPLAY = '"Fraunces Variable", Georgia, serif';
const SANS = '"Inter Variable", system-ui, sans-serif';
const COLORS = {
  background: '#121317',
  surface: '#1b1c22',
  ink: '#f4f1ea',
  muted: '#aaa69d',
  accent: '#ff5a36',
  cover: '#fff8ec',
};

export interface YearCardText {
  heading: string;
  readLabel: string;
  details: string[];
  favorite?: string;
  footer: string;
}

export async function drawYearCard(review: YearInReview, text: YearCardText): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('No canvas to draw on');
  }

  await Promise.all([
    document.fonts.load(`600 100px ${DISPLAY}`),
    document.fonts.load(`500 40px ${SANS}`),
  ]);
  const [avatar, ...covers] = await Promise.all([
    loadImage(await drawAvatar(review.avatar)),
    ...review.books.slice(-SHOWN_COVERS).map(({ coverUrl }) => loadCover(coverUrl)),
  ]);

  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  drawHeader(context, review.name, avatar);

  context.fillStyle = COLORS.accent;
  context.font = `600 64px ${DISPLAY}`;
  context.fillText(text.heading, MARGIN, 380, WIDTH - 2 * MARGIN);

  context.fillStyle = COLORS.ink;
  context.font = `600 260px ${DISPLAY}`;
  context.fillText(review.readCount.toLocaleString(), MARGIN - 8, 640);
  context.font = `500 48px ${SANS}`;
  context.fillText(text.readLabel, MARGIN, 720, WIDTH - 2 * MARGIN);

  context.fillStyle = COLORS.muted;
  context.font = `400 38px ${SANS}`;
  text.details.forEach((detail, index) => {
    context.fillText(detail, MARGIN, 800 + index * 56, WIDTH - 2 * MARGIN);
  });

  drawCovers(
    context,
    review.books.slice(-SHOWN_COVERS).map((book, index) => ({ ...book, image: covers[index] })),
  );

  if (text.favorite) {
    context.fillStyle = COLORS.ink;
    context.font = `500 italic 40px ${DISPLAY}`;
    context.fillText(text.favorite, MARGIN, HEIGHT - 220, WIDTH - 2 * MARGIN);
  }

  context.fillStyle = COLORS.muted;
  context.font = `500 32px ${SANS}`;
  context.fillText(text.footer, MARGIN, HEIGHT - 110, WIDTH - 2 * MARGIN);

  return new Promise((resolve, reject) =>
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Nothing drawn'))), 'image/png'),
  );
}

function drawHeader(context: CanvasRenderingContext2D, name: string, avatar?: CanvasImageSource) {
  const top = MARGIN;

  context.save();
  context.beginPath();
  context.arc(MARGIN + AVATAR_SIZE / 2, top + AVATAR_SIZE / 2, AVATAR_SIZE / 2, 0, 2 * Math.PI);
  context.clip();
  context.fillStyle = COLORS.surface;
  context.fillRect(MARGIN, top, AVATAR_SIZE, AVATAR_SIZE);

  if (avatar) {
    context.drawImage(avatar, MARGIN, top, AVATAR_SIZE, AVATAR_SIZE);
  }
  context.restore();

  context.fillStyle = COLORS.ink;
  context.font = `600 48px ${DISPLAY}`;
  context.fillText(name, MARGIN + AVATAR_SIZE + 32, top + AVATAR_SIZE / 2 + 16, 700);
}

function drawCovers(
  context: CanvasRenderingContext2D,
  books: { title: string; image?: ImageBitmap }[],
) {
  books.forEach(({ title, image }, index) => {
    const x = MARGIN + (index % COVER_COLUMNS) * (COVER_WIDTH + COVER_GAP);
    const y = COVERS_TOP + Math.floor(index / COVER_COLUMNS) * (COVER_HEIGHT + COVER_GAP);

    context.save();
    context.beginPath();
    context.roundRect(x, y, COVER_WIDTH, COVER_HEIGHT, [6, 12, 12, 6]);
    context.clip();

    if (image) {
      const scale = Math.max(COVER_WIDTH / image.width, COVER_HEIGHT / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      context.drawImage(
        image,
        x + (COVER_WIDTH - width) / 2,
        y + (COVER_HEIGHT - height) / 2,
        width,
        height,
      );
    } else {
      context.fillStyle = coverColor(title);
      context.fillRect(x, y, COVER_WIDTH, COVER_HEIGHT);
      context.fillStyle = COLORS.cover;
      context.font = `600 30px ${DISPLAY}`;
      wrap(context, title, COVER_WIDTH - 40).forEach((line, lineIndex) => {
        context.fillText(line, x + 20, y + 52 + lineIndex * 36);
      });
    }
    context.restore();
  });
}

function wrap(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';

  for (const word of text.split(/\s+/)) {
    const tried = line ? `${line} ${word}` : word;

    if (line && context.measureText(tried).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = tried;
    }
  }

  return [...lines, line].slice(0, 6);
}

async function loadCover(url?: string): Promise<ImageBitmap | undefined> {
  const served = servedCoverUrl(url);

  if (!served) {
    return undefined;
  }

  try {
    const response = await fetch(served, { referrerPolicy: 'no-referrer' });

    return response.ok ? await createImageBitmap(await response.blob()) : undefined;
  } catch {
    return undefined;
  }
}

async function loadImage(source: string): Promise<CanvasImageSource | undefined> {
  const image = new Image();
  image.src = source;

  try {
    await image.decode();

    return image;
  } catch {
    return undefined;
  }
}
