import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../shared/api'

export default function ProjectList() {
  const [projects, setProjects] = useState([])
  const [form, setForm] = useState({ name: '', building_name: '', client: '', date: '' })
  const [showForm, setShowForm] = useState(false)
  const [importing, setImporting] = useState(false)
  const nav = useNavigate()

  useEffect(() => { api.get('/projects').then(r => setProjects(r.data)) }, [])

  const create = async () => {
    if (!form.name.trim()) return
    const { data } = await api.post('/projects', form)
    setProjects([data, ...projects])
    setForm({ name: '', building_name: '', client: '', date: '' })
    setShowForm(false)
    nav(`/project/${data.id}`)
  }

  const deleteProject = async (id, e) => {
    e.stopPropagation()
    if (!confirm('Delete this project?')) return
    await api.delete(`/projects/${id}`)
    setProjects(projects.filter(p => p.id !== id))
  }

  const exportProject = async (id, name, e) => {
    e.stopPropagation()
    const { data } = await api.get(`/projects/${id}/export`)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url
    a.download = `${name.replace(/\s+/g, '_')}_export.json`; a.click()
    URL.revokeObjectURL(url)
  }

  const importProject = async (e) => {
    const file = e.target.files[0]; if (!file) return
    const json = JSON.parse(await file.text())
    const { data } = await api.post('/projects/import', json)
    nav(`/project/${data.id}`)
  }

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Building Inspector</h1>
          <p style={styles.sub}>Forensic inspection report tool</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <label style={styles.btnSecondary}>
            Import Project
            <input type='file' accept='.json' onChange={importProject} style={{ display: 'none' }} />
          </label>
          <button style={styles.btnPrimary} onClick={() => setShowForm(true)}>+ New Project</button>
        </div>
      </div>

      {showForm && (
        <div style={styles.formCard}>
          <h3 style={{ margin: '0 0 16px', fontSize: 16 }}>New Project</h3>
          {[
            ['Project name *', 'name', 'e.g. Rivercrest Condo Q2 2026'],
            ['Building name', 'building_name', 'e.g. Rivercrest Condominium'],
            ['Client', 'client', 'e.g. ABC Management Pte Ltd'],
            ['Date', 'date', ''],
          ].map(([label, field, ph]) => (
            <div key={field} style={{ marginBottom: 12 }}>
              <label style={styles.label}>{label}</label>
              <input
                type={field === 'date' ? 'date' : 'text'}
                value={form[field]}
                onChange={e => setForm({ ...form, [field]: e.target.value })}
                placeholder={ph}
                style={styles.input}
              />
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button style={styles.btnPrimary} onClick={create}>Create</button>
            <button style={styles.btnSecondary} onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {projects.length === 0 && !showForm && (
        <div style={styles.empty}>No projects yet. Create one to get started.</div>
      )}

      <div style={styles.grid}>
        {projects.map(p => (
          <div key={p.id} style={styles.card} onClick={() => nav(`/project/${p.id}`)}>
            <div style={styles.cardTitle}>{p.name}</div>
            {p.building_name && <div style={styles.cardSub}>{p.building_name}</div>}
            {p.client && <div style={styles.cardSub}>Client: {p.client}</div>}
            {p.date && <div style={styles.cardSub}>{p.date}</div>}
            <div style={styles.cardActions}>
              <button style={styles.actionBtn} onClick={e => exportProject(p.id, p.name, e)}>Export</button>
              <button style={{ ...styles.actionBtn, color: '#dc2626' }} onClick={e => deleteProject(p.id, e)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const styles = {
  page: { maxWidth: 900, margin: '0 auto', padding: '32px 16px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 12 },
  title: { margin: 0, fontSize: 26, fontWeight: 700 },
  sub: { margin: '4px 0 0', color: '#6b7280', fontSize: 14 },
  btnPrimary: { padding: '8px 18px', background: '#1d4ed8', color: 'white', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  btnSecondary: { padding: '8px 18px', background: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db', borderRadius: 7, cursor: 'pointer', fontSize: 14, display: 'inline-block', textAlign: 'center' },
  formCard: { background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 10, padding: 24, marginBottom: 28 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 5, color: '#374151' },
  input: { width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 10px', fontSize: 14, boxSizing: 'border-box' },
  empty: { textAlign: 'center', color: '#9ca3af', padding: '60px 0', fontSize: 15 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 },
  card: { border: '1px solid #e5e7eb', borderRadius: 10, padding: 20, cursor: 'pointer', background: 'white', transition: 'box-shadow .15s' },
  cardTitle: { fontWeight: 700, fontSize: 15, marginBottom: 6 },
  cardSub: { fontSize: 13, color: '#6b7280', marginBottom: 3 },
  cardActions: { display: 'flex', gap: 12, marginTop: 14, borderTop: '1px solid #f3f4f6', paddingTop: 12 },
  actionBtn: { background: 'none', border: 'none', fontSize: 13, cursor: 'pointer', color: '#1d4ed8', fontWeight: 600, padding: 0 },
}
