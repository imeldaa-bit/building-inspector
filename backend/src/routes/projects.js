const express = require('express')
const router = express.Router()
const db = require('../db')
const { v4: uuid } = require('uuid')

// List all projects
router.get('/', (req, res) => {
  const projects = db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all()
  res.json(projects)
})

// Get one project with its floors and faults
router.get('/:id', (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id)
  if (!project) return res.status(404).json({ error: 'Not found' })

  const floors = db.prepare('SELECT * FROM floors WHERE project_id = ? ORDER BY floor_order').all(project.id)
  for (const floor of floors) {
    const faults = db.prepare('SELECT * FROM faults WHERE floor_id = ? ORDER BY fault_number').all(floor.id)
    floor.faults = faults.map(f => ({ ...f, photo_codes: JSON.parse(f.photo_codes) }))
  }
  res.json({ ...project, floors })
})

// Create project
router.post('/', (req, res) => {
  const { name, building_name, client, date } = req.body
  const id = uuid()
  db.prepare('INSERT INTO projects (id, name, building_name, client, date) VALUES (?, ?, ?, ?, ?)')
    .run(id, name, building_name || '', client || '', date || '')
  res.json(db.prepare('SELECT * FROM projects WHERE id = ?').get(id))
})

// Update project
router.put('/:id', (req, res) => {
  const { name, building_name, client, date } = req.body
  db.prepare('UPDATE projects SET name=?, building_name=?, client=?, date=? WHERE id=?')
    .run(name, building_name || '', client || '', date || '', req.params.id)
  res.json(db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id))
})

// Delete project
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// Export project as JSON
router.get('/:id/export', (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id)
  if (!project) return res.status(404).json({ error: 'Not found' })
  const floors = db.prepare('SELECT * FROM floors WHERE project_id = ? ORDER BY floor_order').all(project.id)
  for (const floor of floors) {
    const faults = db.prepare('SELECT * FROM faults WHERE floor_id = ? ORDER BY fault_number').all(floor.id)
    floor.faults = faults.map(f => ({ ...f, photo_codes: JSON.parse(f.photo_codes) }))
  }
  res.setHeader('Content-Disposition', `attachment; filename="${project.name.replace(/\s+/g, '_')}_export.json"`)
  res.json({ ...project, floors })
})

// Import project from JSON
router.post('/import', (req, res) => {
  const data = req.body
  const newId = uuid()
  db.prepare('INSERT INTO projects (id, name, building_name, client, date) VALUES (?, ?, ?, ?, ?)')
    .run(newId, data.name + ' (imported)', data.building_name || '', data.client || '', data.date || '')

  for (const floor of (data.floors || [])) {
    const floorId = uuid()
    db.prepare('INSERT INTO floors (id, project_id, floor_name, floor_order, map_filename) VALUES (?, ?, ?, ?, ?)')
      .run(floorId, newId, floor.floor_name, floor.floor_order, floor.map_filename || null)
    for (const fault of (floor.faults || [])) {
      db.prepare('INSERT INTO faults (id, floor_id, fault_number, x_pct, y_pct, fault_type, reading, photo_codes, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(uuid(), floorId, fault.fault_number, fault.x_pct, fault.y_pct, fault.fault_type || '', fault.reading || '', JSON.stringify(fault.photo_codes || []), fault.notes || '')
    }
  }
  res.json({ id: newId })
})

module.exports = router
