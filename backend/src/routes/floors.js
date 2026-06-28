const express = require('express')
const router = express.Router()
const db = require('../db')
const { v4: uuid } = require('uuid')
const multer = require('multer')
const path = require('path')

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', '..', 'uploads'),
  filename: (req, file, cb) => cb(null, uuid() + path.extname(file.originalname))
})
const upload = multer({ storage })

// Add floor to project
router.post('/', (req, res) => {
  const { project_id, floor_name, floor_order } = req.body
  const id = uuid()
  db.prepare('INSERT INTO floors (id, project_id, floor_name, floor_order) VALUES (?, ?, ?, ?)')
    .run(id, project_id, floor_name, floor_order || 0)
  res.json(db.prepare('SELECT * FROM floors WHERE id = ?').get(id))
})

// Upload map image for a floor
router.post('/:id/map', upload.single('map'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' })
  db.prepare('UPDATE floors SET map_filename = ? WHERE id = ?').run(req.file.filename, req.params.id)
  res.json({ filename: req.file.filename })
})

// Rename floor
router.put('/:id', (req, res) => {
  db.prepare('UPDATE floors SET floor_name = ?, floor_order = ? WHERE id = ?')
    .run(req.body.floor_name, req.body.floor_order ?? 0, req.params.id)
  res.json(db.prepare('SELECT * FROM floors WHERE id = ?').get(req.params.id))
})

// Delete floor
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM floors WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

module.exports = router
