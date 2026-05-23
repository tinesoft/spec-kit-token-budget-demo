import express from 'express'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import albumsRouter from './routes/albums.js'
import photosRouter from './routes/photos.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())

// API routes
app.use('/api/albums', albumsRouter)
app.use('/api', photosRouter)

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  const distPath = join(__dirname, '..', 'dist')
  app.use(express.static(distPath))
  // Fallback to index.html for SPA routing
  app.get('*', (_req, res) => {
    res.sendFile(join(distPath, 'index.html'))
  })
}

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

// 500 error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack)
  res.status(500).json({ error: err.message || 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})

export default app
