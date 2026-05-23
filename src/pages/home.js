import * as api from '../lib/api.js'
import { initDragDrop } from '../lib/drag-drop.js'
import { createAlbumCard } from '../components/album-card.js'
import { createModal } from '../components/modal.js'

const app = () => document.getElementById('app')

/**
 * Render the home page with albums grouped by year
 */
export async function renderHome() {
  const container = app()
  if (!container) return

  // Show loading
  container.innerHTML = `
    <div class="page">
      <div class="loading"><div class="spinner" role="status" aria-label="Loading albums"></div></div>
    </div>
  `

  const { data: albums, error } = await api.get('/api/albums')

  if (error) {
    renderError(container, error, renderHome)
    return
  }

  buildHomePage(container, albums || [])
}

function renderError(container, message, retryFn) {
  container.innerHTML = `
    <div class="page">
      <div class="page-header">
        <h1>Photo Albums</h1>
      </div>
      <div class="error-banner" role="alert">
        <p>Failed to load albums: ${message}</p>
        <button class="btn btn-secondary" id="retry-btn">Retry</button>
      </div>
    </div>
  `
  container.querySelector('#retry-btn').addEventListener('click', retryFn)
}

function buildHomePage(container, albums) {
  container.innerHTML = ''

  const page = document.createElement('div')
  page.className = 'page'

  // Header with New Album button
  const header = document.createElement('div')
  header.className = 'page-header'

  const title = document.createElement('h1')
  title.textContent = 'Photo Albums'
  header.appendChild(title)

  const newBtn = document.createElement('button')
  newBtn.className = 'btn btn-primary'
  newBtn.id = 'new-album-btn'
  newBtn.setAttribute('aria-label', 'Create new album')
  newBtn.textContent = '+ New Album'
  newBtn.addEventListener('click', () => openCreateModal(page, yearSections))
  header.appendChild(newBtn)

  page.appendChild(header)

  // Error banner slot
  const errorBanner = document.createElement('div')
  errorBanner.id = 'home-error-banner'
  page.appendChild(errorBanner)

  const yearSections = new Map()

  if (albums.length === 0) {
    const emptyState = document.createElement('div')
    emptyState.className = 'empty-state'
    emptyState.id = 'empty-state'
    emptyState.innerHTML = `
      <p>No albums yet. Create your first album!</p>
    `
    const emptyBtn = document.createElement('button')
    emptyBtn.className = 'btn btn-primary'
    emptyBtn.textContent = '+ New Album'
    emptyBtn.addEventListener('click', () => openCreateModal(page, yearSections))
    emptyState.appendChild(emptyBtn)
    page.appendChild(emptyState)
  } else {
    // Group albums by year
    const byYear = groupByYear(albums)

    for (const [year, yearAlbums] of byYear) {
      const section = createYearSection(year, yearAlbums, yearSections, page)
      yearSections.set(year, section)
      page.appendChild(section)
    }
  }

  container.appendChild(page)
}

/**
 * Group albums by year descending
 * @param {Array} albums
 * @returns {Map<string, Array>}
 */
function groupByYear(albums) {
  const map = new Map()
  for (const album of albums) {
    const year = album.year || album.date?.slice(0, 4) || 'Unknown'
    if (!map.has(year)) map.set(year, [])
    map.get(year).push(album)
  }
  // Sort by year descending
  return new Map([...map.entries()].sort((a, b) => b[0].localeCompare(a[0])))
}

/**
 * Create a year section with album grid and DnD
 */
function createYearSection(year, albums, yearSections, page) {
  const section = document.createElement('section')
  section.className = 'year-section'
  section.setAttribute('data-year', year)

  const heading = document.createElement('h2')
  heading.textContent = year
  section.appendChild(heading)

  const grid = document.createElement('div')
  grid.className = 'album-grid'
  grid.setAttribute('data-year', year)

  for (const album of albums) {
    const card = createAlbumCard(album, {
      onDeleted: () => {
        const remaining = grid.querySelectorAll('.album-card')
        if (remaining.length === 0) {
          section.remove()
          yearSections.delete(year)
        }
      },
      onEdited: (updatedAlbum, cardEl) => {
        handleAlbumYearChange(updatedAlbum, cardEl, year, yearSections, page)
      },
    })
    grid.appendChild(card)
  }

  section.appendChild(grid)

  // Initialize drag-and-drop
  initDragDrop(grid, async (orderedIds) => {
    const { error } = await api.patch('/api/albums/reorder', {
      order: orderedIds.map(Number),
    })
    if (error) {
      showError(page, `Failed to save order: ${error}`)
    }
  })

  return section
}

