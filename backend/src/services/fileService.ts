import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { paths } from '../config/env';
import { ApiError } from '../utils/ApiError';
import { detectImageType } from '../utils/imageValidation';

type Folder = 'products' | 'branding';

/** Validates the buffer by magic bytes and stores it under a random name. Returns the public URL path. */
export async function saveImage(file: Express.Multer.File | undefined, folder: Folder): Promise<string> {
  if (!file) throw ApiError.badRequest('No image was uploaded');
  const kind = detectImageType(file.buffer);
  if (!kind) throw ApiError.badRequest('The file is not a valid JPEG, PNG or WEBP image');
  const name = `${crypto.randomUUID()}.${kind}`;
  const dir = path.join(paths.uploads, folder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), file.buffer, { mode: 0o644 });
  return `/uploads/${folder}/${name}`;
}

/** Deletes a previously uploaded image. Only paths inside the uploads folder are ever touched. */
export async function deleteImage(publicPath: string | null | undefined) {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return;
  const abs = path.resolve(paths.uploads, publicPath.replace(/^\/uploads\//, ''));
  if (!abs.startsWith(paths.uploads + path.sep)) return;
  await fs.unlink(abs).catch(() => undefined);
}

/** Absolute disk path of an uploaded file, or null if it is outside the uploads folder. */
export function resolveUploadPath(publicPath: string | null | undefined): string | null {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return null;
  const abs = path.resolve(paths.uploads, publicPath.replace(/^\/uploads\//, ''));
  return abs.startsWith(paths.uploads + path.sep) ? abs : null;
}
