import mongoose from 'mongoose';
const { GridFSBucket } = mongoose.mongo;
const ObjectId = mongoose.Types.ObjectId;

function bucket() {
  const db = mongoose.connection.db;
  if (!db) throw Object.assign(new Error('Database is not connected.'), { status: 503, code: 'storage_unavailable' });
  return new GridFSBucket(db, { bucketName: 'nurafolio_files' });
}

export function findStoredFile(id, filter = {}) {
  if (!ObjectId.isValid(String(id))) return Promise.resolve(null);
  return bucket().find({ _id: new ObjectId(String(id)), ...filter }).toArray().then((rows) => rows[0] || null);
}

export async function saveStoredFile({ buffer, filename, contentType, userId, kind }) {
  const safeName = String(filename || 'upload').replace(/[\\/\r\n\0]/g, '_').slice(0, 180);
  const upload = bucket().openUploadStream(safeName, {
    contentType,
    metadata: { userId: String(userId), kind, contentType, filename: safeName, createdAt: new Date() },
  });
  await new Promise((resolve, reject) => {
    upload.once('finish', resolve);
    upload.once('error', reject);
    upload.end(buffer);
  });
  return { id: String(upload.id), filename: safeName, contentType, kind, createdAt: new Date() };
}

export async function deleteUserStoredFiles(userId) {
  const files = await bucket().find({ 'metadata.userId': String(userId) }).toArray();
  await Promise.all(files.map((file) => bucket().delete(file._id).catch(() => {})));
  return files.length;
}

export function streamStoredFile(file, res) {
  res.setHeader('Content-Type', file.contentType || file.metadata?.contentType || 'application/octet-stream');
  res.setHeader('Content-Length', file.length);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const filename = String(file.filename || 'file').replace(/[\r\n\0]/g, '_');
  res.setHeader('Content-Disposition', `inline; filename="download"; filename*=UTF-8''${encodeURIComponent(filename)}`);
  bucket().openDownloadStream(file._id).on('error', (error) => {
    if (!res.headersSent) res.status(404).json({ code: 'file_not_found', message: 'File not found.' });
    else res.destroy(error);
  }).pipe(res);
}
