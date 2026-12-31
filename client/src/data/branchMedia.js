import { branchImages } from './club.js';

export const fallbackLocations = [
  { lat: 19.076, lng: 72.8777 },
  { lat: 18.5204, lng: 73.8567 },
  { lat: 12.9716, lng: 77.5946 }
];

export function branchSlug(b = {}) {
  return String(b.name || b.slug || b._id || 'branch')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'branch';
}

function hashKey(b, index) {
  const key = b.slug || b._id || String(index);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997;
  return Math.abs(hash);
}

export function pickImage(b, index) {
  if (b.image) return b.image;
  return branchImages[hashKey(b, index) % branchImages.length];
}

export function mapQuery(b, index = 0) {
  if (b.latitude !== null && b.latitude !== undefined && b.longitude !== null && b.longitude !== undefined) {
    return `${b.latitude},${b.longitude}`;
  }
  if (b.address && !/placeholder/i.test(b.address)) return b.address;
  const loc = fallbackLocations[index % fallbackLocations.length];
  return `${loc.lat},${loc.lng}`;
}

export function galleryForBranch(b, index = 0) {
  const hero = pickImage(b, index);
  const key = b.slug || b.name || b._id || String(index);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997;
  const start = Math.abs(hash) % branchImages.length;
  const picks = [];
  for (let i = 0; i < branchImages.length && picks.length < 6; i += 1) {
    const img = branchImages[(start + i) % branchImages.length];
    if (img !== hero && !picks.includes(img)) picks.push(img);
  }
  return [hero, ...picks].slice(0, 6);
}
