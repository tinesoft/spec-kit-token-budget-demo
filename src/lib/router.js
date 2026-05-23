/**
 * Hash-based router
 * Supports patterns like '#/' and '#/album/:id'
 */

const routes = []

/**
 * Register a route pattern with a handler
 * @param {string} pattern - e.g. '#/' or '#/album/:id'
 * @param {Function} handler - receives params object
 */
export function registerRoute(pattern, handler) {
  routes.push({ pattern, handler })
}

/**
 * Navigate to a hash path
 * @param {string} hash - e.g. '#/album/42'
 */
export function navigate(hash) {
  window.location.hash = hash
}

/**
 * Match a URL hash against a route pattern.
 * Returns params object if matched, null otherwise.
 * @param {string} pattern
 * @param {string} hash
 * @returns {Object|null}
 */
function matchRoute(pattern, hash) {
  const patternParts = pattern.split('/')
  const hashParts = hash.split('/')

  if (patternParts.length !== hashParts.length) return null

  const params = {}
  for (let i = 0; i < patternParts.length; i++) {
    const p = patternParts[i]
    const h = hashParts[i]
    if (p.startsWith(':')) {
      params[p.slice(1)] = h
    } else if (p !== h) {
      return null
    }
  }
  return params
}

/**
 * Handle the current location hash
 */
function handleRoute() {
  const hash = window.location.hash || '#/'

  for (const route of routes) {
    const params = matchRoute(route.pattern, hash)
    if (params !== null) {
      route.handler(params)
      return
    }
  }

  // Default fallback - navigate to home
  navigate('#/')
}

/**
 * Start listening to hashchange events and handle initial route
 */
export function listen() {
  window.addEventListener('hashchange', handleRoute)
  handleRoute()
}
