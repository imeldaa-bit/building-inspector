const express = require('express')
const router = express.Router()
const db = require('../db')
const { v4: uuid } = require('uuid')

const renumber = (floor_id) => {
  const faults = db.prepare('SELECT id FROM faults WHERE floor_id = ? ORDER BY fault_number').all(floor_id)
  const update = db.prepare('UPDATE faults SET fault_number = ? WHERE id = ?')
  faults.forEach((f, i) => update.run(i + 1, f.id))
}

// Add fault (tap on map)
router.post('/', (req, res) => {
  const { floor_id, x_pct, y_pct } = req.body
  const last = db.prepare('SELECT MAX(fault_number) as max FROM faults WHERE floor_id = ?').get(floor_id)
  const next = (last.max || 0) + 1
  const id = uuid()
  db.prepare('INSERT INTO faults (id, floor_id, fault_number, x_pct, y_pct) VALUES (?, ?, ?, ?, ?)')
    .run(id, floor_id, next, x_pct, y_pct)
  const fault = db.prepare('SELECT * FROM faults WHERE id = ?').get(id)
  res.json({ ...fault, photo_codes: JSON.parse(fault.photo_codes) })
})

// Update fault (type, reading, photo codes, notes, position)
router.put('/:id', (req, res) => {
  const { fault_type, reading, photo_codes, notes, x_pct, y_pct } = req.body
  const existing = db.prepare('SELECT * FROM faults WHERE id = ?').get(req.params.id)
  if (!existing) return res.status(404).json({ error: 'Not found' })
  db.prepare('UPDATE faults SET fault_type=?, reading=?, photo_codes=?, notes=?, x_pct=?, y_pct=? WHERE id=?')
    .run(
      fault_type ?? existing.fault_type,
      reading ?? existing.reading,
      JSON.stringify(photo_codes ?? JSON.parse(existing.photo_codes)),
      notes ?? existing.notes,
      x_pct ?? existing.x_pct,
      y_pct ?? existing.y_pct,
      req.params.id
    )
  const fault = db.prepare('SELECT * FROM faults WHERE id = ?').get(req.params.id)
  res.json({ ...fault, photo_codes: JSON.parse(fault.photo_codes) })
})

// Delete fault — renumber remaining
router.delete('/:id', (req, res) => {
  const fault = db.prepare('SELECT * FROM faults WHERE id = ?').get(req.params.id)
  if (!fault) return res.status(404).json({ error: 'Not found' })
  db.prepare('DELETE FROM faults WHERE id = ?').run(req.params.id)
  renumber(fault.floor_id)
  const remaining = db.prepare('SELECT * FROM faults WHERE floor_id = ? ORDER BY fault_number').all(fault.floor_id)
  res.json(remaining.map(f => ({ ...f, photo_codes: JSON.parse(f.photo_codes) })))
})

module.exports = router
