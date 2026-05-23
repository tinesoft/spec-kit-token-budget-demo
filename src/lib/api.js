/**
 * API wrapper using fetch.
 * All functions return { data, error }.
 * On non-2xx response, parses { error } from JSON body.
 */

async function request(url, options = {}) {
  try {
    const res = await fetch(url, options)
    if (res.status === 204) {
      return { data: null, error: null }
    }
    const json = await res.json()
    if (!res.ok) {
      return { data: null, error: json.error || `HTTP ${res.status}` }
    }
    return { data: json, error: null }
  } catch (err) {
    return { data: null, error: err.message || 'Network error' }
  }
}

/**
 * GET request
 * @param {string} url
 * @returns {Promise<{data: any, error: string|null}>}
 */
export function get(url) {
  return request(url, { method: 'GET' })
}

/**
 * POST request
 * @param {string} url
 * @param {Object} body
 * @returns {Promise<{data: any, error: string|null}>}
 */
export function post(url, body) {
  return request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/**
 * PATCH request
 * @param {string} url
 * @param {Object} body
 * @returns {Promise<{data: any, error: string|null}>}
 */
export function patch(url, body) {
  return request(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/**
 * DELETE request
 * @param {string} url
 * @returns {Promise<{data: any, error: string|null}>}
 */
export function del(url) {
  return request(url, { method: 'DELETE' })
}
