import * as api from '../lib/api.js'
import { initDragDrop } from '../lib/drag-drop.js'
import { createPhotoTile } from '../components/photo-tile.js'
import { createLightbox } from '../components/lightbox.js'

const app = () => document.getElementById('app')

/**
 * Render the album detail page
 * @param {string|number} id - album ID
 */
export async function renderAlbum(id) {
  const container = app()
  if (!container) return

  // Show loading
  container.innerHTML = `
    <div class="page">
      <div class="loading"><div class="spinner" role="status" aria-label="Loading album"></div></div>
    </div>
  `

  // Fetch album and photos in parallel
  const [albumResult, photosResult] = await Promise.all([
    api.get(`/api/albums/${id}`),
    api.get(`/api/albums/${id}/photos`),
  ])

  if (albumResult.error) {
    renderError(container, albumResult.error, () => renderAlbum(id))
    return
  }

  const album = albumResult.data
  const photos = photosResult.error ? [] : photosResult.data || []

  buildAlbumPage(container, album, photos)
}

function renderError(container, message, retryFn) {
  container.innerHTML = `
    <div class="page">
      <a href="#/" class="back-link">← Back to Albums</a>
      <div class="error-banner" role="alert">
        <p>Failed to load album: ${message}</p>
        <button class="btn btn-secondary" id="retry-btn">Retry</button>
      </div>
    </div>
  `
  container.querySelector('#retry-btn').addEventListener('click', retryFn)
}

function buildAlbumPage(container, album, initialPhotos) {
  container.innerHTML = ''

  const page = document.createElement('div')
  page.className = 'page'

  // Back link
  const backLink = document.createElement('a')
  backLink.href = '#/'
  backLink.className = 'back-link'
  backLink.textContent = '← Back to Albums'
  backLink.setAttribute('aria-label', 'Back to all albums')
  page.appendChild(backLink)

  // Header
  const header = document.createElement('div')
  header.className = 'page-header'

  const title = document.createElement('h1')
  title.textContent = album.name
  header.appendChild(title)

  page.appendChild(header)

  // Error banner slot
  const errorBanner = document.createElement('div')
  errorBanner.id = 'album-error-banner'
  page.appendChild(errorBanner)

  // Photo grid
  const photoGrid = document.createElement('div')
  photoGrid.className = 'photo-grid'
  photoGrid.id = 'photo-grid'
  page.appendChild(photoGrid)

  // Working photos array (mutable reference for lightbox)
  let photos = [...initialPhotos]

  // Lightbox
  const lightbox = createLightbox()

  function getPhotoIndex(photo) {
    return photos.findIndex((p) => p.id === photo.id)
  }

  function openLightbox(photo) {
    const idx = getPhotoIndex(photo)
    if (idx !== -1) {
      lightbox.open(photos, idx)
    }
  }

  // Render photos
  function renderPhotos() {
    photoGrid.innerHTML = ''

    if (photos.length === 0) {
      const emptyState = document.createElement('div')
      emptyState.className = 'empty-state'
      emptyState.id = 'photo-empty-state'
      emptyState.innerHTML = '<p>No photos yet — add some below</p>'
      photoGrid.appendChild(emptyState)
      return
    }

    for (const photo of photos) {
      const tile = createPhotoTile(photo, () => openLightbox(photo), {
        onDelete: (deletedPhoto) => {
          photos = photos.filter((p) => p.id !== deletedPhoto.id)
          // Reassign display_order indices
          photos.forEach((p, i) => (p.display_order = i))
        },
      })
      photoGrid.appendChild(tile)
    }

    // Initialize DnD on photo grid
    initDragDrop(photoGrid, async (orderedIds) => {
      const { error } = await api.patch(`/api/albums/${album.id}/photos/reorder`, {
        order: orderedIds.map(Number),
      })
      if (error) {
        showError(page, `Failed to save photo order: ${error}`)
        return
      }
      // Rebuild photos array in new order
      const idToPhoto = new Map(photos.map((p) => [String(p.id), p]))
      photos = orderedIds
        .map((id, i) => {
          const p = idToPhoto.get(id)
          if (p) p.display_order = i
          return p
        })
        .filter(Boolean)
    })
  }

  renderPhotos()

  // Photo add section
  const addSection = document.createElement('div')
  addSection.className = 'photo-add'

  const addTitle = document.createElement('h3')
  addTitle.textContent = 'Add Photos'
  addSection.appendChild(addTitle)

  const textarea = document.createElement('textarea')
  textarea.placeholder = 'Enter one absolute image path per line...'
  textarea.setAttribute('aria-label', 'Image file paths, one per line')
  addSection.appendChild(textarea)

  const addBtn = document.createElement('button')
  addBtn.className = 'btn btn-primary'
  addBtn.textContent = 'Add Photos'
  addBtn.id = 'add-photos-btn'
  addSection.appendChild(addBtn)

  const rejectedList = document.createElement('ul')
  rejectedList.className = 'rejected-list'
  rejectedList.setAttribute('aria-live', 'polite')
  addSection.appendChild(rejectedList)

  addBtn.addEventListener('click', async () => {
    const raw = textarea.value.trim()
    if (!raw) return

    const paths = raw
      .split('\n')
      .map((p) => p.trim())
      .filter((p) => p.length > 0)

    if (!paths.length) return

    rejectedList.innerHTML = ''
    addBtn.disabled = true
    addBtn.textContent = 'Adding...'

    const { data, error } = await api.post(`/api/albums/${album.id}/photos`, { paths })

    addBtn.disabled = false
    addBtn.textContent = 'Add Photos'

    if (error && (!data || !data.added)) {
      rejectedList.innerHTML = `<li>Error: ${error}</li>`
      return
    }

    if (data) {
      // Remove empty state if present
      const emptyState = photoGrid.querySelector('#photo-empty-state')
      if (emptyState) emptyState.remove()

      // Append new tiles
      for (const photo of data.added || []) {
        photos.push(photo)
        const tile = createPhotoTile(photo, () => openLightbox(photo), {
          onDelete: (deletedPhoto) => {
            photos = photos.filter((p) => p.id !== deletedPhoto.id)
            photos.forEach((p, i) => (p.display_order = i))
          },
        })
        photoGrid.appendChild(tile)
      }

      // Show rejected
      for (const rej of data.rejected || []) {
        const li = document.createElement('li')
        li.textContent = `Rejected: ${rej.path} — ${rej.reason}`
        rejectedList.appendChild(li)
      }

      if (data.added && data.added.length > 0) {
        textarea.value = ''
      }
    }
  })

  page.appendChild(addSection)
  container.appendChild(page)
}

function showError(page, message) {
  const banner = page.querySelector('#album-error-banner')
  if (!banner) return
  banner.innerHTML = `
    <div class="error-banner" role="alert">
      <p>${message}</p>
      <button class="btn btn-secondary" onclick="this.closest('.error-banner').remove()">Dismiss</button>
    </div>
  `
}
