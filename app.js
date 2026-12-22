(() => {
  const STORAGE_KEYS = {
    theme: "granth_theme",
    fontSize: "granth_font_size",
    showFootnotes: "granth_show_footnotes",
    bookmarks: "granth_bookmarks",
    lastPosition: "granth_last_position"
  };

  const THEMES = ["parchment", "light", "dark"];

  const state = {
    books: [],          // { id, title, author, path?, data? }
    activeBookId: null,
    bookData: null,
    sections: [],       // flattened [{ key, kind: 'front'|'chapter', index, label, meta }]
    activeSectionIdx: 0,
    bookmarks: loadJSON(STORAGE_KEYS.bookmarks, []),
    fontSize: parseInt(localStorage.getItem(STORAGE_KEYS.fontSize) || "19", 10),
    showFootnotes: localStorage.getItem(STORAGE_KEYS.showFootnotes) !== "false",
    theme: localStorage.getItem(STORAGE_KEYS.theme) || "parchment"
  };

  // DOM refs
  const el = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    menuBtn: document.getElementById("menu-btn"),
    closeSidebarBtn: document.getElementById("close-sidebar-btn"),
    bookTitleSidebar: document.getElementById("book-title-sidebar"),
    bookAuthorSidebar: document.getElementById("book-author-sidebar"),
    bookSelect: document.getElementById("book-select"),
    folderInput: document.getElementById("folder-input"),
    fileInput: document.getElementById("file-input"),
    fallbackFolderInput: document.getElementById("fallback-folder-input"),
    fallbackFileInput: document.getElementById("fallback-file-input"),
    tocPanel: document.getElementById("toc-panel"),
    bookmarksPanel: document.getElementById("bookmarks-panel"),
    bookmarkCount: document.getElementById("bookmark-count"),
    currentSectionLabel: document.getElementById("current-section-label"),
    searchOpenBtn: document.getElementById("search-open-btn"),
    footnotesToggleBtn: document.getElementById("footnotes-toggle-btn"),
    fontDecBtn: document.getElementById("font-dec-btn"),
    fontIncBtn: document.getElementById("font-inc-btn"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    progressBar: document.getElementById("progress-bar"),
    loader: document.getElementById("loader"),
    fallbackLoader: document.getElementById("fallback-loader"),
    chapterView: document.getElementById("chapter-view"),
    chapterFooter: document.getElementById("chapter-footer"),
    prevChapterBtn: document.getElementById("prev-chapter-btn"),
    nextChapterBtn: document.getElementById("next-chapter-btn"),
    footerIndicator: document.getElementById("footer-indicator"),
    searchModal: document.getElementById("search-modal"),
    searchBackdrop: document.getElementById("search-backdrop"),
    searchCloseBtn: document.getElementById("search-close-btn"),
    searchInput: document.getElementById("search-input"),
    searchMeta: document.getElementById("search-meta"),
    searchResults: document.getElementById("search-results"),
    toast: document.getElementById("toast")
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.toast.classList.add("hidden"), 2400);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function applyTheme(theme) {
    if (!THEMES.includes(theme)) theme = "parchment";
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }

  function applyFontSize(size) {
    const clamped = Math.max(14, Math.min(30, size));
    state.fontSize = clamped;
    document.documentElement.style.setProperty("--reader-font-size", `${clamped}px`);
    localStorage.setItem(STORAGE_KEYS.fontSize, String(clamped));
  }

  function applyFootnotesToggle(show) {
    state.showFootnotes = show;
    document.body.classList.toggle("hide-footnotes", !show);
    el.footnotesToggleBtn.classList.toggle("active", show);
    localStorage.setItem(STORAGE_KEYS.showFootnotes, String(show));
  }

  function toggleSidebar(open) {
    el.sidebar.classList.toggle("open", open);
    el.sidebarBackdrop.classList.toggle("open", open);
  }

  function buildSections(data) {
    const sections = [];
    (data.front_matter || []).forEach((item, idx) => {
      sections.push({
        key: `fm-${idx}`,
        kind: "front",
        index: idx,
        label: item.title || item.type || `Front Matter ${idx + 1}`,
        meta: item.page_numbers ? `પૃ. ${item.page_numbers[0]}${item.page_numbers.length > 1 ? "–" + item.page_numbers[item.page_numbers.length - 1] : ""}` : ""
      });
    });
    (data.chapters || []).forEach((ch, idx) => {
      const dohaCount = (ch.content || []).filter((b) => b.type === "doha").length;
      sections.push({
        key: `ch-${ch.adhyay ?? idx + 1}`,
        kind: "chapter",
        index: idx,
        label: `અધ્યાય ${ch.adhyay ?? idx + 1}${ch.title && !String(ch.title).startsWith("અધ્યાય") ? " : " + ch.title : ""}`,
        meta: dohaCount ? `${dohaCount}` : ""
      });
    });
    return sections;
  }

  function renderBookSelect() {
    el.bookSelect.innerHTML = "";
    state.books.forEach((b) => {
      const opt = document.createElement("option");
      opt.value = b.id;
      opt.textContent = b.title || b.id;
      if (b.id === state.activeBookId) opt.selected = true;
      el.bookSelect.appendChild(opt);
    });
  }

  function renderTOC() {
    el.tocPanel.innerHTML = "";
    const fm = state.sections.filter((s) => s.kind === "front");
    const ch = state.sections.filter((s) => s.kind === "chapter");

    if (fm.length) {
      const lbl = document.createElement("div");
      lbl.className = "toc-group-label";
      lbl.textContent = "પૂર્વ વિભાગ (Front Matter)";
      el.tocPanel.appendChild(lbl);
      fm.forEach((s) => el.tocPanel.appendChild(createTocItem(s)));
    }
    if (ch.length) {
      const lbl = document.createElement("div");
      lbl.className = "toc-group-label";
      lbl.textContent = "અધ્યાયો (Chapters)";
      el.tocPanel.appendChild(lbl);
      ch.forEach((s) => el.tocPanel.appendChild(createTocItem(s)));
    }
  }

  function createTocItem(section) {
    const idx = state.sections.indexOf(section);
    const btn = document.createElement("button");
    btn.className = `toc-item${idx === state.activeSectionIdx ? " active" : ""}`;
    btn.dataset.sectionIdx = String(idx);
    btn.innerHTML = `<span>${escapeHtml(section.label)}</span><span class="toc-item-meta">${escapeHtml(section.meta)}</span>`;
    btn.addEventListener("click", () => {
      openSection(idx);
      toggleSidebar(false);
    });
    return btn;
  }

  function bookmarkId(bookId, sectionKey, dohaNum) {
    return `${bookId}::${sectionKey}::${dohaNum}`;
  }

  function isBookmarked(sectionKey, dohaNum) {
    const id = bookmarkId(state.activeBookId, sectionKey, dohaNum);
    return state.bookmarks.some((b) => b.id === id);
  }

  function toggleBookmark(sectionIdx, sectionKey, dohaNum, preview) {
    const id = bookmarkId(state.activeBookId, sectionKey, dohaNum);
    const existing = state.bookmarks.findIndex((b) => b.id === id);
    if (existing >= 0) {
      state.bookmarks.splice(existing, 1);
      showToast("બુકમાર્ક દૂર કર્યું");
    } else {
      state.bookmarks.unshift({
        id,
        bookId: state.activeBookId,
        bookTitle: state.bookData?.metadata?.granth || state.activeBookId,
        sectionIdx,
        sectionKey,
        dohaNum,
        label: `${state.sections[sectionIdx]?.label || ""} — દોહા ${dohaNum}`,
        preview: preview || ""
      });
      showToast("બુકમાર્ક સાચવ્યું");
    }
    localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(state.bookmarks));
    renderBookmarks();
    renderSection(state.activeSectionIdx, false);
  }

  function renderBookmarks() {
    const list = state.bookmarks.filter((b) => b.bookId === state.activeBookId);
    el.bookmarkCount.textContent = String(list.length);
    el.bookmarksPanel.innerHTML = "";
    if (!list.length) {
      const p = document.createElement("p");
      p.style.padding = "16px 12px";
      p.style.fontSize = "13px";
      p.style.color = "var(--text-muted)";
      p.textContent = "કોઈ બુકમાર્ક નથી. કોઈપણ દોહાની બાજુમાં ★ પર ક્લિક કરો.";
      el.bookmarksPanel.appendChild(p);
      return;
    }
    list.forEach((bm) => {
      const row = document.createElement("div");
      row.className = "bookmark-row";
      const jump = document.createElement("button");
      jump.className = "bookmark-jump";
      jump.innerHTML = `<strong>${escapeHtml(bm.label)}</strong><span>${escapeHtml(bm.preview)}</span>`;
      jump.addEventListener("click", () => {
        const sIdx = state.sections.findIndex((s) => s.key === bm.sectionKey);
        if (sIdx >= 0) {
          openSection(sIdx, `doha-${bm.dohaNum}`);
          toggleSidebar(false);
        }
      });
      const del = document.createElement("button");
      del.className = "icon-btn";
      del.title = "Remove bookmark";
      del.textContent = "✕";
      del.addEventListener("click", () => {
        state.bookmarks = state.bookmarks.filter((x) => x.id !== bm.id);
        localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(state.bookmarks));
        renderBookmarks();
        renderSection(state.activeSectionIdx, false);
      });
      row.append(jump, del);
      el.bookmarksPanel.appendChild(row);
    });
  }

  function openSection(idx, anchorId = null) {
    if (idx < 0 || idx >= state.sections.length) return;
    state.activeSectionIdx = idx;
    localStorage.setItem(STORAGE_KEYS.lastPosition, JSON.stringify({
      bookId: state.activeBookId,
      sectionKey: state.sections[idx].key
    }));
    renderSection(idx, true, anchorId);
    renderTOC();
    // Scroll active TOC item into view
    const activeBtn = el.tocPanel.querySelector(".toc-item.active");
    if (activeBtn) activeBtn.scrollIntoView({ block: "nearest" });
  }

  function renderSection(idx, shouldScroll = true, anchorId = null) {
    const section = state.sections[idx];
    if (!section || !state.bookData) return;

    el.currentSectionLabel.textContent = section.label;
    el.loader.classList.add("hidden");
    el.fallbackLoader.classList.add("hidden");
    el.chapterView.classList.remove("hidden");
    el.chapterFooter.classList.remove("hidden");

    const html = [];
    if (section.kind === "front") {
      const item = state.bookData.front_matter[section.index];
      html.push(`
        <div class="chapter-header">
          <div class="chapter-kicker">પૂર્વ વિભાગ</div>
          <h2 class="chapter-title">${escapeHtml(item.title || item.type)}</h2>
          ${item.page_numbers ? `<div class="chapter-meta">પૃષ્ઠ: ${escapeHtml(item.page_numbers.join(", "))}</div>` : ""}
        </div>
        <div class="prose-card">
          <div class="prose-text">${formatProse(item.text)}</div>
        </div>
      `);
    } else {
      const ch = state.bookData.chapters[section.index];
      const dohaCount = (ch.content || []).filter((b) => b.type === "doha").length;
      const bhajanCount = (ch.content || []).filter((b) => b.type === "bhajan" || b.type === "geet").length;
      const stotraCount = (ch.content || []).filter((b) => b.type === "stotra").length;
      const aartiCount = (ch.content || []).filter((b) => b.type === "aarti").length;
      const metaParts = [];
      if (dohaCount) {
        metaParts.push(ch.total_dohas && ch.total_dohas !== dohaCount
          ? `દોહરા: ${dohaCount} / ${ch.total_dohas}`
          : `દોહરા: ${dohaCount}`);
      }
      if (bhajanCount) metaParts.push(`ગીત/ભજન: ${bhajanCount}`);
      if (stotraCount) metaParts.push(`સ્તોત્ર: ${stotraCount}`);
      if (aartiCount) metaParts.push(`આરતી: ${aartiCount}`);

      const renderFootnotes = (footnotes, extraClass = "") =>
        (footnotes && footnotes.length)
          ? `<div class="footnotes-strip${extraClass ? " " + extraClass : ""}">${footnotes.map((fn) =>
              `<span class="fn-chip"><span class="fn-word">${escapeHtml(fn.word)}</span>: ${escapeHtml(fn.meaning)}</span>`
            ).join("")}</div>`
          : "";

      html.push(`
        <div class="chapter-header">
          <div class="chapter-kicker">અધ્યાય ${escapeHtml(ch.adhyay)}</div>
          <h2 class="chapter-title">${escapeHtml(ch.title && !String(ch.title).startsWith("અધ્યાય") ? ch.title : `અધ્યાય ${ch.adhyay}`)}</h2>
          ${metaParts.length ? `<div class="chapter-meta">${escapeHtml(metaParts.join(" • "))}</div>` : ""}
        </div>
      `);

      (ch.content || []).forEach((block) => {
        if (block.type === "doha") {
          const saved = isBookmarked(section.key, block.number);
          const linesHtml = (block.lines || []).map((l) => `<p class="doha-line">${escapeHtml(l)}</p>`).join("");
          html.push(`
            <section class="doha-block" id="doha-${escapeHtml(block.number)}" data-doha="${escapeHtml(block.number)}">
              <div class="doha-row">
                <div class="doha-lines">${linesHtml}</div>
                <div class="doha-side">
                  <span class="doha-number">${escapeHtml(block.number)}</span>
                  <button class="bm-btn${saved ? " saved" : ""}" data-bm-doha="${escapeHtml(block.number)}" title="Bookmark verse">${saved ? "★" : "☆"}</button>
                </div>
              </div>
              ${renderFootnotes(block.footnotes)}
            </section>
          `);
        } else if (block.type === "shloka") {
          const lines = Array.isArray(block.lines)
            ? block.lines
            : (Array.isArray(block.text) ? block.text : String(block.text || "").split("\n"));
          html.push(`
            <section class="poetic-card">
              ${block.title ? `<h3 class="poetic-title">${escapeHtml(block.title)}</h3>` : ""}
              <div class="poetic-lines">${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}</div>
              ${renderFootnotes(block.footnotes, "poetic-footnotes")}
            </section>
          `);
        } else if (block.type === "bhajan" || block.type === "aarti" || block.type === "geet" || block.type === "pad") {
          const sourceLines = Array.isArray(block.lines) && block.lines.length ? block.lines : block.text;
          const lines = Array.isArray(sourceLines) ? sourceLines : String(sourceLines || "").split("\n");
          html.push(`
            <section class="poetic-card">
              ${block.title ? `<h3 class="poetic-title">${escapeHtml(block.title)}</h3>` : ""}
              <div class="poetic-lines">${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}</div>
              ${renderFootnotes(block.footnotes, "poetic-footnotes")}
            </section>
          `);
        } else if (block.type === "stotra") {
          const versesHtml = (block.verses || []).map((v) =>
            `<div class="stotra-verse">${(v.lines || []).map((l) => `<p>${escapeHtml(l)}</p>`).join("")}</div>`
          ).join("");
          html.push(`
            <section class="poetic-card">
              ${block.title ? `<h3 class="poetic-title">${escapeHtml(block.title)}</h3>` : ""}
              <div class="poetic-lines">${versesHtml}</div>
              ${renderFootnotes(block.footnotes, "poetic-footnotes")}
            </section>
          `);
        } else if (block.type === "note") {
          html.push(`
            <aside class="missing-note" role="note">
              ${block.title ? `<strong>${escapeHtml(block.title)}</strong>` : ""}
              <p>${escapeHtml(block.text || "")}</p>
            </aside>
          `);
        } else if (block.type === "prose") {
          const text = Array.isArray(block.text) ? block.text.join("\n") : String(block.text || "");
          html.push(`
            <section class="prose-card" style="margin:18px 0">
              ${block.title ? `<h3 class="poetic-title">${escapeHtml(block.title)}</h3>` : ""}
              <div class="prose-text">${formatProse(text)}</div>
            </section>
          `);
        } else if (block.type === "colophon") {
          html.push(`<div class="colophon-block">${escapeHtml(block.text || "")}</div>`);
        }
      });
    }

    el.chapterView.innerHTML = html.join("");

    // Bind bookmark buttons
    el.chapterView.querySelectorAll("[data-bm-doha]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const num = btn.getAttribute("data-bm-doha");
        const blockEl = el.chapterView.querySelector(`#doha-${CSS.escape(num)}`);
        const preview = blockEl?.querySelector(".doha-line")?.textContent || "";
        toggleBookmark(idx, section.key, num, preview);
      });
    });

    // Footer buttons
    el.prevChapterBtn.disabled = idx === 0;
    el.nextChapterBtn.disabled = idx >= state.sections.length - 1;
    el.footerIndicator.textContent = `${idx + 1} / ${state.sections.length}`;

    if (anchorId) {
      requestAnimationFrame(() => {
        const target = document.getElementById(anchorId);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.classList.add("flash");
          setTimeout(() => target.classList.remove("flash"), 1400);
        }
      });
    } else if (shouldScroll) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    updateProgress();
  }

  function formatProse(text) {
    if (Array.isArray(text)) return text.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return escapeHtml(String(text || ""));
  }

  function updateProgress() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    el.progressBar.style.width = `${pct.toFixed(1)}%`;
  }

  function loadBookObject(bookEntry, data) {
    state.activeBookId = bookEntry.id;
    state.bookData = data;
    state.sections = buildSections(data);
    el.bookTitleSidebar.textContent = data.metadata?.granth || bookEntry.title || "ગ્રંથ વાચક";
    el.bookAuthorSidebar.textContent = data.metadata?.author || bookEntry.author || "";
    document.title = `${el.bookTitleSidebar.textContent} — Granth Reader`;

    renderBookSelect();
    renderBookmarks();

    // Restore last position if same book
    const savedPos = loadJSON(STORAGE_KEYS.lastPosition, null);
    let startIdx = state.sections.findIndex((s) => s.kind === "chapter");
    if (startIdx < 0) startIdx = 0;
    if (savedPos && savedPos.bookId === bookEntry.id) {
      const found = state.sections.findIndex((s) => s.key === savedPos.sectionKey);
      if (found >= 0) startIdx = found;
    }
    openSection(startIdx);
  }

  async function selectBookById(bookId) {
    const entry = state.books.find((b) => b.id === bookId);
    if (!entry) return;
    if (entry.data) {
      loadBookObject(entry, entry.data);
      return;
    }
    el.loader.classList.remove("hidden");
    el.chapterView.classList.add("hidden");
    try {
      const res = await fetch(entry.path);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      entry.data = data;
      loadBookObject(entry, data);
    } catch (err) {
      console.error("Failed to fetch book:", err);
      el.loader.classList.add("hidden");
      el.fallbackLoader.classList.remove("hidden");
    }
  }

  async function handleLocalFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.name.toLowerCase().endsWith(".json") && f.name.toLowerCase() !== "books.json");
    if (!files.length) {
      showToast("કોઈ JSON પુસ્તક ફાઇલ મળી નથી");
      return;
    }
    let loadedCount = 0;
    let firstLoadedId = null;
    for (const file of files) {
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (!data.chapters && !data.front_matter) continue;
        const id = file.name.replace(/\.json$/i, "");
        const existing = state.books.find((b) => b.id === id);
        const entry = {
          id,
          title: data.metadata?.granth || id,
          author: data.metadata?.author || "",
          data
        };
        if (existing) {
          Object.assign(existing, entry);
        } else {
          state.books.push(entry);
        }
        if (!firstLoadedId) firstLoadedId = id;
        loadedCount++;
      } catch (e) {
        console.warn("Skipping invalid JSON:", file.name, e);
      }
    }
    if (loadedCount > 0) {
      showToast(`${loadedCount} પુસ્તક લોડ થયું`);
      await selectBookById(firstLoadedId);
    } else {
      showToast("માન્ય ગ્રંથ JSON ફાઇલ મળી નથી");
    }
  }

  // Search across active book
  function openSearch() {
    el.searchModal.classList.remove("hidden");
    el.searchInput.focus();
    el.searchInput.select();
  }

  function closeSearch() {
    el.searchModal.classList.add("hidden");
  }

  function runSearch(rawQuery) {
    const q = rawQuery.trim();
    el.searchResults.innerHTML = "";
    if (!q || !state.bookData) {
      el.searchMeta.textContent = "શોધવા માટે કોઈ શબ્દ અથવા દોહા નંબર લખો.";
      return;
    }
    const qLower = q.toLowerCase();
    const hits = [];
    const MAX_HITS = 80;

    // Front matter
    (state.bookData.front_matter || []).forEach((item, idx) => {
      if (hits.length >= MAX_HITS) return;
      const text = Array.isArray(item.text) ? item.text.join(" ") : String(item.text || "");
      const pos = text.toLowerCase().indexOf(qLower);
      if (pos >= 0 || (item.title || "").toLowerCase().includes(qLower)) {
        const sIdx = state.sections.findIndex((s) => s.kind === "front" && s.index === idx);
        const start = Math.max(0, pos - 40);
        const snippet = pos >= 0 ? text.slice(start, start + 140) : text.slice(0, 140);
        hits.push({ sIdx, anchorId: null, where: item.title || "Front Matter", snippet });
      }
    });

    // Chapters
    (state.bookData.chapters || []).forEach((ch, chIdx) => {
      const sIdx = state.sections.findIndex((s) => s.kind === "chapter" && s.index === chIdx);
      const chLabel = `અધ્યાય ${ch.adhyay}`;
      (ch.content || []).forEach((block) => {
        if (hits.length >= MAX_HITS) return;
        if (block.type === "doha") {
          const joined = (block.lines || []).join(" / ");
          const fnText = (block.footnotes || []).map((f) => `${f.word}: ${f.meaning}`).join(" ");
          const numMatch = String(block.number) === q;
          if (numMatch || joined.toLowerCase().includes(qLower) || fnText.toLowerCase().includes(qLower)) {
            hits.push({
              sIdx,
              anchorId: `doha-${block.number}`,
              where: `${chLabel} • દોહા ${block.number}`,
              snippet: joined.toLowerCase().includes(qLower) || numMatch ? joined : fnText
            });
          }
        } else if (block.type === "bhajan" || block.type === "geet" || block.type === "aarti" || block.type === "pad" || block.type === "shloka") {
          const sourceLines = Array.isArray(block.lines) && block.lines.length ? block.lines : block.text;
          const joined = (Array.isArray(sourceLines) ? sourceLines : [sourceLines || ""]).join(" / ");
          const fnText = (block.footnotes || []).map((f) => `${f.word}: ${f.meaning}`).join(" ");
          const labelMap = { bhajan: "ભજન", geet: "ગીત", aarti: "આરતી", pad: "પદ", shloka: "શ્લોક" };
          if (
            joined.toLowerCase().includes(qLower) ||
            fnText.toLowerCase().includes(qLower) ||
            (block.title || "").toLowerCase().includes(qLower)
          ) {
            hits.push({
              sIdx,
              anchorId: null,
              where: `${chLabel} • ${block.title || labelMap[block.type] || "ભજન/ગીત"}`,
              snippet: joined.toLowerCase().includes(qLower) ? joined.slice(0, 160) : (fnText || joined).slice(0, 160)
            });
          }
        } else if (block.type === "stotra") {
          const joined = (block.verses || []).flatMap((v) => v.lines || []).join(" / ");
          const fnText = (block.footnotes || []).map((f) => `${f.word}: ${f.meaning}`).join(" ");
          if (
            joined.toLowerCase().includes(qLower) ||
            fnText.toLowerCase().includes(qLower) ||
            (block.title || "").toLowerCase().includes(qLower)
          ) {
            hits.push({
              sIdx,
              anchorId: null,
              where: `${chLabel} • ${block.title || "સ્તોત્ર"}`,
              snippet: joined.toLowerCase().includes(qLower) ? joined.slice(0, 160) : (fnText || joined).slice(0, 160)
            });
          }
        } else if (block.type === "prose" || block.type === "colophon") {
          const joined = (Array.isArray(block.text) ? block.text : [block.text || ""]).join(" ");
          if (joined.toLowerCase().includes(qLower) || (block.title || "").toLowerCase().includes(qLower)) {
            hits.push({
              sIdx,
              anchorId: null,
              where: `${chLabel} • ${block.title || (block.type === "colophon" ? "સમાપ્તિ" : "નોંધ")}`,
              snippet: joined.slice(0, 160)
            });
          }
        }
      });
    });

    el.searchMeta.textContent = hits.length >= MAX_HITS
      ? `પ્રથમ ${MAX_HITS}+ પરિણામો દર્શાવ્યા છે.`
      : `${hits.length} પરિણામ${hits.length === 1 ? "" : "ો"} મળ્યા.`;

    hits.forEach((hit) => {
      const btn = document.createElement("button");
      btn.className = "search-hit";
      const safeSnippet = escapeHtml(hit.snippet).replace(
        new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
        (m) => `<mark>${m}</mark>`
      );
      btn.innerHTML = `<div class="search-hit-where">${escapeHtml(hit.where)}</div><div class="search-hit-snippet">${safeSnippet}</div>`;
      btn.addEventListener("click", () => {
        closeSearch();
        openSection(hit.sIdx, hit.anchorId);
      });
      el.searchResults.appendChild(btn);
    });
  }

  // Event wiring
  function initEvents() {
    el.menuBtn.addEventListener("click", () => toggleSidebar(true));
    el.closeSidebarBtn.addEventListener("click", () => toggleSidebar(false));
    el.sidebarBackdrop.addEventListener("click", () => toggleSidebar(false));

    el.bookSelect.addEventListener("change", (e) => selectBookById(e.target.value));
    el.folderInput.addEventListener("change", (e) => handleLocalFiles(e.target.files));
    el.fileInput.addEventListener("change", (e) => handleLocalFiles(e.target.files));
    el.fallbackFolderInput.addEventListener("change", (e) => handleLocalFiles(e.target.files));
    el.fallbackFileInput.addEventListener("change", (e) => handleLocalFiles(e.target.files));

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll(".tab-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-selected", String(b === btn));
        });
        el.tocPanel.classList.toggle("hidden", tab !== "toc");
        el.bookmarksPanel.classList.toggle("hidden", tab !== "bookmarks");
      });
    });

    el.footnotesToggleBtn.addEventListener("click", () => applyFootnotesToggle(!state.showFootnotes));
    el.fontDecBtn.addEventListener("click", () => applyFontSize(state.fontSize - 2));
    el.fontIncBtn.addEventListener("click", () => applyFontSize(state.fontSize + 2));
    el.themeToggleBtn.addEventListener("click", () => {
      const next = THEMES[(THEMES.indexOf(state.theme) + 1) % THEMES.length];
      applyTheme(next);
      showToast(`થીમ: ${next}`);
    });

    el.prevChapterBtn.addEventListener("click", () => openSection(state.activeSectionIdx - 1));
    el.nextChapterBtn.addEventListener("click", () => openSection(state.activeSectionIdx + 1));

    el.searchOpenBtn.addEventListener("click", openSearch);
    el.searchBackdrop.addEventListener("click", closeSearch);
    el.searchCloseBtn.addEventListener("click", closeSearch);
    el.searchInput.addEventListener("input", (e) => runSearch(e.target.value));

    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "Escape") {
        closeSearch();
        toggleSidebar(false);
        return;
      }
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "/") {
        e.preventDefault();
        openSearch();
      } else if (e.key === "ArrowLeft" && state.activeSectionIdx > 0) {
        openSection(state.activeSectionIdx - 1);
      } else if (e.key === "ArrowRight" && state.activeSectionIdx < state.sections.length - 1) {
        openSection(state.activeSectionIdx + 1);
      }
    });
  }

  async function boot() {
    applyTheme(state.theme);
    applyFontSize(state.fontSize);
    applyFootnotesToggle(state.showFootnotes);
    initEvents();

    try {
      const res = await fetch("data/books.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.books = await res.json();
      if (!state.books.length) throw new Error("Empty books manifest");
      const savedPos = loadJSON(STORAGE_KEYS.lastPosition, null);
      // Migrate legacy split-file book ID ("gyankand_1-77") to unified "gyankand"
      if (state.bookmarks.some((b) => b.bookId === "gyankand_1-77") && state.books.some((b) => b.id === "gyankand")) {
        state.bookmarks = state.bookmarks.map((b) =>
          b.bookId === "gyankand_1-77"
            ? { ...b, bookId: "gyankand", id: b.id.replace(/^gyankand_1-77::/, "gyankand::") }
            : b
        );
        localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(state.bookmarks));
      }
      const savedBookId = savedPos?.bookId === "gyankand_1-77" ? "gyankand" : savedPos?.bookId;
      if (savedPos && savedBookId !== savedPos.bookId && state.books.some((b) => b.id === savedBookId)) {
        localStorage.setItem(STORAGE_KEYS.lastPosition, JSON.stringify({ ...savedPos, bookId: savedBookId }));
      }
      const initialId = state.books.some((b) => b.id === savedBookId)
        ? savedBookId
        : state.books[0].id;
      await selectBookById(initialId);
    } catch (err) {
      console.warn("Auto-load unavailable (likely opened via file://):", err);
      el.loader.classList.add("hidden");
      el.fallbackLoader.classList.remove("hidden");
    }
  }

  boot();
})();
