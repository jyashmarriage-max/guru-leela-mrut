(() => {
  const STORAGE_KEYS = {
    theme: "sr_sahitya_theme",
    fontSize: "sr_sahitya_font_size",
    showFootnotes: "sr_sahitya_show_footnotes",
    bookmarks: "sr_sahitya_bookmarks",
    lastPosition: "sr_sahitya_last_position",
    visited: "sr_sahitya_visited",
    // Legacy keys migrated once if present
    legacyTheme: "granth_theme",
    legacyFontSize: "granth_font_size",
    legacyShowFootnotes: "granth_show_footnotes",
    legacyBookmarks: "granth_bookmarks",
    legacyLastPosition: "granth_last_position"
  };

  const THEMES = ["warm", "light", "dark"];
  const THEME_LABELS = { warm: "હૂંફાળું", light: "પ્રકાશ", dark: "સાંધ્ય" };
  const GUJ_DIGITS = ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"];

  // Minimal 1.5px stroke affordance icons (no emoji icons)
  const ICONS = {
    search: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
    menu: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>`,
    close: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    arrowLeft: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m6-6-6 6 6 6"/></svg>`,
    arrowRight: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`,
    sun: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>`,
    moon: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`,
    bookmark: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12v16l-6-4-6 4V4Z"/></svg>`,
    bookmarkFilled: `<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12v16l-6-4-6 4V4Z"/></svg>`,
    copy: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    link: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    refresh: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/></svg>`
  };

  function toGujDigits(val) {
    return String(val ?? "").replace(/\d/g, (d) => GUJ_DIGITS[Number(d)]);
  }

  function formatGujNumber(num) {
    return toGujDigits(Number(num || 0).toLocaleString("en-US"));
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // =========================================================================
  // Gujarati & Devanagari ↔ English Phonetic Transliteration Engine
  // Lets users search ગુજરાતી / संस्कृत using English spellings, arbitrary
  // spacing, and common variants (e.g. Shreeguruleelamrut, shree guru leela mrut,
  // gyankand / gnaankand / dnyankand, rang avdhoot, pralhad, yadu samvad).
  // =========================================================================
  const INDIC_VOWELS = {
    0x05: "a", 0x06: "aa", 0x07: "i", 0x08: "ee", 0x09: "u", 0x0A: "oo",
    0x0B: "ri", 0x0C: "lri", 0x0D: "e", 0x0E: "e", 0x0F: "e", 0x10: "ai",
    0x11: "o", 0x12: "o", 0x13: "o", 0x14: "au"
  };

  const INDIC_CONSONANTS = {
    0x15: "k", 0x16: "kh", 0x17: "g", 0x18: "gh", 0x19: "n",
    0x1A: "ch", 0x1B: "chh", 0x1C: "j", 0x1D: "jh", 0x1E: "n",
    0x1F: "t", 0x20: "th", 0x21: "d", 0x22: "dh", 0x23: "n",
    0x24: "t", 0x25: "th", 0x26: "d", 0x27: "dh", 0x28: "n",
    0x29: "n", 0x2A: "p", 0x2B: "ph", 0x2C: "b", 0x2D: "bh", 0x2E: "m",
    0x2F: "y", 0x30: "r", 0x31: "r", 0x32: "l", 0x33: "l", 0x34: "l",
    0x35: "v", 0x36: "sh", 0x37: "sh", 0x38: "s", 0x39: "h"
  };

  const INDIC_MATRAS = {
    0x3E: "aa", 0x3F: "i", 0x40: "ee", 0x41: "u", 0x42: "oo",
    0x43: "ri", 0x44: "ri", 0x45: "e", 0x46: "e", 0x47: "e", 0x48: "ai",
    0x49: "o", 0x4A: "o", 0x4B: "o", 0x4C: "au"
  };

  function indicToLatin(text, preserveJna = false) {
    const s = String(text || "");
    let out = "";
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      const base = (code >= 0x0A80 && code <= 0x0AFF) ? 0x0A80 : ((code >= 0x0900 && code <= 0x097F) ? 0x0900 : 0);
      if (!base) {
        out += s[i];
        continue;
      }
      const off = code - base;
      if (off >= 0x66 && off <= 0x6F) {
        out += String(off - 0x66);
      } else if (off === 0x50) {
        out += "om";
      } else if (off === 0x01 || off === 0x02) {
        out += "n";
      } else if (off === 0x03) {
        out += "h";
      } else if (off === 0x3D || off === 0x4D || off === 0x3C) {
        // avagraha, virama, nukta
      } else if (INDIC_VOWELS[off]) {
        out += INDIC_VOWELS[off];
      } else if (INDIC_CONSONANTS[off]) {
        const nextCode = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
        const nextOff = (nextCode >= base && nextCode <= base + 0x7F) ? nextCode - base : -1;
        // Handle જ્ઞ / ज्ञ conjunct specifically
        if (off === 0x1C && nextOff === 0x4D) {
          const thirdCode = i + 2 < s.length ? s.charCodeAt(i + 2) : 0;
          const thirdOff = (thirdCode >= base && thirdCode <= base + 0x7F) ? thirdCode - base : -1;
          if (thirdOff === 0x1E) {
            out += preserveJna ? "jn" : "gn";
            i += 2;
            const afterCode = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
            const afterOff = (afterCode >= base && afterCode <= base + 0x7F) ? afterCode - base : -1;
            if (INDIC_MATRAS[afterOff]) { out += INDIC_MATRAS[afterOff]; i++; }
            else if (afterOff === 0x4D) i++;
            else out += "a";
            continue;
          }
        }
        out += INDIC_CONSONANTS[off];
        if (nextOff === 0x4D) {
          i++;
        } else if (INDIC_MATRAS[nextOff]) {
          out += INDIC_MATRAS[nextOff];
          i++;
        } else if (nextOff === 0x3C) {
          i++;
          const afterCode = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
          const afterOff = (afterCode >= base && afterCode <= base + 0x7F) ? afterCode - base : -1;
          if (afterOff === 0x4D) i++;
          else if (INDIC_MATRAS[afterOff]) { out += INDIC_MATRAS[afterOff]; i++; }
          else out += "a";
        } else {
          out += "a";
        }
      } else if (INDIC_MATRAS[off]) {
        out += INDIC_MATRAS[off];
      } else if (off === 0x64 || off === 0x65) {
        out += " ";
      }
    }
    return out;
  }

  function toAsciiDigits(text) {
    return String(text || "").replace(/[૦-૯]/g, (ch) => String(ch.charCodeAt(0) - 0x0AE6))
      .replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 0x0966));
  }

  function latinCompactKey(input) {
    return indicToLatin(input, false)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  }

  function phoneticKey(input, keepJna = false) {
    let s = indicToLatin(input, keepJna)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    if (keepJna) {
      s = s.replace(/dny|jny|gny|gy|jn/g, "jn");
    } else {
      s = s.replace(/dny|jny|gny|gy|jn/g, "gn");
    }
    return s
      .replace(/ksh|x/g, "ks")
      .replace(/chh|ch/g, "c")
      .replace(/sh/g, "s")
      .replace(/ph/g, "f")
      .replace(/w/g, "v")
      .replace(/z/g, "j")
      .replace(/q/g, "k")
      .replace(/lh/g, "hl")
      .replace(/singh/g, "sinh")
      .replace(/([kgtdpbjc])h/g, "$1")
      .replace(/ee|ii/g, "i")
      .replace(/oo|uu/g, "u")
      .replace(/aa/g, "a")
      .replace(/ru/g, "ri")
      .replace(/m(?=[pbmvh])/g, "n")
      .replace(/ai/g, "E")
      .replace(/au/g, "O")
      .replace(/a/g, "")
      .replace(/E/g, "ai")
      .replace(/O/g, "au")
      .replace(/(.)\1+/g, "$1");
  }

  function hasNonAsciiScript(text) {
    return /[\u0900-\u0AFF]/.test(String(text || ""));
  }

  // Migrate any saved preferences/bookmarks from earlier version cleanly
  function migrateLegacyStorage() {
    if (!localStorage.getItem(STORAGE_KEYS.bookmarks) && localStorage.getItem(STORAGE_KEYS.legacyBookmarks)) {
      const oldBms = loadJSON(STORAGE_KEYS.legacyBookmarks, []);
      const migrated = oldBms.map((b) =>
        b.bookId === "gyankand_1-77"
          ? { ...b, bookId: "gyankand", id: String(b.id).replace(/^gyankand_1-77::/, "gyankand::") }
          : b
      );
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(migrated));
    }
    if (!localStorage.getItem(STORAGE_KEYS.lastPosition) && localStorage.getItem(STORAGE_KEYS.legacyLastPosition)) {
      const oldPos = loadJSON(STORAGE_KEYS.legacyLastPosition, null);
      if (oldPos) {
        const bookId = oldPos.bookId === "gyankand_1-77" ? "gyankand" : oldPos.bookId;
        localStorage.setItem(STORAGE_KEYS.lastPosition, JSON.stringify({ ...oldPos, bookId }));
      }
    }
    if (!localStorage.getItem(STORAGE_KEYS.theme) && localStorage.getItem(STORAGE_KEYS.legacyTheme)) {
      const oldTheme = localStorage.getItem(STORAGE_KEYS.legacyTheme);
      localStorage.setItem(STORAGE_KEYS.theme, oldTheme === "parchment" ? "warm" : oldTheme);
    }
    if (!localStorage.getItem(STORAGE_KEYS.fontSize) && localStorage.getItem(STORAGE_KEYS.legacyFontSize)) {
      localStorage.setItem(STORAGE_KEYS.fontSize, localStorage.getItem(STORAGE_KEYS.legacyFontSize));
    }
    if (!localStorage.getItem(STORAGE_KEYS.showFootnotes) && localStorage.getItem(STORAGE_KEYS.legacyShowFootnotes)) {
      localStorage.setItem(STORAGE_KEYS.showFootnotes, localStorage.getItem(STORAGE_KEYS.legacyShowFootnotes));
    }
  }

  migrateLegacyStorage();

  const state = {
    view: "home", // "home" | "reader"
    books: [],
    loadedData: {}, // bookId -> parsed JSON
    activeBookId: null,
    bookData: null,
    sections: [],
    activeSectionIdx: 0,
    tocFilter: "",
    focusMode: false,
    bookmarks: loadJSON(STORAGE_KEYS.bookmarks, []),
    visited: loadJSON(STORAGE_KEYS.visited, {}), // { [bookId]: [sectionKey, ...] }
    lastPosition: loadJSON(STORAGE_KEYS.lastPosition, null),
    fontSize: parseInt(localStorage.getItem(STORAGE_KEYS.fontSize) || "19", 10),
    showFootnotes: localStorage.getItem(STORAGE_KEYS.showFootnotes) !== "false",
    theme: localStorage.getItem(STORAGE_KEYS.theme) || "warm",
    dohaPool: [],
    currentDailyDoha: null,
    searchIndex: {}, // bookId -> pre-indexed search entries
    searchActiveIdx: -1,
    searchHits: []
  };

  // DOM references
  const el = {
    homeView: document.getElementById("home-view"),
    readerView: document.getElementById("reader-view"),
    homeContinueBtn: document.getElementById("home-continue-btn"),
    heroReadBtn: document.getElementById("hero-read-btn"),
    heroSearchBtn: document.getElementById("hero-search-btn"),
    statParts: document.getElementById("stat-parts"),
    statChapters: document.getElementById("stat-chapters"),
    statDohas: document.getElementById("stat-dohas"),
    seriesGrid: document.getElementById("series-grid"),
    moreSahityaSection: document.getElementById("more-sahitya"),
    otherBooksList: document.getElementById("other-books-list"),
    dailyDohaLines: document.getElementById("daily-doha-lines"),
    dailyDohaCitation: document.getElementById("daily-doha-citation"),
    dailyDohaMeanings: document.getElementById("daily-doha-meanings"),
    dailyReadBtn: document.getElementById("daily-read-btn"),
    dailyNextBtn: document.getElementById("daily-next-btn"),
    dailyCopyBtn: document.getElementById("daily-copy-btn"),
    savedSummary: document.getElementById("saved-summary"),
    homeContinueStrip: document.getElementById("home-continue-strip"),
    homeBookmarksList: document.getElementById("home-bookmarks-list"),

    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    backToHomeBtn: document.getElementById("back-to-home-btn"),
    topbarHomeBtn: document.getElementById("topbar-home-btn"),
    closeSidebarBtn: document.getElementById("close-sidebar-btn"),
    menuBtn: document.getElementById("menu-btn"),
    bookTitleSidebar: document.getElementById("book-title-sidebar"),
    bookSubtitleSidebar: document.getElementById("book-subtitle-sidebar"),
    bookSelectorBox: document.getElementById("book-selector-box"),
    bookSelect: document.getElementById("book-select"),
    tocFilterWrap: document.getElementById("toc-filter-wrap"),
    tocFilterInput: document.getElementById("toc-filter-input"),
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
    errorState: document.getElementById("error-state"),
    errorMessage: document.getElementById("error-message"),
    errorHomeBtn: document.getElementById("error-home-btn"),
    chapterView: document.getElementById("chapter-view"),
    chapterFooter: document.getElementById("chapter-footer"),
    prevChapterBtn: document.getElementById("prev-chapter-btn"),
    nextChapterBtn: document.getElementById("next-chapter-btn"),
    prevChapterLabel: document.getElementById("prev-chapter-label"),
    nextChapterLabel: document.getElementById("next-chapter-label"),
    footerIndicator: document.getElementById("footer-indicator"),

    searchModal: document.getElementById("search-modal"),
    searchBackdrop: document.getElementById("search-backdrop"),
    searchCloseBtn: document.getElementById("search-close-btn"),
    searchInput: document.getElementById("search-input"),
    searchMeta: document.getElementById("search-meta"),
    searchResults: document.getElementById("search-results"),
    toast: document.getElementById("toast")
  };

  function hydrateIcons() {
    document.querySelectorAll("[data-icon]").forEach((node) => {
      const name = node.getAttribute("data-icon");
      if (ICONS[name]) node.innerHTML = ICONS[name];
    });
    el.menuBtn.innerHTML = ICONS.menu;
    el.closeSidebarBtn.innerHTML = ICONS.close;
    el.searchCloseBtn.innerHTML = ICONS.close;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.toast.classList.add("hidden"), 2400);
  }

  async function copyText(text, successMsg = "કોપી થયું") {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast(successMsg);
      } catch {
        showToast("કોપી કરી શકાયું નહીં");
      }
      ta.remove();
    }
  }

  function applyTheme(theme) {
    if (!THEMES.includes(theme)) theme = "warm";
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    el.themeToggleBtn.innerHTML = theme === "dark" ? ICONS.sun : ICONS.moon;
    el.themeToggleBtn.title = `થીમ: ${THEME_LABELS[theme]} (બદલવા ક્લિક કરો)`;
    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.setTheme === theme);
      btn.setAttribute("aria-pressed", String(btn.dataset.setTheme === theme));
    });
  }

  function applyFontSize(size) {
    const clamped = Math.max(15, Math.min(28, size));
    state.fontSize = clamped;
    document.documentElement.style.setProperty("--reader-font-size", `${clamped}px`);
    localStorage.setItem(STORAGE_KEYS.fontSize, String(clamped));
  }

  function applyFootnotesToggle(show) {
    state.showFootnotes = show;
    document.body.classList.toggle("hide-footnotes", !show);
    el.footnotesToggleBtn.classList.toggle("active", show);
    el.footnotesToggleBtn.setAttribute("aria-pressed", String(show));
    localStorage.setItem(STORAGE_KEYS.showFootnotes, String(show));
  }

  function isMobile() {
    return window.matchMedia("(max-width: 860px)").matches;
  }

  function toggleSidebar(open) {
    el.sidebar.classList.toggle("open", open);
    el.sidebarBackdrop.classList.toggle("open", open);
  }

  function getAvailableBooks() {
    return state.books.filter((b) => b.status !== "coming_soon" && b.path);
  }

  function getBookEntry(bookId) {
    return state.books.find((b) => b.id === bookId);
  }

  function markVisited(bookId, sectionKey) {
    if (!state.visited[bookId]) state.visited[bookId] = [];
    if (!state.visited[bookId].includes(sectionKey)) {
      state.visited[bookId].push(sectionKey);
      localStorage.setItem(STORAGE_KEYS.visited, JSON.stringify(state.visited));
    }
  }

  function getVisitedChapterCount(bookId) {
    return (state.visited[bookId] || []).filter((k) => k.startsWith("ch-")).length;
  }

  // =========================================================================
  // Data Loading
  // =========================================================================
  async function fetchBookData(bookId) {
    if (state.loadedData[bookId]) return state.loadedData[bookId];
    const entry = getBookEntry(bookId);
    if (!entry || !entry.path) throw new Error("Volume unavailable");
    const res = await fetch(entry.path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.loadedData[bookId] = data;
    return data;
  }

  function buildSections(data) {
    const sections = [];
    (data.front_matter || []).forEach((item, idx) => {
      sections.push({
        key: `fm-${idx}`,
        kind: "front",
        index: idx,
        label: item.title || item.type || `પૂર્વ વિભાગ ${toGujDigits(idx + 1)}`,
        shortTitle: item.title || "પૂર્વ વિભાગ",
        meta: item.page_numbers
          ? `પૃ. ${toGujDigits(item.page_numbers[0])}${item.page_numbers.length > 1 ? "–" + toGujDigits(item.page_numbers[item.page_numbers.length - 1]) : ""}`
          : ""
      });
    });
    (data.chapters || []).forEach((ch, idx) => {
      const dohaCount = (ch.content || []).filter((b) => b.type === "doha").length;
      const num = ch.adhyay ?? idx + 1;
      const cleanTitle = ch.title && !String(ch.title).startsWith("અધ્યાય") ? ch.title : "";
      sections.push({
        key: `ch-${num}`,
        kind: "chapter",
        index: idx,
        adhyay: num,
        label: cleanTitle ? `અધ્યાય ${toGujDigits(num)} : ${cleanTitle}` : `અધ્યાય ${toGujDigits(num)}`,
        shortTitle: cleanTitle || `અધ્યાય ${toGujDigits(num)}`,
        meta: dohaCount ? toGujDigits(dohaCount) : ""
      });
    });
    if (Array.isArray(data.closing_matter) && data.closing_matter.length > 0) {
      const items = data.closing_matter;
      const hasAarti = items.some((b) => b.type === "aarti");
      const hasStotra = items.some((b) => b.type === "stotra");
      const hasParishishtha = items.some((b) => b.type === "prose" && String(b.title || "").includes("પરિશિષ્ટ"));
      const hasFatko = items.some((b) => b.type === "bhajan" && String(b.title || "").includes("ફટકો"));
      let closingLabel = "સમાપન";
      if (hasAarti && hasStotra) {
        closingLabel = "સમાપન : આરતી અને અષ્ટક";
      } else if (hasParishishtha && hasFatko) {
        closingLabel = "સમાપન : પરિશિષ્ટ અને ફટકો";
      } else if (hasParishishtha) {
        closingLabel = "સમાપન : પરિશિષ્ટ અને અન્ય";
      }
      sections.push({
        key: "closing-0",
        kind: "closing",
        index: 0,
        label: closingLabel,
        shortTitle: "સમાપન",
        meta: toGujDigits(items.length)
      });
    }
    return sections;
  }

  // =========================================================================
  // Home View Rendering
  // =========================================================================
  function renderHome() {
    const available = getAvailableBooks();
    const primaryBook = available[0];
    const hasProgress = !!(state.lastPosition && available.some((b) => b.id === state.lastPosition.bookId));

    el.homeContinueBtn.textContent = hasProgress ? "વાંચન ચાલુ રાખો" : "વાંચન શરૂ કરો";
    el.heroReadBtn.textContent = hasProgress
      ? "વાંચન ચાલુ રાખો"
      : (primaryBook ? `${primaryBook.part_title || primaryBook.title} વાંચો` : "વાંચન શરૂ કરો");

    // Overview index strip stats from manifest
    const totalChapters = available.reduce((s, b) => s + (b.chapters_count || 0), 0);
    const totalDohas = available.reduce((s, b) => s + (b.dohas_count || 0), 0);
    const seriesBooks = state.books.filter((b) => b.series === "શ્રીગુરુલીલામૃત" || b.series_en === "Shree Guruleelamrut");
    const otherBooks = state.books.filter((b) => !(b.series === "શ્રીગુરુલીલામૃત" || b.series_en === "Shree Guruleelamrut"));

    el.statParts.textContent = `${toGujDigits(seriesBooks.length || 3)} ખંડ`;
    el.statChapters.textContent = totalChapters ? `${formatGujNumber(totalChapters)} અધ્યાય` : "—";
    el.statDohas.textContent = totalDohas ? `${formatGujNumber(totalDohas)} દોહા` : "—";

    // Render 3-part Shree Guruleelamrut catalog
    el.seriesGrid.innerHTML = "";
    seriesBooks.forEach((book) => {
      const isAvailable = book.status !== "coming_soon" && !!book.path;
      const card = document.createElement(isAvailable ? "button" : "article");
      card.className = `volume-card ${isAvailable ? "volume-card-available" : "volume-card-soon"}`;
      if (isAvailable) {
        card.type = "button";
        card.addEventListener("click", () => navigateToReader(book.id));
      }

      const partLabel = book.part ? `ખંડ ${toGujDigits(book.part)}` : "";
      const metaParts = [partLabel];
      if (isAvailable && book.chapters_count) metaParts.push(`${toGujDigits(book.chapters_count)} અધ્યાય`);
      if (isAvailable && book.dohas_count) metaParts.push(`${formatGujNumber(book.dohas_count)} દોહા`);

      let footerLeft = "";
      if (isAvailable) {
        const visitedCount = getVisitedChapterCount(book.id);
        const lastIsThis = state.lastPosition?.bookId === book.id;
        if (lastIsThis && state.lastPosition.sectionKey) {
          const chMatch = String(state.lastPosition.sectionKey).match(/^ch-(\d+)$/);
          footerLeft = chMatch
            ? `અંતિમ વાંચન · અધ્યાય ${toGujDigits(chMatch[1])}`
            : (visitedCount ? `${toGujDigits(visitedCount)} અધ્યાય વાંચ્યા` : "વાંચવા માટે તૈયાર");
        } else if (visitedCount) {
          footerLeft = `${toGujDigits(visitedCount)} અધ્યાય વાંચ્યા`;
        } else {
          footerLeft = "સંપૂર્ણ સંકલન";
        }
      } else {
        footerLeft = "આગામી પ્રકાશન";
      }

      card.innerHTML = `
        <div class="media-frame volume-cover-frame" data-fallback-label="${escapeHtml(book.part_title || book.title)}">
          ${book.cover ? `<img src="${escapeHtml(book.cover)}" alt="${escapeHtml(book.title)}" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()" />` : ""}
        </div>
        <div class="volume-meta">
          <span>${escapeHtml(metaParts.filter(Boolean).join(" · "))}</span>
          ${isAvailable ? `<span aria-hidden="true">·</span><span class="meta-available">ઉપલબ્ધ</span>` : `<span aria-hidden="true">·</span><span>ટૂંક સમયમાં</span>`}
        </div>
        <h3 class="volume-title">${escapeHtml(book.part_title || book.title)}</h3>
        <p class="volume-summary">${escapeHtml(book.summary || "")}</p>
        <div class="volume-footer">
          <span class="volume-status-muted">${escapeHtml(footerLeft)}</span>
          ${isAvailable ? `<span class="volume-action-text">વાંચો ${ICONS.arrowRight}</span>` : ""}
        </div>
      `;
      el.seriesGrid.appendChild(card);
    });

    // Additional Sahitya section (only visible when non-Guruleelamrut works exist)
    if (otherBooks.length > 0) {
      el.moreSahityaSection.classList.remove("hidden");
      el.otherBooksList.innerHTML = "";
      otherBooks.forEach((book) => {
        const isAvailable = book.status !== "coming_soon" && !!book.path;
        const row = document.createElement("div");
        row.className = "archive-row";
        const metaText = [book.language, book.chapters_count ? `${toGujDigits(book.chapters_count)} અધ્યાય` : "", isAvailable ? "ઉપલબ્ધ" : "ટૂંક સમયમાં"].filter(Boolean).join(" · ");
        row.innerHTML = `
          <div>
            <h3 class="archive-row-title">${escapeHtml(book.title)}</h3>
            <div class="archive-row-meta">${escapeHtml(metaText)}</div>
          </div>
          <p class="archive-row-desc">${escapeHtml(book.summary || "")}</p>
          <div>
            ${isAvailable ? `<button type="button" class="btn-secondary">વાંચો</button>` : `<span class="volume-status-muted">આગામી પ્રકાશન</span>`}
          </div>
        `;
        if (isAvailable) {
          row.querySelector("button").addEventListener("click", () => navigateToReader(book.id));
        }
        el.otherBooksList.appendChild(row);
      });
    } else {
      el.moreSahityaSection.classList.add("hidden");
    }

    renderHomeSaved();
  }

  function renderHomeSaved() {
    // Continue reading row
    const available = getAvailableBooks();
    if (state.lastPosition && available.some((b) => b.id === state.lastPosition.bookId)) {
      const entry = getBookEntry(state.lastPosition.bookId);
      const chMatch = String(state.lastPosition.sectionKey || "").match(/^ch-(\d+)$/);
      const whereLabel = chMatch ? `અધ્યાય ${toGujDigits(chMatch[1])}` : (state.lastPosition.sectionLabel || "છેલ્લું સ્થાન");
      const visitedCount = getVisitedChapterCount(entry.id);
      const totalCh = entry.chapters_count || 0;

      el.homeContinueStrip.classList.remove("hidden");
      el.homeContinueStrip.innerHTML = `
        <div class="continue-row-copy">
          <div class="continue-row-kicker">જ્યાંથી અટક્યા હતા</div>
          <h3 class="continue-row-title">${escapeHtml(entry.title)} — ${escapeHtml(whereLabel)}</h3>
          ${totalCh ? `<div class="continue-row-meta tabular">${toGujDigits(visitedCount)} / ${toGujDigits(totalCh)} અધ્યાય વાંચ્યા</div>` : ""}
        </div>
        <button type="button" class="btn-primary">વાંચન ચાલુ રાખો</button>
      `;
      el.homeContinueStrip.querySelector("button").addEventListener("click", () => {
        navigateToReader(entry.id, state.lastPosition.sectionKey);
      });
    } else {
      el.homeContinueStrip.classList.add("hidden");
    }

    // Bookmarks list
    el.homeBookmarksList.innerHTML = "";
    if (!state.bookmarks.length) {
      el.savedSummary.textContent = "કોઈપણ દોહાની બાજુમાં બુકમાર્ક ચિહ્ન પર ક્લિક કરીને અહીં સાચવી શકાય છે.";
      el.homeBookmarksList.innerHTML = `
        <div class="saved-empty">
          હજી સુધી કોઈ દોહો સાચવવામાં આવ્યો નથી. વાંચતી વખતે ગમતા દોહાને બુકમાર્ક કરો, તે સીધો અહીં દેખાશે.
        </div>
      `;
      return;
    }

    el.savedSummary.textContent = `કુલ ${toGujDigits(state.bookmarks.length)} બુકમાર્ક સાચવેલા છે.`;
    state.bookmarks.slice(0, 8).forEach((bm) => {
      const card = document.createElement("article");
      card.className = "saved-card";
      card.innerHTML = `
        <div>
          <div class="saved-card-top">
            <span class="saved-card-label">${escapeHtml(bm.label)}</span>
            <button type="button" class="doha-action-btn" title="બુકમાર્ક દૂર કરો" aria-label="Remove bookmark">${ICONS.close}</button>
          </div>
          <p class="saved-card-preview">${escapeHtml(bm.preview || "")}</p>
        </div>
        <button type="button" class="saved-card-jump">દોહા પર જાઓ →</button>
      `;
      card.querySelector(".doha-action-btn").addEventListener("click", () => {
        state.bookmarks = state.bookmarks.filter((x) => x.id !== bm.id);
        localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(state.bookmarks));
        renderHomeSaved();
        if (state.view === "reader") {
          renderBookmarks();
          renderSection(state.activeSectionIdx, false);
        }
        showToast("બુકમાર્ક દૂર થયું");
      });
      card.querySelector(".saved-card-jump").addEventListener("click", () => {
        navigateToReader(bm.bookId, bm.sectionKey, `doha-${bm.dohaNum}`);
      });
      el.homeBookmarksList.appendChild(card);
    });
  }

  // =========================================================================
  // Daily Doha Feature (authentic verses from loaded dataset)
  // =========================================================================
  function buildDohaPool() {
    const pool = [];
    getAvailableBooks().forEach((book) => {
      const data = state.loadedData[book.id];
      if (!data) return;
      (data.chapters || []).forEach((ch) => {
        (ch.content || []).forEach((b) => {
          if (b.type === "doha" && Array.isArray(b.lines) && b.lines.length >= 2) {
            pool.push({
              bookId: book.id,
              bookLabel: book.part_title ? `${book.series} · ${book.part_title}` : book.title,
              adhyay: ch.adhyay,
              chapterTitle: ch.title,
              sectionKey: `ch-${ch.adhyay}`,
              number: b.number,
              lines: b.lines,
              footnotes: b.footnotes || []
            });
          }
        });
      });
    });
    state.dohaPool = pool;
  }

  function pickDailyDoha(random = false) {
    if (!state.dohaPool.length) return;
    let idx;
    if (random) {
      idx = Math.floor(Math.random() * state.dohaPool.length);
      if (state.currentDailyDoha && state.dohaPool.length > 1 && state.dohaPool[idx] === state.currentDailyDoha) {
        idx = (idx + 1) % state.dohaPool.length;
      }
    } else {
      const now = new Date();
      const daySeed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
      idx = ((daySeed * 2654435761) >>> 0) % state.dohaPool.length;
    }
    const doha = state.dohaPool[idx];
    state.currentDailyDoha = doha;

    el.dailyDohaLines.innerHTML = doha.lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("");
    el.dailyDohaCitation.textContent = `${doha.bookLabel} · અધ્યાય ${toGujDigits(doha.adhyay)} · દોહા ${toGujDigits(doha.number)}`;

    if (doha.footnotes.length) {
      el.dailyDohaMeanings.classList.remove("hidden");
      el.dailyDohaMeanings.innerHTML = doha.footnotes
        .map((f) => `<span class="fn-chip"><span class="fn-word">${escapeHtml(f.word)}</span>: ${escapeHtml(f.meaning)}</span>`)
        .join("");
    } else {
      el.dailyDohaMeanings.classList.add("hidden");
      el.dailyDohaMeanings.innerHTML = "";
    }
  }

  // =========================================================================
  // Routing (Hash URLs: #/, #/read/gyankand/ch-15/doha-107)
  // =========================================================================
  function updateHash(hash) {
    if (window.location.hash !== hash) {
      history.pushState(null, "", hash);
    }
  }

  function navigateToHome(push = true) {
    state.view = "home";
    el.readerView.classList.add("hidden");
    el.homeView.classList.remove("hidden");
    toggleSidebar(false);
    document.title = "શ્રી રંગ અવધૂત સાહિત્ય — Shree Rang Avdhoot Sahitya";
    if (push) updateHash("#/");
    renderHome();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function navigateToReader(bookId, sectionKey = null, anchorId = null, push = true) {
    const entry = getBookEntry(bookId) || getAvailableBooks()[0];
    if (!entry) return;

    state.view = "reader";
    el.homeView.classList.add("hidden");
    el.readerView.classList.remove("hidden");
    el.errorState.classList.add("hidden");
    el.chapterView.classList.add("hidden");
    el.chapterFooter.classList.add("hidden");
    el.loader.classList.remove("hidden");

    const hash = anchorId
      ? `#/read/${entry.id}/${sectionKey}/${anchorId}`
      : (sectionKey ? `#/read/${entry.id}/${sectionKey}` : `#/read/${entry.id}`);
    if (push) updateHash(hash);

    try {
      const data = await fetchBookData(entry.id);
      if (!state.dohaPool.length) {
        buildDohaPool();
        pickDailyDoha(false);
      }
      loadBookIntoReader(entry, data, sectionKey, anchorId);
    } catch (err) {
      console.error("Failed to load volume:", err);
      el.loader.classList.add("hidden");
      el.errorState.classList.remove("hidden");
      el.errorMessage.textContent = "આ ખંડ લોડ કરવામાં મુશ્કેલી આવી. કૃપા કરીને થોડી વાર પછી ફરી પ્રયાસ કરો.";
    }
  }

  function parseRouteFromHash() {
    const raw = (window.location.hash || "").replace(/^#/, "");
    if (!raw || raw === "/" || raw.startsWith("/#")) {
      return { view: "home" };
    }
    // Ignore pure in-page anchors on home (#granths, #daily-doha, etc.)
    if (!raw.startsWith("/read/")) {
      return { view: "home", anchor: raw.replace(/^\//, "") };
    }
    const parts = raw.split("/").filter(Boolean);
    return {
      view: "reader",
      bookId: parts[1],
      sectionKey: parts[2] || null,
      anchorId: parts[3] || null
    };
  }

  function syncRoute() {
    const route = parseRouteFromHash();
    if (route.view === "reader" && route.bookId) {
      navigateToReader(route.bookId, route.sectionKey, route.anchorId, false);
    } else {
      navigateToHome(false);
      if (route.anchor) {
        requestAnimationFrame(() => {
          const target = document.getElementById(route.anchor);
          if (target) target.scrollIntoView({ behavior: "smooth" });
        });
      }
    }
  }

  // =========================================================================
  // Reader Rendering
  // =========================================================================
  function loadBookIntoReader(entry, data, requestedSectionKey = null, anchorId = null) {
    state.activeBookId = entry.id;
    state.bookData = data;
    state.sections = buildSections(data);
    state.tocFilter = "";
    el.tocFilterInput.value = "";

    el.bookTitleSidebar.textContent = entry.series || data.metadata?.granth || entry.title;
    el.bookSubtitleSidebar.textContent = [
      entry.part_title,
      entry.chapters_count ? `${toGujDigits(entry.chapters_count)} અધ્યાય` : ""
    ].filter(Boolean).join(" · ");

    document.title = `${entry.title} — શ્રી રંગ અવધૂત સાહિત્ય`;

    const available = getAvailableBooks();
    if (available.length > 1) {
      el.bookSelectorBox.classList.remove("hidden");
      el.bookSelect.innerHTML = "";
      available.forEach((b) => {
        const opt = document.createElement("option");
        opt.value = b.id;
        opt.textContent = b.title;
        if (b.id === entry.id) opt.selected = true;
        el.bookSelect.appendChild(opt);
      });
    } else {
      el.bookSelectorBox.classList.add("hidden");
    }

    renderBookmarks();

    let startIdx = state.sections.findIndex((s) => s.kind === "chapter");
    if (startIdx < 0) startIdx = 0;

    if (requestedSectionKey) {
      const idx = state.sections.findIndex((s) => s.key === requestedSectionKey);
      if (idx >= 0) startIdx = idx;
    } else if (state.lastPosition && state.lastPosition.bookId === entry.id) {
      const idx = state.sections.findIndex((s) => s.key === state.lastPosition.sectionKey);
      if (idx >= 0) startIdx = idx;
    }

    openSection(startIdx, anchorId, false);
  }

  function renderTOC() {
    el.tocPanel.innerHTML = "";
    const rawFilter = state.tocFilter.trim();
    const filterQ = toAsciiDigits(rawFilter).toLowerCase();
    const filterIsLatin = filterQ && !hasNonAsciiScript(rawFilter);
    const filterCompact = filterIsLatin ? latinCompactKey(filterQ) : "";
    const filterPhonetic = filterIsLatin ? phoneticKey(filterQ) : "";
    const filterPhoneticStrict = filterIsLatin ? phoneticKey(filterQ, true) : "";
    const visitedSet = new Set(state.visited[state.activeBookId] || []);

    const matches = (s) => {
      if (!filterQ) return true;
      const numMatch = s.adhyay && (String(s.adhyay) === filterQ || toGujDigits(s.adhyay) === rawFilter);
      if (numMatch) return true;
      if (s.label.toLowerCase().includes(filterQ)) return true;
      if (filterIsLatin && filterPhonetic.length >= 2) {
        if (!s._latinCompact) {
          s._latinCompact = latinCompactKey(s.label);
          s._phonetic = phoneticKey(s.label);
          s._phoneticStrict = phoneticKey(s.label, true);
        }
        return (
          s._latinCompact.includes(filterCompact) ||
          (filterPhoneticStrict && s._phoneticStrict.includes(filterPhoneticStrict)) ||
          s._phonetic.includes(filterPhonetic)
        );
      }
      return false;
    };

    const fm = state.sections.filter((s) => s.kind === "front" && matches(s));
    const ch = state.sections.filter((s) => s.kind === "chapter" && matches(s));
    const cm = state.sections.filter((s) => s.kind === "closing" && matches(s));

    if (!fm.length && !ch.length && !cm.length) {
      const empty = document.createElement("p");
      empty.style.padding = "18px 12px";
      empty.style.fontSize = "13px";
      empty.style.color = "var(--text-faint)";
      empty.textContent = "કોઈ અધ્યાય મળ્યો નથી.";
      el.tocPanel.appendChild(empty);
      return;
    }

    if (fm.length) {
      const lbl = document.createElement("div");
      lbl.className = "toc-group-label";
      lbl.textContent = "પૂર્વ વિભાગ";
      el.tocPanel.appendChild(lbl);
      fm.forEach((s) => el.tocPanel.appendChild(createTocItem(s, visitedSet)));
    }
    if (ch.length) {
      const lbl = document.createElement("div");
      lbl.className = "toc-group-label";
      lbl.textContent = "અધ્યાયો";
      el.tocPanel.appendChild(lbl);
      ch.forEach((s) => el.tocPanel.appendChild(createTocItem(s, visitedSet)));
    }
    if (cm.length) {
      const lbl = document.createElement("div");
      lbl.className = "toc-group-label";
      lbl.textContent = "સમાપન";
      el.tocPanel.appendChild(lbl);
      cm.forEach((s) => el.tocPanel.appendChild(createTocItem(s, visitedSet)));
    }
  }

  function createTocItem(section, visitedSet) {
    const idx = state.sections.indexOf(section);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `toc-item${idx === state.activeSectionIdx ? " active" : ""}`;
    const visitedMark = visitedSet.has(section.key) && idx !== state.activeSectionIdx ? "✓ " : "";
    btn.innerHTML = `
      <span class="toc-item-label">${escapeHtml(section.label)}</span>
      <span class="toc-item-meta">${escapeHtml(visitedMark + section.meta)}</span>
    `;
    btn.addEventListener("click", () => {
      openSection(idx);
      if (isMobile()) toggleSidebar(false);
    });
    return btn;
  }

  function bookmarkId(bookId, sectionKey, dohaNum) {
    return `${bookId}::${sectionKey}::${dohaNum}`;
  }

  function isBookmarked(sectionKey, dohaNum) {
    return state.bookmarks.some((b) => b.id === bookmarkId(state.activeBookId, sectionKey, dohaNum));
  }

  function toggleBookmark(sectionIdx, sectionKey, dohaNum, preview) {
    const id = bookmarkId(state.activeBookId, sectionKey, dohaNum);
    const existing = state.bookmarks.findIndex((b) => b.id === id);
    if (existing >= 0) {
      state.bookmarks.splice(existing, 1);
      showToast("બુકમાર્ક દૂર થયું");
    } else {
      const entry = getBookEntry(state.activeBookId);
      state.bookmarks.unshift({
        id,
        bookId: state.activeBookId,
        bookTitle: entry?.title || state.activeBookId,
        sectionIdx,
        sectionKey,
        dohaNum,
        label: `${entry?.part_title ? entry.part_title + " · " : ""}${state.sections[sectionIdx]?.label || ""} · દોહા ${toGujDigits(dohaNum)}`,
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
    el.bookmarkCount.textContent = toGujDigits(list.length);
    el.bookmarksPanel.innerHTML = "";
    if (!list.length) {
      const p = document.createElement("p");
      p.style.padding = "18px 12px";
      p.style.fontSize = "13px";
      p.style.lineHeight = "1.6";
      p.style.color = "var(--text-faint)";
      p.textContent = "કોઈ બુકમાર્ક નથી. કોઈપણ દોહાની બાજુમાં બુકમાર્ક ચિહ્ન પર ક્લિક કરો.";
      el.bookmarksPanel.appendChild(p);
      return;
    }
    list.forEach((bm) => {
      const row = document.createElement("div");
      row.className = "bookmark-row";
      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "bookmark-jump";
      jump.innerHTML = `<strong>${escapeHtml(bm.label)}</strong><span>${escapeHtml(bm.preview)}</span>`;
      jump.addEventListener("click", () => {
        const sIdx = state.sections.findIndex((s) => s.key === bm.sectionKey);
        if (sIdx >= 0) {
          openSection(sIdx, `doha-${bm.dohaNum}`);
          if (isMobile()) toggleSidebar(false);
        }
      });
      const del = document.createElement("button");
      del.type = "button";
      del.className = "doha-action-btn";
      del.title = "બુકમાર્ક દૂર કરો";
      del.setAttribute("aria-label", "Remove bookmark");
      del.innerHTML = ICONS.close;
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

  function openSection(idx, anchorId = null, updateUrl = true) {
    if (idx < 0 || idx >= state.sections.length) return;
    state.activeSectionIdx = idx;
    const section = state.sections[idx];

    state.lastPosition = {
      bookId: state.activeBookId,
      sectionKey: section.key,
      sectionLabel: section.label
    };
    localStorage.setItem(STORAGE_KEYS.lastPosition, JSON.stringify(state.lastPosition));
    markVisited(state.activeBookId, section.key);

    if (updateUrl) {
      const hash = anchorId
        ? `#/read/${state.activeBookId}/${section.key}/${anchorId}`
        : `#/read/${state.activeBookId}/${section.key}`;
      history.replaceState(null, "", hash);
    }

    renderSection(idx, true, anchorId);
    renderTOC();
    const activeBtn = el.tocPanel.querySelector(".toc-item.active");
    if (activeBtn) activeBtn.scrollIntoView({ block: "nearest" });
  }

  function renderFootnotes(footnotes, extraClass = "") {
    if (!footnotes || !footnotes.length) return "";
    return `<div class="footnotes-strip${extraClass ? " " + extraClass : ""}">${footnotes
      .map((fn) => `<span class="fn-chip"><span class="fn-word">${escapeHtml(fn.word)}</span>: ${escapeHtml(fn.meaning)}</span>`)
      .join("")}</div>`;
  }

  function formatProse(text) {
    if (Array.isArray(text)) return text.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return escapeHtml(String(text || ""));
  }

  function renderContentBlock(block, section) {
    if (block.type === "doha") {
      const saved = isBookmarked(section.key, block.number);
      const linesHtml = (block.lines || []).map((l) => `<p class="doha-line">${escapeHtml(l)}</p>`).join("");
      return `
        <section class="doha-block${saved ? " has-bookmark" : ""}" id="doha-${escapeHtml(block.number)}" data-doha="${escapeHtml(block.number)}">
          <div class="doha-row">
            <div class="doha-lines">${linesHtml}</div>
            <div class="doha-side">
              <span class="doha-number">${escapeHtml(toGujDigits(block.number))}</span>
              <div class="doha-actions">
                <button type="button" class="doha-action-btn${saved ? " saved" : ""}" data-bm-doha="${escapeHtml(block.number)}" title="${saved ? "બુકમાર્ક દૂર કરો" : "બુકમાર્ક કરો"}" aria-label="Bookmark verse">${saved ? ICONS.bookmarkFilled : ICONS.bookmark}</button>
                <button type="button" class="doha-action-btn" data-copy-doha="${escapeHtml(block.number)}" title="દોહો કોપી કરો" aria-label="Copy verse">${ICONS.copy}</button>
                <button type="button" class="doha-action-btn" data-link-doha="${escapeHtml(block.number)}" title="લિંક કોપી કરો" aria-label="Copy verse link">${ICONS.link}</button>
              </div>
            </div>
          </div>
          ${renderFootnotes(block.footnotes)}
        </section>
      `;
    } else if (block.type === "shloka") {
      const lines = Array.isArray(block.lines)
        ? block.lines
        : (Array.isArray(block.text) ? block.text : String(block.text || "").split("\n"));
      return `
        <section class="poetic-card">
          ${block.title ? `<h3 class="poetic-title">${escapeHtml(block.title)}</h3>` : ""}
          <div class="poetic-lines">${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}</div>
          ${renderFootnotes(block.footnotes, "poetic-footnotes")}
        </section>
      `;
    } else if (block.type === "bhajan" || block.type === "aarti" || block.type === "geet" || block.type === "pad") {
      const bodyParts = [];
      if (block.dhruva) {
        bodyParts.push(`<div class="poetic-dhruva"><p>${escapeHtml(block.dhruva)}</p></div>`);
      }
      if (Array.isArray(block.verses) && block.verses.length) {
        bodyParts.push(
          block.verses
            .map((v) => `<div class="stotra-verse">${(v.lines || []).map((l) => `<p>${escapeHtml(l)}</p>`).join("")}</div>`)
            .join("")
        );
      } else {
        const sourceLines = Array.isArray(block.lines) && block.lines.length ? block.lines : block.text;
        const lines = Array.isArray(sourceLines) ? sourceLines : String(sourceLines || "").split("\n");
        bodyParts.push(lines.map((l) => `<p>${escapeHtml(l)}</p>`).join(""));
      }
      if (block.closing_line) {
        bodyParts.push(`<div class="poetic-closing"><p>${escapeHtml(block.closing_line)}</p></div>`);
      }
      return `
        <section class="poetic-card">
          ${block.title ? `<h3 class="poetic-title">${escapeHtml(block.title)}</h3>` : ""}
          <div class="poetic-lines">${bodyParts.join("")}</div>
          ${block.note ? `<p class="poetic-note">${escapeHtml(block.note)}</p>` : ""}
          ${renderFootnotes(block.footnotes, "poetic-footnotes")}
        </section>
      `;
    } else if (block.type === "stotra") {
      const bodyParts = [];
      if (block.dhruva) {
        bodyParts.push(`<div class="poetic-dhruva"><p>${escapeHtml(block.dhruva)}</p></div>`);
      }
      bodyParts.push(
        (block.verses || [])
          .map((v) => `<div class="stotra-verse">${(v.lines || []).map((l) => `<p>${escapeHtml(l)}</p>`).join("")}</div>`)
          .join("")
      );
      if (block.closing_line) {
        bodyParts.push(`<div class="poetic-closing"><p>${escapeHtml(block.closing_line)}</p></div>`);
      }
      return `
        <section class="poetic-card">
          ${block.title ? `<h3 class="poetic-title">${escapeHtml(block.title)}</h3>` : ""}
          <div class="poetic-lines">${bodyParts.join("")}</div>
          ${block.note ? `<p class="poetic-note">${escapeHtml(block.note)}</p>` : ""}
          ${renderFootnotes(block.footnotes, "poetic-footnotes")}
        </section>
      `;
    } else if (block.type === "note") {
      return `
        <aside class="missing-note" role="note">
          ${block.title ? `<strong>${escapeHtml(block.title)}</strong>` : ""}
          <p>${escapeHtml(block.text || "")}</p>
        </aside>
      `;
    } else if (block.type === "prose") {
      const text = Array.isArray(block.text) ? block.text.join("\n") : String(block.text || "");
      return `
        <section class="prose-card prose-card-inline">
          ${block.title ? `<h3 class="poetic-title">${escapeHtml(block.title)}</h3>` : ""}
          <div class="prose-text">${formatProse(text)}</div>
        </section>
      `;
    } else if (block.type === "colophon") {
      return `<div class="colophon-block">${escapeHtml(block.text || "")}</div>`;
    }
    return "";
  }

  function renderSection(idx, shouldScroll = true, anchorId = null) {
    const section = state.sections[idx];
    if (!section || !state.bookData) return;

    el.currentSectionLabel.textContent = section.label;
    el.loader.classList.add("hidden");
    el.errorState.classList.add("hidden");
    el.chapterView.classList.remove("hidden");
    el.chapterFooter.classList.remove("hidden");

    const html = [];
    if (section.kind === "front") {
      const item = state.bookData.front_matter[section.index];
      html.push(`
        <div class="chapter-header">
          <div class="chapter-kicker">પૂર્વ વિભાગ</div>
          <h1 class="chapter-title">${escapeHtml(item.title || item.type)}</h1>
          ${item.page_numbers ? `<div class="chapter-meta">પૃષ્ઠ ${escapeHtml(item.page_numbers.map(toGujDigits).join(", "))}</div>` : ""}
        </div>
        <div class="prose-card">
          <div class="prose-text">${formatProse(item.text)}</div>
        </div>
      `);
    } else if (section.kind === "closing") {
      const items = state.bookData.closing_matter || [];
      const aartiCount = items.filter((b) => b.type === "aarti").length;
      const stotraCount = items.filter((b) => b.type === "stotra").length;
      const bhajanCount = items.filter((b) => b.type === "bhajan" || b.type === "geet" || b.type === "pad").length;
      const proseCount = items.filter((b) => b.type === "prose").length;
      const metaParts = [];
      if (aartiCount) metaParts.push(`${toGujDigits(aartiCount)} આરતી`);
      if (stotraCount) metaParts.push(`${toGujDigits(stotraCount)} સ્તોત્ર/અષ્ટક`);
      if (proseCount) metaParts.push(`${toGujDigits(proseCount)} પરિશિષ્ટ/નોંધ`);
      if (bhajanCount) metaParts.push(`${toGujDigits(bhajanCount)} ભજન/પદ`);

      html.push(`
        <div class="chapter-header">
          <div class="chapter-kicker">સમાપન</div>
          <h1 class="chapter-title">${escapeHtml(section.label)}</h1>
          ${metaParts.length ? `<div class="chapter-meta">${escapeHtml(metaParts.join(" · "))}</div>` : ""}
        </div>
      `);
      items.forEach((block) => {
        const rendered = renderContentBlock(block, section);
        if (rendered) html.push(rendered);
      });
    } else {
      const ch = state.bookData.chapters[section.index];
      const dohaCount = (ch.content || []).filter((b) => b.type === "doha").length;
      const bhajanCount = (ch.content || []).filter((b) => b.type === "bhajan" || b.type === "geet").length;
      const stotraCount = (ch.content || []).filter((b) => b.type === "stotra").length;
      const aartiCount = (ch.content || []).filter((b) => b.type === "aarti").length;
      const metaParts = [];
      if (dohaCount) {
        metaParts.push(
          ch.total_dohas && ch.total_dohas !== dohaCount
            ? `${toGujDigits(dohaCount)} / ${toGujDigits(ch.total_dohas)} દોહા`
            : `${toGujDigits(dohaCount)} દોહા`
        );
      }
      if (bhajanCount) metaParts.push(`${toGujDigits(bhajanCount)} ભજન/ગીત`);
      if (stotraCount) metaParts.push(`${toGujDigits(stotraCount)} સ્તોત્ર`);
      if (aartiCount) metaParts.push(`${toGujDigits(aartiCount)} આરતી`);

      html.push(`
        <div class="chapter-header">
          <div class="chapter-kicker">અધ્યાય ${escapeHtml(toGujDigits(ch.adhyay))}</div>
          <h1 class="chapter-title">${escapeHtml(ch.title && !String(ch.title).startsWith("અધ્યાય") ? ch.title : `અધ્યાય ${toGujDigits(ch.adhyay)}`)}</h1>
          ${metaParts.length ? `<div class="chapter-meta">${escapeHtml(metaParts.join(" · "))}</div>` : ""}
        </div>
      `);

      (ch.content || []).forEach((block) => {
        const rendered = renderContentBlock(block, section);
        if (rendered) html.push(rendered);
      });
    }

    el.chapterView.innerHTML = html.join("");

    // Bind doha actions
    const entry = getBookEntry(state.activeBookId);
    const getDohaLines = (num) => {
      const blockEl = el.chapterView.querySelector(`#doha-${CSS.escape(num)}`);
      return Array.from(blockEl?.querySelectorAll(".doha-line") || []).map((p) => p.textContent);
    };

    el.chapterView.querySelectorAll("[data-bm-doha]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const num = btn.getAttribute("data-bm-doha");
        const lines = getDohaLines(num);
        toggleBookmark(idx, section.key, num, lines[0] || "");
      });
    });

    el.chapterView.querySelectorAll("[data-copy-doha]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const num = btn.getAttribute("data-copy-doha");
        const lines = getDohaLines(num);
        const cite = `— ${entry?.title || ""} · ${section.label} · દોહા ${toGujDigits(num)}`;
        copyText(`${lines.join("\n")}\n${cite}`, "દોહો કોપી થયો");
      });
    });

    el.chapterView.querySelectorAll("[data-link-doha]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const num = btn.getAttribute("data-link-doha");
        const hash = `#/read/${state.activeBookId}/${section.key}/doha-${num}`;
        history.replaceState(null, "", hash);
        copyText(window.location.href, "દોહાની લિંક કોપી થઈ");
      });
    });

    // Previous / Next chapter footer with real names
    const prevSec = state.sections[idx - 1];
    const nextSec = state.sections[idx + 1];
    el.prevChapterBtn.disabled = !prevSec;
    el.nextChapterBtn.disabled = !nextSec;
    el.prevChapterLabel.textContent = prevSec ? prevSec.shortTitle : "";
    el.nextChapterLabel.textContent = nextSec ? nextSec.shortTitle : "";
    el.footerIndicator.textContent = `${toGujDigits(idx + 1)} / ${toGujDigits(state.sections.length)}`;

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

  function updateProgress() {
    if (state.view !== "reader") return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    el.progressBar.style.width = `${pct.toFixed(1)}%`;
  }

  // =========================================================================
  // Global Search (works from both Home and Reader views)
  // =========================================================================
  function openSearch() {
    el.searchModal.classList.remove("hidden");
    el.searchInput.focus();
    el.searchInput.select();
  }

  function closeSearch() {
    el.searchModal.classList.add("hidden");
  }

  function setSearchActive(index) {
    const items = el.searchResults.querySelectorAll(".search-hit");
    if (!items.length) return;
    state.searchActiveIdx = ((index % items.length) + items.length) % items.length;
    items.forEach((btn, i) => btn.classList.toggle("keyboard-active", i === state.searchActiveIdx));
    items[state.searchActiveIdx].scrollIntoView({ block: "nearest" });
  }

  function buildSearchIndexForBook(book) {
    const data = state.loadedData[book.id];
    if (!data || state.searchIndex[book.id]) return;

    const availableCount = getAvailableBooks().length;
    const bookPrefix = availableCount > 1 ? `${book.part_title || book.title} · ` : "";
    const entries = [];

    const addEntry = (entry) => {
      const text = entry.searchText || "";
      entries.push({
        ...entry,
        rawLower: text.toLowerCase(),
        titleLower: (entry.titleText || "").toLowerCase(),
        latinCompact: latinCompactKey(text),
        phonetic: phoneticKey(text),
        phoneticStrict: phoneticKey(text, true)
      });
    };

    // Front matter
    (data.front_matter || []).forEach((item, idx) => {
      const body = Array.isArray(item.text) ? item.text.join(" ") : String(item.text || "");
      const title = item.title || "પૂર્વ વિભાગ";
      addEntry({
        bookId: book.id,
        sectionKey: `fm-${idx}`,
        anchorId: null,
        kind: "front",
        baseScore: 72,
        where: `${bookPrefix}${title}`,
        titleText: title,
        searchText: `${title} ${body}`,
        rawBody: body,
        snippetFallback: body.slice(0, 150)
      });
    });

    // Chapters & content blocks
    (data.chapters || []).forEach((ch) => {
      const sectionKey = `ch-${ch.adhyay}`;
      const chLabel = `${bookPrefix}અધ્યાય ${toGujDigits(ch.adhyay)}`;
      const chTitle = ch.title || "અધ્યાય";

      addEntry({
        bookId: book.id,
        sectionKey,
        anchorId: null,
        kind: "chapter",
        adhyay: Number(ch.adhyay),
        baseScore: 92,
        where: `${chLabel} · ${chTitle}`,
        titleText: chTitle,
        searchText: `અધ્યાય ${ch.adhyay} ${chTitle}`,
        rawBody: chTitle,
        snippetFallback: `સીધા અધ્યાય ${toGujDigits(ch.adhyay)} પર જાઓ`
      });

      (ch.content || []).forEach((block) => {
        if (block.type === "doha") {
          const joined = (block.lines || []).join(" / ");
          const fnText = (block.footnotes || []).map((f) => `${f.word}: ${f.meaning}`).join(" ");
          addEntry({
            bookId: book.id,
            sectionKey,
            anchorId: `doha-${block.number}`,
            kind: "doha",
            adhyay: Number(ch.adhyay),
            dohaNumber: Number(block.number),
            baseScore: 80,
            where: `${chLabel} · દોહા ${toGujDigits(block.number)}`,
            titleText: "",
            searchText: `${joined} ${fnText}`,
            rawBody: joined,
            fnText,
            snippetFallback: joined
          });
        } else if (["bhajan", "geet", "aarti", "pad", "shloka"].includes(block.type)) {
          const parts = [];
          if (block.dhruva) parts.push(block.dhruva);
          if (Array.isArray(block.verses) && block.verses.length) {
            parts.push(...block.verses.flatMap((v) => v.lines || []));
          } else {
            const sourceLines = Array.isArray(block.lines) && block.lines.length ? block.lines : block.text;
            parts.push(...(Array.isArray(sourceLines) ? sourceLines : [sourceLines || ""]));
          }
          if (block.closing_line) parts.push(block.closing_line);
          const joined = parts.filter(Boolean).join(" / ");
          const fnText = (block.footnotes || []).map((f) => `${f.word}: ${f.meaning}`).join(" ");
          const noteText = block.note || "";
          const labelMap = { bhajan: "ભજન", geet: "ગીત", aarti: "આરતી", pad: "પદ", shloka: "શ્લોક" };
          const title = block.title || labelMap[block.type] || "પદ";
          addEntry({
            bookId: book.id,
            sectionKey,
            anchorId: null,
            kind: "poetic",
            baseScore: 82,
            where: `${chLabel} · ${title}`,
            titleText: title,
            searchText: `${title} ${joined} ${fnText} ${noteText}`,
            rawBody: joined,
            fnText,
            snippetFallback: joined.slice(0, 160)
          });
        } else if (block.type === "stotra") {
          const parts = [];
          if (block.dhruva) parts.push(block.dhruva);
          parts.push(...(block.verses || []).flatMap((v) => v.lines || []));
          if (block.closing_line) parts.push(block.closing_line);
          const joined = parts.filter(Boolean).join(" / ");
          const fnText = (block.footnotes || []).map((f) => `${f.word}: ${f.meaning}`).join(" ");
          const noteText = block.note || "";
          const title = block.title || "સ્તોત્ર";
          addEntry({
            bookId: book.id,
            sectionKey,
            anchorId: null,
            kind: "stotra",
            baseScore: 82,
            where: `${chLabel} · ${title}`,
            titleText: title,
            searchText: `${title} ${joined} ${fnText} ${noteText}`,
            rawBody: joined,
            fnText,
            snippetFallback: joined.slice(0, 160)
          });
        } else if (block.type === "prose" || block.type === "colophon") {
          const joined = (Array.isArray(block.text) ? block.text : [block.text || ""]).join(" ");
          const title = block.title || (block.type === "colophon" ? "સમાપ્તિ" : "નોંધ");
          addEntry({
            bookId: book.id,
            sectionKey,
            anchorId: null,
            kind: block.type,
            baseScore: block.type === "colophon" ? 30 : 68,
            where: `${chLabel} · ${title}`,
            titleText: title,
            searchText: `${title} ${joined}`,
            rawBody: joined,
            snippetFallback: joined.slice(0, 160)
          });
        }
      });
    });

    // Closing matter (aartis, ashtakam, closing prose)
    if (Array.isArray(data.closing_matter) && data.closing_matter.length > 0) {
      const closingLabel = `${bookPrefix}સમાપન`;
      data.closing_matter.forEach((block) => {
        if (["bhajan", "geet", "aarti", "pad", "shloka"].includes(block.type)) {
          const parts = [];
          if (block.dhruva) parts.push(block.dhruva);
          if (Array.isArray(block.verses) && block.verses.length) {
            parts.push(...block.verses.flatMap((v) => v.lines || []));
          } else {
            const sourceLines = Array.isArray(block.lines) && block.lines.length ? block.lines : block.text;
            parts.push(...(Array.isArray(sourceLines) ? sourceLines : [sourceLines || ""]));
          }
          if (block.closing_line) parts.push(block.closing_line);
          const joined = parts.filter(Boolean).join(" / ");
          const fnText = (block.footnotes || []).map((f) => `${f.word}: ${f.meaning}`).join(" ");
          const noteText = block.note || "";
          const labelMap = { bhajan: "ભજન", geet: "ગીત", aarti: "આરતી", pad: "પદ", shloka: "શ્લોક" };
          const title = block.title || labelMap[block.type] || "પદ";
          addEntry({
            bookId: book.id,
            sectionKey: "closing-0",
            anchorId: null,
            kind: "poetic",
            baseScore: 84,
            where: `${closingLabel} · ${title}`,
            titleText: title,
            searchText: `${title} ${joined} ${fnText} ${noteText}`,
            rawBody: joined,
            fnText,
            snippetFallback: joined.slice(0, 160)
          });
        } else if (block.type === "stotra") {
          const parts = [];
          if (block.dhruva) parts.push(block.dhruva);
          parts.push(...(block.verses || []).flatMap((v) => v.lines || []));
          if (block.closing_line) parts.push(block.closing_line);
          const joined = parts.filter(Boolean).join(" / ");
          const fnText = (block.footnotes || []).map((f) => `${f.word}: ${f.meaning}`).join(" ");
          const noteText = block.note || "";
          const title = block.title || "સ્તોત્ર";
          addEntry({
            bookId: book.id,
            sectionKey: "closing-0",
            anchorId: null,
            kind: "stotra",
            baseScore: 84,
            where: `${closingLabel} · ${title}`,
            titleText: title,
            searchText: `${title} ${joined} ${fnText} ${noteText}`,
            rawBody: joined,
            fnText,
            snippetFallback: joined.slice(0, 160)
          });
        } else if (block.type === "prose") {
          const joined = (Array.isArray(block.text) ? block.text : [block.text || ""]).join(" ");
          const title = block.title || "નોંધ";
          addEntry({
            bookId: book.id,
            sectionKey: "closing-0",
            anchorId: null,
            kind: "prose",
            baseScore: 68,
            where: `${closingLabel} · ${title}`,
            titleText: title,
            searchText: `${title} ${joined}`,
            rawBody: joined,
            snippetFallback: joined.slice(0, 160)
          });
        }
      });
    }

    state.searchIndex[book.id] = entries;
  }

  function runSearch(rawQuery) {
    const q = rawQuery.trim();
    el.searchResults.innerHTML = "";
    state.searchHits = [];
    state.searchActiveIdx = -1;

    if (!q) {
      el.searchMeta.textContent = "ગુજરાતી અથવા English ઉચ્ચારમાં શબ્દ, અધ્યાય કે દોહા નંબર લખો.";
      return;
    }

    const qAscii = toAsciiDigits(q);
    const qLower = q.toLowerCase();
    const qIsLatin = !hasNonAsciiScript(q);
    const qCompact = qIsLatin ? latinCompactKey(qAscii) : "";
    const qPhonetic = qIsLatin ? phoneticKey(qAscii) : "";
    const qPhoneticStrict = qIsLatin ? phoneticKey(qAscii, true) : "";
    const refMatch = qAscii.match(/^(\d+)\s*[:.]\s*(\d+)$/);
    const numOnlyMatch = qAscii.match(/^(\d+)$/);
    const canPhonetic = qIsLatin && !refMatch && !numOnlyMatch && qPhonetic.length >= 2;

    if (qIsLatin && !refMatch && !numOnlyMatch && qCompact.length < 2) {
      el.searchMeta.textContent = "શોધવા માટે ઓછામાં ઓછા ૨ અક્ષર લખો.";
      return;
    }

    const ranked = [];
    let usedPhonetic = false;
    const MAX_HITS = 80;

    // 1. Search catalog books/volumes (available volumes jump right into reader)
    state.books.forEach((book) => {
      const isAvailable = book.status !== "coming_soon" && !!book.path;
      if (!isAvailable) return;
      const haystack = [book.series, book.series_en, book.part_title, book.part_title_en, book.title, book.author, book.summary]
        .filter(Boolean)
        .join(" ");
      const exact = haystack.toLowerCase().includes(qLower);
      const compactHit = qIsLatin && qCompact.length >= 2 && latinCompactKey(haystack).includes(qCompact);
      const phoneticHit = canPhonetic && phoneticKey(haystack).includes(qPhonetic);
      if (exact || compactHit || phoneticHit) {
        if (!exact && (compactHit || phoneticHit)) usedPhonetic = true;
        ranked.push({
          score: exact ? 110 : (compactHit ? 106 : 102),
          bookId: book.id,
          sectionKey: null,
          anchorId: null,
          kind: "book",
          where: `${book.series || book.title} · ${book.part_title || "ગ્રંથ"}`,
          snippet: book.summary || `ખોલીને વાંચો: ${book.title}`
        });
      }
    });

    // 2. Ensure indexes exist & search pre-indexed book entries
    getAvailableBooks().forEach((book) => {
      if (!state.loadedData[book.id]) return;
      if (!state.searchIndex[book.id]) buildSearchIndexForBook(book);
      const entries = state.searchIndex[book.id] || [];

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        let score = 0;
        let snippet = entry.snippetFallback;

        if (refMatch && entry.kind === "doha" && entry.adhyay === Number(refMatch[1]) && entry.dohaNumber === Number(refMatch[2])) {
          score = 120;
        } else if (numOnlyMatch) {
          const n = Number(numOnlyMatch[1]);
          if (entry.kind === "chapter" && entry.adhyay === n) score = 115;
          else if (entry.kind === "doha" && entry.dohaNumber === n) score = 85;
        } else {
          const exactRaw = entry.rawLower.includes(qLower);
          if (exactRaw) {
            score = entry.baseScore + (entry.titleLower.includes(qLower) ? 14 : 6);
            if (entry.kind === "front") {
              const pos = entry.rawBody.toLowerCase().indexOf(qLower);
              const start = Math.max(0, pos - 36);
              snippet = pos >= 0 ? entry.rawBody.slice(start, start + 150) : entry.snippetFallback;
            } else if (entry.fnText && !entry.rawBody.toLowerCase().includes(qLower) && entry.fnText.toLowerCase().includes(qLower)) {
              snippet = entry.fnText.slice(0, 160);
            }
          } else if (canPhonetic) {
            const compactMatch = qCompact.length >= 2 && entry.latinCompact.includes(qCompact);
            const strictMatch = qPhoneticStrict.length >= 2 && entry.phoneticStrict.includes(qPhoneticStrict);
            const phoneticMatch = entry.phonetic.includes(qPhonetic);
            if (compactMatch || strictMatch || phoneticMatch) {
              usedPhonetic = true;
              const bonus = compactMatch ? 12 : (strictMatch ? 6 : 0);
              score = entry.baseScore - 15 + bonus;
              if (entry.kind === "front") {
                snippet = entry.rawBody.slice(0, 150);
              }
            }
          }
        }

        if (score > 0) {
          ranked.push({
            score,
            bookId: entry.bookId,
            sectionKey: entry.sectionKey,
            anchorId: entry.anchorId,
            kind: entry.kind,
            where: entry.where,
            snippet
          });
        }
      }
    });

    // Sort highest relevance first, then cap repetitive colophons so verses lead
    ranked.sort((a, b) => b.score - a.score);
    const hasNonColophon = ranked.some((r) => r.kind !== "colophon");
    const filtered = [];
    let colophonCount = 0;
    for (const item of ranked) {
      if (item.kind === "colophon" && hasNonColophon) {
        if (colophonCount >= 3) continue;
        colophonCount++;
      }
      filtered.push(item);
      if (filtered.length >= MAX_HITS) break;
    }

    state.searchHits = filtered;
    const totalShown = state.searchHits.length;
    const phoneticTag = usedPhonetic ? " · English ઉચ્ચાર આધારિત" : "";
    el.searchMeta.textContent = ranked.length > MAX_HITS
      ? `પ્રથમ ${toGujDigits(MAX_HITS)}+ પરિણામો દર્શાવ્યા છે${phoneticTag}.`
      : `${toGujDigits(totalShown)} પરિણામ${totalShown === 1 ? "" : "ો"} મળ્યા${phoneticTag}.`;

    const escapedRegex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    state.searchHits.forEach((hit, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "search-hit";
      const safeSnippet = qIsLatin
        ? escapeHtml(hit.snippet)
        : escapeHtml(hit.snippet).replace(escapedRegex, (m) => `<mark>${m}</mark>`);
      btn.innerHTML = `<div class="search-hit-where">${escapeHtml(hit.where)}</div><div class="search-hit-snippet">${safeSnippet}</div>`;
      btn.addEventListener("click", () => {
        closeSearch();
        navigateToReader(hit.bookId, hit.sectionKey, hit.anchorId);
      });
      el.searchResults.appendChild(btn);
      if (i === 0) state.searchActiveIdx = -1;
    });
  }

  // =========================================================================
  // Event Binding
  // =========================================================================
  function initEvents() {
    // Home smooth anchor navigation
    document.querySelectorAll("[data-scroll]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const id = link.getAttribute("data-scroll");
        const target = document.getElementById(id);
        if (target) target.scrollIntoView({ behavior: "smooth" });
      });
    });

    const handleContinue = () => {
      const available = getAvailableBooks();
      if (state.lastPosition && available.some((b) => b.id === state.lastPosition.bookId)) {
        navigateToReader(state.lastPosition.bookId, state.lastPosition.sectionKey);
      } else if (available[0]) {
        navigateToReader(available[0].id);
      }
    };

    el.homeContinueBtn.addEventListener("click", handleContinue);
    el.heroReadBtn.addEventListener("click", handleContinue);
    el.heroSearchBtn.addEventListener("click", openSearch);

    // Daily doha controls
    el.dailyReadBtn.addEventListener("click", () => {
      if (!state.currentDailyDoha) return;
      navigateToReader(
        state.currentDailyDoha.bookId,
        state.currentDailyDoha.sectionKey,
        `doha-${state.currentDailyDoha.number}`
      );
    });
    el.dailyNextBtn.addEventListener("click", () => pickDailyDoha(true));
    el.dailyCopyBtn.addEventListener("click", () => {
      if (!state.currentDailyDoha) return;
      const d = state.currentDailyDoha;
      copyText(`${d.lines.join("\n")}\n— ${d.bookLabel} · અધ્યાય ${toGujDigits(d.adhyay)} · દોહા ${toGujDigits(d.number)}`, "દોહો કોપી થયો");
    });

    // Home theme segmented switcher
    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.setTheme);
        showToast(`થીમ: ${THEME_LABELS[state.theme]}`);
      });
    });

    // Reader navigation controls
    el.backToHomeBtn.addEventListener("click", () => navigateToHome(true));
    el.topbarHomeBtn.addEventListener("click", () => navigateToHome(true));
    el.errorHomeBtn.addEventListener("click", () => navigateToHome(true));

    el.menuBtn.addEventListener("click", () => {
      if (isMobile()) {
        toggleSidebar(true);
      } else {
        state.focusMode = !state.focusMode;
        el.readerView.classList.toggle("focus-mode", state.focusMode);
      }
    });
    el.closeSidebarBtn.addEventListener("click", () => toggleSidebar(false));
    el.sidebarBackdrop.addEventListener("click", () => toggleSidebar(false));

    el.bookSelect.addEventListener("change", (e) => navigateToReader(e.target.value));

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll(".tab-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-selected", String(b === btn));
        });
        el.tocPanel.classList.toggle("hidden", tab !== "toc");
        el.tocFilterWrap.classList.toggle("hidden", tab !== "toc");
        el.bookmarksPanel.classList.toggle("hidden", tab !== "bookmarks");
      });
    });

    el.tocFilterInput.addEventListener("input", (e) => {
      state.tocFilter = e.target.value;
      renderTOC();
    });

    el.footnotesToggleBtn.addEventListener("click", () => applyFootnotesToggle(!state.showFootnotes));
    el.fontDecBtn.addEventListener("click", () => applyFontSize(state.fontSize - 2));
    el.fontIncBtn.addEventListener("click", () => applyFontSize(state.fontSize + 2));
    el.themeToggleBtn.addEventListener("click", () => {
      const next = THEMES[(THEMES.indexOf(state.theme) + 1) % THEMES.length];
      applyTheme(next);
      showToast(`થીમ: ${THEME_LABELS[next]}`);
    });

    el.prevChapterBtn.addEventListener("click", () => openSection(state.activeSectionIdx - 1));
    el.nextChapterBtn.addEventListener("click", () => openSection(state.activeSectionIdx + 1));

    // Search modal events
    el.searchOpenBtn.addEventListener("click", openSearch);
    el.searchBackdrop.addEventListener("click", closeSearch);
    el.searchCloseBtn.addEventListener("click", closeSearch);
    el.searchInput.addEventListener("input", (e) => runSearch(e.target.value));
    el.searchInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSearchActive(state.searchActiveIdx + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSearchActive(state.searchActiveIdx - 1);
      } else if (e.key === "Enter" && state.searchHits.length) {
        e.preventDefault();
        const hit = state.searchHits[state.searchActiveIdx >= 0 ? state.searchActiveIdx : 0];
        closeSearch();
        navigateToReader(hit.bookId, hit.sectionKey, hit.anchorId);
      }
    });

    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("hashchange", syncRoute);

    window.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "Escape") {
        closeSearch();
        toggleSidebar(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
        return;
      }
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "/") {
        e.preventDefault();
        openSearch();
      } else if (state.view === "reader") {
        if (e.key === "ArrowLeft" && state.activeSectionIdx > 0) {
          openSection(state.activeSectionIdx - 1);
        } else if (e.key === "ArrowRight" && state.activeSectionIdx < state.sections.length - 1) {
          openSection(state.activeSectionIdx + 1);
        } else if (e.key.toLowerCase() === "b" && !isMobile()) {
          state.focusMode = !state.focusMode;
          el.readerView.classList.toggle("focus-mode", state.focusMode);
        }
      }
    });
  }

  async function boot() {
    hydrateIcons();
    applyTheme(state.theme);
    applyFontSize(state.fontSize);
    applyFootnotesToggle(state.showFootnotes);
    initEvents();

    try {
      const res = await fetch("/data/books.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.books = await res.json();
      renderHome();
      syncRoute();

      // Preload available volumes in background for Daily Doha & instant Home search
      const available = getAvailableBooks();
      await Promise.all(available.map((b) => fetchBookData(b.id).catch(() => null)));
      available.forEach((b) => buildSearchIndexForBook(b));
      buildDohaPool();
      pickDailyDoha(false);
    } catch (err) {
      console.error("Failed to initialize sahitya catalog:", err);
      el.dailyDohaLines.textContent = "હાલમાં સામગ્રી લોડ થઈ શકી નથી.";
    }
  }

  boot();
})();
