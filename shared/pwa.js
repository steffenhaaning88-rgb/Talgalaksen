// Registers the offline service worker. `root` is the path from the page to the site root.
export function registerPWA(root = './') {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(`${root}sw.js`, { scope: root }).catch(() => {});
}
