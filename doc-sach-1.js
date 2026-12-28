/*
   MODULE: ĐỌC SÁCH EPUB PRO (THUẦN ĐỌC BẰNG MẮT - CHỈ HỖ TRỢ .EPUB)
   - 2 Nguồn: Kho mặc định (Drive Admin) & Drive cá nhân (OAuth2 ThuVienSach)
   - Hiệu ứng lật trang sách 3D có nội dung chữ thật & mặt sau giấy mờ khi vuốt tay / bấm mũi tên
   - Đồng bộ toàn bộ cài đặt giao diện (Nền, Độ ấm, Font, Cỡ chữ, Kiểu đọc) giữa nhiều thiết bị
   - Cơ chế 1 mốc đánh dấu duy nhất cho mỗi cuốn sách (ưu tiên mốc xa nhất, bấm Đánh dấu mới ghi đè lùi)
   - Thống kê hành trình đọc sách chi tiết (Streak, Biểu đồ 7 ngày, Thời gian từng sách)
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

    const THEMES = {
        light: { name: 'Trắng sáng',   bg: '#ffffff', text: '#1e293b', link: '#0284c7', backBg: '#f1f5f9' },
        sepia: { name: 'Giấy sách',    bg: '#f5ecd9', text: '#433422', link: '#8b4513', backBg: '#ebdec4' },
        eink:  { name: 'E-Ink',        bg: '#eae6df', text: '#1a1a1a', link: '#333333', backBg: '#dcd7ce' },
        green: { name: 'Xanh dịu mắt', bg: '#cce8cf', text: '#1e3a24', link: '#0f5132', backBg: '#bddcc0' },
        dark:  { name: 'Ban đêm',      bg: '#0b0e17', text: '#cbd5e1', link: '#38bdf8', backBg: '#111827' }
    };

    const HL_COLORS = [
        { key: 'yellow', hex: '#fde047', label: 'Vàng' },
        { key: 'green',  hex: '#86efac', label: 'Xanh lá' },
        { key: 'pink',   hex: '#f9a8d4', label: 'Hồng' },
        { key: 'blue',   hex: '#7dd3fc', label: 'Xanh dương' }
    ];

    const MY_CSS = `
        #ds-wrapper { display:none; position:fixed; top:0; right:0; bottom:0; left:0; background:#07090e; z-index:2147483647; font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif; color:#cbd5e1; padding-bottom:env(safe-area-inset-bottom); box-sizing:border-box; }
        #ds-wrapper.open { display:flex; flex-direction:column; }
        #ds-wrapper * { box-sizing:border-box; }

        /* HEADER */
        .ds-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:flex-start; padding:10px 16px; background:#0b0e17; border-bottom:1px solid #1b2234; gap:8px 10px; }
        .ds-header-main { flex:1; min-width:0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px 10px; }
        .ds-header-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
        .ds-header-right { flex-shrink:0; display:flex; align-items:center; gap:8px; }
        .ds-brand { display:flex; align-items:center; gap:8px; min-height:34px; }
        .ds-brand-icon { flex-shrink:0; width:34px; height:34px; border-radius:10px; background:linear-gradient(135deg,#00f2fe,#6366f1,#f72585); display:flex; align-items:center; justify-content:center; font-size:17px; box-shadow:0 0 16px rgba(0,242,254,0.3); }
        .ds-title { font-size:16px; font-weight:800; color:#fff; white-space:nowrap; }
        .ds-title span { background:linear-gradient(90deg,#00f2fe,#9d4edd,#f72585); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }
        @media(max-width:480px) {
            .ds-header { padding:10px 12px; gap:8px; }
            .ds-brand-icon { width:30px; height:30px; font-size:15px; }
            .ds-title { font-size:14.5px; }
            .ds-header-right { gap:6px; }
            .ds-header-right .ds-btn { padding:7px 9px; font-size:11.5px; }
        }

        .ds-btn { padding:7px 12px; border-radius:9px; border:1px solid #1b2234; background:#0f1420; color:#e2e8f0; font-size:12px; font-weight:700; cursor:pointer; transition:0.18s; display:inline-flex; align-items:center; gap:6px; white-space:nowrap; }
        .ds-btn:hover { border-color:#00f2fe; color:#00f2fe; }
        .ds-btn.primary { background:linear-gradient(90deg,#00f2fe,#2563eb); border-color:transparent; color:#07090e; font-weight:800; }
        .ds-btn.emerald { background:rgba(16,185,129,0.14); border-color:rgba(16,185,129,0.35); color:#10b981; }
        .ds-btn.connected { background:rgba(16,185,129,0.14); border-color:rgba(16,185,129,0.4); color:#10b981; }
        .ds-close { flex-shrink:0; width:34px; height:34px; border-radius:9px; background:#0f1420; border:1px solid #1b2234; color:#94a3b8; font-size:16px; cursor:pointer; display:flex; align-items:center; justify-content:center; }
        .ds-close:hover { background:rgba(247,37,133,0.18); border-color:#f72585; color:#fff; }

        /* LIBRARY & JOURNEY VIEW */
        #ds-lib-view { flex:1; min-height:0; display:flex; flex-direction:column; overflow:hidden; }
        .ds-lib-toolbar { flex-shrink:0; padding:10px 18px; background:#090c14; border-bottom:1px solid #1b2234; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; }
        .ds-lib-tabs { display:flex; gap:6px; flex-wrap:wrap; }
        .ds-lib-tab { padding:7px 12px; border-radius:9px; border:1px solid #1b2234; background:#0f1420; color:#94a3b8; font-size:12px; font-weight:700; cursor:pointer; }
        .ds-lib-tab.active { background:rgba(0,242,254,0.14); border-color:#00f2fe; color:#00f2fe; }
        .ds-input { padding:8px 12px; border-radius:9px; border:1px solid #1b2234; background:#07090e; color:#f1f5f9; font-size:12.5px; outline:none; }
        .ds-input:focus { border-color:#00f2fe; }

        .ds-epub-notice { flex-shrink:0; padding:7px 18px; background:rgba(0,242,254,0.06); border-bottom:1px solid #1b2234; font-size:11.5px; color:#94a3b8; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; }
        .ds-epub-notice b { color:#00f2fe; }

        .ds-books-scroll { flex:1; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:18px; }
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

        /* JOURNEY STATS DASHBOARD */
        .ds-journey-kpi-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px; margin-bottom:16px; }
        .ds-journey-kpi { background:#0f1420; border:1px solid #1b2234; border-radius:14px; padding:16px; text-align:center; }
        .ds-journey-kpi-val { font-size:28px; font-weight:900; line-height:1.15; margin-bottom:4px; }
        .ds-journey-kpi-lbl { font-size:11px; font-weight:800; color:#94a3b8; text-transform:uppercase; letter-spacing:0.5px; }
        .ds-journey-panel { background:#0f1420; border:1px solid #1b2234; border-radius:14px; padding:16px; margin-bottom:16px; }
        .ds-bar-chart { display:grid; grid-template-columns:repeat(7, 1fr); gap:10px; align-items:end; height:140px; padding-top:20px; border-bottom:1px solid #1b2234; }
        .ds-bar-col { display:flex; flex-direction:column; align-items:center; justify-content:flex-end; height:100%; gap:6px; }
        .ds-bar-fill { width:100%; max-width:34px; border-radius:6px 6px 0 0; background:linear-gradient(180deg,#00f2fe,#2563eb); transition:height 0.3s; min-height:4px; }
        .ds-timeline-item { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:12px; border-radius:12px; background:#07090e; border:1px solid #1b2234; margin-bottom:8px; flex-wrap:wrap; }

        /* READER VIEW */
        #ds-reader-view { display:none; flex:1; min-height:0; flex-direction:column; position:relative; overflow:hidden; }
        #ds-reader-view.active { display:flex; }

        .ds-reader-top { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:8px 14px; background:#0b0e17; border-bottom:1px solid #1b2234; gap:8px; flex-wrap:wrap; z-index:20; }
        .ds-reader-title { font-size:13px; font-weight:800; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1; min-width:120px; }
        .ds-reader-tools { display:flex; gap:6px; flex-wrap:wrap; align-items:center; }

        .ds-reader-stage { flex:1; min-height:0; position:relative; width:100%; overflow:hidden; display:flex; justify-content:center; align-items:stretch; perspective:2200px; }
        #ds-epub-area { width:100%; height:100%; position:relative; overflow:hidden; transform-style:preserve-3d; }
        #ds-epub-nav-prev, #ds-epub-nav-next { position:absolute; top:0; bottom:0; width:44px; background:transparent; border:none; color:rgba(148,163,184,0.35); font-size:22px; cursor:pointer; z-index:6; transition:0.15s; }
        #ds-epub-nav-prev { left:0; } #ds-epub-nav-next { right:0; }
        #ds-epub-nav-prev:hover, #ds-epub-nav-next:hover { background:rgba(0,242,254,0.08); color:#00f2fe; }

        /* 3D REAL PAPER BOOK FLIP LAYERS */
        #ds-under-sheet { display:none; position:absolute; inset:0; z-index:10; pointer-events:none; overflow:hidden; }
        #ds-flip-cast-shadow { display:none; position:absolute; inset:0; z-index:11; pointer-events:none; background:linear-gradient(90deg, rgba(0,0,0,0.36) 0%, rgba(0,0,0,0.08) 45%, transparent 100%); opacity:0; }
        #ds-flip-sheet { display:none; position:absolute; inset:0; z-index:12; pointer-events:none; transform-style:preserve-3d; transform-origin:left center; }
        .ds-flip-face { position:absolute; inset:0; overflow:hidden; backface-visibility:hidden; -webkit-backface-visibility:hidden; }
        .ds-flip-front { box-shadow:6px 0 28px rgba(0,0,0,0.28); }
        .ds-flip-front-shade { position:absolute; inset:0; pointer-events:none; z-index:2; background:linear-gradient(90deg, rgba(0,0,0,0.08) 0%, rgba(255,255,255,0.08) 12%, transparent 35%, rgba(0,0,0,0.04) 100%); }
        .ds-flip-back { transform:rotateY(180deg); box-shadow:-6px 0 28px rgba(0,0,0,0.28); }
        .ds-flip-back-mirror { position:absolute; inset:0; transform:scaleX(-1); opacity:0.13; pointer-events:none; filter:blur(0.4px); }
        .ds-flip-back-fold { position:absolute; inset:0; pointer-events:none; background:linear-gradient(270deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.16) 10%, transparent 55%, rgba(0,0,0,0.08) 100%); }
        .ds-spine-shadow { position:absolute; top:0; bottom:0; left:0; width:16px; pointer-events:none; z-index:4; background:linear-gradient(90deg, rgba(0,0,0,0.14), transparent); }

        .ds-warmth-overlay { position:absolute; inset:0; pointer-events:none; z-index:15; background:rgba(255,147,41,0); transition:0.15s; }

        .ds-reader-bottom { flex-shrink:0; display:flex; align-items:center; gap:10px; padding:8px 16px; background:#0b0e17; border-top:1px solid #1b2234; font-size:12px; z-index:20; flex-wrap:wrap; }
        .ds-scrubber { flex:1; min-width:120px; accent-color:#00f2fe; cursor:pointer; }
        .ds-saved-mark-pill { display:none; padding:4px 10px; border-radius:20px; background:rgba(245,158,11,0.15); border:1px solid rgba(245,158,11,0.4); color:#fbbf24; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap; }
        .ds-saved-mark-pill.show { display:inline-block; }

        /* SIDEBAR DRAWER */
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
        #ds-loading { display:none; position:fixed; top:0; right:0; bottom:0; left:0; background:rgba(7,9,14,0.86); backdrop-filter:blur(6px); z-index:2147483660; justify-content:center; align-items:center; flex-direction:column; color:#fff; padding:20px; text-align:center; }
        #ds-loading.open { display:flex; }
        .ds-spinner { border:4px solid #1b2234; border-top:4px solid #00f2fe; border-radius:50%; width:40px; height:40px; animation:ds-spin 1s linear infinite; margin-bottom:12px; }
        @keyframes ds-spin { 100% { transform:rotate(360deg); } }
    `;

    const defaultStatsObj = () => ({
        totalMinutes: 0,
        dailyGoalMinutes: 20,
        streakDays: 0,
        bestStreak: 0,
        lastReadDate: '',
        dailyMinutes: {},
        pagesRead: 0,
        completedIds: [],
        bookMinutes: {}
    });

    const defaultPrefsObj = () => ({
        theme: 'sepia',
        fontFamily: 'Georgia, serif',
        fontSize: 18,
        lineHeight: 1.65,
        flow: 'paginated',
        warmth: 0,
        updatedAt: 0
    });

    const state = {
        userId: 'guest_local',
        libTab: 'all',
        searchQuery: '',
        defaultBooks: [],
        personalBooks: [],
        personalFolderId: '',
        userState: {
            favorites: [],
            progress: {},
            highlights: {},
            stats: defaultStatsObj(),
            prefs: defaultPrefsObj()
        },
        currentBook: null,
        epubBook: null,
        epubRendition: null,
        epubToc: [],
        currentCfi: '',
        currentPct: 0,
        currentPctFloat: 0,
        locationsReady: false,
        drawerTab: 'toc',
        selectionPending: null,
        readTimer: null,
        isFlipping: false
    };

    const getLocalStateKey = () => `ds_epub_state_v2_${state.userId}`;
    const getCoverKey = (id) => `ds_cover_${id}`;

    const getTodayKey = () => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };

    const saveLocalUserState = () => {
        try { localStorage.setItem(getLocalStateKey(), JSON.stringify(state.userState)); } catch (e) {}
    };
    const loadLocalUserState = () => {
        try {
            const s = JSON.parse(localStorage.getItem(getLocalStateKey()) || 'null');
            if (s) {
                state.userState.favorites = Array.isArray(s.favorites) ? s.favorites : [];
                state.userState.progress = s.progress || {};
                state.userState.highlights = s.highlights || {};
                state.userState.stats = Object.assign(defaultStatsObj(), s.stats || {});
                state.userState.prefs = Object.assign(defaultPrefsObj(), s.prefs || {});
            }
        } catch (e) {}
    };

    const callGAS = async (payload, keepalive = false) => {
        const res = await fetch(READER_API_URL, {
            method: 'POST',
            keepalive: keepalive,
            body: JSON.stringify(Object.assign({ actorUser: state.userId }, payload))
        });
        const txt = await res.text();
        if (txt && txt.trim().startsWith('<')) throw new Error('API GAS chưa cấp quyền Anyone!');
        return JSON.parse(txt);
    };

    let syncTimeout = null;
    const syncUserStateToCloud = (immediate = false, keepalive = false) => {
        saveLocalUserState();
        if (state.userId === 'guest_local') return;
        if (syncTimeout) clearTimeout(syncTimeout);
        const run = () => {
            callGAS({ action: 'save_user_state', state: state.userState }, keepalive)
                .then(res => {
                    if (res && res.status === 'success') {
                        if (res.progress) state.userState.progress = res.progress;
                        if (res.prefs) state.userState.prefs = Object.assign(defaultPrefsObj(), res.prefs);
                        saveLocalUserState();
                    }
                })
                .catch(() => {});
        };
        if (immediate) run();
        else syncTimeout = setTimeout(run, 800);
    };

    const mergeCloudState = (cloudState) => {
        if (!cloudState) return;
        // 1. Hợp nhất tiến độ đọc theo quy tắc thông minh (manualEpoch cao hơn -> pctFloat lớn hơn)
        const localProg = state.userState.progress || {};
        const cloudProg = cloudState.progress || {};
        const mergedProg = Object.assign({}, localProg);

        Object.keys(cloudProg).forEach(bid => {
            const c = cloudProg[bid];
            const l = mergedProg[bid];
            if (!l) {
                mergedProg[bid] = c;
                return;
            }
            const cEpoch = Number(c.manualEpoch) || 0;
            const lEpoch = Number(l.manualEpoch) || 0;
            if (cEpoch > lEpoch) {
                mergedProg[bid] = c;
            } else if (cEpoch === lEpoch) {
                const cFloat = Number(c.pctFloat !== undefined ? c.pctFloat : (c.pct || 0) / 100);
                const lFloat = Number(l.pctFloat !== undefined ? l.pctFloat : (l.pct || 0) / 100);
                if (cFloat > lFloat) mergedProg[bid] = c;
            }
        });

        // 2. Hợp nhất Cài đặt tùy chỉnh (theme, font, cỡ chữ, độ ấm...) theo updatedAt mới nhất
        if (cloudState.prefs) {
            const cp = Object.assign(defaultPrefsObj(), cloudState.prefs);
            const lp = state.userState.prefs || defaultPrefsObj();
            if ((Number(cp.updatedAt) || 0) >= (Number(lp.updatedAt) || 0)) {
                state.userState.prefs = cp;
            }
        }

        state.userState.favorites = Array.isArray(cloudState.favorites) ? cloudState.favorites : state.userState.favorites;
        state.userState.progress = mergedProg;
        state.userState.highlights = Object.assign({}, state.userState.highlights, cloudState.highlights || {});

        if (cloudState.stats) {
            const cs = Object.assign(defaultStatsObj(), cloudState.stats);
            const ls = state.userState.stats || defaultStatsObj();
            cs.totalMinutes = Math.max(cs.totalMinutes || 0, ls.totalMinutes || 0);
            cs.pagesRead = Math.max(cs.pagesRead || 0, ls.pagesRead || 0);
            cs.bestStreak = Math.max(cs.bestStreak || 0, ls.bestStreak || 0);
            cs.completedIds = Array.from(new Set([...(cs.completedIds || []), ...(ls.completedIds || [])]));
            state.userState.stats = cs;
        }
        saveLocalUserState();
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
            if (f.name && f.name.toLowerCase().endsWith('.epub')) {
                list.push({
                    id: f.id,
                    name: f.name,
                    ext: 'epub',
                    mimeType: f.mimeType,
                    size: parseInt(f.size || 0, 10),
                    category: 'Drive cá nhân',
                    source: 'personal'
                });
            }
        });
        state.personalBooks = list;
    };

    const uploadPersonalBookFile = async (file) => {
        const gds = getDriveService();
        if (!gds || !gds.hasValidToken()) {
            const ok = await connectPersonalDrive();
            if (!ok) throw new Error('Cần kết nối Google Drive để tải sách lên!');
        }
        if (typeof gds.uploadFile === 'function') {
            return await gds.uploadFile(file, 'ThuVienSach', file.name);
        }
        const folderId = await ensurePersonalBookFolder();
        return await gds.uploadFileToFolder(file, folderId, file.name);
    };

    const renderJourneyDashboard = (container) => {
        const st = state.userState.stats || defaultStatsObj();
        const allBooks = [...state.defaultBooks, ...state.personalBooks];
        const bookMap = new Map(allBooks.map(b => [b.id, b]));

        const totalMin = st.totalMinutes || 0;
        const hrs = Math.floor(totalMin / 60);
        const mins = totalMin % 60;
        const timeText = hrs > 0 ? `${hrs}g ${mins}p` : `${mins} phút`;

        const todayKey = getTodayKey();
        const todayMin = (st.dailyMinutes && st.dailyMinutes[todayKey]) || 0;
        const goalMin = st.dailyGoalMinutes || 20;
        const goalPct = Math.min(100, Math.round((todayMin / goalMin) * 100));

        const completedCount = (st.completedIds || []).length;
        const readingIds = Object.keys(state.userState.progress || {}).filter(id => {
            const p = state.userState.progress[id];
            return p && p.pct > 0 && !(st.completedIds || []).includes(id);
        });

        let totalHighlights = 0;
        Object.values(state.userState.highlights || {}).forEach(arr => { totalHighlights += (arr ? arr.length : 0); });

        const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const last7 = [];
        let maxDayMin = goalMin;
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            const val = (st.dailyMinutes && st.dailyMinutes[k]) || 0;
            if (val > maxDayMin) maxDayMin = val;
            last7.push({ label: i === 0 ? 'Nay' : dayNames[d.getDay()], val });
        }

        const barsHtml = last7.map(item => {
            const hPct = Math.round((item.val / Math.max(1, maxDayMin)) * 100);
            return `
                <div class="ds-bar-col">
                    <div style="font-size:10px; color:${item.val > 0 ? '#00f2fe' : '#64748b'}; font-weight:700;">${item.val}p</div>
                    <div class="ds-bar-fill" style="height:${Math.max(4, hPct)}%;"></div>
                    <div style="font-size:11px; color:#94a3b8; font-weight:700;">${item.label}</div>
                </div>
            `;
        }).join('');

        const progEntries = Object.keys(state.userState.progress || {})
            .map(id => ({ id, prog: state.userState.progress[id], book: bookMap.get(id) }))
            .filter(x => x.book)
            .sort((a, b) => (b.prog.updatedAt || 0) - (a.prog.updatedAt || 0));

        const timelineHtml = progEntries.length === 0
            ? `<div style="color:#64748b; text-align:center; padding:25px;">Bạn chưa mở cuốn sách nào. Hãy chọn một cuốn sách để bắt đầu hành trình!</div>`
            : progEntries.map(entry => {
                const { id, prog, book } = entry;
                const isDone = (st.completedIds || []).includes(id) || (prog.pct >= 98);
                const bMin = (st.bookMinutes && st.bookMinutes[id]) || 0;
                const hlCount = (state.userState.highlights[id] || []).length;
                const cleanTitle = book.name.replace(/\.epub$/i, '');
                const lastStr = prog.updatedAt ? new Date(prog.updatedAt).toLocaleString('vi-VN') : '';

                return `
                    <div class="ds-timeline-item">
                        <div style="flex:1; min-width:200px;">
                            <div style="font-size:14px; font-weight:800; color:#fff; margin-bottom:4px;">
                                ${isDone ? '🏆' : '📖'} ${escapeHtml(cleanTitle)}
                            </div>
                            <div style="font-size:11.5px; color:#94a3b8; display:flex; gap:12px; flex-wrap:wrap;">
                                <span>Mốc đọc: <b style="color:${isDone ? '#10b981' : '#00f2fe'};">${prog.pct || 0}%</b></span>
                                <span>Thời gian: <b style="color:#f59e0b;">${bMin} phút</b></span>
                                <span>Highlight: <b>${hlCount}</b></span>
                                ${lastStr ? `<span>Gần nhất: ${escapeHtml(lastStr)}</span>` : ''}
                            </div>
                        </div>
                        <button type="button" class="ds-btn primary ds-journey-open" data-id="${escapeHtml(id)}" data-src="${escapeHtml(book.source)}">Đọc tiếp ➡</button>
                    </div>
                `;
            }).join('');

        container.innerHTML = `
            <div class="ds-journey-kpi-grid">
                <div class="ds-journey-kpi">
                    <div class="ds-journey-kpi-val" style="color:#00f2fe;">${timeText}</div>
                    <div class="ds-journey-kpi-lbl">⏱️ Tổng thời gian đọc</div>
                    <div style="font-size:11px; color:#94a3b8; margin-top:6px;">Hôm nay: <b>${todayMin}/${goalMin} phút (${goalPct}%)</b></div>
                </div>
                <div class="ds-journey-kpi">
                    <div class="ds-journey-kpi-val" style="color:#f59e0b;">${st.streakDays || 0} ngày</div>
                    <div class="ds-journey-kpi-lbl">🔥 Chuỗi đọc liên tiếp</div>
                    <div style="font-size:11px; color:#94a3b8; margin-top:6px;">Kỷ lục: <b>${st.bestStreak || st.streakDays || 0} ngày</b></div>
                </div>
                <div class="ds-journey-kpi">
                    <div class="ds-journey-kpi-val" style="color:#10b981;">${completedCount}</div>
                    <div class="ds-journey-kpi-lbl">🏆 Sách hoàn thành</div>
                    <div style="font-size:11px; color:#94a3b8; margin-top:6px;">Đang đọc: <b>${readingIds.length} cuốn</b></div>
                </div>
                <div class="ds-journey-kpi">
                    <div class="ds-journey-kpi-val" style="color:#c084fc;">${st.pagesRead || 0}</div>
                    <div class="ds-journey-kpi-lbl">📄 Tổng trang đã lật</div>
                    <div style="font-size:11px; color:#94a3b8; margin-top:6px;">Tổng Highlight: <b>${totalHighlights}</b></div>
                </div>
            </div>

            <div class="ds-journey-panel">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:8px;">
                    <b style="font-size:13px; color:#00f2fe; text-transform:uppercase;">📊 Thói quen đọc 7 ngày gần nhất</b>
                    <div style="font-size:12px; color:#94a3b8; display:flex; align-items:center; gap:6px;">
                        <span>Mục tiêu ngày:</span>
                        <select id="ds-goal-sel" class="ds-input" style="padding:4px 8px;">
                            <option value="10" ${goalMin === 10 ? 'selected' : ''}>10 phút</option>
                            <option value="20" ${goalMin === 20 ? 'selected' : ''}>20 phút</option>
                            <option value="30" ${goalMin === 30 ? 'selected' : ''}>30 phút</option>
                            <option value="60" ${goalMin === 60 ? 'selected' : ''}>60 phút</option>
                        </select>
                    </div>
                </div>
                <div class="ds-bar-chart">${barsHtml}</div>
            </div>

            <div class="ds-journey-panel">
                <b style="display:block; font-size:13px; color:#FFD700; text-transform:uppercase; margin-bottom:12px;">🗓️ Nhật ký hành trình đọc từng cuốn sách</b>
                ${timelineHtml}
            </div>
        `;

        document.getElementById('ds-goal-sel').onchange = (e) => {
            state.userState.stats.dailyGoalMinutes = parseInt(e.target.value, 10) || 20;
            syncUserStateToCloud();
            renderJourneyDashboard(container);
        };
        container.querySelectorAll('.ds-journey-open').forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute('data-id');
                const src = btn.getAttribute('data-src');
                const bookObj = (src === 'personal' ? state.personalBooks : state.defaultBooks).find(x => x.id === id);
                if (bookObj) openBook(bookObj);
            };
        });
    };

    const renderLibraryGrid = () => {
        const scrollWrap = document.getElementById('ds-books-scroll');
        if (!scrollWrap) return;

        if (state.libTab === 'journey') {
            renderJourneyDashboard(scrollWrap);
            return;
        }

        scrollWrap.innerHTML = `<div class="ds-books-grid" id="ds-books-grid"></div>`;
        const grid = document.getElementById('ds-books-grid');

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
                    <div style="font-size:15px; font-weight:800; color:#fff; margin-bottom:8px;">Kết nối Google Drive cá nhân để thêm & đọc sách của riêng bạn</div>
                    <p style="font-size:12.5px; color:#94a3b8; margin-bottom:16px;">📌 Lưu ý: Hệ thống chỉ hỗ trợ tải lên định dạng sách <b>.EPUB</b>.</p>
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
            grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:50px 20px; color:#64748b;">Không tìm thấy cuốn sách .EPUB nào.</div>`;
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
            const cleanTitle = b.name.replace(/\.epub$/i, '');

            return `
                <div class="ds-book-card" data-id="${escapeHtml(b.id)}" data-source="${escapeHtml(b.source)}">
                    <div class="ds-cover-box" style="background:${bgGrad};">
                        <span class="ds-ext-tag">EPUB</span>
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
                syncUserStateToCloud(true);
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
            if (!res.ok) throw new Error('Không tải được file EPUB từ Google Drive!');
            return await res.arrayBuffer();
        }

        const json = await callGAS({ action: 'download_default_file', fileId: bookObj.id });
        if (json.status !== 'success') throw new Error(json.msg || 'Lỗi tải file sách');
        const bin = atob(json.base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes.buffer;
    };

    const cleanupReaderInstance = () => {
        if (state.readTimer) { clearInterval(state.readTimer); state.readTimer = null; }
        if (state.epubRendition) { try { state.epubRendition.destroy(); } catch (e) {} state.epubRendition = null; }
        if (state.epubBook) { try { state.epubBook.destroy(); } catch (e) {} state.epubBook = null; }
        state.locationsReady = false;
        document.getElementById('ds-epub-area').innerHTML = '';
        document.getElementById('ds-sel-popover').classList.remove('open');
        document.getElementById('ds-drawer').classList.remove('open');
        document.getElementById('ds-appear-panel').classList.remove('open');
    };

    const applyThemeStylesToReader = () => {
        const prefs = state.userState.prefs || defaultPrefsObj();
        const th = THEMES[prefs.theme] || THEMES.sepia;
        const stage = document.getElementById('ds-reader-stage');
        const warmEl = document.getElementById('ds-warmth-overlay');
        if (stage) stage.style.background = th.bg;
        if (warmEl) warmEl.style.background = `rgba(255, 145, 35, ${(prefs.warmth || 0) * 0.38})`;

        if (state.epubRendition) {
            state.epubRendition.themes.register('custom', {
                body: {
                    background: `${th.bg} !important`,
                    color: `${th.text} !important`,
                    'font-family': `${prefs.fontFamily} !important`,
                    'font-size': `${prefs.fontSize}px !important`,
                    'line-height': `${prefs.lineHeight} !important`,
                    padding: '10px 20px !important'
                },
                'p, div, span, li': {
                    color: `${th.text} !important`,
                    'font-family': `${prefs.fontFamily} !important`,
                    'line-height': `${prefs.lineHeight} !important`
                },
                a: { color: `${th.link} !important` }
            });
            state.epubRendition.themes.select('custom');
            state.epubRendition.themes.fontSize(`${prefs.fontSize}px`);
        }
    };

    // Chụp ảnh DOM trang hiện tại bên trong iframe (dùng Shadow DOM để giữ nguyên 100% chữ & kiểu chữ)
    const captureCurrentPageSnapshotInto = (targetEl) => {
        if (!targetEl) return false;
        const epubContainer = document.querySelector('#ds-epub-mount .epub-container');
        const iframe = epubContainer ? epubContainer.querySelector('iframe') : document.querySelector('#ds-epub-mount iframe');
        if (!iframe || !iframe.contentDocument || !iframe.contentDocument.body) return false;

        const doc = iframe.contentDocument;
        const win = iframe.contentWindow;
        const prefs = state.userState.prefs || defaultPrefsObj();
        const th = THEMES[prefs.theme] || THEMES.sepia;

        const viewW = epubContainer ? epubContainer.clientWidth : iframe.clientWidth;
        const viewH = epubContainer ? epubContainer.clientHeight : iframe.clientHeight;
        const sx = (epubContainer ? epubContainer.scrollLeft : 0) || (win ? win.scrollX : 0) || 0;
        const sy = (epubContainer ? epubContainer.scrollTop : 0) || (win ? win.scrollY : 0) || 0;

        targetEl.innerHTML = '';
        const host = document.createElement('div');
        host.style.cssText = `width:${viewW}px; height:${viewH}px; overflow:hidden; background:${th.bg}; position:relative;`;
        const shadow = host.attachShadow({ mode: 'open' });

        const headStyles = Array.from(doc.querySelectorAll('style')).map(s => s.outerHTML).join('');
        const htmlStyle = doc.documentElement.getAttribute('style') || '';
        const bodyStyle = doc.body.getAttribute('style') || '';
        const fullW = doc.body.scrollWidth || viewW;
        const fullH = doc.body.scrollHeight || viewH;

        shadow.innerHTML = `
            ${headStyles}
            <style>
                :host { all: initial; display:block; width:${viewW}px; height:${viewH}px; overflow:hidden; background:${th.bg}; }
                .snap-root { width:${viewW}px; height:${viewH}px; overflow:hidden; background:${th.bg}; }
                .snap-body { width:${fullW}px; height:${fullH}px; transform:translate(${-sx}px, ${-sy}px); box-sizing:border-box; }
            </style>
            <div class="snap-root" style="${escapeHtml(htmlStyle)}">
                <div class="snap-body" style="${escapeHtml(bodyStyle)}">${doc.body.innerHTML}</div>
            </div>
        `;

        targetEl.appendChild(host);
        return true;
    };

    const prepareFlipVisualTheme = () => {
        const prefs = state.userState.prefs || defaultPrefsObj();
        const th = THEMES[prefs.theme] || THEMES.sepia;
        const backEl = document.getElementById('ds-flip-back');
        const mirrorEl = document.getElementById('ds-flip-back-mirror');
        if (backEl) backEl.style.background = th.backBg || th.bg;
        if (mirrorEl) {
            mirrorEl.innerHTML = '';
            captureCurrentPageSnapshotInto(mirrorEl);
        }
    };

    const triggerPageFlip3D = (direction) => {
        if (!state.epubRendition || state.isFlipping) return;
        const prefs = state.userState.prefs || defaultPrefsObj();
        if (prefs.flow !== 'paginated') {
            if (direction === 'next') state.epubRendition.next();
            else state.epubRendition.prev();
            return;
        }

        const sheet = document.getElementById('ds-flip-sheet');
        const under = document.getElementById('ds-under-sheet');
        const castShadow = document.getElementById('ds-flip-cast-shadow');
        const frontContent = document.getElementById('ds-flip-front-content');

        state.isFlipping = true;

        if (direction === 'next') {
            const snapped = captureCurrentPageSnapshotInto(frontContent);
            prepareFlipVisualTheme();
            if (!snapped) {
                state.isFlipping = false;
                state.epubRendition.next();
                return;
            }

            sheet.style.display = 'block';
            sheet.style.transition = 'none';
            sheet.style.transformOrigin = 'left center';
            sheet.style.transform = 'rotateY(0deg)';
            castShadow.style.display = 'block';
            castShadow.style.transition = 'none';
            castShadow.style.opacity = '0.85';

            state.epubRendition.next();

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    sheet.style.transition = 'transform 0.52s cubic-bezier(0.22, 0.85, 0.36, 1)';
                    sheet.style.transform = 'rotateY(-180deg)';
                    castShadow.style.transition = 'opacity 0.52s ease';
                    castShadow.style.opacity = '0';
                });
            });

            setTimeout(() => {
                sheet.style.display = 'none';
                castShadow.style.display = 'none';
                frontContent.innerHTML = '';
                state.isFlipping = false;
            }, 540);
        } else {
            captureCurrentPageSnapshotInto(under);
            under.style.display = 'block';

            let doneRelocate = false;
            const runBackFlip = () => {
                if (doneRelocate) return;
                doneRelocate = true;
                captureCurrentPageSnapshotInto(frontContent);
                prepareFlipVisualTheme();

                sheet.style.display = 'block';
                sheet.style.transition = 'none';
                sheet.style.transformOrigin = 'left center';
                sheet.style.transform = 'rotateY(-180deg)';
                castShadow.style.display = 'block';
                castShadow.style.transition = 'none';
                castShadow.style.opacity = '0';

                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        sheet.style.transition = 'transform 0.52s cubic-bezier(0.22, 0.85, 0.36, 1)';
                        sheet.style.transform = 'rotateY(0deg)';
                        castShadow.style.transition = 'opacity 0.52s ease';
                        castShadow.style.opacity = '0.65';
                    });
                });

                setTimeout(() => {
                    sheet.style.display = 'none';
                    under.style.display = 'none';
                    castShadow.style.display = 'none';
                    frontContent.innerHTML = '';
                    under.innerHTML = '';
                    state.isFlipping = false;
                }, 540);
            };

            state.epubRendition.once('relocated', runBackFlip);
            state.epubRendition.prev();
            setTimeout(runBackFlip, 140);
        }
    };

    const startReadingClock = (bookId) => {
        if (state.readTimer) clearInterval(state.readTimer);
        if (!state.userState.stats) state.userState.stats = defaultStatsObj();
        const st = state.userState.stats;
        const todayKey = getTodayKey();

        if (st.lastReadDate !== todayKey) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
            st.streakDays = (st.lastReadDate === yKey) ? (st.streakDays || 0) + 1 : 1;
            if (st.streakDays > (st.bestStreak || 0)) st.bestStreak = st.streakDays;
            st.lastReadDate = todayKey;
            syncUserStateToCloud();
        }

        state.readTimer = setInterval(() => {
            const tKey = getTodayKey();
            st.totalMinutes = (st.totalMinutes || 0) + 1;
            if (!st.dailyMinutes) st.dailyMinutes = {};
            st.dailyMinutes[tKey] = (st.dailyMinutes[tKey] || 0) + 1;
            if (!st.bookMinutes) st.bookMinutes = {};
            st.bookMinutes[bookId] = (st.bookMinutes[bookId] || 0) + 1;
            syncUserStateToCloud();
        }, 60000);
    };

    const updateBottomBarUI = (curPctFloat) => {
        const pctInt = Math.max(0, Math.min(100, Math.round((curPctFloat || 0) * 100)));
        state.currentPct = pctInt;
        state.currentPctFloat = curPctFloat || 0;

        const lbl = document.getElementById('ds-prog-pct');
        const rng = document.getElementById('ds-scrubber');
        const savedPill = document.getElementById('ds-saved-mark-pill');

        if (lbl) lbl.innerText = `${pctInt}%`;
        if (rng) rng.value = pctInt;

        if (savedPill && state.currentBook) {
            const saved = state.userState.progress[state.currentBook.id];
            const savedFloat = saved ? (Number(saved.pctFloat !== undefined ? saved.pctFloat : (saved.pct || 0) / 100)) : 0;
            // Nếu người dùng đang lướt lùi lại phía sau mốc đã lưu -> hiện nút nhảy nhanh về mốc đã lưu
            if (saved && saved.loc && savedFloat - (curPctFloat || 0) > 0.004) {
                savedPill.innerText = `📍 Mốc lưu: ${saved.pct}% (Về mốc)`;
                savedPill.classList.add('show');
            } else {
                savedPill.classList.remove('show');
            }
        }
    };

    const openEpubReader = async (bookObj, arrayBuffer, restoredCfi) => {
        await ensureEpubLibs();
        const prefs = state.userState.prefs || defaultPrefsObj();
        const epubArea = document.getElementById('ds-epub-area');
        epubArea.innerHTML = `
            <div class="ds-spine-shadow"></div>
            <div id="ds-epub-mount" style="width:100%; height:100%;"></div>
            <div id="ds-under-sheet"></div>
            <div id="ds-flip-cast-shadow"></div>
            <div id="ds-flip-sheet">
                <div class="ds-flip-face ds-flip-front">
                    <div id="ds-flip-front-content" style="width:100%; height:100%;"></div>
                    <div class="ds-flip-front-shade"></div>
                </div>
                <div class="ds-flip-face ds-flip-back" id="ds-flip-back">
                    <div class="ds-flip-back-mirror" id="ds-flip-back-mirror"></div>
                    <div class="ds-flip-back-fold"></div>
                </div>
            </div>
            <button type="button" id="ds-epub-nav-prev">‹</button>
            <button type="button" id="ds-epub-nav-next">›</button>
        `;

        state.locationsReady = false;
        state.epubBook = window.ePub(arrayBuffer);
        state.epubRendition = state.epubBook.renderTo('ds-epub-mount', {
            width: '100%',
            height: '100%',
            flow: prefs.flow || 'paginated',
            spread: 'none'
        });

        await state.epubRendition.display(restoredCfi || undefined);
        applyThemeStylesToReader();

        // Vuốt tay lật trang 3D theo thời gian thực bên trong iframe sách
        state.epubRendition.hooks.content.register((contents) => {
            const doc = contents.document;
            const win = contents.window;
            let startX = 0, startY = 0, isSwiping = false, lastDx = 0, preNextTriggered = false;

            doc.addEventListener('touchstart', (e) => {
                if (e.touches.length !== 1 || state.isFlipping) return;
                startX = e.touches[0].clientX;
                startY = e.touches[0].clientY;
                lastDx = 0;
                isSwiping = false;
                preNextTriggered = false;
            }, { passive: true });

            doc.addEventListener('touchmove', (e) => {
                const curFlow = (state.userState.prefs && state.userState.prefs.flow) || 'paginated';
                if (e.touches.length !== 1 || curFlow !== 'paginated' || state.isFlipping) return;
                if (win.getSelection && win.getSelection().toString().trim() !== '') return;

                const dx = e.touches[0].clientX - startX;
                const dy = e.touches[0].clientY - startY;

                if (!isSwiping && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
                    isSwiping = true;
                    const frontContent = document.getElementById('ds-flip-front-content');
                    const under = document.getElementById('ds-under-sheet');
                    if (dx < 0) {
                        captureCurrentPageSnapshotInto(frontContent);
                        prepareFlipVisualTheme();
                        preNextTriggered = true;
                        state.epubRendition.next();
                    } else {
                        captureCurrentPageSnapshotInto(under);
                        under.style.display = 'block';
                        frontContent.innerHTML = '';
                        prepareFlipVisualTheme();
                    }
                }

                if (isSwiping) {
                    lastDx = dx;
                    const sheet = document.getElementById('ds-flip-sheet');
                    const castShadow = document.getElementById('ds-flip-cast-shadow');
                    const stageW = document.getElementById('ds-reader-stage').clientWidth || 360;
                    const ratio = Math.max(-1, Math.min(1, dx / stageW));

                    sheet.style.display = 'block';
                    sheet.style.transition = 'none';
                    sheet.style.transformOrigin = 'left center';

                    if (dx < 0) {
                        const deg = ratio * 165;
                        sheet.style.transform = `rotateY(${deg}deg)`;
                        castShadow.style.display = 'block';
                        castShadow.style.transition = 'none';
                        castShadow.style.opacity = String(Math.max(0, 0.85 * (1 - Math.abs(ratio))));
                    } else {
                        const deg = -165 + ratio * 165;
                        sheet.style.transform = `rotateY(${deg}deg)`;
                        castShadow.style.display = 'block';
                        castShadow.style.transition = 'none';
                        castShadow.style.opacity = String(Math.max(0, 0.65 * ratio));
                    }
                }
            }, { passive: true });

            doc.addEventListener('touchend', () => {
                if (!isSwiping) return;
                const sheet = document.getElementById('ds-flip-sheet');
                const under = document.getElementById('ds-under-sheet');
                const castShadow = document.getElementById('ds-flip-cast-shadow');
                const frontContent = document.getElementById('ds-flip-front-content');

                state.isFlipping = true;
                sheet.style.transition = 'transform 0.3s cubic-bezier(0.22, 0.85, 0.36, 1)';
                castShadow.style.transition = 'opacity 0.3s ease';

                if (lastDx < -45) {
                    sheet.style.transform = 'rotateY(-180deg)';
                    castShadow.style.opacity = '0';
                } else if (lastDx < 0) {
                    sheet.style.transform = 'rotateY(0deg)';
                    castShadow.style.opacity = '0';
                    if (preNextTriggered) state.epubRendition.prev();
                } else if (lastDx > 45) {
                    sheet.style.transform = 'rotateY(0deg)';
                    castShadow.style.opacity = '0';
                    state.epubRendition.prev();
                } else {
                    sheet.style.transform = 'rotateY(-180deg)';
                    castShadow.style.opacity = '0';
                }

                setTimeout(() => {
                    sheet.style.display = 'none';
                    under.style.display = 'none';
                    castShadow.style.display = 'none';
                    frontContent.innerHTML = '';
                    under.innerHTML = '';
                    state.isFlipping = false;
                }, 310);

                isSwiping = false;
            }, { passive: true });
        });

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

        const savedHls = state.userState.highlights[bookObj.id] || [];
        savedHls.forEach(hl => {
            try {
                state.epubRendition.annotations.highlight(hl.cfi, {}, () => {}, 'ds-hl', {
                    fill: hl.color || '#fde047',
                    'fill-opacity': '0.38'
                });
            } catch (e) {}
        });

        state.epubBook.ready.then(() => state.epubBook.locations.generate(1200)).then(() => {
            state.locationsReady = true;
            if (state.currentCfi) {
                const pFloat = state.epubBook.locations.percentageFromCfi(state.currentCfi) || 0;
                updateBottomBarUI(pFloat);
            }
        }).catch(() => {});

        let isFirstRelocate = true;
        state.epubRendition.on('relocated', (location) => {
            if (!location || !location.start) return;
            state.currentCfi = location.start.cfi;

            let pFloat = 0;
            if (state.locationsReady && state.epubBook && state.epubBook.locations && state.epubBook.locations.length() > 0) {
                pFloat = state.epubBook.locations.percentageFromCfi(location.start.cfi) || 0;
            } else if (location.start.percentage) {
                pFloat = location.start.percentage;
            }
            updateBottomBarUI(pFloat);

            if (!isFirstRelocate) {
                if (!state.userState.stats) state.userState.stats = defaultStatsObj();
                state.userState.stats.pagesRead = (state.userState.stats.pagesRead || 0) + 1;
                const pctInt = Math.round(pFloat * 100);
                if (pctInt >= 98 && !(state.userState.stats.completedIds || []).includes(bookObj.id)) {
                    if (!state.userState.stats.completedIds) state.userState.stats.completedIds = [];
                    state.userState.stats.completedIds.push(bookObj.id);
                    if (UI && UI.showToast) UI.showToast('🏆 Chúc mừng! Bạn đã hoàn thành cuốn sách này!');
                }
            }

            // QUY TẮC TỰ ĐỘNG LƯU MỐC ĐỌC:
            // Chỉ tự động ghi đè nếu người dùng đọc tiến tới xa hơn mốc đã lưu (pFloat > savedFloat).
            // Nếu người dùng lướt ngược về trang trước (VD 5% < 10%) thì GIỮ NGUYÊN mốc 10%.
            if (!isFirstRelocate && (state.locationsReady || pFloat > 0)) {
                const saved = state.userState.progress[bookObj.id];
                const savedFloat = saved ? (Number(saved.pctFloat !== undefined ? saved.pctFloat : (saved.pct || 0) / 100)) : -1;
                const curEpoch = saved ? (Number(saved.manualEpoch) || 0) : 0;

                if (pFloat > savedFloat) {
                    state.userState.progress[bookObj.id] = {
                        loc: location.start.cfi,
                        pct: Math.round(pFloat * 100),
                        pctFloat: pFloat,
                        manualEpoch: curEpoch,
                        updatedAt: Date.now()
                    };
                    updateBottomBarUI(pFloat);
                    syncUserStateToCloud();
                } else {
                    syncUserStateToCloud(); // Vẫn đồng bộ stats (số trang đã lật)
                }
            }
            isFirstRelocate = false;
        });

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

        document.getElementById('ds-epub-nav-prev').onclick = () => triggerPageFlip3D('prev');
        document.getElementById('ds-epub-nav-next').onclick = () => triggerPageFlip3D('next');
    };

    const openBook = async (bookObj) => {
        try {
            showLoading(`📖 Đang mở sách & đồng bộ mốc đọc, giao diện...`);

            const [buf, cloudRes] = await Promise.all([
                fetchBookArrayBuffer(bookObj),
                state.userId !== 'guest_local' ? callGAS({ action: 'get_user_state' }).catch(() => null) : Promise.resolve(null)
            ]);

            if (cloudRes && cloudRes.status === 'success' && cloudRes.state) {
                mergeCloudState(cloudRes.state);
            }

            const savedProg = state.userState.progress[bookObj.id];
            const restoredCfi = (savedProg && savedProg.loc) ? savedProg.loc : null;

            cleanupReaderInstance();
            state.currentBook = Object.assign({}, bookObj, { rawBuffer: buf });

            document.getElementById('ds-lib-view').style.display = 'none';
            document.getElementById('ds-reader-view').classList.add('active');
            document.getElementById('ds-reader-title').innerText = bookObj.name.replace(/\.epub$/i, '');
            updateReaderFavBtn();

            await openEpubReader(state.currentBook, buf, restoredCfi);
            startReadingClock(bookObj.id);
            hideLoading();

            if (restoredCfi && savedProg && savedProg.pct > 0 && UI && UI.showToast) {
                UI.showToast(`🔄 Đã mở lại đúng mốc đã lưu (${savedProg.pct}%)`);
            }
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
                    syncUserStateToCloud(true);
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

    const runTool = async () => {
        if (!READER_API_URL || READER_API_URL.includes('THAY_LINK_WEB_APP')) {
            return UI && UI.showMsg ? UI.showMsg('Chưa cấu hình API', 'Vui lòng dán link Web App GAS Đọc Sách vào READER_API_URL!', 'error') : alert('Chưa cấu hình READER_API_URL!');
        }

        state.userId = getUserId();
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

                <!-- VIEW 1: THƯ VIỆN SÁCH & HÀNH TRÌNH ĐỌC -->
                <div id="ds-lib-view">
                    <div class="ds-header">
                        <div class="ds-header-main">
                            <div class="ds-brand">
                                <div class="ds-brand-icon">📚</div>
                                <div class="ds-title">Thư Viện <span>Đọc Sách!</span></div>
                            </div>
                            <div class="ds-header-actions">
                                <button type="button" id="ds-drive-btn" class="ds-btn">☁️ Kết nối Drive cá nhân</button>
                                <label for="ds-up-book" class="ds-btn emerald" title="Chỉ hỗ trợ file sách định dạng .EPUB">⬆️ Tải sách (.EPUB)</label>
                                <input type="file" id="ds-up-book" accept=".epub" multiple style="display:none;">
                            </div>
                        </div>
                        <div class="ds-header-right">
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
                            <button type="button" class="ds-lib-tab" data-tab="journey">📊 Hành trình đọc</button>
                        </div>
                        <input type="text" id="ds-lib-search" class="ds-input" style="width:240px;" placeholder="🔍 Tìm tên sách, danh mục...">
                    </div>

                    <div class="ds-epub-notice">
                        <span>📌 <b>Lưu ý:</b> Tiện ích chỉ hỗ trợ đọc và tải lên định dạng sách <b>.EPUB</b>.</span>
                        <span>🔄 Vị trí đọc, Cài đặt giao diện & Hành trình đọc tự động đồng bộ giữa nhiều thiết bị.</span>
                    </div>

                    <div class="ds-books-scroll" id="ds-books-scroll"></div>
                </div>

                <!-- VIEW 2: TRÌNH ĐỌC SÁCH EPUB -->
                <div id="ds-reader-view">
                    <div class="ds-reader-top">
                        <button type="button" id="ds-back-lib" class="ds-btn">⬅ Thư viện</button>
                        <div class="ds-reader-title" id="ds-reader-title">---</div>
                        <div class="ds-reader-tools">
                            <button type="button" id="ds-btn-toc" class="ds-btn">📑 Mục lục & Note</button>
                            <button type="button" id="ds-btn-bm" class="ds-btn" title="Ghi đè mốc đánh dấu bằng trang hiện tại">🔖 Đánh dấu</button>
                            <button type="button" id="ds-btn-appear" class="ds-btn">Aa Giao diện</button>
                            <button type="button" id="ds-btn-fav-cur" class="ds-btn">🤍</button>
                        </div>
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
                                <option value="paginated">📖 Lật trang sách 3D (Vuốt / Mũi tên)</option>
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
                            <button type="button" class="ds-drawer-tab" data-dtab="search">Tìm</button>
                            <button type="button" id="ds-drawer-close" style="background:none; border:none; color:#94a3b8; padding:0 12px; cursor:pointer; font-size:16px;">✕</button>
                        </div>
                        <div class="ds-drawer-body" id="ds-drawer-body"></div>
                    </div>

                    <div class="ds-reader-stage" id="ds-reader-stage">
                        <div id="ds-epub-area"></div>
                        <div class="ds-warmth-overlay" id="ds-warmth-overlay"></div>
                    </div>

                    <div class="ds-reader-bottom">
                        <input type="range" id="ds-scrubber" class="ds-scrubber" min="0" max="100" value="0">
                        <button type="button" id="ds-saved-mark-pill" class="ds-saved-mark-pill" title="Nhấn để quay lại mốc đã lưu">📍 Mốc lưu: 0%</button>
                        <span id="ds-prog-pct" style="font-weight:800; color:#00f2fe; min-width:38px; text-align:right;">0%</span>
                    </div>
                </div>
            `;
            document.body.appendChild(wrapper);

            document.getElementById('ds-btn-close').onclick = () => {
                syncUserStateToCloud(true, true);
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

            // Upload file .EPUB từ máy lên Drive cá nhân
            document.getElementById('ds-up-book').onchange = async (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length === 0) return;

                const invalidFiles = files.filter(f => !f.name.toLowerCase().endsWith('.epub'));
                if (invalidFiles.length > 0) {
                    e.target.value = '';
                    return alert('⚠️ Hệ thống chỉ hỗ trợ tải lên định dạng sách .EPUB!\nCác file không hợp lệ: ' + invalidFiles.map(f => f.name).join(', '));
                }

                try {
                    for (let i = 0; i < files.length; i++) {
                        showLoading(`☁️ Đang tải sách .EPUB lên Drive của bạn (${i + 1}/${files.length}): ${files[i].name}`);
                        await uploadPersonalBookFile(files[i]);
                    }
                    await loadPersonalDriveBooks();
                    hideLoading();
                    renderLibraryGrid();
                    if (UI && UI.showToast) UI.showToast('✅ Đã thêm sách .EPUB vào Drive cá nhân!');
                } catch (err) {
                    hideLoading();
                    alert('❌ ' + (err?.message || err));
                } finally {
                    e.target.value = '';
                }
            };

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

            document.getElementById('ds-back-lib').onclick = () => {
                syncUserStateToCloud(true, true);
                cleanupReaderInstance();
                document.getElementById('ds-reader-view').classList.remove('active');
                document.getElementById('ds-lib-view').style.display = 'flex';
                renderLibraryGrid();
            };

            document.getElementById('ds-btn-fav-cur').onclick = () => {
                if (!state.currentBook) return;
                const id = state.currentBook.id;
                const idx = state.userState.favorites.indexOf(id);
                if (idx === -1) state.userState.favorites.push(id);
                else state.userState.favorites.splice(idx, 1);
                updateReaderFavBtn();
                syncUserStateToCloud(true);
            };

            // Chủ động bấm nút Đánh dấu -> Xóa mốc cũ, ghi đè bằng mốc hiện tại (kể cả khi lùi về trang trước)
            document.getElementById('ds-btn-bm').onclick = () => {
                if (!state.currentBook || !state.currentCfi) return;
                const id = state.currentBook.id;
                const prev = state.userState.progress[id];
                const nextEpoch = (prev ? (Number(prev.manualEpoch) || 0) : 0) + 1;

                state.userState.progress[id] = {
                    loc: state.currentCfi,
                    pct: state.currentPct,
                    pctFloat: state.currentPctFloat,
                    manualEpoch: nextEpoch,
                    updatedAt: Date.now()
                };
                updateBottomBarUI(state.currentPctFloat);
                syncUserStateToCloud(true);
                if (UI && UI.showToast) UI.showToast(`🔖 Đã ghi đè mốc đánh dấu tại ${state.currentPct}%!`);
            };

            // Nút quay nhanh về mốc đã lưu khi người dùng đang lùi về xem trang cũ
            document.getElementById('ds-saved-mark-pill').onclick = () => {
                if (!state.currentBook || !state.epubRendition) return;
                const saved = state.userState.progress[state.currentBook.id];
                if (saved && saved.loc) state.epubRendition.display(saved.loc);
            };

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

            // Cài đặt giao diện & đồng bộ sang Cloud qua prefs.updatedAt
            const touchPrefs = () => {
                if (!state.userState.prefs) state.userState.prefs = defaultPrefsObj();
                state.userState.prefs.updatedAt = Date.now();
                applyThemeStylesToReader();
                syncUserStateToCloud();
            };

            document.getElementById('ds-btn-appear').onclick = () => {
                const prefs = state.userState.prefs || defaultPrefsObj();
                const p = document.getElementById('ds-appear-panel');
                p.classList.toggle('open');
                document.getElementById('ds-fs-lbl').innerText = `${prefs.fontSize}px`;
                document.getElementById('ds-font-sel').value = prefs.fontFamily;
                document.getElementById('ds-flow-sel').value = prefs.flow;
                document.getElementById('ds-warmth-rng').value = prefs.warmth;
                p.querySelectorAll('.ds-theme-dot').forEach(d => d.classList.toggle('active', d.getAttribute('data-theme') === prefs.theme));
            };
            document.querySelectorAll('.ds-theme-dot').forEach(dot => {
                dot.onclick = () => {
                    state.userState.prefs.theme = dot.getAttribute('data-theme');
                    document.querySelectorAll('.ds-theme-dot').forEach(d => d.classList.toggle('active', d === dot));
                    touchPrefs();
                };
            });
            document.getElementById('ds-fs-dec').onclick = () => {
                state.userState.prefs.fontSize = Math.max(12, (state.userState.prefs.fontSize || 18) - 1);
                document.getElementById('ds-fs-lbl').innerText = `${state.userState.prefs.fontSize}px`;
                touchPrefs();
            };
            document.getElementById('ds-fs-inc').onclick = () => {
                state.userState.prefs.fontSize = Math.min(32, (state.userState.prefs.fontSize || 18) + 1);
                document.getElementById('ds-fs-lbl').innerText = `${state.userState.prefs.fontSize}px`;
                touchPrefs();
            };
            document.getElementById('ds-font-sel').onchange = (e) => {
                state.userState.prefs.fontFamily = e.target.value;
                touchPrefs();
            };
            document.getElementById('ds-flow-sel').onchange = (e) => {
                state.userState.prefs.flow = e.target.value;
                touchPrefs();
                if (state.currentBook) openBook(state.currentBook);
            };
            document.getElementById('ds-warmth-rng').oninput = (e) => {
                state.userState.prefs.warmth = parseFloat(e.target.value) || 0;
                touchPrefs();
            };

            document.getElementById('ds-scrubber').onchange = (e) => {
                const pct = (parseInt(e.target.value, 10) || 0) / 100;
                if (state.epubBook && state.epubBook.locations && state.epubBook.locations.length() > 0) {
                    const cfi = state.epubBook.locations.cfiFromPercentage(pct);
                    if (cfi) state.epubRendition.display(cfi);
                }
            };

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
                syncUserStateToCloud(true);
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

            if (!window._dsSyncLifecycleBound) {
                window._dsSyncLifecycleBound = true;
                document.addEventListener('visibilitychange', () => {
                    if (document.visibilityState === 'hidden' && state.currentBook) {
                        syncUserStateToCloud(true, true);
                    }
                });
                window.addEventListener('pagehide', () => {
                    if (state.currentBook) syncUserStateToCloud(true, true);
                });
                document.addEventListener('keydown', (e) => {
                    const rv = document.getElementById('ds-reader-view');
                    if (!rv || !rv.classList.contains('active')) return;
                    const tag = (document.activeElement && document.activeElement.tagName || '').toUpperCase();
                    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

                    if (e.key === 'ArrowLeft') triggerPageFlip3D('prev');
                    else if (e.key === 'ArrowRight') triggerPageFlip3D('next');
                });
            }
        }

        wrapper.classList.add('open');
        refreshDriveBtn();
        await initLibraryData(false);
    };

    const initLibraryData = async (forceRefresh) => {
        const scrollWrap = document.getElementById('ds-books-scroll');
        if (forceRefresh || state.defaultBooks.length === 0) {
            scrollWrap.innerHTML = `<div style="text-align:center; padding:50px;"><div class="ds-spinner" style="margin:0 auto 12px;"></div><div style="color:#94a3b8;">Đang đồng bộ thư viện sách .EPUB...</div></div>`;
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
                mergeCloudState(stateRes.state);
            }
            renderLibraryGrid();
        } catch (err) {
            scrollWrap.innerHTML = `<div style="color:#f72585; text-align:center; padding:30px;">❌ Lỗi kết nối máy chủ: ${escapeHtml(err.message)}</div>`;
        }
    };

    return {
        name: 'Đọc sách',
        bgColor: '#7c3aed',
        icon: `<svg viewBox="0 0 24 24"><path fill="white" d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z"/></svg>`,
        action: runTool
    };
});
