/* global __DEV_LAN_IP__ */
// The address a PHONE can open. A phone cannot open "localhost" (that would be the phone itself),
// so use VITE_PUBLIC_URL (production), else this laptop's Wi-Fi IP (npm run dev), else this address.
export function publicBaseUrl() {
  const isLocalhost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)
  const devLanIp = typeof __DEV_LAN_IP__ !== 'undefined' ? __DEV_LAN_IP__ : ''
  const fromEnv = import.meta.env.VITE_PUBLIC_URL
  return (
    fromEnv && !/localhost/.test(fromEnv)
      ? fromEnv
      : isLocalhost && devLanIp
        ? `${window.location.protocol}//${devLanIp}${window.location.port ? `:${window.location.port}` : ''}`
        : window.location.origin
  ).replace(/\/$/, '')
}

export const publicUrl = (path = '/') => `${publicBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`
