/**
 * Modal dialog component for creating/editing albums
 */

/**
 * Creates a modal dialog
 * @param {Object} options
 * @param {string} options.title
 * @param {Object} [options.initialValues] - { name, date }
 * @param {Function} options.onSubmit - called with { name, date }
 * @param {Function} [options.onCancel]
 * @returns {{ open(): void, close(): void }}
 */
export function createModal({ title, initialValues = {}, onSubmit, onCancel }) {
  const dialog = document.createElement('dialog')
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-modal', 'true')

  const titleId = `modal-title-${Date.now()}`
  dialog.setAttribute('aria-labelledby', titleId)

  // Header
  const header = document.createElement('div')
  header.className = 'modal__header'
  const h2 = document.createElement('h2')
  h2.id = titleId
  h2.textContent = title
  header.appendChild(h2)

  // Body
  const body = document.createElement('div')
  body.className = 'modal__body'

  // Name field
  const nameField = document.createElement('div')
  nameField.className = 'form-field'
  const nameLabel = document.createElement('label')
  nameLabel.setAttribute('for', 'modal-name')
  nameLabel.textContent = 'Album Name'
  const nameInput = document.createElement('input')
  nameInput.type = 'text'
  nameInput.id = 'modal-name'
  nameInput.name = 'name'
  nameInput.required = true
  nameInput.setAttribute('aria-required', 'true')
  nameInput.placeholder = 'Enter album name'
  nameInput.value = initialValues.name || ''
  const nameError = document.createElement('span')
  nameError.className = 'field-error'
  nameError.setAttribute('aria-live', 'polite')
  nameError.style.display = 'none'
  nameField.appendChild(nameLabel)
  nameField.appendChild(nameInput)
  nameField.appendChild(nameError)

  // Date field
  const dateField = document.createElement('div')
  dateField.className = 'form-field'
  const dateLabel = document.createElement('label')
  dateLabel.setAttribute('for', 'modal-date')
  dateLabel.textContent = 'Date'
  const dateInput = document.createElement('input')
  dateInput.type = 'date'
  dateInput.id = 'modal-date'
  dateInput.name = 'date'
  dateInput.required = true
  dateInput.setAttribute('aria-required', 'true')
  // Default to today if no initial value
  dateInput.value = initialValues.date || new Date().toISOString().slice(0, 10)
  dateField.appendChild(dateLabel)
  dateField.appendChild(dateInput)

  // Server error field
  const serverError = document.createElement('div')
  serverError.className = 'field-error'
  serverError.setAttribute('aria-live', 'polite')
  serverError.style.display = 'none'

  body.appendChild(nameField)
  body.appendChild(dateField)
  body.appendChild(serverError)

  // Footer
  const footer = document.createElement('div')
  footer.className = 'modal__footer'

  const cancelBtn = document.createElement('button')
  cancelBtn.className = 'btn btn-secondary'
  cancelBtn.type = 'button'
  cancelBtn.textContent = 'Cancel'
  cancelBtn.addEventListener('click', () => {
    close()
    if (onCancel) onCancel()
  })

  const submitBtn = document.createElement('button')
  submitBtn.className = 'btn btn-primary'
  submitBtn.type = 'submit'
  submitBtn.textContent = 'Save'

  footer.appendChild(cancelBtn)
  footer.appendChild(submitBtn)

  dialog.appendChild(header)
  dialog.appendChild(body)
  dialog.appendChild(footer)
  document.body.appendChild(dialog)

  // Focus trap
  function handleKeydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      if (onCancel) onCancel()
      return
    }

    if (e.key === 'Tab') {
      const focusable = dialog.querySelectorAll('input, button, [tabindex]:not([tabindex="-1"])')
      const focusableArr = Array.from(focusable)
      if (!focusableArr.length) return
      const first = focusableArr[0]
      const last = focusableArr[focusableArr.length - 1]

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
  }

  function validate() {
    const name = nameInput.value.trim()
    if (!name) {
      nameInput.classList.add('invalid')
      nameError.textContent = 'Album name is required'
      nameError.style.display = 'block'
      nameInput.focus()
      return false
    }
    nameInput.classList.remove('invalid')
    nameError.style.display = 'none'
    return true
  }

  submitBtn.addEventListener('click', async () => {
    if (!validate()) return

    const name = nameInput.value.trim()
    const date = dateInput.value

    serverError.style.display = 'none'

    try {
      await onSubmit(
        { name, date },
        {
          showError(msg) {
            serverError.textContent = msg
            serverError.style.display = 'block'
          },
          close,
        },
      )
    } catch (err) {
      serverError.textContent = err.message || 'An error occurred'
      serverError.style.display = 'block'
    }
  })

  // Enter key on inputs submits form
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      submitBtn.click()
    }
  })
  dateInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      submitBtn.click()
    }
  })

  function open() {
    // Reset errors
    nameInput.classList.remove('invalid')
    nameError.style.display = 'none'
    serverError.style.display = 'none'
    dialog.addEventListener('keydown', handleKeydown)
    dialog.showModal()
    nameInput.focus()
  }

  function close() {
    dialog.removeEventListener('keydown', handleKeydown)
    dialog.close()
  }

  return { open, close }
}
