export function safeReturnUrl(url: string | null): string | null {
  if (!url) {
    return null;
  }
  if (!url.startsWith('/') || url.startsWith('//') || url.includes('\\')) {
    return null;
  }
  if (url.startsWith('/login') || url.startsWith('/register')) {
    return null;
  }
  return url;
}
