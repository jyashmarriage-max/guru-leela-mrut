# શ્રી રંગ અવધૂત સાહિત્ય (Shree Rang Avdhoot Sahitya)

દત્તાવતારી સંત પૂજ્ય શ્રી રંગ અવધૂત ગુરુ મહારાજના સમગ્ર સાહિત્યનો શાંત, સુવ્યવસ્થિત અને આધુનિક ડિજિટલ સંગ્રહ.

## Folder Structure

```text
├── index.html          # Home library catalog & reading interface
├── styles.css          # Editorial typography, Warm / Light / Dark themes
├── app.js              # Routing, library catalog, daily doha, search & bookmarks
├── server.js           # Node/Express server for data & editorial assets
├── public/assets/      # Editorial photography & volume cover artwork
└── data/
    ├── books.json      # Master sahitya catalog manifest
    ├── gyankand.json   # Shree Guruleelamrut — Gnaan Kaand (Adhyay 1–55 + Aartis)
    ├── karmakand.json  # Shree Guruleelamrut — Karma Kaand (Adhyay 56–105 + Aartis & Ashtakam)
    └── upasanakand.json # Shree Guruleelamrut — Upasana Kaand (Adhyay 106–148 + Parishishtha & Fatko)
```

## Adding New Volumes or Sahitya

1. Place the structured JSON dataset into `data/` (for example, `data/karmakand.json` or `data/upasanakand.json`).
2. Update the matching entry in `data/books.json` (set `"status": "available"`, add `"path"`, `"chapters_count"`, and `"dohas_count"`), or append a new entry for additional works by Shree Rang Avdhoot Guru Maharaj.
3. Reload the site — the new work automatically appears on the home catalog and in global search.

## Highlights

- **Sahitya Library Home**: Curated catalog featuring all three parts of *Shree Guruleelamrut* alongside room for the full future collection.
- **Daily Doha (`આજનો દોહો`)**: Displays a rotating authentic verse each day with direct jump-to-context and copy-with-citation actions.
- **Full-Text Search (`/`)**: Instant search across available works, chapters, exact references like `15:107`, dohas, word meanings, bhajans, geets, stotra, and aartis.
- **Comfortable Reading**: Adjustable typography (`A−` / `A+`), toggleable inline word meanings (`અર્થ`), chapter filtering, focus mode, reading progress, and three curated themes (`Warm`, `Light`, `Dark`).
- **Shareable Links & Bookmarks**: Hash-based chapter and verse URLs plus locally saved bookmarks and reading history.
