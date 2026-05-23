import './style.css'
import { registerRoute, listen } from './lib/router.js'
import { renderHome } from './pages/home.js'
import { renderAlbum } from './pages/album.js'

registerRoute('#/', () => renderHome())
registerRoute('#/album/:id', (params) => renderAlbum(params.id))

listen()
