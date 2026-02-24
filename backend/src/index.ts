import express from 'express'
import cors from 'cors'
import { profileRouter } from './routes/profile.js'
import { offersRouter } from './routes/offers.js'
import { coverLettersRouter } from './routes/coverLetters.js'
import { dashboardRouter } from './routes/dashboard.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()
const PORT = process.env.PORT || 3001

app.use(
  cors({
    origin: true,
    credentials: true,
  })
)

app.use(express.json({ limit: '10mb' }))

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use('/api/profile', profileRouter)
app.use('/api/offers', offersRouter)
app.use('/api/cover-letters', coverLettersRouter)
app.use('/api/dashboard', dashboardRouter)

app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`)
})
