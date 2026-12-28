import '@fontsource-variable/archivo/wdth.css'
import './style.css'
import { createBatch } from './batch.js'
import { createStage } from './stage.js'

const batch = createBatch()
createStage({ openInBatch: batch.open, setWatchlist: batch.setWatchlist })
