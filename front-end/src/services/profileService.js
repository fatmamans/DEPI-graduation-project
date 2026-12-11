import { apiDownload, apiRequest, apiUpload } from '../lib/api.js';

export const emptyInfo = () => ({
  full_name: '', headline: '', email: '', phone: '', location: '', summary: '', avatar_url: '',
  social_links: {}, skills: [], experiences: [], education: [], projects: [], services: [], testimonials: [],
});

export async function loadProfile(_userId) {
  const { profile = {} } = await apiRequest('/profile');
  const info = { ...emptyInfo(), ...profile };
  return { profile, info };
}

export async function saveProfileInfo(info) {
  const { profile } = await apiRequest('/profile', { method: 'PUT', body: JSON.stringify({ profile: info }) });
  return profile;
}

export async function updateProfileFields(_userId, fields) {
  const { profile } = await apiRequest('/profile', { method: 'PUT', body: JSON.stringify({ profile: fields }) });
  return profile;
}

export async function uploadAvatar(_userId, file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file?.type)) throw new Error('Please choose a JPG, PNG or WebP image.');
  if (file.size > 2 * 1048576) throw new Error('Avatar is too large (max 2 MB).');
  const { file: stored } = await apiUpload('/storage/upload', file, 'avatar');
  return stored.url;
}

export async function uploadAsset(_userId, file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file?.type)) throw new Error('Please choose a JPG, PNG or WebP image.');
  if (file.size > 5 * 1048576) throw new Error('Image is too large (max 5 MB).');
  const { file: stored } = await apiUpload('/storage/upload', file, 'asset');
  return stored.url;
}

export async function uploadCv(_userId, _profile, file) {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) throw new Error('Please upload a PDF file.');
  if (file.size > 5 * 1048576) throw new Error('CV is too large (max 5 MB).');
  const { file: stored } = await apiUpload('/storage/upload', file, 'cv');
  await updateProfileFields(_userId, { cv_path: stored.id, cv_filename: stored.filename, cv_uploaded_at: stored.createdAt });
  return stored;
}

export async function getCvSignedUrl(path) {
  if (!path) throw new Error('No CV file is stored for this profile.');
  const blob = await apiDownload(`/storage/cv/${encodeURIComponent(path)}`);
  return URL.createObjectURL(blob);
}

export async function getProfileRow(_userId) { const { profile } = await apiRequest('/profile'); return profile || {}; }
