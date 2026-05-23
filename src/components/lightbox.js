/**
 * Lightbox component for viewing photos full-screen
 */

/**
 * Creates a lightbox component
 * @returns {{ open(photos, index): void, close(): void, next(): void, prev(): void }}
 */
export function createLightbox() {
  let photos = []
  let currentIndex = 0
  let overlay = null
  let imgEl = null
  let prevBtn = null
  let nextBtn = null
  let closeBtn = null

  function buildDOM() {
    overlay = document.createElement('div')
    overlay.className = 'lightbox'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.setAttribute('aria-label', 'Photo viewer')
    overlay.style.display = 'none'

    const imgWrapper = document.createElement('div')
    imgWrapper.className = 'lightbox__img-wrapper'

    imgEl = document.createElement('img')
    imgEl.className = 'lightbox__img'
    imgEl.alt = ''
    imgWrapper.appendChild(imgEl)

    closeBtn = document.createElement('button')
    closeBtn.className = 'btn-icon lightbox__close'
    closeBtn.setAttribute('aria-label', 'Close lightbox')
    closeBtn.textContent = '✕'
    closeBtn.addEventListener('click', close)

    prevBtn = document.createElement('button')
    prevBtn.className = 'btn-icon lightbox__prev'
    prevBtn.setAttribute('aria-label', 'Previous photo')
    prevBtn.textContent = '‹'
    prevBtn.addEventListener('click', prev)

    nextBtn = document.createElement('button')
    nextBtn.className = 'btn-icon lightbox__next'
    nextBtn.setAttribute('aria-label', 'Next photo')
    nextBtn.textContent = '›'
    nextBtn.addEventListener('click', next)

    overlay.appendChild(closeBtn)
    overlay.appendChild(prevBtn)
    overlay.appendChild(imgWrapper)
    overlay.appendChild(nextBtn)

    // Close on backdrop click (not on img/buttons)
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close()
    })

    document.body.appendChild(overlay)
  }

  function updateImage() {
    if (!photos.length) return
    const photo = photos[currentIndex]
    imgEl.src = `/api/images/${photo.id}`
    imgEl.alt = photo.filename || `Photo ${currentIndex + 1}`

    // Update button states
    prevBtn.disabled = currentIndex === 0
    nextBtn.disabled = currentIndex === photos.length - 1
  }

  function handleKeydown(e) {
    switch (e.key) {
      case 'Escape':
        e.preventDefault()
        close()
        break
      case 'ArrowLeft':
        e.preventDefault()
        prev()
        break
      case 'ArrowRight':
        e.preventDefault()
        next()
        break
      case 'Tab': {
        // Focus trap: cycle between close, prev, next buttons
        const focusable = [closeBtn, prevBtn, nextBtn].filter((b) => !b.disabled)
        if (!focusable.length) return
        const currentFocus = document.activeElement
        const idx = focusable.indexOf(currentFocus)
        if (e.shiftKey) {
          const newIdx = idx <= 0 ? focusable.length - 1 : idx - 1
          e.preventDefault()
          focusable[newIdx].focus()
        } else {
          const newIdx = idx >= focusable.length - 1 ? 0 : idx + 1
          e.preventDefault()
          focusable[newIdx].focus()
        }
        break
      }
    }
  }

  function open(photoList, index = 0) {
    photos = photoList
    currentIndex = index

    if (!overlay) buildDOM()

    overlay.style.display = 'flex'
    updateImage()

    document.addEventListener('keydown', handleKeydown)
    document.body.style.overflow = 'hidden'

    // Focus close button
    closeBtn.focus()
  }

  function close() {
    if (!overlay) return
    overlay.style.display = 'none'
    document.removeEventListener('keydown', handleKeydown)
    document.body.style.overflow = ''
    photos = []
  }

  function prev() {
    if (currentIndex > 0) {
      currentIndex--
      updateImage()
    }
  }

  function next() {
    if (currentIndex < photos.length - 1) {
      currentIndex++
      updateImage()
    }
  }

  return { open, close, next, prev }
}
