/*
   MODULE: ĐỌC SÁCH ĐỈNH CAO (E-READER PRO)
   - 2 Nguồn: Kho mặc định (Drive Admin) & Drive cá nhân (OAuth2 ThuVienSach)
   - Đọc đa định dạng: EPUB, PDF, DOCX, TXT, MD, HTML, FB2
   - Đề xuất tự động Convert PDF/DOCX sang EPUB & lưu trực tiếp lên Drive cá nhân
   - Highlight 4 màu + Ghi chú, Bookmark, Mục lục, Tìm kiếm, Nghe sách (TTS), 5 chế độ E-Ink/Dark/Sepia
   - Lưu vị trí đọc & đồng bộ Cloud lên sheet DocSach_User
*/
((context) => {
    // ⚠️ DÁN LINK WEB APP GAS ĐỌC SÁCH VÀO ĐÂY:
    const READER_API_URL = 'https://script.google.com/macros/s/AKfycbwe_cQzYf8YA0qlZDNqII1kMj4PM37nxA1URQINWqZCEtdGm_5ya4sgdFUztHnzpO4q/exec';

    const { UI } = context;

    const getUserId = () => {
        if (window.GLOBAL_AUTH && window.GLOBAL_AUTH.currentUserData) {
            return String(window.GLOBAL_AUTH.currentUserData.user || '').trim();
        }
        try {
            const auth = JSON.parse(sessionStorage.getItem('UHWOA_AUTH') || 'null');
            if (auth && auth.userBI) return String(auth.userBI).trim();
        } catch (e) {}
        if (context && context.AUTH_STATE && context.AUTH_STATE.userName && context.AUTH_STATE.userName !== '---') {
            return String(context.AUTH_STATE.userName).trim();
        }
        return 'guest_local';
    };

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const escapeXml = (str) => escapeHtml(str);

    const loadScript = (src) => new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });

    const ensureEpubLibs = async () => {
        if (typeof window.JSZip === 'undefined') {
            await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
        }
        if (typeof window.ePub === 'undefined') {
            await loadScript('https://cdn.jsdelivr.net/npm/epubjs@0.3.93/dist/epub.min.js');
        }
    };

    const ensurePdfLib = async () => {
        if (typeof window.pdfjsLib === 'undefined') {
            await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
            if (window.pdfjsLib) {
                window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            }
        }
    };

    const ensureMammothLib = async () => {
        if (typeof window.mammoth === 'undefined') {
            await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
        }
    };

    const THEMES = {
        light:  { name: 'Trắng sáng',   bg: '#ffffff', text: '#1e293b', link: '#0284c7', border: '#e2e8f0', filter: 'none' },
        sepia:  { name: 'Giấy sách',    bg: '#f5ecd9', text: '#433422', link: '#8b4513', border: '#dfd0b4', filter: 'sepia(0.28) contrast(0.97)' },
        eink:   { name: 'E-Ink',        bg: '#eae6df', text: '#1a1a1a', link: '#333333', border: '#cfc9be', filter: 'grayscale(1) contrast(1.06) brightness(0.94)' },
        green:  { name: 'Xanh dịu mắt', bg: '#cce8cf', text: '#1e3a24', link: '#0f5132', border: '#add5b2', filter: 'hue-rotate(60deg) brightness(0.93)' },
        dark:   { name: 'Ban đêm',      bg: '#0b0e17', text: '#cbd5e1', link: '#38bdf8', border: '#1b2234', filter: 'invert(0.92) hue-rotate(180deg)' }
    };

    const HL_COLORS = [
        { key: 'yellow', hex: '#fde047', label: 'Vàng' },
        { key: 'green',  hex: '#86efac', label: 'Xanh lá' },
        { key: 'pink',   hex: '#f9a8d4', label: 'Hồng' },
        { key: 'blue',   hex: '#7dd3fc', label: 'Xanh dương' }
    ];

    const MY_CSS = `
        #ds-wrapper { display:none; position:fixed; inset:0; width:100%; height:100%; background:#07090e; z-index:2147483647; font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif; color:#cbd5e1; }
        #ds-wrapper.open { display:flex; flex-direction:column; }
        #ds-wrapper * { box-sizing:border-box; }

        /* HEADER */
        .ds-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:10px 18px; background:#0b0e17; border-bottom:1px solid #1b2234; gap:10px; flex-wrap:wrap; }
        .ds-brand { display:flex; align-items:center; gap:10px; }
        .ds-brand-icon { width:34px; height:34px; border-radius:10px; background:linear-gradient(135deg,#00f2fe,#6366f1,#f72585); display:flex; align-items:center; justify-content:center; font-size:17px; box-shadow:0 0 16px rgba(0,242,254,0.3); }
        .ds-title { font-size:16px; font-weight:800; color:#fff; }
        .ds-title span { background:linear-gradient(90deg,#00f2fe,#9d4edd,#f72585); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }

        .ds-btn { padding:7px 12px; border-radius:9px; border:1px solid #1b2234; background:#0f1420; color:#e2e8f0; font-size:12px; font-weight:700; cursor:pointer; transition:0.18s; display:inline-flex; align-items:center; gap:6px; white-space:nowrap; }
        .ds-btn:hover { border-color:#00f2fe; color:#00f2fe; }
        .ds-btn.primary { background:linear-gradient(90deg,#00f2fe,#2563eb); border-color:transparent; color:#07090e; font-weight:800; }
        .ds-btn.emerald { background:rgba(16,185,129,0.14); border-color:rgba(16,185,129,0.35); color:#10b981; }
        .ds-btn.connected { background:rgba(16,185,129,0.14); border-color:rgba(16,185,129,0.4); color:#10b981; }
        .ds-close { width:34px; height:34px; border-radius:9px; background:#0f1420; border:1px solid #1b2234; color:#94a3b8; font-size:16px; cursor:pointer; }
        .ds-close:hover { background:rgba(247,37,133,0.18); border-color:#f72585; color:#fff; }

        /* LIBRARY VIEW */
        #ds-lib-view { flex:1; min-height:0; display:flex; flex-direction:column; overflow:hidden; }
        .ds-lib-toolbar { flex-shrink:0; padding:12px 18px; background:#090c14; border-bottom:1px solid #1b2234; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; }
        .ds-lib-tabs { display:flex; gap:6px; flex-wrap:wrap; }
        .ds-lib-tab { padding:7px 12px; border-radius:9px; border:1px solid #1b2234; background:#0f1420; color:#94a3b8; font-size:12px; font-weight:700; cursor:pointer; }
        .ds-lib-tab.active { background:rgba(0,242,254,0.14); border-color:#00f2fe; color:#00f2fe; }
        .ds-input { padding:8px 12px; border-radius:9px; border:1px solid #1b2234; background:#07090e; color:#f1f5f9; font-size:12.5px; outline:none; }
        .ds-input:focus { border-color:#00f2fe; }

        .ds-stats-strip { flex-shrink:0; padding:8px 18px; background:#0b0e17; border-bottom:1px solid #1b2234; font-size:12px; color:#94a3b8; display:flex; gap:18px; flex-wrap:wrap; align-items:center; }
        .ds-stats-strip b { color:#00f2fe; }

        .ds-books-scroll { flex:1; min-height:0; overflow-y:auto; padding:18px; }
        .ds-books-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(175px, 1fr)); gap:16px; width:100%; }
        @media(max-width:540px) { .ds-books-grid { grid-template-columns:repeat(2, 1fr); gap:12px; } }

        .ds-book-card { background:#0f1420; border:1px solid #1b2234; border-radius:14px; overflow:hidden; display:flex; flex-direction:column; cursor:pointer; transition:0.2s; position:relative; }
        .ds-book-card:hover { transform:translateY(-3px); border-color:#00f2fe; box-shadow:0 10px 25px rgba(0,242,254,0.14); }
        .ds-cover-box { height:210px; width:100%; position:relative; display:flex; align-items:center; justify-content:center; padding:14px; text-align:center; overflow:hidden; background:linear-gradient(135deg,#1e293b,#0f172a); }
        .ds-cover-img { width:100%; height:100%; object-fit:cover; position:absolute; inset:0; }
        .ds-cover-fallback { font-size:13.5px; font-weight:800; color:#fff; line-height:1.4; z-index:1; text-shadow:0 2px 6px rgba(0,0,0,0.8); word-break:break-word; }
        .ds-ext-tag { position:absolute; top:8px; left:8px; z-index:2; padding:2px 7px; border-radius:6px; font-size:10px; font-weight:900; background:rgba(7,9,14,0.82); color:#00f2fe; border:1px solid rgba(0,242,254,0.35); text-transform:uppercase; }
        .ds-fav-btn { position:absolute; top:6px; right:6px; z-index:2; width:28px; height:28px; border-radius:50%; background:rgba(7,9,14,0.75); border:1px solid rgba(255,255,255,0.15); cursor:pointer; font-size:14px; display:flex; align-items:center; justify-content:center; }
        .ds-book-meta { padding:10px 12px; display:flex; flex-direction:column; gap:6px; flex:1; justify-content:space-between; }
        .ds-book-name { font-size:12.5px; font-weight:700; color:#f8fafc; line-height:1.35; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .ds-book-sub { font-size:10.5px; color:#64748b; display:flex; justify-content:space-between; align-items:center; gap:4px; }
        .ds-prog-track { width:100%; height:4px; border-radius:4px; background:#1b2234; overflow:hidden; }
        .ds-prog-fill { height:100%; background:linear-gradient(90deg,#00f2fe,#10b981); }

        /* READER VIEW */
        #ds-reader-view { display:none; flex:1; min-height:0; flex-direction:column; position:relative; overflow:hidden; }
        #ds-reader-view.active { display:flex; }

        .ds-reader-top { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:8px 14px; background:#0b0e17; border-bottom:1px solid #1b2234; gap:8px; flex-wrap:wrap; z-index:20; }
        .ds-reader-title { font-size:13px; font-weight:800; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1; min-width:120px; }
        .ds-reader-tools { display:flex; gap:6px; flex-wrap:wrap; align-items:center; }

        .ds-convert-banner { flex-shrink:0; display:none; justify-content:space-between; align-items:center; gap:10px; padding:9px 16px; background:linear-gradient(90deg,rgba(245,158,11,0.16),rgba(0,242,254,0.12)); border-bottom:1px solid rgba(245,158,11,0.35); flex-wrap:wrap; font-size:12.5px; }
        .ds-convert-banner.show { display:flex; }

        .ds-tts-bar { flex-shrink:0; display:none; justify-content:center; align-items:center; gap:10px; padding:8px 14px; background:#0f1420; border-bottom:1px solid #1b2234; flex-wrap:wrap; font-size:12px; }
        .ds-tts-bar.show { display:flex; }

        .ds-reader-stage { flex:1; min-height:0; position:relative; width:100%; overflow:hidden; display:flex; justify-content:center; align-items:stretch; }
        #ds-epub-area { width:100%; height:100%; position:relative; }
        #ds-epub-nav-prev, #ds-epub-nav-next { position:absolute; top:0; bottom:0; width:44px; background:transparent; border:none; color:rgba(148,163,184,0.35); font-size:22px; cursor:pointer; z-index:5; transition:0.15s; }
        #ds-epub-nav-prev { left:0; } #ds-epub-nav-next { right:0; }
        #ds-epub-nav-prev:hover, #ds-epub-nav-next:hover { background:rgba(0,242,254,0.08); color:#00f2fe; }

        #ds-pdf-area { width:100%; height:100%; overflow:auto; padding:16px; display:none; flex-direction:column; align-items:center; gap:12px; }
        #ds-docx-area { width:100%; height:100%; overflow-y:auto; padding:26px 8%; display:none; line-height:1.75; }
        #ds-docx-area img { height:auto; border-radius:8px; }

        .ds-warmth-overlay { position:absolute; inset:0; pointer-events:none; z-index:15; background:rgba(255,147,41,0); transition:0.15s; }

        .ds-reader-bottom { flex-shrink:0; display:flex; align-items:center; gap:12px; padding:8px 16px; background:#0b0e17; border-top:1px solid #1b2234; font-size:12px; z-index:20; }
        .ds-scrubber { flex:1; accent-color:#00f2fe; cursor:pointer; }

        /* SIDEBAR DRAWER (TOC / BOOKMARKS / HIGHLIGHTS / SEARCH) */
        #ds-drawer { display:none; position:absolute; top:0; right:0; bottom:0; width:360px; background:#0b0e17; border-left:1px solid #1b2234; z-index:30; flex-direction:column; box-shadow:-15px 0 40px rgba(0,0,0,0.7); }
        @media(max-width:500px) { #ds-drawer { width:100%; } }
        #ds-drawer.open { display:flex; }
        .ds-drawer-tabs { display:flex; border-bottom:1px solid #1b2234; background:#0f1420; }
        .ds-drawer-tab { flex:1; padding:10px 4px; border:none; background:transparent; color:#94a3b8; font-size:11.5px; font-weight:700; cursor:pointer; border-bottom:2px solid transparent; }
        .ds-drawer-tab.active { color:#00f2fe; border-bottom-color:#00f2fe; }
        .ds-drawer-body { flex:1; min-height:0; overflow-y:auto; padding:12px; }
        .ds-drawer-item { padding:10px; border-radius:9px; border:1px solid #1b2234; background:#0f1420; margin-bottom:8px; cursor:pointer; font-size:12.5px; }
        .ds-drawer-item:hover { border-color:#00f2fe; }

        /* APPEARANCE POPOVER */
        #ds-appear-panel { display:none; position:absolute; top:48px; right:14px; width:320px; background:#0f1420; border:1px solid rgba(0,242,254,0.35); border-radius:14px; padding:16px; z-index:35; box-shadow:0 20px 50px rgba(0,0,0,0.75); }
        #ds-appear-panel.open { display:block; }
        .ds-theme-grid { display:grid; grid-template-columns:repeat(5, 1fr); gap:6px; margin:8px 0 14px; }
        .ds-theme-dot { height:34px; border-radius:8px; border:2px solid transparent; cursor:pointer; font-size:10px; font-weight:800; display:flex; align-items:center; justify-content:center; }
        .ds-theme-dot.active { border-color:#00f2fe; box-shadow:0 0 10px rgba(0,242,254,0.45); }

        /* HIGHLIGHT SELECTION POPOVER */
        #ds-sel-popover { display:none; position:fixed; z-index:2147483655; background:#0f1420; border:1px solid #00f2fe; border-radius:12px; padding:8px 10px; box-shadow:0 12px 30px rgba(0,0,0,0.75); align-items:center; gap:8px; flex-wrap:wrap; }
        #ds-sel-popover.open { display:flex; }
        .ds-hl-dot { width:22px; height:22px; border-radius:50%; border:2px solid #fff; cursor:pointer; transition:0.15s; }
        .ds-hl-dot:hover { transform:scale(1.18); }

        /* LOADING OVERLAY */
        #ds-loading { display:none; position:fixed; inset:0; background:rgba(7,9,14,0.86); backdrop-filter:blur(6px); z-index:2147483660; justify-content:center; align-items:center; flex-direction:column; color:#fff; padding:20px; text-align:center; }
        #ds-loading.open { display:flex; }
        .ds-spinner { border:4px solid #1b2234; border-top:4px solid #00f2fe; border-radius:50%; width:40px; height:40px; animation:ds-spin 1s linear infinite; margin-bottom:12px; }
        @keyframes ds-spin { 100% { transform:rotate(360deg); } }
    `;

    const state = {
        userId: 'guest_local',
        libTab: 'all', // all | default | personal | reading | fav
        searchQuery: '',
        defaultBooks: [],
        personalBooks: [],
        personalFolderId: '',
        userState: {
            favorites: [],
            progress: {},
            highlights: {},
            bookmarks: {},
            stats: { totalMinutes: 0, streakDays: 0, lastReadDate: '', completedIds: [] }
        },
        prefs: {
            theme: 'sepia',
            fontFamily: 'Georgia, serif',
            fontSize: 18,
            lineHeight: 1.65,
            flow: 'paginated', // paginated | scrolled
            warmth: 0
        },
        currentBook: null, // { id, name, ext, source, rawBuffer }
        epubBook: null,
        epubRendition: null,
        epubToc: [],
        currentCfi: '',
        currentPct: 0,
        pdfDoc: null,
        pdfPage: 1,
        pdfScale: 1.3,
        docxHtml: '',
        drawerTab: 'toc',
        selectionPending: null,
        readTimer: null,
        ttsSpeaking: false,
        ttsRate: 1.0
    };

    const getPrefsKey = () => `ds_reader_prefs_${state.userId}`;
    const getLocalStateKey = () => `ds_reader_state_${state.userId}`;
    const getCoverKey = (id) => `ds_cover_${id}`;

    const loadLocalPrefs = () => {
        try {
            const p = JSON.parse(localStorage.getItem(getPrefsKey()) || 'null');
            if (p) state.prefs = Object.assign(state.prefs, p);
        } catch (e) {}
    };
    const saveLocalPrefs = () => {
        try { localStorage.setItem(getPrefsKey(), JSON.stringify(state.prefs)); } catch (e) {}
    };

    const saveLocalUserState = () => {
        try { localStorage.setItem(getLocalStateKey(), JSON.stringify(state.userState)); } catch (e) {}
    };
    const loadLocalUserState = () => {
        try {
            const s = JSON.parse(localStorage.getItem(getLocalStateKey()) || 'null');
            if (s) state.userState = Object.assign(state.userState, s);
        } catch (e) {}
    };

    const callGAS = async (payload) => {
        const res = await fetch(READER_API_URL, {
            method: 'POST',
            body: JSON.stringify(Object.assign({ actorUser: state.userId }, payload))
        });
        const txt = await res.text();
        if (txt && txt.trim().startsWith('<')) throw new Error('API GAS chưa cấp quyền Anyone!');
        return JSON.parse(txt);
    };

    let syncTimeout = null;
    const syncUserStateToCloud = (immediate = false) => {
        saveLocalUserState();
        if (state.userId === 'guest_local') return;
        if (syncTimeout) clearTimeout(syncTimeout);
        const run = () => {
            callGAS({ action: 'save_user_state', state: state.userState }).catch(() => {});
        };
        if (immediate) run();
        else syncTimeout = setTimeout(run, 1200);
    };

    const showLoading = (msg) => {
        document.getElementById('ds-load-txt').innerText = msg || 'Đang xử lý...';
        document.getElementById('ds-loading').classList.add('open');
    };
    const hideLoading = () => {
        document.getElementById('ds-loading').classList.remove('open');
    };

    const getDriveService = () => context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;

    const refreshDriveBtn = () => {
        const btn = document.getElementById('ds-drive-btn');
        const gds = getDriveService();
        if (!btn || !gds) return;
        const c = typeof gds.getCachedAuth === 'function' ? gds.getCachedAuth() : null;
        if (typeof gds.hasValidToken === 'function' && gds.hasValidToken() && c?.email) {
            btn.textContent = `✅ Drive: ${c.email}`;
            btn.classList.add('connected');
        } else {
            btn.textContent = `☁️ Kết nối Drive cá nhân`;
            btn.classList.remove('connected');
        }
    };

    const connectPersonalDrive = async () => {
        const gds = getDriveService();
        if (!gds) { alert('Không tìm thấy GOOGLE_DRIVE_SERVICE!'); return false; }
        try {
            if (typeof gds.connectInteractive === 'function') {
                const ok = await gds.connectInteractive();
                refreshDriveBtn();
                return ok;
            } else if (typeof gds.ensureToken === 'function') {
                await gds.ensureToken(true, true);
                if (typeof gds.ensureDataFolder === 'function') await gds.ensureDataFolder();
                refreshDriveBtn();
                return true;
            }
        } catch (err) {
            alert('❌ Kết nối Google Drive thất bại: ' + (err?.message || err));
        }
        return false;
    };

    const ensurePersonalBookFolder = async () => {
        const gds = getDriveService();
        if (!gds) throw new Error('Thiếu GOOGLE_DRIVE_SERVICE');
        if (typeof gds.ensureSubfolder === 'function') {
            state.personalFolderId = await gds.ensureSubfolder('ThuVienSach');
            return state.personalFolderId;
        }
        const dataId = await gds.findOrCreateFolder('Data', null);
        state.personalFolderId = await gds.findOrCreateFolder('ThuVienSach', dataId);
        return state.personalFolderId;
    };

    const loadPersonalDriveBooks = async () => {
        const gds = getDriveService();
        if (!gds || !gds.hasValidToken()) {
            state.personalBooks = [];
            return;
        }
        const folderId = await ensurePersonalBookFolder();
        const token = await gds.ensureToken(true);
        const q = encodeURIComponent(`'${folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`);
        const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType,size)&pageSize=200`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(r => r.json());

        const list = [];
        (res.files || []).forEach(f => {
            const idx = f.name.lastIndexOf('.');
            const ext = idx !== -1 ? f.name.substring(idx + 1).toLowerCase() : '';
            if (['epub', 'pdf', 'docx', 'txt', 'md', 'html', 'htm', 'fb2'].includes(ext)) {
                list.push({
                    id: f.id,
                    name: f.name,
                    ext: ext,
                    mimeType: f.mimeType,
                    size: parseInt(f.size || 0, 10),
                    category: 'Drive cá nhân',
                    source: 'personal'
                });
            }
        });
        state.personalBooks = list;
    };

    const uploadPersonalBookBlob = async (fileOrBlob, fileName) => {
        const gds = getDriveService();
        if (!gds || !gds.hasValidToken()) {
            const ok = await connectPersonalDrive();
            if (!ok) throw new Error('Cần kết nối Google Drive để lưu sách!');
        }
        if (typeof gds.uploadFile === 'function') {
            return await gds.uploadFile(fileOrBlob, 'ThuVienSach', fileName);
        }
        const folderId = await ensurePersonalBookFolder();
        return await gds.uploadFileToFolder(fileOrBlob, folderId, fileName);
    };

    const renderStatsStrip = () => {
        const el = document.getElementById('ds-stats-strip');
        if (!el) return;
        const st = state.userState.stats || {};
        const totalBooks = state.defaultBooks.length + state.personalBooks.length;
        const favCount = (state.userState.favorites || []).length;
        el.innerHTML = `
            <span>📚 Kho sách: <b>${totalBooks}</b></span>
            <span>❤️ Yêu thích: <b>${favCount}</b></span>
            <span>⏱️ Đã đọc: <b>${st.totalMinutes || 0} phút</b></span>
            <span>🔥 Chuỗi ngày đọc: <b>${st.streakDays || 0} ngày</b></span>
        `;
    };

    const renderLibraryGrid = () => {
        renderStatsStrip();
        const grid = document.getElementById('ds-books-grid');
        if (!grid) return;

        let all = [...state.defaultBooks, ...state.personalBooks];
        if (state.libTab === 'default') all = state.defaultBooks.slice();
        else if (state.libTab === 'personal') all = state.personalBooks.slice();
        else if (state.libTab === 'fav') all = all.filter(b => state.userState.favorites.includes(b.id));
        else if (state.libTab === 'reading') all = all.filter(b => state.userState.progress[b.id] && state.userState.progress[b.id].pct > 0);

        const kw = state.searchQuery.trim().toLowerCase();
        if (kw) all = all.filter(b => `${b.name} ${b.category}`.toLowerCase().includes(kw));

        if (state.libTab === 'personal' && (!getDriveService() || !getDriveService().hasValidToken())) {
            grid.innerHTML = `
                <div style="grid-column:1/-1; text-align:center; padding:50px 20px;">
                    <div style="font-size:40px; margin-bottom:10px;">☁️</div>
                    <div style="font-size:15px; font-weight:800; color:#fff; margin-bottom:8px;">Kết nối Google Drive cá nhân để quản lý tủ sách riêng</div>
                    <p style="font-size:12.5px; color:#94a3b8; margin-bottom:16px;">Bạn có thể tải sách từ máy lên Drive cá nhân hoặc lưu sách đã convert từ PDF/Word.</p>
                    <button type="button" id="ds-btn-conn-inline" class="ds-btn primary">☁️ Kết nối Google Drive ngay</button>
                </div>
            `;
            document.getElementById('ds-btn-conn-inline').onclick = async () => {
                if (await connectPersonalDrive()) {
                    showLoading('☁️ Đang tải tủ sách cá nhân...');
                    await loadPersonalDriveBooks();
                    hideLoading();
                    renderLibraryGrid();
                }
            };
            return;
        }

        if (all.length === 0) {
            grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:50px 20px; color:#64748b;">Không tìm thấy cuốn sách nào.</div>`;
            return;
        }

        const coverGradients = [
            'linear-gradient(135deg,#0f172a,#1e3a8a)',
            'linear-gradient(135deg,#1e1b4b,#581c87)',
            'linear-gradient(135deg,#064e3b,#0f766e)',
            'linear-gradient(135deg,#4c0519,#881337)',
            'linear-gradient(135deg,#451a03,#92400e)'
        ];

        grid.innerHTML = all.map((b, idx) => {
            const isFav = state.userState.favorites.includes(b.id);
            const prog = state.userState.progress[b.id];
            const pct = prog ? Math.round(prog.pct || 0) : 0;
            const cachedCover = localStorage.getItem(getCoverKey(b.id));
            const bgGrad = coverGradients[idx % coverGradients.length];
            const cleanTitle = b.name.replace(/\.[^.]+$/, '');

            return `
                <div class="ds-book-card" data-id="${escapeHtml(b.id)}" data-source="${escapeHtml(b.source)}">
                    <div class="ds-cover-box" style="background:${bgGrad};">
                        <span class="ds-ext-tag">${escapeHtml(b.ext)}</span>
                        <button type="button" class="ds-fav-btn" data-fav="${escapeHtml(b.id)}" title="Yêu thích">${isFav ? '❤️' : '🤍'}</button>
                        ${cachedCover ? `<img class="ds-cover-img" src="${cachedCover}">` : `<div class="ds-cover-fallback">${escapeHtml(cleanTitle)}</div>`}
                    </div>
                    <div class="ds-book-meta">
                        <div class="ds-book-name" title="${escapeHtml(b.name)}">${escapeHtml(cleanTitle)}</div>
                        <div>
                            <div class="ds-book-sub">
                                <span>${b.source === 'personal' ? '☁️ Drive tôi' : '🏛️ ' + escapeHtml(b.category)}</span>
                                <b style="color:${pct > 0 ? '#10b981' : '#64748b'};">${pct}%</b>
                            </div>
                            <div class="ds-prog-track" style="margin-top:4px;"><div class="ds-prog-fill" style="width:${pct}%;"></div></div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        grid.querySelectorAll('.ds-fav-btn').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-fav');
                const i = state.userState.favorites.indexOf(id);
                if (i === -1) state.userState.favorites.push(id);
                else state.userState.favorites.splice(i, 1);
                syncUserStateToCloud();
                renderLibraryGrid();
            };
        });

        grid.querySelectorAll('.ds-book-card').forEach(card => {
            card.onclick = () => {
                const id = card.getAttribute('data-id');
                const src = card.getAttribute('data-source');
                const bookObj = (src === 'personal' ? state.personalBooks : state.defaultBooks).find(x => x.id === id);
                if (bookObj) openBook(bookObj);
            };
        });
    };

    const fetchBookArrayBuffer = async (bookObj) => {
        const gds = getDriveService();
        if (bookObj.source === 'personal' || (gds && gds.hasValidToken() && bookObj.size > 30 * 1024 * 1024)) {
            const token = await gds.ensureToken(true);
            const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(bookObj.id)}?alt=media`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Không tải được file từ Google Drive!');
            return await res.arrayBuffer();
        }

        const json = await callGAS({ action: 'download_default_file', fileId: bookObj.id });
        if (json.status !== 'success') throw new Error(json.msg || 'Lỗi tải file sách');
        const bin = atob(json.base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes.buffer;
    };

    // Chuyển danh sách chương { title, htmlBody } thành file .EPUB chuẩn bằng JSZip
    const buildEpubBlob = async (bookTitle, chapters) => {
        await ensureEpubLibs();
        const zip = new window.JSZip();
        zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
        zip.folder('META-INF').file('container.xml',
            `<?xml version="1.0" encoding="UTF-8"?>
            <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
                <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
            </container>`
        );

        const oebps = zip.folder('OEBPS');
        oebps.file('styles.css', `body { font-family: Georgia, serif; line-height: 1.7; padding: 10px; } h1, h2 { margin-top: 1em; } p { margin: 0.7em 0; text-align: justify; }`);

        let manifest = `<item id="css" href="styles.css" media-type="text/css"/>\n<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>\n`;
        let spine = '';
        let navMap = '';

        chapters.forEach((ch, idx) => {
            const num = idx + 1;
            const fileName = `ch_${num}.xhtml`;
            manifest += `<item id="ch${num}" href="${fileName}" media-type="application/xhtml+xml"/>\n`;
            spine += `<itemref idref="ch${num}"/>\n`;
            navMap += `<navPoint id="navPoint-${num}" playOrder="${num}"><navLabel><text>${escapeXml(ch.title)}</text></navLabel><content src="${fileName}"/></navPoint>\n`;

            oebps.file(fileName,
                `<?xml version="1.0" encoding="utf-8"?>
                <!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
                <html xmlns="http://www.w3.org/1999/xhtml">
                <head><title>${escapeXml(ch.title)}</title><link rel="stylesheet" type="text/css" href="styles.css"/></head>
                <body><h2>${escapeXml(ch.title)}</h2>${ch.htmlBody}</body>
                </html>`
            );
        });

        const uid = 'ds_' + Date.now();
        oebps.file('content.opf',
            `<?xml version="1.0" encoding="utf-8"?>
            <package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="2.0">
                <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
                    <dc:title>${escapeXml(bookTitle)}</dc:title>
                    <dc:language>vi</dc:language>
                    <dc:identifier id="BookId">${uid}</dc:identifier>
                </metadata>
                <manifest>${manifest}</manifest>
                <spine toc="ncx">${spine}</spine>
            </package>`
        );

        oebps.file('toc.ncx',
            `<?xml version="1.0" encoding="UTF-8"?>
            <ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
                <head><meta name="dtb:uid" content="${uid}"/></head>
                <docTitle><text>${escapeXml(bookTitle)}</text></docTitle>
                <navMap>${navMap}</navMap>
            </ncx>`
        );

        return await zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip' });
    };

    const splitTextIntoChapters = (rawText, title) => {
        const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
        const chapters = [];
        let curTitle = 'Phần 1';
        let curParas = [];
        let wordAcc = 0;

        const flush = () => {
            if (curParas.length === 0) return;
            chapters.push({
                title: curTitle,
                htmlBody: curParas.map(p => `<p>${escapeXml(p)}</p>`).join('\n')
            });
            curParas = [];
            wordAcc = 0;
        };

        lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) return;
            const isHeading = /^(chương|phần|chapter|part)\s+\d+/i.test(trimmed) && trimmed.length < 80;
            if (isHeading && curParas.length > 0) {
                flush();
                curTitle = trimmed;
            } else {
                curParas.push(trimmed);
                wordAcc += trimmed.length;
                if (wordAcc > 18000) {
                    flush();
                    curTitle = `Phần ${chapters.length + 1}`;
                }
            }
        });
        flush();

        if (chapters.length === 0) chapters.push({ title: title, htmlBody: '<p>(Nội dung trống)</p>' });
        return chapters;
    };

    const convertTextFormatToEpubBuffer = async (arrayBuffer, ext, bookTitle) => {
        const text = new TextDecoder('utf-8').decode(arrayBuffer);
        let chapters = [];

        if (ext === 'fb2') {
            const doc = new DOMParser().parseFromString(text, 'text/xml');
            const sections = Array.from(doc.querySelectorAll('body > section'));
            if (sections.length > 0) {
                sections.forEach((sec, idx) => {
                    const t = sec.querySelector('title')?.textContent.trim() || `Chương ${idx + 1}`;
                    const ps = Array.from(sec.querySelectorAll('p')).map(p => `<p>${escapeXml(p.textContent)}</p>`).join('\n');
                    chapters.push({ title: t, htmlBody: ps || '<p></p>' });
                });
            } else {
                chapters = splitTextIntoChapters(doc.body ? doc.body.textContent : text, bookTitle);
            }
        } else if (ext === 'html' || ext === 'htm') {
            const doc = new DOMParser().parseFromString(text, 'text/html');
            chapters = splitTextIntoChapters(doc.body ? doc.body.innerText : text, bookTitle);
        } else if (ext === 'md') {
            const cleaned = text.replace(/^#+\s*/gm, '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1');
            chapters = splitTextIntoChapters(cleaned, bookTitle);
        } else {
            chapters = splitTextIntoChapters(text, bookTitle);
        }

        const blob = await buildEpubBlob(bookTitle, chapters);
        return await blob.arrayBuffer();
    };

    const cleanupReaderInstance = () => {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        state.ttsSpeaking = false;
        document.getElementById('ds-tts-bar').classList.remove('show');
        if (state.readTimer) { clearInterval(state.readTimer); state.readTimer = null; }
        if (state.epubRendition) { try { state.epubRendition.destroy(); } catch (e) {} state.epubRendition = null; }
        if (state.epubBook) { try { state.epubBook.destroy(); } catch (e) {} state.epubBook = null; }
        state.pdfDoc = null;
        state.docxHtml = '';
        document.getElementById('ds-epub-area').innerHTML = '';
        document.getElementById('ds-pdf-area').innerHTML = '';
        document.getElementById('ds-docx-area').innerHTML = '';
        document.getElementById('ds-sel-popover').classList.remove('open');
        document.getElementById('ds-drawer').classList.remove('open');
        document.getElementById('ds-appear-panel').classList.remove('open');
    };

    const applyThemeStylesToReader = () => {
        const th = THEMES[state.prefs.theme] || THEMES.sepia;
        const stage = document.getElementById('ds-reader-stage');
        const warmEl = document.getElementById('ds-warmth-overlay');
        if (stage) stage.style.background = th.bg;
        if (warmEl) warmEl.style.background = `rgba(255, 145, 35, ${state.prefs.warmth * 0.38})`;

        // EPUB theme
        if (state.epubRendition) {
            state.epubRendition.themes.register('custom', {
                body: {
                    background: `${th.bg} !important`,
                    color: `${th.text} !important`,
                    'font-family': `${state.prefs.fontFamily} !important`,
                    'font-size': `${state.prefs.fontSize}px !important`,
                    'line-height': `${state.prefs.lineHeight} !important`,
                    padding: '10px 18px !important'
                },
                'p, div, span, li': {
                    color: `${th.text} !important`,
                    'font-family': `${state.prefs.fontFamily} !important`,
                    'line-height': `${state.prefs.lineHeight} !important`
                },
                a: { color: `${th.link} !important` }
            });
            state.epubRendition.themes.select('custom');
            state.epubRendition.themes.fontSize(`${state.prefs.fontSize}px`);
        }

        // DOCX theme
        const docxEl = document.getElementById('ds-docx-area');
        if (docxEl && docxEl.style.display !== 'none') {
            docxEl.style.background = th.bg;
            docxEl.style.color = th.text;
            docxEl.style.fontFamily = state.prefs.fontFamily;
            docxEl.style.fontSize = `${state.prefs.fontSize}px`;
            docxEl.style.lineHeight = state.prefs.lineHeight;
        }

        // PDF theme filter
        const pdfEl = document.getElementById('ds-pdf-area');
        if (pdfEl && pdfEl.style.display !== 'none') {
            pdfEl.style.background = th.bg;
            pdfEl.querySelectorAll('canvas').forEach(c => { c.style.filter = th.filter; });
        }
    };

    const startReadingClock = () => {
        if (state.readTimer) clearInterval(state.readTimer);
        const todayStr = new Date().toISOString().slice(0, 10);
        if (!state.userState.stats) state.userState.stats = { totalMinutes: 0, streakDays: 0, lastReadDate: '', completedIds: [] };
        if (state.userState.stats.lastReadDate !== todayStr) {
            state.userState.stats.streakDays = (state.userState.stats.streakDays || 0) + 1;
            state.userState.stats.lastReadDate = todayStr;
            syncUserStateToCloud();
        }
        state.readTimer = setInterval(() => {
            state.userState.stats.totalMinutes = (state.userState.stats.totalMinutes || 0) + 1;
            syncUserStateToCloud();
        }, 60000);
    };

    const openEpubReader = async (bookObj, arrayBuffer) => {
        await ensureEpubLibs();
        document.getElementById('ds-epub-area').style.display = 'block';
        document.getElementById('ds-pdf-area').style.display = 'none';
        document.getElementById('ds-docx-area').style.display = 'none';
        document.getElementById('ds-convert-banner').classList.remove('show');

        const epubArea = document.getElementById('ds-epub-area');
        epubArea.innerHTML = `<div id="ds-epub-mount" style="width:100%; height:100%;"></div>
            <button type="button" id="ds-epub-nav-prev">‹</button>
            <button type="button" id="ds-epub-nav-next">›</button>`;

        state.epubBook = window.ePub(arrayBuffer);
        state.epubRendition = state.epubBook.renderTo('ds-epub-mount', {
            width: '100%',
            height: '100%',
            flow: state.prefs.flow,
            spread: 'none'
        });

        // Khôi phục vị trí đọc gần nhất
        const savedProg = state.userState.progress[bookObj.id];
        const startTarget = (savedProg && savedProg.loc) ? savedProg.loc : undefined;
        await state.epubRendition.display(startTarget);

        applyThemeStylesToReader();

        // Tải mục lục + ảnh bìa
        state.epubBook.loaded.navigation.then(nav => {
            state.epubToc = nav && nav.toc ? nav.toc : [];
        }).catch(() => { state.epubToc = []; });

        state.epubBook.coverUrl().then(url => {
            if (!url) return;
            fetch(url).then(r => r.blob()).then(blob => {
                const img = new Image();
                img.onload = () => {
                    const c = document.createElement('canvas');
                    c.width = 160; c.height = Math.round(160 * img.height / img.width);
                    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                    try { localStorage.setItem(getCoverKey(bookObj.id), c.toDataURL('image/jpeg', 0.7)); } catch (e) {}
                };
                img.src = URL.createObjectURL(blob);
            }).catch(() => {});
        }).catch(() => {});

        // Áp dụng các Highlight đã lưu
        const savedHls = state.userState.highlights[bookObj.id] || [];
        savedHls.forEach(hl => {
            try {
                state.epubRendition.annotations.highlight(hl.cfi, {}, () => {}, 'ds-hl', {
                    fill: hl.color || '#fde047',
                    'fill-opacity': '0.38'
                });
            } catch (e) {}
        });

        // Tạo chỉ mục vị trí để tính chính xác % trang
        state.epubBook.ready.then(() => state.epubBook.locations.generate(1200)).then(() => {
            if (state.currentCfi) {
                const pct = Math.round((state.epubBook.locations.percentageFromCfi(state.currentCfi) || 0) * 100);
                updateProgressBar(pct);
            }
        }).catch(() => {});

        state.epubRendition.on('relocated', (location) => {
            if (!location || !location.start) return;
            state.currentCfi = location.start.cfi;
            let pct = 0;
            if (state.epubBook && state.epubBook.locations && state.epubBook.locations.length() > 0) {
                pct = Math.round((state.epubBook.locations.percentageFromCfi(location.start.cfi) || 0) * 100);
            } else if (location.start.percentage) {
                pct = Math.round(location.start.percentage * 100);
            }
            updateProgressBar(pct);
            state.userState.progress[bookObj.id] = {
                loc: location.start.cfi,
                pct: pct,
                updatedAt: Date.now()
            };
            syncUserStateToCloud();
        });

        // Bôi đen chữ để Highlight / Ghi chú / Tra cứu
        state.epubRendition.on('selected', (cfiRange, contents) => {
            const sel = contents.window.getSelection();
            const text = sel ? sel.toString().trim() : '';
            if (!text) return;

            state.selectionPending = { cfiRange, text, contents };
            const range = state.epubRendition.getRange(cfiRange);
            const rect = range.getBoundingClientRect();
            const iframeRect = document.querySelector('#ds-epub-mount iframe')?.getBoundingClientRect() || { left: 0, top: 80 };

            const pop = document.getElementById('ds-sel-popover');
            pop.style.left = Math.max(12, Math.min(window.innerWidth - 260, iframeRect.left + rect.left)) + 'px';
            pop.style.top = Math.max(55, iframeRect.top + rect.bottom + 8) + 'px';
            pop.classList.add('open');
        });

        state.epubRendition.on('click', () => {
            document.getElementById('ds-sel-popover').classList.remove('open');
            document.getElementById('ds-appear-panel').classList.remove('open');
        });

        document.getElementById('ds-epub-nav-prev').onclick = () => state.epubRendition.prev();
        document.getElementById('ds-epub-nav-next').onclick = () => state.epubRendition.next();
    };

    const renderPdfPage = async (pageNum) => {
        if (!state.pdfDoc) return;
        const total = state.pdfDoc.numPages;
        pageNum = Math.max(1, Math.min(total, pageNum));
        state.pdfPage = pageNum;

        const pdfArea = document.getElementById('ds-pdf-area');
        pdfArea.innerHTML = `<div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; justify-content:center;">
            <button type="button" id="ds-pdf-prev" class="ds-btn">⬅ Trang trước</button>
            <span style="font-size:12.5px; font-weight:bold;">Trang ${pageNum} / ${total}</span>
            <button type="button" id="ds-pdf-next" class="ds-btn">Trang sau ➡</button>
            <button type="button" id="ds-pdf-zm" class="ds-btn">➖</button>
            <button type="button" id="ds-pdf-zp" class="ds-btn">➕</button>
        </div>
        <canvas id="ds-pdf-canvas" style="border-radius:8px; box-shadow:0 10px 30px rgba(0,0,0,0.4);"></canvas>`;

        const page = await state.pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: state.pdfScale });
        const canvas = document.getElementById('ds-pdf-canvas');
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        ctx.scale(dpr, dpr);
        await page.render({ canvasContext: ctx, viewport }).promise;

        applyThemeStylesToReader();
        const pct = Math.round((pageNum / total) * 100);
        updateProgressBar(pct);
        state.userState.progress[state.currentBook.id] = { loc: pageNum, pct: pct, updatedAt: Date.now() };
        syncUserStateToCloud();

        document.getElementById('ds-pdf-prev').onclick = () => { if (pageNum > 1) renderPdfPage(pageNum - 1); };
        document.getElementById('ds-pdf-next').onclick = () => { if (pageNum < total) renderPdfPage(pageNum + 1); };
        document.getElementById('ds-pdf-zm').onclick = () => { state.pdfScale = Math.max(0.6, state.pdfScale - 0.2); renderPdfPage(pageNum); };
        document.getElementById('ds-pdf-zp').onclick = () => { state.pdfScale = Math.min(2.6, state.pdfScale + 0.2); renderPdfPage(pageNum); };
    };

    const openPdfReader = async (bookObj, arrayBuffer) => {
        await ensurePdfLib();
        document.getElementById('ds-epub-area').style.display = 'none';
        document.getElementById('ds-docx-area').style.display = 'none';
        document.getElementById('ds-pdf-area').style.display = 'flex';
        document.getElementById('ds-convert-banner').classList.add('show');
        document.getElementById('ds-convert-msg').innerText = '📄 Đang mở file PDF — Bạn có muốn convert sang sách (.epub) và lưu lên Drive cá nhân để chỉnh font & Highlight?';

        state.pdfDoc = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const saved = state.userState.progress[bookObj.id];
        const startPage = (saved && typeof saved.loc === 'number') ? saved.loc : 1;
        await renderPdfPage(startPage);
    };

    const openDocxReader = async (bookObj, arrayBuffer) => {
        await ensureMammothLib();
        document.getElementById('ds-epub-area').style.display = 'none';
        document.getElementById('ds-pdf-area').style.display = 'none';
        const docxEl = document.getElementById('ds-docx-area');
        docxEl.style.display = 'block';
        document.getElementById('ds-convert-banner').classList.add('show');
        document.getElementById('ds-convert-msg').innerText = '📝 Đang mở file Word (.docx) — Bạn có muốn convert sang sách (.epub) và lưu lên Drive cá nhân để dùng Highlight & lật trang?';

        const result = await window.mammoth.convertToHtml({ arrayBuffer });
        state.docxHtml = result.value || '<p>(Tài liệu trống)</p>';
        docxEl.innerHTML = state.docxHtml;
        applyThemeStylesToReader();

        const saved = state.userState.progress[bookObj.id];
        if (saved && typeof saved.loc === 'number') {
            setTimeout(() => { docxEl.scrollTop = saved.loc; }, 60);
        }
        docxEl.onscroll = () => {
            const maxS = Math.max(1, docxEl.scrollHeight - docxEl.clientHeight);
            const pct = Math.round((docxEl.scrollTop / maxS) * 100);
            updateProgressBar(pct);
            state.userState.progress[bookObj.id] = { loc: docxEl.scrollTop, pct: pct, updatedAt: Date.now() };
            syncUserStateToCloud();
        };
    };

    const convertCurrentPdfOrDocxAndSaveToDrive = async () => {
        const b = state.currentBook;
        if (!b || !b.rawBuffer) return;

        const gds = getDriveService();
        if (!gds || !gds.hasValidToken()) {
            const ok = await connectPersonalDrive();
            if (!ok) return;
        }

        try {
            showLoading('✨ Đang phân tích & chuyển đổi sang định dạng sách (.epub)...');
            const cleanTitle = b.name.replace(/\.[^.]+$/, '');
            let chapters = [];

            if (b.ext === 'docx') {
                await ensureMammothLib();
                const res = await window.mammoth.convertToHtml({ arrayBuffer: b.rawBuffer });
                const tempDoc = new DOMParser().parseFromString(res.value || '', 'text/html');
                chapters = splitTextIntoChapters(tempDoc.body.innerText || '', cleanTitle);
            } else if (b.ext === 'pdf') {
                await ensurePdfLib();
                const pdf = await window.pdfjsLib.getDocument({ data: b.rawBuffer.slice(0) }).promise;
                let fullText = '';
                for (let p = 1; p <= pdf.numPages; p++) {
                    showLoading(`✨ Đang trích xuất văn bản PDF (${p}/${pdf.numPages})...`);
                    const page = await pdf.getPage(p);
                    const tc = await page.getTextContent();
                    fullText += tc.items.map(it => it.str).join(' ') + '\n\n';
                }
                if (fullText.trim().length < 30) {
                    hideLoading();
                    return alert('⚠️ File PDF này là dạng ảnh scan không có lớp chữ, không thể chuyển thành sách chữ!');
                }
                chapters = splitTextIntoChapters(fullText, cleanTitle);
            }

            showLoading('📦 Đang đóng gói file EPUB chuẩn...');
            const epubBlob = await buildEpubBlob(cleanTitle, chapters);
            const newFileName = `${cleanTitle}.epub`;

            showLoading('☁️ Đang lưu file EPUB lên Google Drive cá nhân của bạn...');
            const uploaded = await uploadPersonalBookBlob(epubBlob, newFileName);

            await loadPersonalDriveBooks();
            const newBookObj = state.personalBooks.find(x => x.id === uploaded.id) || {
                id: uploaded.id, name: newFileName, ext: 'epub', size: epubBlob.size, category: 'Drive cá nhân', source: 'personal'
            };

            const buf = await epubBlob.arrayBuffer();
            cleanupReaderInstance();
            state.currentBook = Object.assign({}, newBookObj, { rawBuffer: buf });
            document.getElementById('ds-reader-title').innerText = cleanTitle;
            await openEpubReader(state.currentBook, buf);
            startReadingClock();
            hideLoading();
            if (UI && UI.showToast) UI.showToast('✅ Đã convert & lưu lên Drive cá nhân!');
        } catch (err) {
            hideLoading();
            alert('❌ Lỗi chuyển đổi: ' + (err?.message || err));
        }
    };

    const updateProgressBar = (pct) => {
        state.currentPct = Math.max(0, Math.min(100, pct || 0));
        const lbl = document.getElementById('ds-prog-pct');
        const rng = document.getElementById('ds-scrubber');
        if (lbl) lbl.innerText = `${state.currentPct}%`;
        if (rng) rng.value = state.currentPct;
    };

    const openBook = async (bookObj) => {
        try {
            showLoading(`📖 Đang mở sách "${bookObj.name}"...`);
            const buf = await fetchBookArrayBuffer(bookObj);

            cleanupReaderInstance();
            state.currentBook = Object.assign({}, bookObj, { rawBuffer: buf });

            document.getElementById('ds-lib-view').style.display = 'none';
            document.getElementById('ds-reader-view').classList.add('active');
            document.getElementById('ds-reader-title').innerText = bookObj.name.replace(/\.[^.]+$/, '');
            updateReaderFavBtn();

            if (bookObj.ext === 'epub') {
                await openEpubReader(state.currentBook, buf);
            } else if (['txt', 'md', 'html', 'htm', 'fb2'].includes(bookObj.ext)) {
                const epubBuf = await convertTextFormatToEpubBuffer(buf, bookObj.ext, bookObj.name.replace(/\.[^.]+$/, ''));
                await openEpubReader(state.currentBook, epubBuf);
            } else if (bookObj.ext === 'pdf') {
                await openPdfReader(state.currentBook, buf);
            } else if (bookObj.ext === 'docx') {
                await openDocxReader(state.currentBook, buf);
            }

            startReadingClock();
            hideLoading();
        } catch (err) {
            hideLoading();
            alert('❌ Không thể mở sách: ' + (err?.message || err));
        }
    };

    const updateReaderFavBtn = () => {
        const btn = document.getElementById('ds-btn-fav-cur');
        if (!btn || !state.currentBook) return;
        const isFav = state.userState.favorites.includes(state.currentBook.id);
        btn.innerText = isFav ? '❤️' : '🤍';
    };

    const renderDrawerContent = () => {
        const body = document.getElementById('ds-drawer-body');
        if (!body || !state.currentBook) return;
        const bookId = state.currentBook.id;

        if (state.drawerTab === 'toc') {
            if (!state.epubToc || state.epubToc.length === 0) {
                body.innerHTML = `<div style="color:#64748b; text-align:center; padding:30px;">Sách này không có mục lục chương.</div>`;
                return;
            }
            body.innerHTML = state.epubToc.map(item =>
                `<div class="ds-drawer-item" data-href="${escapeHtml(item.href)}">📖 ${escapeHtml(item.label.trim())}</div>`
            ).join('');
            body.querySelectorAll('.ds-drawer-item').forEach(el => {
                el.onclick = () => {
                    if (state.epubRendition) state.epubRendition.display(el.getAttribute('data-href'));
                    document.getElementById('ds-drawer').classList.remove('open');
                };
            });
        } else if (state.drawerTab === 'hl') {
            const list = state.userState.highlights[bookId] || [];
            if (list.length === 0) {
                body.innerHTML = `<div style="color:#64748b; text-align:center; padding:30px;">Chưa có đoạn tô sáng nào. Hãy bôi đen chữ khi đọc để tô sáng!</div>`;
                return;
            }
            body.innerHTML = list.map((hl, idx) => `
                <div class="ds-drawer-item" data-cfi="${escapeHtml(hl.cfi)}">
                    <div style="border-left:4px solid ${escapeHtml(hl.color)}; padding-left:8px; color:#fff; margin-bottom:6px;">"${escapeHtml(hl.text)}"</div>
                    ${hl.note ? `<div style="font-size:11.5px; color:#38bdf8; margin-bottom:6px;">📝 ${escapeHtml(hl.note)}</div>` : ''}
                    <div style="display:flex; justify-content:space-between; align-items:center; font-size:10.5px; color:#64748b;">
                        <span>${escapeHtml(hl.createdAt || '')}</span>
                        <button type="button" class="ds-hl-del" data-idx="${idx}" style="background:none; border:none; color:#f72585; cursor:pointer; font-weight:bold;">🗑️ Xóa</button>
                    </div>
                </div>
            `).join('');
            body.querySelectorAll('.ds-drawer-item').forEach(el => {
                el.onclick = (e) => {
                    if (e.target.classList.contains('ds-hl-del')) return;
                    if (state.epubRendition) state.epubRendition.display(el.getAttribute('data-cfi'));
                    document.getElementById('ds-drawer').classList.remove('open');
                };
            });
            body.querySelectorAll('.ds-hl-del').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    const idx = parseInt(btn.getAttribute('data-idx'), 10);
                    const removed = list.splice(idx, 1)[0];
                    if (removed && state.epubRendition) {
                        try { state.epubRendition.annotations.remove(removed.cfi, 'highlight'); } catch (err) {}
                    }
                    state.userState.highlights[bookId] = list;
                    syncUserStateToCloud();
                    renderDrawerContent();
                };
            });
        } else if (state.drawerTab === 'bm') {
            const list = state.userState.bookmarks[bookId] || [];
            if (list.length === 0) {
                body.innerHTML = `<div style="color:#64748b; text-align:center; padding:30px;">Chưa có dấu trang nào. Bấm 🔖 Đánh dấu để lưu trang quan trọng!</div>`;
                return;
            }
            body.innerHTML = list.map((bm, idx) => `
                <div class="ds-drawer-item" data-loc="${escapeHtml(bm.loc)}">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <b style="color:#00f2fe;">🔖 ${escapeHtml(bm.label || `Trang ${bm.pct}%`)}</b>
                        <button type="button" class="ds-bm-del" data-idx="${idx}" style="background:none; border:none; color:#f72585; cursor:pointer;">✕</button>
                    </div>
                    <div style="font-size:10.5px; color:#64748b; margin-top:4px;">${bm.pct}% • ${escapeHtml(bm.createdAt || '')}</div>
                </div>
            `).join('');
            body.querySelectorAll('.ds-drawer-item').forEach(el => {
                el.onclick = (e) => {
                    if (e.target.classList.contains('ds-bm-del')) return;
                    const loc = el.getAttribute('data-loc');
                    if (state.epubRendition) state.epubRendition.display(loc);
                    else if (state.pdfDoc) renderPdfPage(parseInt(loc, 10) || 1);
                    document.getElementById('ds-drawer').classList.remove('open');
                };
            });
            body.querySelectorAll('.ds-bm-del').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    list.splice(parseInt(btn.getAttribute('data-idx'), 10), 1);
                    state.userState.bookmarks[bookId] = list;
                    syncUserStateToCloud();
                    renderDrawerContent();
                };
            });
        } else if (state.drawerTab === 'search') {
            body.innerHTML = `
                <div style="display:flex; gap:6px; margin-bottom:10px;">
                    <input type="text" id="ds-inbook-q" class="ds-input" style="flex:1;" placeholder="Nhập từ khóa cần tìm...">
                    <button type="button" id="ds-inbook-go" class="ds-btn primary">Tìm</button>
                </div>
                <div id="ds-inbook-res" style="color:#64748b; font-size:12px;">Nhập từ khóa để tìm kiếm trong sách.</div>
            `;
            const doSearch = async () => {
                const q = document.getElementById('ds-inbook-q').value.trim();
                const resBox = document.getElementById('ds-inbook-res');
                if (!q || !state.epubBook) return;
                resBox.innerText = '⏳ Đang tìm kiếm...';
                const results = await Promise.all(
                    state.epubBook.spine.spineItems.map(item =>
                        item.load(state.epubBook.load.bind(state.epubBook))
                            .then(item.find.bind(item, q))
                            .finally(item.unload.bind(item))
                    )
                );
                const flat = [].concat(...results).slice(0, 60);
                if (flat.length === 0) {
                    resBox.innerText = 'Không tìm thấy kết quả nào.';
                    return;
                }
                resBox.innerHTML = flat.map(r =>
                    `<div class="ds-drawer-item" data-cfi="${escapeHtml(r.cfi)}">${escapeHtml(r.excerpt)}</div>`
                ).join('');
                resBox.querySelectorAll('.ds-drawer-item').forEach(el => {
                    el.onclick = () => {
                        state.epubRendition.display(el.getAttribute('data-cfi'));
                        document.getElementById('ds-drawer').classList.remove('open');
                    };
                });
            };
            document.getElementById('ds-inbook-go').onclick = doSearch;
            document.getElementById('ds-inbook-q').onkeydown = (e) => { if (e.key === 'Enter') doSearch(); };
        }
    };

    const toggleTTS = () => {
        if (!window.speechSynthesis) return alert('Trình duyệt không hỗ trợ đọc giọng nói!');
        const bar = document.getElementById('ds-tts-bar');
        if (state.ttsSpeaking) {
            window.speechSynthesis.cancel();
            state.ttsSpeaking = false;
            bar.classList.remove('show');
            return;
        }

        let textToRead = '';
        if (state.epubRendition) {
            const iframe = document.querySelector('#ds-epub-mount iframe');
            if (iframe && iframe.contentDocument && iframe.contentDocument.body) {
                textToRead = iframe.contentDocument.body.innerText.trim();
            }
        } else if (state.docxHtml) {
            textToRead = document.getElementById('ds-docx-area').innerText.trim();
        }
        if (!textToRead) return alert('Không có văn bản để đọc ở trang hiện tại!');

        const utt = new SpeechSynthesisUtterance(textToRead.slice(0, 4500));
        utt.lang = 'vi-VN';
        utt.rate = state.ttsRate;
        utt.onend = () => { state.ttsSpeaking = false; bar.classList.remove('show'); };
        state.ttsSpeaking = true;
        bar.classList.add('show');
        window.speechSynthesis.speak(utt);
    };

    const runTool = async () => {
        if (!READER_API_URL || READER_API_URL.includes('THAY_LINK_WEB_APP')) {
            return UI && UI.showMsg ? UI.showMsg('Chưa cấu hình API', 'Vui lòng dán link Web App GAS Đọc Sách vào READER_API_URL!', 'error') : alert('Chưa cấu hình READER_API_URL!');
        }

        state.userId = getUserId();
        loadLocalPrefs();
        loadLocalUserState();

        let wrapper = document.getElementById('ds-wrapper');
        if (!wrapper) {
            const styleTag = document.createElement('style');
            styleTag.id = 'ds-injected-style';
            styleTag.innerHTML = MY_CSS;
            document.head.appendChild(styleTag);

            wrapper = document.createElement('div');
            wrapper.id = 'ds-wrapper';
            wrapper.innerHTML = `
                <div id="ds-loading"><div class="ds-spinner"></div><div id="ds-load-txt" style="font-weight:bold;">Đang tải...</div></div>

                <div id="ds-sel-popover">
                    ${HL_COLORS.map(c => `<button type="button" class="ds-hl-dot" data-color="${c.hex}" title="Tô ${c.label}" style="background:${c.hex};"></button>`).join('')}
                    <button type="button" id="ds-sel-note" class="ds-btn" style="padding:4px 8px;">📝 Ghi chú</button>
                    <button type="button" id="ds-sel-copy" class="ds-btn" style="padding:4px 8px;">📋 Copy</button>
                    <button type="button" id="ds-sel-dict" class="ds-btn" style="padding:4px 8px;">🔍 Tra cứu</button>
                </div>

                <!-- VIEW 1: THƯ VIỆN SÁCH -->
                <div id="ds-lib-view">
                    <div class="ds-header">
                        <div class="ds-brand">
                            <div class="ds-brand-icon">📚</div>
                            <div class="ds-title">Thư Viện <span>Đọc Sách!</span></div>
                        </div>
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <button type="button" id="ds-drive-btn" class="ds-btn">☁️ Kết nối Drive cá nhân</button>
                            <label for="ds-up-book" class="ds-btn emerald">⬆️ Tải sách lên Drive tôi</label>
                            <input type="file" id="ds-up-book" accept=".epub,.pdf,.docx,.txt,.md,.html,.htm,.fb2" multiple style="display:none;">
                            <button type="button" id="ds-lib-refresh" class="ds-btn">🔄 Làm mới</button>
                            <button type="button" id="ds-btn-close" class="ds-close">✕</button>
                        </div>
                    </div>

                    <div class="ds-lib-toolbar">
                        <div class="ds-lib-tabs" id="ds-lib-tabs">
                            <button type="button" class="ds-lib-tab active" data-tab="all">📚 Tất cả</button>
                            <button type="button" class="ds-lib-tab" data-tab="default">🏛️ Kho mặc định</button>
                            <button type="button" class="ds-lib-tab" data-tab="personal">☁️ Drive của tôi</button>
                            <button type="button" class="ds-lib-tab" data-tab="reading">📖 Đang đọc</button>
                            <button type="button" class="ds-lib-tab" data-tab="fav">❤️ Yêu thích</button>
                        </div>
                        <input type="text" id="ds-lib-search" class="ds-input" style="width:240px;" placeholder="🔍 Tìm tên sách, danh mục...">
                    </div>

                    <div class="ds-stats-strip" id="ds-stats-strip"></div>
                    <div class="ds-books-scroll"><div class="ds-books-grid" id="ds-books-grid"></div></div>
                </div>

                <!-- VIEW 2: TRÌNH ĐỌC SÁCH -->
                <div id="ds-reader-view">
                    <div class="ds-reader-top">
                        <button type="button" id="ds-back-lib" class="ds-btn">⬅ Thư viện</button>
                        <div class="ds-reader-title" id="ds-reader-title">---</div>
                        <div class="ds-reader-tools">
                            <button type="button" id="ds-btn-toc" class="ds-btn">📑 Mục lục & Note</button>
                            <button type="button" id="ds-btn-bm" class="ds-btn">🔖 Đánh dấu</button>
                            <button type="button" id="ds-btn-tts" class="ds-btn">🎧 Nghe</button>
                            <button type="button" id="ds-btn-appear" class="ds-btn">Aa Giao diện</button>
                            <button type="button" id="ds-btn-fav-cur" class="ds-btn">🤍</button>
                        </div>
                    </div>

                    <div class="ds-convert-banner" id="ds-convert-banner">
                        <span id="ds-convert-msg" style="color:#fbbf24; font-weight:700;"></span>
                        <button type="button" id="ds-btn-convert" class="ds-btn primary">✨ Convert sang EPUB & Lưu Drive</button>
                    </div>

                    <div class="ds-tts-bar" id="ds-tts-bar">
                        <span>🎧 Đang đọc bằng giọng nói</span>
                        <select id="ds-tts-rate" class="ds-input" style="padding:4px 8px;">
                            <option value="0.8">0.8x</option>
                            <option value="1" selected>1.0x</option>
                            <option value="1.25">1.25x</option>
                            <option value="1.5">1.5x</option>
                            <option value="2">2.0x</option>
                        </select>
                        <button type="button" id="ds-tts-stop" class="ds-btn" style="color:#f72585;">⏹ Dừng đọc</button>
                    </div>

                    <div id="ds-appear-panel">
                        <div style="font-size:12px; font-weight:800; color:#00f2fe; margin-bottom:6px;">🎨 CHẾ ĐỘ NỀN BẢO VỆ MẮT</div>
                        <div class="ds-theme-grid">
                            ${Object.keys(THEMES).map(k => `<button type="button" class="ds-theme-dot" data-theme="${k}" style="background:${THEMES[k].bg}; color:${THEMES[k].text};">${k === 'eink' ? 'E-Ink' : (k === 'dark' ? 'Tối' : '')}</button>`).join('')}
                        </div>
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; font-size:12px;">
                            <span>Cỡ chữ: <b id="ds-fs-lbl">18px</b></span>
                            <div style="display:flex; gap:6px;">
                                <button type="button" id="ds-fs-dec" class="ds-btn">A-</button>
                                <button type="button" id="ds-fs-inc" class="ds-btn">A+</button>
                            </div>
                        </div>
                        <div style="margin-bottom:10px;">
                            <div style="font-size:11px; color:#94a3b8; margin-bottom:4px;">Font chữ:</div>
                            <select id="ds-font-sel" class="ds-input" style="width:100%;">
                                <option value="Georgia, serif">Serif (Kiểu sách giấy)</option>
                                <option value="'Plus Jakarta Sans', Arial, sans-serif">Sans-serif (Hiện đại)</option>
                                <option value="monospace">Monospace</option>
                            </select>
                        </div>
                        <div style="margin-bottom:10px;">
                            <div style="font-size:11px; color:#94a3b8; margin-bottom:4px;">Kiểu đọc (áp dụng khi mở lại):</div>
                            <select id="ds-flow-sel" class="ds-input" style="width:100%;">
                                <option value="paginated">📖 Lật từng trang (Mũi tên / Vuốt)</option>
                                <option value="scrolled">📜 Cuộn dọc liên tục</option>
                            </select>
                        </div>
                        <div>
                            <div style="font-size:11px; color:#94a3b8; margin-bottom:4px;">Độ ấm / Lọc ánh sáng xanh:</div>
                            <input type="range" id="ds-warmth-rng" min="0" max="1" step="0.05" style="width:100%; accent-color:#f59e0b;">
                        </div>
                    </div>

                    <div id="ds-drawer">
                        <div class="ds-drawer-tabs">
                            <button type="button" class="ds-drawer-tab active" data-dtab="toc">Mục lục</button>
                            <button type="button" class="ds-drawer-tab" data-dtab="hl">Highlight</button>
                            <button type="button" class="ds-drawer-tab" data-dtab="bm">Dấu trang</button>
                            <button type="button" class="ds-drawer-tab" data-dtab="search">Tìm</button>
                            <button type="button" id="ds-drawer-close" style="background:none; border:none; color:#94a3b8; padding:0 12px; cursor:pointer; font-size:16px;">✕</button>
                        </div>
                        <div class="ds-drawer-body" id="ds-drawer-body"></div>
                    </div>

                    <div class="ds-reader-stage" id="ds-reader-stage">
                        <div id="ds-epub-area"></div>
                        <div id="ds-pdf-area"></div>
                        <div id="ds-docx-area"></div>
                        <div class="ds-warmth-overlay" id="ds-warmth-overlay"></div>
                    </div>

                    <div class="ds-reader-bottom">
                        <input type="range" id="ds-scrubber" class="ds-scrubber" min="0" max="100" value="0">
                        <span id="ds-prog-pct" style="font-weight:800; color:#00f2fe; min-width:38px; text-align:right;">0%</span>
                    </div>
                </div>
            `;
            document.body.appendChild(wrapper);

            // Sự kiện chung
            document.getElementById('ds-btn-close').onclick = () => {
                cleanupReaderInstance();
                wrapper.classList.remove('open');
            };
            document.getElementById('ds-drive-btn').onclick = async () => {
                if (await connectPersonalDrive()) {
                    showLoading('☁️ Đang tải sách từ Drive cá nhân...');
                    await loadPersonalDriveBooks();
                    hideLoading();
                    renderLibraryGrid();
                }
            };
            document.getElementById('ds-lib-refresh').onclick = () => initLibraryData(true);

            // Upload sách từ máy lên Drive cá nhân
            document.getElementById('ds-up-book').onchange = async (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length === 0) return;
                try {
                    for (let i = 0; i < files.length; i++) {
                        showLoading(`☁️ Đang tải sách lên Drive của bạn (${i + 1}/${files.length}): ${files[i].name}`);
                        await uploadPersonalBookBlob(files[i], files[i].name);
                    }
                    await loadPersonalDriveBooks();
                    hideLoading();
                    renderLibraryGrid();
                    if (UI && UI.showToast) UI.showToast('✅ Đã thêm sách vào Drive cá nhân!');
                } catch (err) {
                    hideLoading();
                    alert('❌ ' + (err?.message || err));
                } finally {
                    e.target.value = '';
                }
            };

            // Tabs Thư viện
            document.querySelectorAll('#ds-lib-tabs .ds-lib-tab').forEach(tab => {
                tab.onclick = () => {
                    document.querySelectorAll('#ds-lib-tabs .ds-lib-tab').forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    state.libTab = tab.getAttribute('data-tab');
                    renderLibraryGrid();
                };
            });
            document.getElementById('ds-lib-search').oninput = (e) => {
                state.searchQuery = e.target.value;
                renderLibraryGrid();
            };

            // Sự kiện trong Reader
            document.getElementById('ds-back-lib').onclick = () => {
                cleanupReaderInstance();
                document.getElementById('ds-reader-view').classList.remove('active');
                document.getElementById('ds-lib-view').style.display = 'flex';
                renderLibraryGrid();
            };
            document.getElementById('ds-btn-convert').onclick = convertCurrentPdfOrDocxAndSaveToDrive;
            document.getElementById('ds-btn-tts').onclick = toggleTTS;
            document.getElementById('ds-tts-stop').onclick = toggleTTS;
            document.getElementById('ds-tts-rate').onchange = (e) => {
                state.ttsRate = parseFloat(e.target.value) || 1;
                if (state.ttsSpeaking) { toggleTTS(); toggleTTS(); }
            };

            document.getElementById('ds-btn-fav-cur').onclick = () => {
                if (!state.currentBook) return;
                const id = state.currentBook.id;
                const idx = state.userState.favorites.indexOf(id);
                if (idx === -1) state.userState.favorites.push(id);
                else state.userState.favorites.splice(idx, 1);
                updateReaderFavBtn();
                syncUserStateToCloud();
            };

            document.getElementById('ds-btn-bm').onclick = () => {
                if (!state.currentBook) return;
                const id = state.currentBook.id;
                const loc = state.epubRendition ? state.currentCfi : (state.pdfDoc ? state.pdfPage : document.getElementById('ds-docx-area').scrollTop);
                if (!loc && loc !== 0) return;
                if (!state.userState.bookmarks[id]) state.userState.bookmarks[id] = [];
                state.userState.bookmarks[id].unshift({
                    id: 'bm_' + Date.now(),
                    loc: String(loc),
                    pct: state.currentPct,
                    label: state.pdfDoc ? `Trang ${state.pdfPage}` : `Vị trí ${state.currentPct}%`,
                    createdAt: new Date().toLocaleDateString('vi-VN')
                });
                syncUserStateToCloud();
                if (UI && UI.showToast) UI.showToast('🔖 Đã đánh dấu trang này!');
            };

            // Drawer Mục lục / Highlight / Dấu trang / Tìm
            document.getElementById('ds-btn-toc').onclick = () => {
                const d = document.getElementById('ds-drawer');
                d.classList.toggle('open');
                if (d.classList.contains('open')) renderDrawerContent();
            };
            document.getElementById('ds-drawer-close').onclick = () => document.getElementById('ds-drawer').classList.remove('open');
            document.querySelectorAll('.ds-drawer-tab').forEach(tab => {
                tab.onclick = () => {
                    document.querySelectorAll('.ds-drawer-tab').forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    state.drawerTab = tab.getAttribute('data-dtab');
                    renderDrawerContent();
                };
            });

            // Giao diện (Theme, Font, Size, Warmth)
            document.getElementById('ds-btn-appear').onclick = () => {
                const p = document.getElementById('ds-appear-panel');
                p.classList.toggle('open');
                document.getElementById('ds-fs-lbl').innerText = `${state.prefs.fontSize}px`;
                document.getElementById('ds-font-sel').value = state.prefs.fontFamily;
                document.getElementById('ds-flow-sel').value = state.prefs.flow;
                document.getElementById('ds-warmth-rng').value = state.prefs.warmth;
                p.querySelectorAll('.ds-theme-dot').forEach(d => d.classList.toggle('active', d.getAttribute('data-theme') === state.prefs.theme));
            };
            document.querySelectorAll('.ds-theme-dot').forEach(dot => {
                dot.onclick = () => {
                    state.prefs.theme = dot.getAttribute('data-theme');
                    document.querySelectorAll('.ds-theme-dot').forEach(d => d.classList.toggle('active', d === dot));
                    saveLocalPrefs();
                    applyThemeStylesToReader();
                };
            });
            document.getElementById('ds-fs-dec').onclick = () => {
                state.prefs.fontSize = Math.max(12, state.prefs.fontSize - 1);
                document.getElementById('ds-fs-lbl').innerText = `${state.prefs.fontSize}px`;
                saveLocalPrefs(); applyThemeStylesToReader();
            };
            document.getElementById('ds-fs-inc').onclick = () => {
                state.prefs.fontSize = Math.min(32, state.prefs.fontSize + 1);
                document.getElementById('ds-fs-lbl').innerText = `${state.prefs.fontSize}px`;
                saveLocalPrefs(); applyThemeStylesToReader();
            };
            document.getElementById('ds-font-sel').onchange = (e) => {
                state.prefs.fontFamily = e.target.value;
                saveLocalPrefs(); applyThemeStylesToReader();
            };
            document.getElementById('ds-flow-sel').onchange = (e) => {
                state.prefs.flow = e.target.value;
                saveLocalPrefs();
                if (state.currentBook && state.epubBook) openBook(state.currentBook);
            };
            document.getElementById('ds-warmth-rng').oninput = (e) => {
                state.prefs.warmth = parseFloat(e.target.value) || 0;
                saveLocalPrefs(); applyThemeStylesToReader();
            };

            // Thanh kéo tiến độ (Scrubber)
            document.getElementById('ds-scrubber').onchange = (e) => {
                const pct = (parseInt(e.target.value, 10) || 0) / 100;
                if (state.epubBook && state.epubBook.locations && state.epubBook.locations.length() > 0) {
                    const cfi = state.epubBook.locations.cfiFromPercentage(pct);
                    if (cfi) state.epubRendition.display(cfi);
                } else if (state.pdfDoc) {
                    renderPdfPage(Math.max(1, Math.round(pct * state.pdfDoc.numPages)));
                } else if (state.docxHtml) {
                    const el = document.getElementById('ds-docx-area');
                    el.scrollTop = pct * (el.scrollHeight - el.clientHeight);
                }
            };

            // Highlight Selection Popover
            const saveHighlight = (colorHex, noteText = '') => {
                if (!state.selectionPending || !state.currentBook || !state.epubRendition) return;
                const { cfiRange, text, contents } = state.selectionPending;
                const id = state.currentBook.id;
                if (!state.userState.highlights[id]) state.userState.highlights[id] = [];

                state.userState.highlights[id].unshift({
                    id: 'hl_' + Date.now(),
                    cfi: cfiRange,
                    text: text.slice(0, 600),
                    color: colorHex,
                    note: noteText,
                    createdAt: new Date().toLocaleDateString('vi-VN')
                });

                try {
                    state.epubRendition.annotations.highlight(cfiRange, {}, () => {}, 'ds-hl', {
                        fill: colorHex, 'fill-opacity': '0.38'
                    });
                } catch (e) {}

                contents.window.getSelection()?.removeAllRanges();
                document.getElementById('ds-sel-popover').classList.remove('open');
                state.selectionPending = null;
                syncUserStateToCloud();
                if (UI && UI.showToast) UI.showToast('✨ Đã lưu Highlight!');
            };

            document.querySelectorAll('#ds-sel-popover .ds-hl-dot').forEach(dot => {
                dot.onclick = () => saveHighlight(dot.getAttribute('data-color'), '');
            });
            document.getElementById('ds-sel-note').onclick = () => {
                const note = prompt('Nhập ghi chú cho đoạn này:');
                if (note !== null) saveHighlight('#fde047', note.trim());
            };
            document.getElementById('ds-sel-copy').onclick = () => {
                if (state.selectionPending) {
                    navigator.clipboard?.writeText(state.selectionPending.text);
                    if (UI && UI.showToast) UI.showToast('📋 Đã copy đoạn văn!');
                    document.getElementById('ds-sel-popover').classList.remove('open');
                }
            };
            document.getElementById('ds-sel-dict').onclick = () => {
                if (state.selectionPending) {
                    window.open(`https://www.google.com/search?q=${encodeURIComponent(state.selectionPending.text)}`, '_blank');
                    document.getElementById('ds-sel-popover').classList.remove('open');
                }
            };

            // Phím tắt mũi tên lật trang
            if (!window._dsKeyListenerBound) {
                window._dsKeyListenerBound = true;
                document.addEventListener('keydown', (e) => {
                    const rv = document.getElementById('ds-reader-view');
                    if (!rv || !rv.classList.contains('active')) return;
                    const tag = (document.activeElement && document.activeElement.tagName || '').toUpperCase();
                    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

                    if (e.key === 'ArrowLeft') {
                        if (state.epubRendition) state.epubRendition.prev();
                        else if (state.pdfDoc && state.pdfPage > 1) renderPdfPage(state.pdfPage - 1);
                    } else if (e.key === 'ArrowRight') {
                        if (state.epubRendition) state.epubRendition.next();
                        else if (state.pdfDoc && state.pdfPage < state.pdfDoc.numPages) renderPdfPage(state.pdfPage + 1);
                    }
                });
            }
        }

        wrapper.classList.add('open');
        refreshDriveBtn();
        await initLibraryData(false);
    };

    const initLibraryData = async (forceRefresh) => {
        const grid = document.getElementById('ds-books-grid');
        if (forceRefresh || state.defaultBooks.length === 0) {
            grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:50px;"><div class="ds-spinner" style="margin:0 auto 12px;"></div><div style="color:#94a3b8;">Đang đồng bộ thư viện sách...</div></div>`;
        }

        try {
            const [defRes, stateRes] = await Promise.all([
                callGAS({ action: 'get_default_books' }),
                state.userId !== 'guest_local' ? callGAS({ action: 'get_user_state' }) : Promise.resolve(null),
                loadPersonalDriveBooks().catch(() => {})
            ]);

            if (defRes && defRes.status === 'success') {
                state.defaultBooks = Array.isArray(defRes.books) ? defRes.books : [];
            }
            if (stateRes && stateRes.status === 'success' && stateRes.state) {
                state.userState = Object.assign(state.userState, stateRes.state);
                saveLocalUserState();
            }
            renderLibraryGrid();
        } catch (err) {
            grid.innerHTML = `<div style="grid-column:1/-1; color:#f72585; text-align:center; padding:30px;">❌ Lỗi kết nối máy chủ: ${escapeHtml(err.message)}</div>`;
        }
    };

    return {
        name: 'Đọc sách',
        bgColor: '#7c3aed',
        icon: `<svg viewBox="0 0 24 24"><path fill="white" d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z"/></svg>`,
        action: runTool
    };
});
