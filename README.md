# Granth Reader (શ્રીગુરુલીલામૃત વાચક)

A lightweight, zero-build, mobile-friendly web reader for structured Gujarati / Sanskrit / Hindi JSON books extracted from scanned granths.

## Folder Structure

```text
granth-reader/
├── index.html          # Reader layout
├── styles.css          # Parchment / Light / Dark themes & Gujarati serif typography
├── app.js              # TOC, search, bookmarks, footnotes, folder loader
├── serve.py            # Optional zero-dependency local web server
├── README.md
└── data/
    ├── books.json      # Book manifest (add more books here)
    └── gyankand.json
```

## How to Run Locally

### Option 1: Using Python (Recommended)
```bash
python3 serve.py
```
This opens `http://127.0.0.1:8080/` in your browser and automatically loads every book listed in `data/books.json`.

### Option 2: Direct Open (No Server)
Open `index.html` directly in Chrome, Edge, or Firefox, then click **Open Folder** and select the `data/` folder (or **Add JSON** to pick individual book files).

## Adding More Books

1. Drop your new JSON file (same schema) into the `data/` folder (e.g., `karmakand.json`).
2. Add an entry to `data/books.json`:
   ```json
   {
     "id": "karmakand",
     "title": "શ્રીગુરુલીલામૃત (કર્મકાંડ)",
     "author": "રંગ અવધૂત",
     "language": "Gujarati, Sanskrit",
     "path": "data/karmakand.json"
   }
   ```
3. Refresh the reader and switch between books using the dropdown in the sidebar.

## Features
- **Front Matter + Chapters TOC**: Single-block *Prastavna*, publisher info, dedication, TOC, and all 55 Adhyays of Gnaan Kaand (plus closing Aartis).
- **Inline Word Meanings (`અર્થ`)**: Toggleable footnote strips directly below each doha.
- **Full-Text Search (`/`)**: Search across Gujarati verses, doha numbers, bhajans, and footnote meanings.
- **Bookmarks & Reading Progress**: Saved locally in your browser (`localStorage`).
- **Themes & Typography**: Switch between Parchment, Light, and Dark modes, plus adjustable font size (`A−` / `A+`).
- **Keyboard Shortcuts**: `←` / `→` for previous/next chapter, `/` for search, `Esc` to close dialogs.
