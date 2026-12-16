export function publicAssetPath(path: string) {
  if (/^https:\/\//i.test(path)) return path;
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}
