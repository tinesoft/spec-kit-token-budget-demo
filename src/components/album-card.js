import { navigate } from '../lib/router.js'
import { patch, del } from '../lib/api.js'
import { createModal } from './modal.js'

/**
 * Creates an album card element
 * @param {Object} album - album object { id, name, date, year, photo_count, cover_photo_id }
 * @param {Object} [options]
 * @param {Function} [options.onDeleted] - called when album is deleted
 * @param {Function} [options.onEdited] - called with updated album data
 * @returns {HTMLElement}
 */
export function createAlbumCard(album, options = {}) {
  const card = document.createElement('div')
  card.className = 'album-card'
  card.setAttribute('data-id', album.id)
  card.setAttribute('data-album-id', album.id)
  card.setAttribute('tabindex', '0')
  card.setAttribute('aria-label', `Album: ${album.name}`)

  // Cover image
  const img = document.createElement('img')
  img.className = 'album-card__cover'
  img.src = album.cover_photo_id ? `/api/images/${album.cover_photo_id}` : '/placeholder.svg'
  img.alt = `Cover of ${album.name}`
  img.onerror = () => {
    img.src = '/placeholder.svg'
  }
  card.appendChild(img)

  // Card body
  const body = document.createElement('div')
  body.className = 'album-card__body'

  const nameEl = document.createElement('span')
  nameEl.className = 'album-card__name'
  nameEl.textContent = album.name
  body.appendChild(nameEl)

  card.appendChild(body)

  // Action buttons (edit + delete)
  const actions = document.createElement('div')
  actions.className = 'album-card__actions'

  const editBtn = document.createElement('button')
  editBtn.className = 'btn-icon btn-icon-light'
  editBtn.setAttribute('aria-label', 'Edit album')
  editBtn.textContent = '✏️'
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    openEditModal()
  })

  const deleteBtn = document.createElement('button')
  deleteBtn.className = 'btn-icon'
  deleteBtn.setAttribute('aria-label', 'Delete album')
  deleteBtn.textContent = '🗑'
  deleteBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    handleDelete()
  })

  actions.appendChild(editBtn)
  actions.appendChild(deleteBtn)
  card.appendChild(actions)

  // Navigate to album on click
  card.addEventListener('click', () => {
    navigate(`#/album/${album.id}`)
  })

  // Keyboard navigation
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      navigate(`#/album/${album.id}`)
    }
  })

  // Edit modal
  function openEditModal() {
    let modal = null
    modal = createModal({
      title: 'Edit Album',
      initialValues: { name: album.name, date: album.date },
      async onSubmit({ name, date }, { showError, close }) {
        const { data, error } = await patch(`/api/albums/${album.id}`, { name, date })
        if (error) {
          showError(error)
          return
        }
        // Update card state
        album.name = data.name
        album.date = data.date
        album.year = data.year
        nameEl.textContent = data.name
        img.src = data.cover_photo_id ? `/api/images/${data.cover_photo_id}` : '/placeholder.svg'
        close()
        if (options.onEdited) {
          options.onEdited(data, card)
        }
      },
    })
    modal.open()
  }

  // Delete handler
  async function handleDelete() {
    if (!window.confirm(`Delete album "${album.name}" and all its photos?`)) return

    const { error } = await del(`/api/albums/${album.id}`)
    if (error) {
      window.alert(`Failed to delete album: ${error}`)
      return
    }

    // Remove card from DOM
    const section = card.closest('.year-section')
    card.remove()

    // Remove empty year section
    if (section) {
      const remaining = section.querySelectorAll('.album-card')
      if (remaining.length === 0) {
        section.remove()
      }
    }

    if (options.onDeleted) {
      options.onDeleted(album)
    }
  }

  return card
}
