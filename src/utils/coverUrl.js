let warnedMissingBase = false

/**
 * Builds the URL of a file in the backend's public storage (book covers, avatars...).
 *
 * - Full http(s) and data: links are returned unchanged.
 * - Only a trailing "/api" is removed from VITE_API_BASE_URL, never one inside the host name.
 * - requireBase: when VITE_API_BASE_URL is not set, return null (so the caller shows its
 *   placeholder) and log one console warning, instead of guessing a relative "/storage" link.
 */
export function coverUrl(path, { requireBase = false } = {}) {
  if (!path) return requireBase ? null : ''
  if (/^(https?:|data:)/.test(path)) return path

  const envBase = import.meta.env.VITE_API_BASE_URL
  if (requireBase && !envBase) {
    if (!warnedMissingBase) {
      warnedMissingBase = true
      console.warn(
        '[coverUrl] VITE_API_BASE_URL is not set, so images from storage cannot be shown. ' +
          'Copy .env.example to .env (local dev: VITE_API_BASE_URL=/api) and restart the dev server.',
      )
    }
    return null
  }

  const base = (envBase || '').replace(/\/api\/?$/, '')
  const clean = path.replace(/^\//, '')

  return clean.startsWith('storage/') ? `${base}/${clean}` : `${base}/storage/${clean}`
}
