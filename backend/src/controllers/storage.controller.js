import { findStoredFile, saveStoredFile, streamStoredFile } from '../services/storage.service.js';

const MAX = { avatar: 2 * 1024 * 1024, asset: 5 * 1024 * 1024, cv: 5 * 1024 * 1024 };
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
function bad(message, code = 'bad_file', status = 400) { return Object.assign(new Error(message), { code, status }); }
function validFile(buffer, type) {
  if (type === 'application/pdf') return buffer.subarray(0, 5).toString() === '%PDF-';
  if (type === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (type === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (type === 'image/webp') return buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP';
  return false;
}
function publicApiBase(req) {
  const configured = process.env.PUBLIC_API_BASE_URL;
  return (configured || `${req.protocol}://${req.get('host')}/api`).replace(/\/$/, '');
}

export async function uploadFile(req, res, next) {
  try {
    const kind = String(req.get('x-file-kind') || '');
    const contentType = String(req.get('x-file-type') || '').toLowerCase();
    const encodedName = String(req.get('x-file-name') || 'upload').slice(0, 600);
    let filename = 'upload';
    try { filename = decodeURIComponent(encodedName); } catch { filename = encodedName; }
    const buffer = req.body;
    if (!Object.hasOwn(MAX, kind)) throw bad('Unsupported file type.');
    if (!Buffer.isBuffer(buffer) || !buffer.length) throw bad('No file was received.');
    if (buffer.length > MAX[kind]) throw bad(`File is too large (max ${Math.round(MAX[kind] / 1048576)} MB).`);
    if (kind === 'cv' ? contentType !== 'application/pdf' : !IMAGE_TYPES.has(contentType)) throw bad(kind === 'cv' ? 'Please upload a PDF file.' : 'Please choose a JPG, PNG or WebP image.');
    if (!validFile(buffer, contentType)) throw bad('The file content does not match its file type.');
    const stored = await saveStoredFile({ buffer, filename, contentType, userId: req.user._id, kind });
    const url = kind === 'cv' ? null : `${publicApiBase(req)}/storage/public/${stored.id}`;
    return res.status(201).json({ file: { ...stored, url } });
  } catch (error) { return next(error); }
}

export async function getPrivateCv(req, res, next) {
  try {
    const file = await findStoredFile(req.params.id, { 'metadata.userId': String(req.user._id), 'metadata.kind': 'cv' });
    if (!file) return res.status(404).json({ code: 'file_not_found', message: 'CV file not found.' });
    return streamStoredFile(file, res);
  } catch (error) { return next(error); }
}

export async function getPublicAsset(req, res, next) {
  try {
    const file = await findStoredFile(req.params.id, { 'metadata.kind': { $in: ['avatar', 'asset'] } });
    if (!file) return res.status(404).json({ code: 'file_not_found', message: 'Image not found.' });
    return streamStoredFile(file, res);
  } catch (error) { return next(error); }
}
