import { useState, useEffect, useRef, useCallback } from 'react'
import { Stage, Layer, Image as KonvaImage, Circle, Text, Group } from 'react-konva'
import useImage from 'use-image'
import api from '../shared/api'

const MARKER_R = 7        // visual radius stays constant regardless of zoom
const MARKER_COLOR = '#dc2626'
const SELECTED_COLOR = '#1d4ed8'
const MIN_SCALE = 0.3
const MAX_SCALE = 20

function Marker({ fault, isSelected, onClick, onDragEnd, scale, stageW, stageH }) {
  const r = MARKER_R / scale
  const fontSize = 6 / scale
  return (
    <Group
      x={fault.x_pct * stageW}
      y={fault.y_pct * stageH}
      draggable
      onClick={e => { e.cancelBubble = true; onClick(fault) }}
      onTap={e => { e.cancelBubble = true; onClick(fault) }}
      onDragEnd={e => {
        e.cancelBubble = true
        onDragEnd(fault, e.target.x() / stageW, e.target.y() / stageH)
      }}
    >
      <Circle radius={r} fill={isSelected ? SELECTED_COLOR : MARKER_COLOR} opacity={0.92} />
      <Text
        text={String(fault.fault_number)}
        fontSize={fontSize}
        fill='white'
        fontStyle='bold'
        width={r * 2}
        height={r * 2}
        offsetX={r}
        offsetY={r}
        align='center'
        verticalAlign='middle'
        listening={false}
      />
    </Group>
  )
}

