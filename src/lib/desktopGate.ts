/** iPadOS can report a Mac user agent, even when a trackpad is connected. */
export function isDesktopEnvironment(): boolean {
  const ua = navigator.userAgent;
  const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const iPadDesktopMode = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
  return !mobile && !iPadDesktopMode;
}
