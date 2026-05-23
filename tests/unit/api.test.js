import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { get, post, patch, del } from '../../src/lib/api.js'

describe('api', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('get', () => {
    it('returns data on 200 success', async () => {
      const mockData = [{ id: 1, name: 'Test' }]
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      })

      const result = await get('/api/albums')
      expect(result).toEqual({ data: mockData, error: null })
      expect(fetch).toHaveBeenCalledWith('/api/albums', { method: 'GET' })
    })

    it('returns error on non-2xx response', async () => {
      fetch.mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Album not found' }),
      })

      const result = await get('/api/albums/999')
      expect(result).toEqual({ data: null, error: 'Album not found' })
    })

    it('returns error on network failure', async () => {
      fetch.mockRejectedValue(new Error('Failed to fetch'))

      const result = await get('/api/albums')
      expect(result).toEqual({ data: null, error: 'Failed to fetch' })
    })

    it('returns data: null and error: null on 204 response', async () => {
      fetch.mockResolvedValue({
        ok: true,
        status: 204,
        json: async () => null,
      })

      const result = await del('/api/albums/1')
      expect(result).toEqual({ data: null, error: null })
    })
  })

  describe('post', () => {
    it('sends POST with JSON body and returns created data', async () => {
      const created = { id: 1, name: 'New Album', date: '2025-01-01' }
      fetch.mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => created,
      })

      const result = await post('/api/albums', { name: 'New Album', date: '2025-01-01' })
      expect(result).toEqual({ data: created, error: null })
      expect(fetch).toHaveBeenCalledWith('/api/albums', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'New Album', date: '2025-01-01' }),
      })
    })

    it('returns error on validation failure (400)', async () => {
      fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: 'Name is required' }),
      })

      const result = await post('/api/albums', { name: '' })
      expect(result).toEqual({ data: null, error: 'Name is required' })
    })
  })

  describe('patch', () => {
    it('sends PATCH with JSON body and returns updated data', async () => {
      const updated = { id: 1, name: 'Updated Album' }
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => updated,
      })

      const result = await patch('/api/albums/1', { name: 'Updated Album' })
      expect(result).toEqual({ data: updated, error: null })
      expect(fetch).toHaveBeenCalledWith('/api/albums/1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Updated Album' }),
      })
    })
  })

  describe('del', () => {
    it('sends DELETE and returns null data on 204', async () => {
      fetch.mockResolvedValue({
        ok: true,
        status: 204,
        json: async () => null,
      })

      const result = await del('/api/albums/1')
      expect(result).toEqual({ data: null, error: null })
      expect(fetch).toHaveBeenCalledWith('/api/albums/1', { method: 'DELETE' })
    })

    it('returns error if resource not found (404)', async () => {
      fetch.mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Album not found' }),
      })

      const result = await del('/api/albums/999')
      expect(result).toEqual({ data: null, error: 'Album not found' })
    })
  })
})
