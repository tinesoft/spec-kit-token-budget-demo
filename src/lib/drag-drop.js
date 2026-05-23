/**
 * Drag and drop reordering for grid/list elements
 * Supports both mouse drag-and-drop and keyboard navigation
 */

/**
 * Initialize drag-and-drop on a container element
 * @param {HTMLElement} listEl - container element whose direct children are draggable
 * @param {Function} onReorder - called with array of data-id values in new order
 * @returns {{ destroy(): void }}
 */
export function initDragDrop(listEl, onReorder) {
  let draggedEl = null
  let keyboardGrabbedEl = null
  let announcer = null

  // Create or find aria-live announcer
  announcer = listEl.querySelector('.dnd-announcer')
  if (!announcer) {
    announcer = document.createElement('div')
    announcer.className = 'dnd-announcer'
    announcer.setAttribute('aria-live', 'polite')
    announcer.setAttribute('aria-atomic', 'true')
    listEl.appendChild(announcer)
  }

  function announce(msg) {
    announcer.textContent = ''
    // Force re-announce via timeout
    setTimeout(() => {
      announcer.textContent = msg
    }, 10)
  }

  function getItems() {
    return Array.from(listEl.children).filter((el) => el !== announcer && el.dataset.id)
  }

  function getOrderedIds() {
    return getItems().map((el) => el.dataset.id)
  }

  // --- Mouse drag-and-drop ---

  function handleDragStart(e) {
    draggedEl = e.currentTarget
    draggedEl.classList.add('dragging')
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', draggedEl.dataset.id)
  }

  function handleDragOver(e) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'

    const target = e.currentTarget
    if (!target || target === draggedEl || !target.dataset.id) return

    // Determine insertion position based on mouse Y position
    const rect = target.getBoundingClientRect()
    const midY = rect.top + rect.height / 2

    // Also check X for grid layouts
    const midX = rect.left + rect.width / 2

    // Clear all drag-over classes
    getItems().forEach((el) => el.classList.remove('drag-over'))
    target.classList.add('drag-over')

    const items = getItems()
    const targetIdx = items.indexOf(target)
    const draggedIdx = items.indexOf(draggedEl)

    // For grid layout, use combined X/Y to determine order
    if (e.clientY < midY || (e.clientY === midY && e.clientX < midX)) {
      if (draggedIdx !== targetIdx - 1) {
        listEl.insertBefore(draggedEl, target)
      }
    } else {
      if (draggedIdx !== targetIdx + 1) {
        listEl.insertBefore(draggedEl, target.nextSibling)
      }
    }
  }

  function handleDrop(e) {
    e.preventDefault()
    getItems().forEach((el) => el.classList.remove('drag-over'))
    if (draggedEl) {
      draggedEl.classList.remove('dragging')
    }
    const orderedIds = getOrderedIds()
    onReorder(orderedIds)
  }

  function handleDragEnd() {
    if (draggedEl) {
      draggedEl.classList.remove('dragging')
    }
    getItems().forEach((el) => el.classList.remove('drag-over'))
    draggedEl = null
  }

  // --- Keyboard drag-and-drop ---

  function handleKeydown(e) {
    const target = e.currentTarget

    if (!keyboardGrabbedEl) {
      // Grab mode: Enter or Space to grab
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        keyboardGrabbedEl = target
        target.classList.add('dragging')
        target.setAttribute('aria-grabbed', 'true')
        const items = getItems()
        const pos = items.indexOf(target) + 1
        announce(
          `Grabbed. Position ${pos} of ${items.length}. Use arrow keys to move, Enter to confirm, Escape to cancel.`,
        )
      }
    } else if (keyboardGrabbedEl === target) {
      // Move mode
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault()
        const prev = target.previousElementSibling
        if (prev && prev !== announcer && prev.dataset.id) {
          listEl.insertBefore(target, prev)
          target.focus()
          const items = getItems()
          const pos = items.indexOf(target) + 1
          announce(`Moved to position ${pos} of ${items.length}.`)
        }
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault()
        const next = target.nextElementSibling
        if (next && next !== announcer && next.dataset.id) {
          listEl.insertBefore(next, target)
          target.focus()
          const items = getItems()
          const pos = items.indexOf(target) + 1
          announce(`Moved to position ${pos} of ${items.length}.`)
        }
      } else if (e.key === 'Enter') {
        e.preventDefault()
        // Confirm
        keyboardGrabbedEl.classList.remove('dragging')
        keyboardGrabbedEl.setAttribute('aria-grabbed', 'false')
        const items = getItems()
        const pos = items.indexOf(keyboardGrabbedEl) + 1
        announce(`Dropped. Position ${pos} of ${items.length}.`)
        keyboardGrabbedEl = null
        const orderedIds = getOrderedIds()
        onReorder(orderedIds)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        // Cancel - note: we don't restore original order for simplicity
        keyboardGrabbedEl.classList.remove('dragging')
        keyboardGrabbedEl.setAttribute('aria-grabbed', 'false')
        announce('Cancelled.')
        keyboardGrabbedEl = null
      }
    }
  }

  // Attach listeners to existing children
  function attachToItem(item) {
    item.setAttribute('draggable', 'true')
    if (!item.hasAttribute('tabindex')) {
      item.setAttribute('tabindex', '0')
    }
    item.addEventListener('dragstart', handleDragStart)
    item.addEventListener('dragover', handleDragOver)
    item.addEventListener('drop', handleDrop)
    item.addEventListener('dragend', handleDragEnd)
    item.addEventListener('keydown', handleKeydown)
  }

  function detachFromItem(item) {
    item.removeEventListener('dragstart', handleDragStart)
    item.removeEventListener('dragover', handleDragOver)
    item.removeEventListener('drop', handleDrop)
    item.removeEventListener('dragend', handleDragEnd)
    item.removeEventListener('keydown', handleKeydown)
  }

  // Attach to all existing items
  getItems().forEach(attachToItem)

  // Watch for new items via MutationObserver
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1 && node.dataset && node.dataset.id) {
          attachToItem(node)
        }
      }
    }
  })
  observer.observe(listEl, { childList: true })

  function destroy() {
    getItems().forEach(detachFromItem)
    observer.disconnect()
    if (announcer && announcer.parentNode === listEl) {
      listEl.removeChild(announcer)
    }
  }

  return { destroy, attachToItem }
}
