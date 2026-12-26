export function publicAssetPath(path: string) {
  if (path.startsWith("data:image/webp;base64,") || /^https:\/\//i.test(path)) return path;
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}
