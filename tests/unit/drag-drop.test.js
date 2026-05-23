import { describe, it, expect, beforeEach, vi } from 'vitest'
import { initDragDrop } from '../../src/lib/drag-drop.js'

describe('drag-drop', () => {
  let container
  let onReorder

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    onReorder = vi.fn()

    // Add three draggable items
    for (let i = 1; i <= 3; i++) {
      const item = document.createElement('div')
      item.dataset.id = String(i)
      item.textContent = `Item ${i}`
      container.appendChild(item)
    }
  })

  it('attaches draggable to all items', () => {
    initDragDrop(container, onReorder)
    const items = Array.from(container.children).filter((el) => el.dataset.id)
    for (const item of items) {
      expect(item.getAttribute('draggable')).toBe('true')
    }
  })

  it('adds .dragging class on dragstart', () => {
    initDragDrop(container, onReorder)
    const item = container.querySelector('[data-id="1"]')

    const event = new Event('dragstart', { bubbles: true })
    event.dataTransfer = {
      effectAllowed: null,
      setData: vi.fn(),
    }
    item.dispatchEvent(event)

    expect(item.classList.contains('dragging')).toBe(true)
  })

  it('removes .dragging class on dragend', () => {
    initDragDrop(container, onReorder)
    const item = container.querySelector('[data-id="1"]')

    const startEvent = new Event('dragstart', { bubbles: true })
    startEvent.dataTransfer = { effectAllowed: null, setData: vi.fn() }
    item.dispatchEvent(startEvent)

    expect(item.classList.contains('dragging')).toBe(true)

    const endEvent = new Event('dragend', { bubbles: true })
    item.dispatchEvent(endEvent)

    expect(item.classList.contains('dragging')).toBe(false)
  })

  it('calls onReorder with ordered IDs on drop', () => {
    initDragDrop(container, onReorder)
    const item1 = container.querySelector('[data-id="1"]')

    // Simulate dragstart on item1
    const startEvent = new Event('dragstart', { bubbles: true })
    startEvent.dataTransfer = { effectAllowed: null, setData: vi.fn() }
    item1.dispatchEvent(startEvent)

    // Simulate drop on item1
    const dropEvent = new Event('drop', { bubbles: true })
    dropEvent.preventDefault = vi.fn()
    item1.dispatchEvent(dropEvent)

    expect(onReorder).toHaveBeenCalledOnce()
    const ids = onReorder.mock.calls[0][0]
    expect(Array.isArray(ids)).toBe(true)
    expect(ids.length).toBe(3)
  })

  describe('keyboard support', () => {
    it('adds .dragging class on Enter key press', () => {
      initDragDrop(container, onReorder)
      const item = container.querySelector('[data-id="1"]')

      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      item.dispatchEvent(event)

      expect(item.classList.contains('dragging')).toBe(true)
    })

    it('adds .dragging class on Space key press', () => {
      initDragDrop(container, onReorder)
      const item = container.querySelector('[data-id="2"]')

      const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true })
      item.dispatchEvent(event)

      expect(item.classList.contains('dragging')).toBe(true)
    })

    it('moves item down on ArrowDown after grab', () => {
      initDragDrop(container, onReorder)
      const item = container.querySelector('[data-id="1"]')

      // Grab
      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      expect(item.classList.contains('dragging')).toBe(true)

      // Move down
      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))

      const items = Array.from(container.children).filter((el) => el.dataset.id)
      expect(items[1].dataset.id).toBe('1')
    })

    it('confirms on Enter and calls onReorder', () => {
      initDragDrop(container, onReorder)
      const item = container.querySelector('[data-id="1"]')

      // Grab
      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      // Confirm
      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))

      expect(onReorder).toHaveBeenCalledOnce()
      expect(item.classList.contains('dragging')).toBe(false)
    })

    it('cancels on Escape and removes dragging class', () => {
      initDragDrop(container, onReorder)
      const item = container.querySelector('[data-id="2"]')

      // Grab
      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      expect(item.classList.contains('dragging')).toBe(true)

      // Cancel
      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

      expect(item.classList.contains('dragging')).toBe(false)
      expect(onReorder).not.toHaveBeenCalled()
    })
  })

  it('destroy removes event listeners', () => {
    const { destroy } = initDragDrop(container, onReorder)
    destroy()

    const item = container.querySelector('[data-id="1"]')
    const startEvent = new Event('dragstart', { bubbles: true })
    startEvent.dataTransfer = { effectAllowed: null, setData: vi.fn() }
    item.dispatchEvent(startEvent)

    // No .dragging class should be added since listeners were removed
    expect(item.classList.contains('dragging')).toBe(false)
  })
})
