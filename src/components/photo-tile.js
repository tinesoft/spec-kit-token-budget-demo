import { del } from '../lib/api.js'

/**
 * Creates a photo tile element
 * @param {Object} photo - photo object { id, album_id, filename, display_order }
 * @param {Function} onOpen - called with index when tile is clicked
 * @param {Object} [options] - optional callbacks
 * @param {Function} [options.onDelete] - called when photo is deleted
 * @param {Function} [options.onLightboxClose] - called if lightbox needs to close on delete
 * @returns {HTMLElement}
 */
export function createPhotoTile(photo, onOpen, options = {}) {
  const tile = document.createElement('div')
  tile.className = 'tile'
  tile.setAttribute('draggable', 'true')
  tile.setAttribute('data-id', photo.id)
  tile.setAttribute('tabindex', '0')
  tile.setAttribute('role', 'img')
  tile.setAttribute('aria-label', `View ${photo.filename}`)

  const img = document.createElement('img')
  img.src = `/api/images/${photo.id}`
  img.alt = photo.filename
  img.loading = 'lazy'
  tile.appendChild(img)

  // Action buttons
  const actions = document.createElement('div')
  actions.className = 'tile__actions'

  const deleteBtn = document.createElement('button')
  deleteBtn.className = 'btn-icon'
  deleteBtn.setAttribute('aria-label', `Delete photo ${photo.filename}`)
  deleteBtn.textContent = '🗑'
  deleteBtn.addEventListener('click', async (e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete "${photo.filename}"?`)) return

    const { error } = await del(`/api/photos/${photo.id}`)
    if (error) {
      window.alert(`Failed to delete photo: ${error}`)
      return
    }

    tile.remove()
    if (options.onDelete) {
      options.onDelete(photo)
    }
  })

  actions.appendChild(deleteBtn)
  tile.appendChild(actions)

  tile.addEventListener('click', () => {
    if (onOpen) onOpen(photo.display_order)
  })

  // Keyboard: Enter/Space to open
  tile.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (onOpen) onOpen(photo.display_order)
    }
  })

  return tile
}
