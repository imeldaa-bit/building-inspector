const express = require('express')
const cors = require('cors')
const path = require('path')

const app = express()
app.use(cors())
app.use(express.json({ limit: '50mb' }))

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')))

app.use('/api/projects', require('./routes/projects'))
app.use('/api/floors', require('./routes/floors'))
app.use('/api/faults', require('./routes/faults'))

app.use((req, res) => res.status(404).json({ error: 'Not found' }))
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: err.message })
})

const PORT = 4000
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Building Inspector running on http://localhost:${PORT}`)
  console.log(`On same WiFi, open: http://<your-laptop-ip>:${PORT}`)
})