export default function FloorPlanAnnotator({ floor, faults, onFaultsChange }) {
  const containerRef = useRef(null)
  const stageRef = useRef(null)
  const [stageSize, setStageSize] = useState({ w: 800, h: 500 })
  const [selected, setSelected] = useState(null)
  const [scale, setScale] = useState(1)
  const [stagePos, setStagePosState] = useState({ x: 0, y: 0 })
  const didDragRef = useRef(false)
  const pinchRef = useRef({ active: false, dist: 0 })

  const [mapImage] = useImage(
    floor.map_filename ? `http://${window.location.hostname}:4000/uploads/${floor.map_filename}` : null,
    'anonymous'
  )

  // Resize observer
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const w = el.offsetWidth
      setStageSize({ w, h: Math.round(w * 0.58) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Zoom toward cursor on scroll — only when Ctrl/Cmd held, otherwise let page scroll
  const handleWheel = useCallback((e) => {
    if (!e.evt.ctrlKey && !e.evt.metaKey) return
    e.evt.preventDefault()
    const stage = stageRef.current
    if (!stage) return
    const oldScale = stage.scaleX()
    const pointer = stage.getPointerPosition()
    const scaleBy = 1.12
    const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE,
      e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy
    ))
    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    }
    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    }
    stage.scale({ x: newScale, y: newScale })
    stage.position(newPos)
    setScale(newScale)
    setStagePosState(newPos)
  }, [])

  // Pinch zoom on touch
  const handleTouchMove = useCallback((e) => {
    const touches = e.evt.touches
    if (touches.length < 2) return
    e.evt.preventDefault()
    const stage = stageRef.current
    if (!stage) return

    const t1 = touches[0], t2 = touches[1]
    const rect = stage.container().getBoundingClientRect()
    const p1 = { x: t1.clientX - rect.left, y: t1.clientY - rect.top }
    const p2 = { x: t2.clientX - rect.left, y: t2.clientY - rect.top }
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y)
    const center = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }

    if (!pinchRef.current.active) {
      pinchRef.current = { active: true, dist }
      return
    }

    const oldScale = stage.scaleX()
    const scaleBy = dist / pinchRef.current.dist
    const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, oldScale * scaleBy))
    const mousePointTo = {
      x: (center.x - stage.x()) / oldScale,
      y: (center.y - stage.y()) / oldScale,
    }
    const newPos = {
      x: center.x - mousePointTo.x * newScale,
      y: center.y - mousePointTo.y * newScale,
    }
    stage.scale({ x: newScale, y: newScale })
    stage.position(newPos)
    setScale(newScale)
    setStagePosState(newPos)
    pinchRef.current.dist = dist
  }, [])

  const handleTouchEnd = useCallback(() => {
    pinchRef.current = { active: false, dist: 0 }
  }, [])

  // Place marker on tap/click (not after a drag/pan)
  const handleStageClick = useCallback(async (e) => {
    if (didDragRef.current) { didDragRef.current = false; return }
    const target = e.target
    const stage = stageRef.current
    if (!stage) return
    if (target !== stage && target.getClassName() !== 'Image') return

    const pointer = stage.getPointerPosition()
    const x_pct = (pointer.x - stage.x()) / (stage.scaleX() * stageSize.w)
    const y_pct = (pointer.y - stage.y()) / (stage.scaleY() * stageSize.h)
    if (x_pct < 0 || x_pct > 1 || y_pct < 0 || y_pct > 1) return

    const { data } = await api.post('/faults', { floor_id: floor.id, x_pct, y_pct })
    onFaultsChange([...faults, data])
    setSelected(data.id)
  }, [floor.id, faults, stageSize, onFaultsChange])

  const handleDragEnd = useCallback(async (fault, x_pct, y_pct) => {
    const { data } = await api.put(`/faults/${fault.id}`, { x_pct, y_pct })
    onFaultsChange(faults.map(f => f.id === fault.id ? data : f))
  }, [faults, onFaultsChange])

  const handleDelete = useCallback(async () => {
    if (!selected) return
    const { data: remaining } = await api.delete(`/faults/${selected}`)
    onFaultsChange(remaining)
    setSelected(null)
  }, [selected, onFaultsChange])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
        if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return
        handleDelete()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, handleDelete])

  const resetZoom = () => {
    const stage = stageRef.current
    if (!stage) return
    stage.scale({ x: 1, y: 1 })
    stage.position({ x: 0, y: 0 })
    setScale(1)
    setStagePosState({ x: 0, y: 0 })
  }

  const zoomPct = Math.round(scale * 100)

  return (
    <div>
      <div style={styles.toolbar}>
        <span style={styles.hint}>
          Ctrl+Scroll to zoom · Pinch to zoom · Drag to pan · Tap to place marker
        </span>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={styles.zoomLabel}>{zoomPct}%</span>
          <button onClick={resetZoom} style={styles.zoomBtn}>Reset zoom</button>
          {selected && (
            <button onClick={handleDelete} style={styles.deleteBtn}>Delete selected</button>
          )}
        </div>
      </div>

      <div ref={containerRef} style={styles.stageContainer}>
        {!floor.map_filename && (
          <div style={styles.noMap}>No floor plan uploaded yet — upload one above</div>
        )}
        <Stage
          ref={stageRef}
          width={stageSize.w}
          height={stageSize.h}
          scaleX={scale}
          scaleY={scale}
          x={stagePos.x}
          y={stagePos.y}
          draggable
          onDragStart={() => { didDragRef.current = false }}
          onDragMove={() => { didDragRef.current = true }}
          onDragEnd={e => setStagePosState({ x: e.target.x(), y: e.target.y() })}
          onWheel={handleWheel}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={handleStageClick}
          onTap={handleStageClick}
          style={{ cursor: 'crosshair', display: 'block' }}
        >
          <Layer>
            {mapImage && (
              <KonvaImage image={mapImage} width={stageSize.w} height={stageSize.h} />
            )}
            {faults.map(fault => (
              <Marker
                key={fault.id}
                fault={fault}
                isSelected={selected === fault.id}
                onClick={f => setSelected(selected === f.id ? null : f.id)}
                onDragEnd={handleDragEnd}
                scale={scale}
                stageW={stageSize.w}
                stageH={stageSize.h}
              />
            ))}
          </Layer>
        </Stage>
      </div>
    </div>
  )
}

const styles = {
  toolbar: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 8, flexWrap: 'wrap', gap: 8,
  },
  hint: { fontSize: 12, color: '#9ca3af' },
  zoomLabel: { fontSize: 13, color: '#6b7280', minWidth: 38, textAlign: 'right' },
  zoomBtn: {
    padding: '4px 10px', background: '#f3f4f6', border: '1px solid #d1d5db',
    borderRadius: 5, cursor: 'pointer', fontSize: 12,
  },
  deleteBtn: {
    padding: '4px 12px', background: '#dc2626', color: 'white',
    border: 'none', borderRadius: 5, cursor: 'pointer', fontSize: 12,
  },
  stageContainer: {
    border: '1px solid #d1d5db', borderRadius: 8,
    overflow: 'hidden', background: '#f1f5f9', position: 'relative',
  },
  noMap: {
    position: 'absolute', inset: 0, display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    color: '#9ca3af', fontSize: 14, pointerEvents: 'none', zIndex: 1,
  },
}
