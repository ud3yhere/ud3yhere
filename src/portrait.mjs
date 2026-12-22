import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

export const N = 40;

/** Returns 40x40 shade levels (0-4) from avatar.jpg, or from logo.svg if there is no avatar. */
export async function portraitGrid(dir = 'profile') {
  const avatar = `${dir}/avatar.jpg`;
  if (existsSync(avatar)) return { source: avatar, levels: await fromAvatar(avatar) };
  const logo = `${dir}/logo.svg`;
  return { source: logo, levels: await fromLogo(logo) };
}

async function fromAvatar(path) {
  // "attention" crop keeps the most salient region (normally the face). It is not face detection.
  const data = await sharp(path).rotate()
    .resize(N, N, { fit: 'cover', position: sharp.strategy.attention })
    .flatten({ background: '#000' }).grayscale().normalise().raw().toBuffer({ resolveWithObject: true });
  const { channels } = data.info;
  return Array.from({ length: N * N }, (_, i) => Math.min(4, Math.floor((data.data[i * channels] / 256) * 5)));
}

async function fromLogo(path) {
  const svg = await readFile(path, 'utf8');
  const d = svg.match(/\sd="([^"]+)"/)?.[1];
  if (!d) throw new Error(`No path found in ${path}`);
  // Square canvas around viewBox "235 335 610 410", with a small margin.
  const S = 640, cx = 235 + 305, cy = 335 + 205;
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="${cx - S / 2} ${cy - S / 2} ${S} ${S}"><rect x="0" y="0" width="1280" height="1280" fill="#000"/><path fill="#fff" fill-rule="evenodd" d="${d}"/></svg>`;
  const { data, info } = await sharp(Buffer.from(mask)).resize(N, N, { kernel: 'cubic' }).grayscale().raw().toBuffer({ resolveWithObject: true });
  return Array.from({ length: N * N }, (_, i) => (data[i * info.channels] >= 128 ? 3 : 0));
}
