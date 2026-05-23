import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'

// Re-implement matchRoute logic for direct testing (mirrors router.js internal function)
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

describe('router', () => {
  describe('matchRoute (route matching logic)', () => {
    it('matches exact route #/', () => {
      const result = matchRoute('#/', '#/')
      expect(result).toEqual({})
    })

    it('returns null for no match (different length)', () => {
      const result = matchRoute('#/', '#/album/1')
      expect(result).toBeNull()
    })

    it('extracts named params from #/album/:id', () => {
      const result = matchRoute('#/album/:id', '#/album/42')
      expect(result).toEqual({ id: '42' })
    })

    it('extracts multiple named params', () => {
      const result = matchRoute('#/a/:x/b/:y', '#/a/1/b/2')
      expect(result).toEqual({ x: '1', y: '2' })
    })

    it('returns null if segment count differs (extra segment)', () => {
      const result = matchRoute('#/album/:id', '#/album/1/extra')
      expect(result).toBeNull()
    })

    it('returns null if static segment does not match', () => {
      const result = matchRoute('#/album/:id', '#/photo/1')
      expect(result).toBeNull()
    })

    it('matches route with multiple static segments', () => {
      const result = matchRoute('#/users/profile', '#/users/profile')
      expect(result).toEqual({})
    })

    it('does not match when static hash differs', () => {
      const result = matchRoute('#/a', '#/b')
      expect(result).toBeNull()
    })
  })

  describe('router module integration', () => {
    // We reset the module between tests to get fresh route state
    let registerRoute, navigate, listen

    beforeEach(async () => {
      vi.resetModules()
      ;({ registerRoute, navigate, listen } = await import('../../src/lib/router.js'))

      // Mock window.location.hash
      Object.defineProperty(window, 'location', {
        value: { hash: '#/', assign: vi.fn() },
        writable: true,
        configurable: true,
      })
    })

    afterEach(() => {
      vi.resetModules()
      window.removeEventListener('hashchange', () => {})
    })

    it('registerRoute and listen calls handler for matching hash', () => {
      const handler = vi.fn()
      registerRoute('#/', handler)

      // Manually trigger handleRoute logic by simulating hashchange
      window.location.hash = '#/'
      window.dispatchEvent(new Event('hashchange'))
      listen()

      // listen() calls handleRoute() which should call our handler
      expect(handler).toHaveBeenCalled()
    })

    it('navigate sets window.location.hash', () => {
      navigate('#/album/5')
      expect(window.location.hash).toBe('#/album/5')
    })

    it('calls correct handler with params on hashchange', async () => {
      const homeHandler = vi.fn()
      const albumHandler = vi.fn()

      registerRoute('#/', homeHandler)
      registerRoute('#/album/:id', albumHandler)

      // listen() attaches hashchange listener and calls handleRoute for current hash
      window.location.hash = '#/album/42'
      listen()

      expect(albumHandler).toHaveBeenCalledWith({ id: '42' })
    })
  })
})
