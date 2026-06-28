import { useState } from 'react'
import api from '../shared/api'

const FAULT_TYPES = ['Moisture', 'Crack', 'Moisture + Crack', 'Spalling', 'Other']

export default function FaultTable({ faults, onFaultsChange }) {
  const [editing, setEditing] = useState({})

  const update = async (fault, field, value) => {
    const updated = { ...fault, [field]: value }
    const { data } = await api.put(`/faults/${fault.id}`, { [field]: value })
    onFaultsChange(faults.map(f => f.id === fault.id ? data : f))
  }

  const handlePhotoCodesChange = async (fault, raw) => {
    const codes = raw.split(',').map(s => s.trim()).filter(Boolean)
    await api.put(`/faults/${fault.id}`, { photo_codes: codes })
    onFaultsChange(faults.map(f => f.id === fault.id ? { ...f, photo_codes: codes } : f))
  }

  const handleDelete = async (fault) => {
    const { data: remaining } = await api.delete(`/faults/${fault.id}`)
    onFaultsChange(remaining)
  }

  if (faults.length === 0) {
    return <p style={{ color: '#9ca3af', fontSize: 14 }}>No faults yet. Tap the map above to add one.</p>
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={styles.table}>
        <thead>
          <tr>
            {['#', 'Type', 'Reading', 'Photo Codes (comma separated)', 'Notes', ''].map(h => (
              <th key={h} style={styles.th}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {faults.map(fault => (
            <tr key={fault.id}>
              <td style={{ ...styles.td, fontWeight: 700, color: '#dc2626', width: 36 }}>
                {fault.fault_number}
              </td>
              <td style={styles.td}>
                <select
                  value={fault.fault_type || ''}
                  onChange={e => update(fault, 'fault_type', e.target.value)}
                  style={styles.select}
                >
                  <option value=''>— select —</option>
                  {FAULT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </td>
              <td style={styles.td}>
                <input
                  value={fault.reading || ''}
                  onChange={e => update(fault, 'reading', e.target.value)}
                  placeholder='e.g. 6.9%'
                  style={styles.input}
                />
              </td>
              <td style={styles.td}>
                <input
                  value={
                    editing[fault.id + '_codes'] !== undefined
                      ? editing[fault.id + '_codes']
                      : (fault.photo_codes || []).join(', ')
                  }
                  onChange={e => setEditing(prev => ({ ...prev, [fault.id + '_codes']: e.target.value }))}
                  onBlur={e => {
                    handlePhotoCodesChange(fault, e.target.value)
                    setEditing(prev => { const n = { ...prev }; delete n[fault.id + '_codes']; return n })
                  }}
                  placeholder='L32, D-789, D-790'
                  style={{ ...styles.input, minWidth: 180 }}
                />
              </td>
              <td style={styles.td}>
                <input
                  value={fault.notes || ''}
                  onChange={e => update(fault, 'notes', e.target.value)}
                  placeholder='Optional notes'
                  style={{ ...styles.input, minWidth: 140 }}
                />
              </td>
              <td style={styles.td}>
                <button onClick={() => handleDelete(fault)} style={styles.deleteBtn} title='Delete fault'>
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const styles = {
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { textAlign: 'left', padding: '8px 10px', background: '#f3f4f6', borderBottom: '2px solid #e5e7eb', fontWeight: 600, whiteSpace: 'nowrap' },
  td: { padding: '6px 8px', borderBottom: '1px solid #f3f4f6', verticalAlign: 'middle' },
  input: { border: '1px solid #d1d5db', borderRadius: 5, padding: '4px 8px', fontSize: 13, width: '100%', boxSizing: 'border-box' },
  select: { border: '1px solid #d1d5db', borderRadius: 5, padding: '4px 6px', fontSize: 13 },
  deleteBtn: { background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 16, fontWeight: 700, padding: '2px 6px' },
}
