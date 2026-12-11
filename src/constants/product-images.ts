export function productImageUrl(imageUrl: string | null | undefined, category: string | null): string {
  if (imageUrl && imageUrl.trim().startsWith('http')) {
    return imageUrl.trim();
  }
  return '';
}

export function isValidImageUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}
