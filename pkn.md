# Building Inspector — Project Summary (Mr. Kwan)

## What This Is

A web-based forensic building inspection tool built to replace the manual post-site report workflow used by Mr. Kwan's building inspection company in Malaysia.

Built by Imelda Mtuka as a value-first reconnection with a former mentor — offering a working software solution to a pain point she experienced firsthand during her part-time work with his company.

---

## The Problem It Solves

### Current on-site workflow (paper-based)
Three people work in parallel at each inspection site:
1. **Map person** — carries A2 floor plan printouts (one per floor). Marks numbered dots at each fault location (Fault 1, Fault 2... up to 50+ per floor). Also carries an A4 log sheet linking each fault number to its photo codes.
2. **Device person** — presses moisture meter against walls/ceilings. Reads out values (e.g. 6.9%). Also operates infrared camera to detect moisture behind surfaces. Calls out photo codes after each shot.
3. **Camera person** — Canon camera for standard shots + infrared meter photos. Photographs: the moisture/crack reading display, the crack (with paper crack-width ruler showing mm thickness), and the location context.

### The A4 log sheet (the existing database)
After each fault, the logger writes:
```
Fault 1 → Infrared: L32 · Canon moisture: D-789 · Canon crack: D-790
Fault 2 → Infrared: L33 · Canon: D-791
...
```
Photos come off the camera with filenames matching these codes. The link already exists — it's just trapped on paper.

### The post-site pain (what this tool replaces)
- Scan the A2 paper maps
- Manually draw arrows on each scanned map in a computer
- Create one page per fault: map + arrow + photos + written description
- A 32-floor building with 50 faults per floor = 1,600+ pages to compile manually
- Every page written by hand
- Process takes 2–3 days per building

---

## What the Tool Does

### On site (or back at the office)
1. Upload the floor plan image for each floor/area
2. **Tap the map** to place a numbered fault marker — auto-numbered (1, 2, 3...), no manual writing
3. Markers can be dragged to reposition, or deleted (remaining numbers auto-renumber)
4. Fill the **Fault Log table** that auto-appears for each marker:
   - Fault type (Moisture / Crack / Moisture+Crack / Spalling / Other)
   - Reading value (e.g. 6.9%)
   - Photo codes (comma-separated: L32, D-789, D-790)
   - Notes

### Map navigation
- **Ctrl + Scroll** (desktop) or **pinch** (iPad) to zoom in — place markers with precision
- **Drag** to pan around the floor plan
- **Reset zoom** button to return to full view
- Marker dots stay small and fixed in visual size regardless of zoom level

### Cross-device access
- Run the app on laptop → open in iPad browser via same WiFi (`http://laptop-ip:5173`)
- **Export project as JSON** → transfer to another device → **Import** to continue
- Both methods supported simultaneously

### Auto-save
All data saved to SQLite database instantly. No data loss on refresh or crash.

### Multiple projects
Each building job is its own project. Each project has multiple floors/areas. Switch between them from the project list.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite, Konva.js (canvas annotation), react-konva |
| Backend | Node.js, Express 5 |
| Database | SQLite (via better-sqlite3) — single file, no server setup |
| Map annotation | Konva.js canvas with zoom/pan/drag/pinch |
| Cross-device | `0.0.0.0` host binding, dynamic hostname resolution |

---

## Project Structure

```
building-inspector/
├── backend/
│   ├── src/
│   │   ├── index.js          — Express server (port 4000)
│   │   ├── db.js             — SQLite setup + schema
│   │   └── routes/
│   │       ├── projects.js   — CRUD + export/import JSON
│   │       ├── floors.js     — Floor management + map image upload
│   │       └── faults.js     — Fault CRUD + auto-renumbering
│   ├── uploads/              — Uploaded floor plan images
│   └── inspector.db          — SQLite database file
└── frontend/
    └── src/
        ├── App.jsx
        ├── pages/
        │   ├── ProjectList.jsx   — Home: create/delete/export/import projects
        │   └── ProjectView.jsx   — Floor sidebar + annotator + fault table
        └── components/
            ├── FloorPlanAnnotator.jsx  — Konva canvas with zoom/pan/markers
            └── FaultTable.jsx          — Editable fault log table
```

---

## Database Schema

| Table | Purpose |
|-------|---------|
| `projects` | id, name, building_name, client, date |
| `floors` | id, project_id, floor_name, floor_order, map_filename |
| `faults` | id, floor_id, fault_number, x_pct, y_pct, fault_type, reading, photo_codes (JSON), notes |

Fault positions stored as percentages (x_pct, y_pct) so they scale correctly with any image size or zoom level.

---

## How to Run

```bash
# Backend
cd building-inspector/backend
npm install
node src/index.js
# → http://localhost:4000

# Frontend (separate terminal)
cd building-inspector/frontend
npm install
npm run dev
# → http://localhost:5173
```

**iPad access (same WiFi):** find laptop IP in System Settings → WiFi → Details, then open `http://<laptop-ip>:5173` in iPad browser. Works with Apple Pencil.

---

## Phase 2 (Planned)

- **Photo upload per fault** — drag and drop the day's photo folder; system auto-matches photos to faults by filename code
- **AI-generated descriptions** — Claude API writes the professional report text per fault automatically (e.g. *"Moisture reading of 6.9% detected at left side of window 7, Level 19, exceeding the acceptable threshold of 3.0%..."*)
- **PDF report export** — one-click full report: each fault on its own page with floor plan + arrow + photos + AI description, court-ready
- **Crack width ruler reference** — visual guide matching paper crack-width gauge

---

## Why This Was Built

Imelda worked part-time with this company during her time in Malaysia, operating the moisture meter and marking fault locations on paper maps. She experienced the post-processing pain directly. After building a full-stack business management system in her current role (Hui'er Hearing, Tanzania), she returned to this problem with the skills to solve it — and built the prototype as a demonstration of value before asking for anything in return.