/**
 * Handle moving an album card to a different year section
 */
function handleAlbumYearChange(updatedAlbum, cardEl, oldYear, yearSections, page) {
  const newYear = updatedAlbum.year

  if (newYear === oldYear) return

  // Remove from old section
  const oldSection = yearSections.get(oldYear)
  if (oldSection) {
    const oldGrid = oldSection.querySelector('.album-grid')
    cardEl.remove()
    const remaining = oldGrid.querySelectorAll('.album-card')
    if (remaining.length === 0) {
      oldSection.remove()
      yearSections.delete(oldYear)
    }
  }

  // Add to new section (or create it)
  let newSection = yearSections.get(newYear)
  if (!newSection) {
    newSection = createYearSection(newYear, [], yearSections, page)
    yearSections.set(newYear, newSection)

    // Insert section in correct year-descending order
    const sections = [...yearSections.entries()].sort((a, b) => b[0].localeCompare(a[0]))
    const idx = sections.findIndex(([y]) => y === newYear)

    const header = page.querySelector('.page-header')
    const errorBanner = page.querySelector('#home-error-banner')

    if (idx === 0) {
      // Insert after header and error banner
      const insertAfter = errorBanner || header
      insertAfter.insertAdjacentElement('afterend', newSection)
    } else {
      const prevYear = sections[idx - 1][0]
      const prevSection = yearSections.get(prevYear)
      if (prevSection) {
        prevSection.insertAdjacentElement('afterend', newSection)
      } else {
        page.appendChild(newSection)
      }
    }
  }

  const newGrid = newSection.querySelector('.album-grid')
  // Update card's album data attribute
  cardEl.setAttribute('data-album-id', updatedAlbum.id)
  newGrid.appendChild(cardEl)
}

function showError(page, message) {
  const banner = page.querySelector('#home-error-banner')
  if (!banner) return
  banner.innerHTML = `
    <div class="error-banner" role="alert">
      <p>${message}</p>
      <button class="btn btn-secondary" onclick="this.closest('.error-banner').remove()">Dismiss</button>
    </div>
  `
}

function openCreateModal(page, yearSections) {
  const modal = createModal({
    title: 'New Album',
    initialValues: {},
    async onSubmit({ name, date }, { showError: showModalError, close }) {
      const { data, error } = await api.post('/api/albums', { name, date })
      if (error) {
        showModalError(error)
        return
      }

      close()

      // Remove empty state if present
      const emptyState = page.querySelector('#empty-state')
      if (emptyState) emptyState.remove()

      const year = data.year || data.date?.slice(0, 4)
      let section = yearSections.get(year)

      if (!section) {
        section = createYearSection(year, [], yearSections, page)
        yearSections.set(year, section)

        // Insert in year-descending order
        const header = page.querySelector('.page-header')
        const errorBanner = page.querySelector('#home-error-banner')
        const firstSection = page.querySelector('.year-section')

        if (!firstSection) {
          page.appendChild(section)
        } else {
          const firstYear = firstSection.getAttribute('data-year')
          if (year > firstYear) {
            const insertAfter = errorBanner || header
            insertAfter.insertAdjacentElement('afterend', section)
          } else {
            // Find correct position
            const allSections = [...page.querySelectorAll('.year-section')]
            let inserted = false
            for (const s of allSections) {
              const sYear = s.getAttribute('data-year')
              if (year > sYear) {
                s.insertAdjacentElement('beforebegin', section)
                inserted = true
                break
              }
            }
            if (!inserted) {
              page.appendChild(section)
            }
          }
        }
      }

      const grid = section.querySelector('.album-grid')
      const card = createAlbumCard(data, {
        onDeleted: () => {
          const remaining = grid.querySelectorAll('.album-card')
          if (remaining.length === 0) {
            section.remove()
            yearSections.delete(year)
          }
        },
        onEdited: (updatedAlbum, cardEl) => {
          handleAlbumYearChange(updatedAlbum, cardEl, year, yearSections, page)
        },
      })
      grid.appendChild(card)
    },
  })
  modal.open()
}
