import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../shared/api'
import FloorPlanAnnotator from '../components/FloorPlanAnnotator'
import FaultTable from '../components/FaultTable'

export default function ProjectView() {
  const { id } = useParams()
  const nav = useNavigate()
  const [project, setProject] = useState(null)
  const [activeFloor, setActiveFloor] = useState(null)
  const [faults, setFaults] = useState([])
  const [newFloorName, setNewFloorName] = useState('')
  const [addingFloor, setAddingFloor] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    api.get(`/projects/${id}`).then(r => {
      setProject(r.data)
      if (r.data.floors?.length) {
        const first = r.data.floors[0]
        setActiveFloor(first)
        setFaults(first.faults || [])
      }
    })
  }, [id])

  const selectFloor = (floor) => {
    setActiveFloor(floor)
    setFaults(floor.faults || [])
  }

  const addFloor = async () => {
    if (!newFloorName.trim()) return
    const { data } = await api.post('/floors', {
      project_id: id,
      floor_name: newFloorName.trim(),
      floor_order: project.floors.length,
    })
    data.faults = []
    const updated = { ...project, floors: [...project.floors, data] }
    setProject(updated)
    setActiveFloor(data)
    setFaults([])
    setNewFloorName('')
    setAddingFloor(false)
  }

  const deleteFloor = async (floor) => {
    if (!confirm(`Delete floor "${floor.floor_name}" and all its faults?`)) return
    await api.delete(`/floors/${floor.id}`)
    const remaining = project.floors.filter(f => f.id !== floor.id)
    setProject({ ...project, floors: remaining })
    if (activeFloor?.id === floor.id) {
      const next = remaining[0] || null
      setActiveFloor(next)
      setFaults(next?.faults || [])
    }
  }

  const uploadMap = async (e) => {
    const file = e.target.files[0]; if (!file || !activeFloor) return
    setUploading(true)
    const form = new FormData(); form.append('map', file)
    const { data } = await api.post(`/floors/${activeFloor.id}/map`, form)
    const updatedFloor = { ...activeFloor, map_filename: data.filename }
    setActiveFloor(updatedFloor)
    setProject({
      ...project,
      floors: project.floors.map(f => f.id === activeFloor.id ? { ...f, map_filename: data.filename } : f)
    })
    setUploading(false)
  }

  const exportProject = async () => {
    const { data } = await api.get(`/projects/${id}/export`)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url
    a.download = `${project.name.replace(/\s+/g, '_')}_export.json`; a.click()
    URL.revokeObjectURL(url)
  }

  if (!project) return <div style={{ padding: 40, color: '#6b7280' }}>Loading...</div>

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button style={styles.back} onClick={() => nav('/')}>← Projects</button>
          <div>
            <h2 style={styles.title}>{project.name}</h2>
            {project.building_name && <span style={styles.sub}>{project.building_name}</span>}
            {project.client && <span style={styles.sub}> · {project.client}</span>}
          </div>
        </div>
        <button style={styles.btnSecondary} onClick={exportProject}>Export JSON</button>
      </div>

      <div style={styles.body}>
        {/* Floor sidebar */}
        <div style={styles.sidebar}>
          <div style={styles.sidebarLabel}>Floors / Areas</div>
          {project.floors.map(floor => (
            <div
              key={floor.id}
              style={{ ...styles.floorItem, ...(activeFloor?.id === floor.id ? styles.floorActive : {}) }}
              onClick={() => selectFloor(floor)}
            >
              <span>{floor.floor_name}</span>
              <button
                style={styles.deleteFloorBtn}
                onClick={e => { e.stopPropagation(); deleteFloor(floor) }}
                title='Delete floor'
              >✕</button>
            </div>
          ))}

          {addingFloor ? (
            <div style={{ padding: '8px 0' }}>
              <input
                autoFocus
                value={newFloorName}
                onChange={e => setNewFloorName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') addFloor(); if (e.key === 'Escape') setAddingFloor(false) }}
                placeholder='e.g. Ground Floor'
                style={styles.floorInput}
              />
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <button style={styles.btnSmall} onClick={addFloor}>Add</button>
                <button style={{ ...styles.btnSmall, background: '#f3f4f6', color: '#374151' }} onClick={() => setAddingFloor(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <button style={styles.addFloorBtn} onClick={() => setAddingFloor(true)}>+ Add floor / area</button>
          )}
        </div>

        {/* Main panel */}
        <div style={styles.main}>
          {!activeFloor ? (
            <div style={styles.empty}>Add a floor to get started.</div>
          ) : (
            <>
              <div style={styles.floorHeader}>
                <h3 style={{ margin: 0, fontSize: 16 }}>{activeFloor.floor_name}</h3>
                <label style={styles.uploadBtn}>
                  {uploading ? 'Uploading...' : activeFloor.map_filename ? 'Replace map image' : 'Upload floor plan'}
                  <input type='file' accept='image/*' onChange={uploadMap} style={{ display: 'none' }} />
                </label>
              </div>

              <FloorPlanAnnotator
                floor={activeFloor}
                faults={faults}
                onFaultsChange={setFaults}
              />

              <div style={{ marginTop: 28 }}>
                <h4 style={{ margin: '0 0 12px', fontSize: 15 }}>Fault Log — {activeFloor.floor_name}</h4>
                <FaultTable faults={faults} onFaultsChange={setFaults} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', background: '#f9fafb' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', background: 'white', borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap', gap: 10 },
  title: { margin: 0, fontSize: 18, fontWeight: 700 },
  sub: { fontSize: 13, color: '#6b7280' },
  back: { background: 'none', border: '1px solid #d1d5db', borderRadius: 6, padding: '5px 12px', cursor: 'pointer', fontSize: 13 },
  btnSecondary: { padding: '7px 16px', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: 7, cursor: 'pointer', fontSize: 13 },
  body: { display: 'flex', minHeight: 'calc(100vh - 65px)' },
  sidebar: { width: 200, minWidth: 160, background: 'white', borderRight: '1px solid #e5e7eb', padding: 16, flexShrink: 0 },
  sidebarLabel: { fontSize: 11, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 },
  floorItem: { padding: '8px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 14, marginBottom: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#374151' },
  floorActive: { background: '#eff6ff', color: '#1d4ed8', fontWeight: 600 },
  deleteFloorBtn: { background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 14, padding: '0 2px', lineHeight: 1 },
  addFloorBtn: { width: '100%', background: 'none', border: '1px dashed #d1d5db', borderRadius: 6, padding: '7px 0', cursor: 'pointer', color: '#6b7280', fontSize: 13, marginTop: 4 },
  floorInput: { width: '100%', border: '1px solid #d1d5db', borderRadius: 5, padding: '6px 8px', fontSize: 13, boxSizing: 'border-box' },
  btnSmall: { padding: '5px 12px', background: '#1d4ed8', color: 'white', border: 'none', borderRadius: 5, cursor: 'pointer', fontSize: 12 },
  main: { flex: 1, padding: '24px', overflowY: 'auto' },
  floorHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  uploadBtn: { padding: '6px 14px', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: 6, cursor: 'pointer', fontSize: 13 },
  empty: { color: '#9ca3af', textAlign: 'center', padding: 60, fontSize: 15 },
}
