(function(context) {
    // ⚠️ DÁN LINK WEB APP GAS BÁO CÁO TRUYỀN THÔNG VÀO ĐÂY:
    const BCTT_API_URL = 'https://script.google.com/macros/s/AKfycbwg5Om5AV6MWlT4ysnquR0M3AarKQGtewWr-HurrK-C50CJPUqA8Z6lYG6tK9eab6Gi/exec';

    const getBossContext = () => {
        const userData = context && context.AUTH_STATE ? context.AUTH_STATE.userData : null;
        if (userData) {
            if (!userData.boss || String(userData.boss).trim() === '') return null;
            const uLower = String(userData.user || '').trim().toLowerCase();
            const bossStr = String(userData.boss || '').trim().toLowerCase();
            const bossCode = bossStr.split('-')[0].trim();
            const roleLower = String(userData.role || '').trim().toLowerCase();
            const isBoss = ['boss', 'ql', 'admin', 'manager', 'ch'].includes(roleLower) ||
                           (uLower !== '' && (uLower === bossCode || uLower === bossStr));
            if (!isBoss) return null;
            return {
                actorUser: userData.user,
                displayName: userData.name || userData.user,
                sheetId: userData.idSheet || '',
                localCfg: {}
            };
        }

        // Hỗ trợ môi trường Netlify Boss (NextBi)
        let netlifyAuth = null;
        try { netlifyAuth = JSON.parse(sessionStorage.getItem('UHWOA_AUTH') || 'null'); } catch (e) {}

        const stateUser = context && context.AUTH_STATE && context.AUTH_STATE.isAuthorized ? context.AUTH_STATE.userName : '';
        const actorUser = (netlifyAuth && netlifyAuth.userBI) ? netlifyAuth.userBI : stateUser;
        if (!actorUser || actorUser === '---') return null;

        let localCfg = {};
        try { localCfg = JSON.parse(localStorage.getItem('TGDD_BI_STORE_PERMANENT_CONFIG_GM_V1') || '{}'); } catch (e) {}

        return {
            actorUser: actorUser,
            displayName: (netlifyAuth && netlifyAuth.fullName) ? netlifyAuth.fullName : actorUser,
            sheetId: localCfg.historySheetId || '',
            localCfg: localCfg
        };
    };

    if (!getBossContext()) return null;

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const showAlert = (title, msg) => {
        if (context && context.UI && typeof context.UI.showMsg === 'function') {
            context.UI.showMsg(title, msg, 'error');
        } else {
            alert(`${title}: ${msg}`);
        }
    };

    const CSS = `
        #bcttb-wrapper { position:fixed; top:0; right:0; bottom:0; left:0; background:rgba(5,8,18,0.92); backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); z-index:2147483647; font-family:'Segoe UI', Arial, sans-serif; color:#f1f5f9; display:none; justify-content:center; align-items:stretch; padding:12px; padding-bottom:calc(12px + env(safe-area-inset-bottom)); box-sizing:border-box; }
        #bcttb-wrapper.open { display:flex; }
        #bcttb-wrapper * { box-sizing:border-box; }
        .bcttb-shell { width:100%; max-width:1180px; height:100%; max-height:100%; min-height:0; background:linear-gradient(180deg,#0f172a 0%,#090d16 100%); border:1px solid rgba(56,189,248,0.22); border-radius:18px; box-shadow:0 25px 70px rgba(0,0,0,0.75); display:flex; flex-direction:column; overflow:hidden; }

        .bcttb-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:14px 18px; background:rgba(15,23,42,0.95); border-bottom:1px solid rgba(255,255,255,0.08); gap:10px; }
        .bcttb-brand { flex:1; min-width:0; display:flex; align-items:center; gap:10px; }
        .bcttb-brand-icon { flex-shrink:0; width:36px; height:36px; border-radius:10px; background:linear-gradient(135deg,#0284c7,#6366f1); display:flex; align-items:center; justify-content:center; font-size:18px; box-shadow:0 0 18px rgba(56,189,248,0.35); }
        .bcttb-brand-title { font-size:16px; font-weight:800; color:#f8fafc; letter-spacing:0.3px; }
        .bcttb-brand-sub { font-size:11px; color:#94a3b8; }
        .bcttb-header-actions { flex-shrink:0; display:flex; align-items:center; gap:8px; }
        .bcttb-btn-icon { background:rgba(255,255,255,0.07); border:1px solid rgba(255,255,255,0.12); color:#e2e8f0; padding:7px 12px; border-radius:9px; font-size:12px; font-weight:700; cursor:pointer; transition:0.2s; display:inline-flex; align-items:center; gap:5px; }
        .bcttb-btn-icon:hover { background:rgba(56,189,248,0.2); border-color:#38bdf8; color:#fff; }
        .bcttb-close { flex-shrink:0; width:34px; height:34px; border-radius:50%; background:rgba(255,255,255,0.08); border:none; color:#fff; font-size:16px; cursor:pointer; display:flex; align-items:center; justify-content:center; }
        .bcttb-close:hover { background:#ef4444; }

        .bcttb-toolbar { flex-shrink:0; padding:12px 20px; background:rgba(15,23,42,0.55); border-bottom:1px solid rgba(255,255,255,0.06); display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; }
        .bcttb-tabs { display:flex; gap:6px; background:#070b14; padding:4px; border-radius:10px; border:1px solid rgba(255,255,255,0.08); }
        .bcttb-tab { padding:7px 14px; border-radius:7px; border:none; background:transparent; color:#94a3b8; font-size:12px; font-weight:700; cursor:pointer; transition:0.2s; }
        .bcttb-tab.active { background:linear-gradient(135deg,#0284c7,#2563eb); color:#fff; box-shadow:0 2px 10px rgba(37,99,235,0.4); }

        .bcttb-filters { display:flex; gap:8px; flex-wrap:wrap; align-items:center; flex:1; justify-content:flex-end; }
        .bcttb-select { background:#0b1120; color:#e2e8f0; border:1px solid rgba(255,255,255,0.14); border-radius:8px; padding:7px 10px; font-size:12px; font-weight:600; outline:none; cursor:pointer; max-width:190px; }
        .bcttb-select:focus { border-color:#38bdf8; }
        .bcttb-reset-btn { background:rgba(244,63,94,0.15); border:1px solid rgba(244,63,94,0.35); color:#fda4af; padding:6px 10px; border-radius:8px; font-size:11px; font-weight:700; cursor:pointer; }

        .bcttb-body { flex:1; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:18px 20px 26px; }

        /* KPI Cards */
        .bcttb-kpi-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:12px; margin-bottom:18px; }
        .bcttb-kpi { position:relative; padding:15px 16px; border-radius:14px; background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); overflow:hidden; }
        .bcttb-kpi::after { content:''; position:absolute; top:0; left:0; width:100%; height:3px; }
        .bcttb-kpi.blue::after { background:linear-gradient(90deg,#38bdf8,#2563eb); }
        .bcttb-kpi.amber::after { background:linear-gradient(90deg,#fbbf24,#f59e0b); }
        .bcttb-kpi.rose::after { background:linear-gradient(90deg,#fb7185,#e11d48); }
        .bcttb-kpi.emerald::after { background:linear-gradient(90deg,#34d399,#059669); }
        .bcttb-kpi.purple::after { background:linear-gradient(90deg,#c084fc,#7c3aed); }
        .bcttb-kpi-lbl { font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:0.4px; }
        .bcttb-kpi-val { font-size:26px; font-weight:900; color:#fff; margin:6px 0 2px; line-height:1.1; }
        .bcttb-kpi-sub { font-size:11px; color:#64748b; }

        /* Panels */
        .bcttb-panel { background:rgba(15,23,42,0.65); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:16px; margin-bottom:18px; }
        .bcttb-panel-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; gap:10px; flex-wrap:wrap; }
        .bcttb-panel-title { font-size:13px; font-weight:800; color:#f8fafc; text-transform:uppercase; letter-spacing:0.4px; display:flex; align-items:center; gap:8px; }

        /* Today Status Chips */
        .bcttb-chips { display:flex; flex-wrap:wrap; gap:8px; }
        .bcttb-chip { display:inline-flex; align-items:center; gap:6px; padding:6px 11px; border-radius:20px; font-size:12px; font-weight:700; cursor:pointer; border:1px solid; transition:0.15s; }
        .bcttb-chip:hover { transform:translateY(-1px); }
        .bcttb-chip.done { background:rgba(16,185,129,0.12); border-color:rgba(16,185,129,0.4); color:#34d399; }
        .bcttb-chip.miss { background:rgba(244,63,94,0.1); border-color:rgba(244,63,94,0.3); color:#fda4af; }

        /* Summary Table */
        .bcttb-table-wrap { overflow-x:auto; border-radius:10px; border:1px solid rgba(255,255,255,0.07); }
        .bcttb-table { width:100%; min-width:680px; border-collapse:collapse; font-size:13px; }
        .bcttb-table th { background:#0b1120; color:#94a3b8; font-size:11px; font-weight:800; text-transform:uppercase; padding:11px 12px; text-align:center; border-bottom:1px solid rgba(255,255,255,0.08); }
        .bcttb-table th:first-child { text-align:left; }
        .bcttb-table td { padding:12px; text-align:center; border-bottom:1px solid rgba(255,255,255,0.05); color:#e2e8f0; }
        .bcttb-table td:first-child { text-align:left; }
        .bcttb-table tbody tr { cursor:pointer; transition:0.15s; }
        .bcttb-table tbody tr:hover { background:rgba(56,189,248,0.08); }
        .bcttb-pill { display:inline-block; padding:2px 8px; border-radius:12px; font-size:11px; font-weight:700; }

        /* Detail Timeline */
        .bcttb-date-group { margin-bottom:20px; border:1px solid rgba(255,255,255,0.09); border-radius:14px; overflow:hidden; background:rgba(15,23,42,0.55); }
        .bcttb-date-head { display:flex; justify-content:space-between; align-items:center; padding:12px 16px; background:linear-gradient(90deg, rgba(56,189,248,0.16), rgba(37,99,235,0.08)); border-bottom:1px solid rgba(56,189,248,0.2); flex-wrap:wrap; gap:8px; }
        .bcttb-date-content { padding:14px; display:flex; flex-direction:column; gap:12px; }
        .bcttb-emp-card { background:#0b1120; border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:14px; }
        .bcttb-emp-head { display:flex; justify-content:space-between; align-items:center; padding-bottom:10px; margin-bottom:12px; border-bottom:1px dashed rgba(255,255,255,0.1); gap:10px; flex-wrap:wrap; }
        .bcttb-cat-block { margin-bottom:12px; }
        .bcttb-cat-block:last-child { margin-bottom:0; }
        .bcttb-cat-lbl { font-size:12px; font-weight:800; color:#fbbf24; margin-bottom:8px; display:flex; align-items:center; gap:6px; }
        .bcttb-media-grid { display:flex; flex-wrap:wrap; gap:8px; }
        .bcttb-thumb-box { position:relative; width:82px; height:82px; border-radius:8px; overflow:hidden; border:1px solid rgba(255,255,255,0.18); cursor:pointer; background:#020617; transition:0.15s; }
        .bcttb-thumb-box:hover { transform:scale(1.05); border-color:#38bdf8; }
        .bcttb-thumb-box img { width:100%; height:100%; object-fit:cover; display:block; }
        .bcttb-video-chip { display:inline-flex; align-items:center; gap:6px; padding:8px 12px; border-radius:9px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.35); color:#38bdf8; font-size:12px; font-weight:700; cursor:pointer; }
        .bcttb-video-chip:hover { background:rgba(56,189,248,0.22); color:#fff; }

        /* Lightbox */
        #bcttb-lightbox { display:none; position:fixed; top:0; right:0; bottom:0; left:0; background:rgba(0,0,0,0.93); z-index:2147483660; justify-content:center; align-items:center; flex-direction:column; padding:20px; }
        #bcttb-lightbox.open { display:flex; }
        .bcttb-lb-nav { position:fixed; top:50%; transform:translateY(-50%); width:44px; height:44px; border-radius:50%; background:rgba(255,255,255,0.15); border:none; color:#fff; font-size:20px; cursor:pointer; z-index:2; }
        .bcttb-lb-nav:hover { background:#0284c7; }
        .bcttb-lb-close { position:fixed; top:16px; right:20px; width:40px; height:40px; border-radius:50%; background:rgba(255,255,255,0.15); border:none; color:#fff; font-size:20px; cursor:pointer; z-index:2; }
        .bcttb-lb-close:hover { background:#ef4444; }
        .bcttb-spinner { border:4px solid rgba(255,255,255,0.12); border-top:4px solid #38bdf8; border-radius:50%; width:40px; height:40px; animation:bcttb-spin 1s linear infinite; margin:0 auto 12px; }
        @keyframes bcttb-spin { 100% { transform:rotate(360deg); } }

        /* Mobile Responsive Layout */
        @media (max-width: 680px) {
            #bcttb-wrapper { padding:8px; padding-bottom:calc(8px + env(safe-area-inset-bottom)); }
            .bcttb-shell { border-radius:14px; }
            .bcttb-header { padding:10px 12px; align-items:flex-start; }
            .bcttb-brand-icon { width:32px; height:32px; font-size:16px; }
            .bcttb-brand-title { font-size:13.5px; line-height:1.25; }
            .bcttb-brand-sub { font-size:10.5px; margin-top:2px; }
            .bcttb-header-actions { gap:6px; }
            .bcttb-refresh-txt { display:none; }
            .bcttb-btn-icon { width:32px; height:32px; padding:0; justify-content:center; border-radius:50%; font-size:14px; }
            .bcttb-close { width:32px; height:32px; }

            .bcttb-toolbar { padding:10px 12px; gap:8px; }
            .bcttb-tabs { width:100%; }
            .bcttb-tab { flex:1; padding:8px 8px; font-size:12px; text-align:center; }
            .bcttb-filters { width:100%; display:grid; grid-template-columns:1fr 1fr; gap:8px; justify-content:stretch; }
            .bcttb-select { max-width:none; width:100%; min-width:0; padding:7px 8px; font-size:11.5px; }
            .bcttb-reset-btn { grid-column:1 / -1; width:100%; text-align:center; padding:7px; }

            .bcttb-body { padding:12px 12px 20px; }
            .bcttb-kpi-grid { grid-template-columns:repeat(2, 1fr); gap:8px; margin-bottom:12px; }
            .bcttb-kpi { padding:11px 12px; border-radius:12px; }
            .bcttb-kpi:last-child { grid-column:1 / -1; }
            .bcttb-kpi-lbl { font-size:10.5px; }
            .bcttb-kpi-val { font-size:22px; margin:4px 0 2px; }
            .bcttb-kpi-sub { font-size:10.5px; }

            .bcttb-panel { padding:12px; margin-bottom:12px; border-radius:12px; }
            .bcttb-panel-title { font-size:12px; }
            .bcttb-chip { font-size:11px; padding:5px 9px; }
            .bcttb-date-head { padding:10px 12px; }
            .bcttb-date-content { padding:10px; gap:10px; }
            .bcttb-emp-card { padding:12px; }
        }
    `;

    const state = {
        activeTab: 'overview',
        todayStr: '',
        employees: [],
        records: [],
        filterMonth: 'ALL',
        filterDate: 'ALL',
        filterUser: 'ALL',
        filterCat: 'ALL',
        lbImages: [],
        lbIdx: 0
    };

    const callAPI = async (payload) => {
        const auth = getBossContext();
        const res = await fetch(BCTT_API_URL, {
            method: 'POST',
            body: JSON.stringify(Object.assign({ actorUser: auth.actorUser, sheetId: auth.sheetId || '' }, payload))
        });
        const text = await res.text();
        if (text && text.trim().startsWith('<')) {
            throw new Error('Link API GAS chưa cấp quyền "Bất kỳ ai (Anyone)" hoặc sai URL!');
        }
        return JSON.parse(text);
    };

    const buildFallbackEmployees = (localCfg) => {
        if (!localCfg || !Array.isArray(localCfg.staffList)) return [];
        return localCfg.staffList.map(st => {
            const fullName = String(st.name || '').trim();
            const dash = fullName.indexOf('-');
            const u = dash !== -1 ? fullName.substring(0, dash).trim() : fullName;
            const fn = dash !== -1 ? fullName.substring(dash + 1).trim() : fullName;
            const sIdx = st.shopIdx || '1';
            const s = String(localCfg[`shopCode${sIdx}`] || localCfg[`makho${sIdx}`] || '').trim();
            return { u, fn, s, role: st.role || 'NV' };
        });
    };

    const parseDateSort = (dStr) => {
        const m = String(dStr || '').match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
        if (!m) return 0;
        return parseInt(m[3], 10) * 10000 + parseInt(m[2], 10) * 100 + parseInt(m[1], 10);
    };

    const getMonthFromDate = (dStr) => {
        const m = String(dStr || '').match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
        return m ? `${m[2].padStart(2, '0')}-${m[3]}` : '';
    };

    const syncFilterDropdowns = () => {
        const monthSel = document.getElementById('bcttb-f-month');
        const dateSel = document.getElementById('bcttb-f-date');
        const userSel = document.getElementById('bcttb-f-user');
        const catSel = document.getElementById('bcttb-f-cat');
        if (!monthSel) return;

        // Tháng
        const monthsSet = new Set();
        if (state.todayStr) {
            const tm = getMonthFromDate(state.todayStr);
            if (tm) monthsSet.add(tm);
        }
        state.records.forEach(r => {
            const m = getMonthFromDate(r.date);
            if (m) monthsSet.add(m);
        });
        const sortedMonths = Array.from(monthsSet).sort((a, b) => {
            const [ma, ya] = a.split('-').map(Number);
            const [mb, yb] = b.split('-').map(Number);
            return (yb * 100 + mb) - (ya * 100 + ma);
        });
        monthSel.innerHTML = `<option value="ALL">📅 Tất cả tháng</option>` +
            sortedMonths.map(m => `<option value="${m}">Tháng ${m.replace('-', '/')}</option>`).join('');
        monthSel.value = (state.filterMonth === 'ALL' || monthsSet.has(state.filterMonth)) ? state.filterMonth : 'ALL';
        state.filterMonth = monthSel.value;

        // Ngày (phụ thuộc tháng đang chọn)
        const datesSet = new Set();
        state.records.forEach(r => {
            if (state.filterMonth === 'ALL' || getMonthFromDate(r.date) === state.filterMonth) {
                if (r.date) datesSet.add(r.date);
            }
        });
        const sortedDates = Array.from(datesSet).sort((a, b) => parseDateSort(b) - parseDateSort(a));
        dateSel.innerHTML = `<option value="ALL">📆 Tất cả ngày</option>` +
            sortedDates.map(d => `<option value="${d}">${d === state.todayStr ? d + ' (Hôm nay)' : d}</option>`).join('');
        dateSel.value = (state.filterDate === 'ALL' || datesSet.has(state.filterDate)) ? state.filterDate : 'ALL';
        state.filterDate = dateSel.value;

        // Nhân viên
        const empMap = new Map();
        state.employees.forEach(e => empMap.set(e.u.toLowerCase(), e));
        state.records.forEach(r => {
            if (r.user && !empMap.has(r.user.toLowerCase())) {
                empMap.set(r.user.toLowerCase(), { u: r.user, fn: r.name || r.user, s: '', role: 'NV' });
            }
        });
        userSel.innerHTML = `<option value="ALL">👥 Tất cả nhân viên</option>` +
            Array.from(empMap.values()).map(e => `<option value="${escapeHtml(e.u)}">${escapeHtml(e.u)} - ${escapeHtml(e.fn)}</option>`).join('');
        userSel.value = state.filterUser;
        catSel.value = state.filterCat;
    };

    const getFilteredRecords = () => {
        return state.records.filter(r => {
            if (state.filterMonth !== 'ALL' && getMonthFromDate(r.date) !== state.filterMonth) return false;
            if (state.filterDate !== 'ALL' && r.date !== state.filterDate) return false;
            if (state.filterUser !== 'ALL' && String(r.user).toLowerCase() !== state.filterUser.toLowerCase()) return false;
            if (state.filterCat !== 'ALL') {
                if (state.filterCat === 'Tờ rơi' && (!r.toRoi || r.toRoi.length === 0)) return false;
                if (state.filterCat === 'Roadshow' && (!r.roadshow || r.roadshow.length === 0)) return false;
                if (state.filterCat === 'Livestream' && (!r.livestream || r.livestream.length === 0)) return false;
                if (state.filterCat === 'Mạng xã hội' && (!r.mangXaHoi || r.mangXaHoi.length === 0)) return false;
            }
            return true;
        });
    };

    const openImageLightbox = (imagesArr, idx) => {
        state.lbImages = imagesArr;
        state.lbIdx = idx;
        renderLightboxItem();
        document.getElementById('bcttb-lightbox').classList.add('open');
    };

    const openVideoLightbox = (fileObj) => {
        state.lbImages = [];
        const stage = document.getElementById('bcttb-lb-stage');
        document.getElementById('bcttb-lb-prev').style.display = 'none';
        document.getElementById('bcttb-lb-next').style.display = 'none';
        stage.innerHTML = `
            <div style="width:90vw; max-width:780px; height:68vh; background:#000; border-radius:12px; overflow:hidden; border:1px solid rgba(255,255,255,0.2);">
                <iframe src="https://drive.google.com/file/d/${escapeHtml(fileObj.id)}/preview" style="width:100%; height:100%; border:none;" allow="autoplay"></iframe>
            </div>
            <div style="margin-top:12px; text-align:center;">
                <div style="font-size:13px; color:#e2e8f0; margin-bottom:6px; font-weight:bold;">${escapeHtml(fileObj.name)}</div>
                <a href="${escapeHtml(fileObj.url)}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8; font-size:13px; font-weight:bold;">🔗 Mở video trên Google Drive</a>
            </div>
        `;
        document.getElementById('bcttb-lightbox').classList.add('open');
    };

    const renderLightboxItem = () => {
        const item = state.lbImages[state.lbIdx];
        if (!item) return;
        const stage = document.getElementById('bcttb-lb-stage');
        const multi = state.lbImages.length > 1;
        document.getElementById('bcttb-lb-prev').style.display = multi ? 'block' : 'none';
        document.getElementById('bcttb-lb-next').style.display = multi ? 'block' : 'none';

        stage.innerHTML = `
            <img src="https://drive.google.com/thumbnail?id=${escapeHtml(item.id)}&sz=w1600" style="max-width:90vw; max-height:78vh; border-radius:10px; object-fit:contain; box-shadow:0 15px 40px rgba(0,0,0,0.8);">
            <div style="margin-top:12px; text-align:center;">
                <div style="font-size:13px; color:#e2e8f0; font-weight:bold; margin-bottom:4px;">${escapeHtml(item.name)} (${state.lbIdx + 1}/${state.lbImages.length})</div>
                <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8; font-size:12px; font-weight:bold;">🔗 Mở ảnh gốc trên Drive</a>
            </div>
        `;
    };

    const renderOverview = (filtered) => {
        const body = document.getElementById('bcttb-body');

        let sumToRoi = 0, sumRoad = 0, sumLive = 0, sumSocial = 0;
        const reportedUsersSet = new Set();

        filtered.forEach(r => {
            sumToRoi += (r.toRoi ? r.toRoi.length : 0);
            sumRoad += (r.roadshow ? r.roadshow.length : 0);
            sumLive += (r.livestream ? r.livestream.length : 0);
            sumSocial += (r.mangXaHoi ? r.mangXaHoi.length : 0);
            if (r.user) reportedUsersSet.add(r.user.toLowerCase());
        });

        // Trạng thái báo cáo ngày đang xét (nếu chọn 1 ngày cụ thể thì xét ngày đó, không thì xét hôm nay)
        const targetDay = state.filterDate !== 'ALL' ? state.filterDate : state.todayStr;
        const dayReportedSet = new Set();
        state.records.forEach(r => {
            if (r.date === targetDay && r.user) dayReportedSet.add(r.user.toLowerCase());
        });

        const totalStaff = state.employees.length;
        const doneCount = state.employees.filter(e => dayReportedSet.has(e.u.toLowerCase())).length;

        const chipsHtml = state.employees.length === 0
            ? `<span style="color:#64748b; font-size:12px;">Chưa có danh sách nhân sự.</span>`
            : state.employees.map(e => {
                const isDone = dayReportedSet.has(e.u.toLowerCase());
                return `<span class="bcttb-chip ${isDone ? 'done' : 'miss'}" data-user="${escapeHtml(e.u)}" title="Bấm để xem chi tiết báo cáo của ${escapeHtml(e.fn)}">
                    ${isDone ? '✅' : '⏳'} ${escapeHtml(e.u)} - ${escapeHtml(e.fn)}
                </span>`;
            }).join('');

        // Bảng tổng hợp theo từng nhân viên
        const summaryMap = new Map();
        state.employees.forEach(e => {
            summaryMap.set(e.u.toLowerCase(), {
                u: e.u, fn: e.fn, s: e.s, role: e.role,
                days: new Set(), toRoi: 0, road: 0, live: 0, social: 0, reports: 0
            });
        });
        filtered.forEach(r => {
            const k = String(r.user || '').toLowerCase();
            if (!summaryMap.has(k)) {
                summaryMap.set(k, {
                    u: r.user, fn: r.name || r.user, s: '', role: 'NV',
                    days: new Set(), toRoi: 0, road: 0, live: 0, social: 0, reports: 0
                });
            }
            const row = summaryMap.get(k);
            if (r.date) row.days.add(r.date);
            row.toRoi += (r.toRoi ? r.toRoi.length : 0);
            row.road += (r.roadshow ? r.roadshow.length : 0);
            row.live += (r.livestream ? r.livestream.length : 0);
            row.social += (r.mangXaHoi ? r.mangXaHoi.length : 0);
            row.reports++;
        });

        const summaryRows = Array.from(summaryMap.values())
            .filter(r => state.filterUser === 'ALL' || r.u.toLowerCase() === state.filterUser.toLowerCase())
            .sort((a, b) => (b.toRoi + b.road + b.live + b.social) - (a.toRoi + a.road + a.live + a.social));

        const tableHtml = summaryRows.map(r => {
            const totalFiles = r.toRoi + r.road + r.live + r.social;
            const roleBadge = String(r.role).toUpperCase() === 'PG'
                ? `<span style="margin-left:6px; padding:1px 6px; border-radius:4px; font-size:10px; background:rgba(245,158,11,0.18); color:#fbbf24; border:1px solid rgba(245,158,11,0.35);">PG</span>` : '';
            const khoBadge = r.s ? `<span style="color:#64748b; font-size:11px; margin-left:6px;">(Kho ${escapeHtml(r.s)})</span>` : '';

            return `
                <tr data-user="${escapeHtml(r.u)}" title="Bấm xem chi tiết báo cáo của ${escapeHtml(r.fn)}">
                    <td><b>${escapeHtml(r.u)} - ${escapeHtml(r.fn)}</b>${roleBadge}${khoBadge}</td>
                    <td><span class="bcttb-pill" style="background:rgba(56,189,248,0.15); color:#38bdf8;">${r.days.size} ngày</span></td>
                    <td><b style="color:${r.toRoi > 0 ? '#fbbf24' : '#475569'};">${r.toRoi || '-'}</b></td>
                    <td><b style="color:${r.road > 0 ? '#fb7185' : '#475569'};">${r.road || '-'}</b></td>
                    <td><b style="color:${r.live > 0 ? '#c084fc' : '#475569'};">${r.live || '-'}</b></td>
                    <td><b style="color:${r.social > 0 ? '#34d399' : '#475569'};">${r.social || '-'}</b></td>
                    <td><b style="color:${totalFiles > 0 ? '#fff' : '#475569'};">${totalFiles}</b></td>
                </tr>
            `;
        }).join('');

        body.innerHTML = `
            <div class="bcttb-kpi-grid">
                <div class="bcttb-kpi amber">
                    <div class="bcttb-kpi-lbl">📄 Tổng Tờ rơi</div>
                    <div class="bcttb-kpi-val" style="color:#fbbf24;">${sumToRoi}</div>
                    <div class="bcttb-kpi-sub">hình ảnh đã gửi</div>
                </div>
                <div class="bcttb-kpi rose">
                    <div class="bcttb-kpi-lbl">🚗 Roadshow</div>
                    <div class="bcttb-kpi-val" style="color:#fb7185;">${sumRoad}</div>
                    <div class="bcttb-kpi-sub">ảnh & video</div>
                </div>
                <div class="bcttb-kpi purple">
                    <div class="bcttb-kpi-lbl">🎥 Livestream</div>
                    <div class="bcttb-kpi-val" style="color:#c084fc;">${sumLive}</div>
                    <div class="bcttb-kpi-sub">ảnh & video</div>
                </div>
                <div class="bcttb-kpi emerald">
                    <div class="bcttb-kpi-lbl">🌐 Mạng xã hội</div>
                    <div class="bcttb-kpi-val" style="color:#34d399;">${sumSocial}</div>
                    <div class="bcttb-kpi-sub">hình ảnh bài đăng</div>
                </div>
                <div class="bcttb-kpi blue">
                    <div class="bcttb-kpi-lbl">👥 Tiến độ ngày ${escapeHtml(targetDay)}</div>
                    <div class="bcttb-kpi-val" style="color:#38bdf8;">${doneCount}<span style="font-size:16px; color:#64748b;">/${totalStaff || reportedUsersSet.size}</span></div>
                    <div class="bcttb-kpi-sub">nhân sự đã báo cáo</div>
                </div>
            </div>

            <div class="bcttb-panel">
                <div class="bcttb-panel-head">
                    <div class="bcttb-panel-title">⚡ Trạng thái báo cáo ngày ${escapeHtml(targetDay)}</div>
                    <span style="font-size:11px; color:#38bdf8;">Bấm vào tên nhân viên để xem chi tiết ➡</span>
                </div>
                <div class="bcttb-chips">${chipsHtml}</div>
            </div>

            <div class="bcttb-panel">
                <div class="bcttb-panel-head">
                    <div class="bcttb-panel-title">📊 Tổng hợp theo nhân viên</div>
                    <span style="font-size:11px; color:#94a3b8;">Tổng ${filtered.length} lượt báo cáo theo bộ lọc</span>
                </div>
                <div class="bcttb-table-wrap">
                    <table class="bcttb-table">
                        <thead>
                            <tr>
                                <th>Nhân viên</th>
                                <th>Số ngày BC</th>
                                <th>📄 Tờ rơi</th>
                                <th>🚗 Roadshow</th>
                                <th>🎥 Livestream</th>
                                <th>🌐 Mạng XH</th>
                                <th>Tổng file</th>
                            </tr>
                        </thead>
                        <tbody>${tableHtml || `<tr><td colspan="7" style="padding:24px; color:#64748b;">Không có dữ liệu phù hợp</td></tr>`}</tbody>
                    </table>
                </div>
            </div>
        `;

        // Click chip hoặc dòng nhân viên -> lọc & chuyển sang tab Chi tiết
        body.querySelectorAll('.bcttb-chip, .bcttb-table tbody tr[data-user]').forEach(el => {
            el.onclick = () => {
                state.filterUser = el.getAttribute('data-user');
                state.activeTab = 'detail';
                renderCurrentView();
            };
        });
    };

    const renderDetail = (filtered) => {
        const body = document.getElementById('bcttb-body');
        if (filtered.length === 0) {
            body.innerHTML = `<div style="text-align:center; padding:50px 20px; color:#64748b;">Không có báo cáo nào phù hợp với bộ lọc hiện tại.</div>`;
            return;
        }

        // Gom theo ngày (mảng records đã sắp xếp ngày gần nhất lên trên)
        const dateGroups = new Map();
        filtered.forEach(r => {
            const d = r.date || 'Không rõ ngày';
            if (!dateGroups.has(d)) dateGroups.set(d, { date: d, folderUrl: r.dayFolderUrl, items: [] });
            const g = dateGroups.get(d);
            if (!g.folderUrl && r.dayFolderUrl) g.folderUrl = r.dayFolderUrl;
            g.items.push(r);
        });

        let html = '';
        dateGroups.forEach(group => {
            const cardsHtml = group.items.map(rec => {
                const renderCat = (label, icon, arr) => {
                    if (state.filterCat !== 'ALL' && state.filterCat !== label) return '';
                    if (!arr || arr.length === 0) return '';
                    const imgsOnly = arr.filter(f => !String(f.mimeType || '').startsWith('video/'));

                    const mediaHtml = arr.map(f => {
                        const isVid = String(f.mimeType || '').startsWith('video/');
                        if (isVid) {
                            return `<button type="button" class="bcttb-video-chip" data-file="${escapeHtml(JSON.stringify(f))}">🎬 ${escapeHtml(f.name)}</button>`;
                        }
                        const imgIdx = imgsOnly.indexOf(f);
                        return `<div class="bcttb-thumb-box" data-imgs="${escapeHtml(JSON.stringify(imgsOnly))}" data-idx="${imgIdx}" title="${escapeHtml(f.name)}">
                            <img src="https://drive.google.com/thumbnail?id=${escapeHtml(f.id)}&sz=w400" loading="lazy">
                        </div>`;
                    }).join('');

                    return `
                        <div class="bcttb-cat-block">
                            <div class="bcttb-cat-lbl">${icon} ${escapeHtml(label)} <span style="color:#34d399;">(${arr.length} file)</span></div>
                            <div class="bcttb-media-grid">${mediaHtml}</div>
                        </div>
                    `;
                };

                return `
                    <div class="bcttb-emp-card">
                        <div class="bcttb-emp-head">
                            <div>
                                <b style="color:#38bdf8; font-size:14px;">👤 ${escapeHtml(rec.user)} - ${escapeHtml(rec.name)}</b>
                                <span style="color:#94a3b8; font-size:12px; margin-left:10px;">🕒 ${escapeHtml(rec.time)}</span>
                            </div>
                            <button type="button" class="bcttb-del-log" data-id="${escapeHtml(rec.id)}" style="background:rgba(244,63,94,0.12); border:1px solid rgba(244,63,94,0.3); color:#fda4af; padding:4px 9px; border-radius:6px; font-size:11px; font-weight:bold; cursor:pointer;">🗑️ Xóa log</button>
                        </div>
                        ${renderCat('Tờ rơi', '📄', rec.toRoi)}
                        ${renderCat('Roadshow', '🚗', rec.roadshow)}
                        ${renderCat('Livestream', '🎥', rec.livestream)}
                        ${renderCat('Mạng xã hội', '🌐', rec.mangXaHoi)}
                    </div>
                `;
            }).join('');

            html += `
                <div class="bcttb-date-group">
                    <div class="bcttb-date-head">
                        <div>
                            <b style="color:#38bdf8; font-size:14px;">📅 Ngày ${escapeHtml(group.date)}${group.date === state.todayStr ? ' (Hôm nay)' : ''}</b>
                            <span style="color:#cbd5e1; font-size:12px; margin-left:10px;">(${group.items.length} báo cáo)</span>
                        </div>
                        ${group.folderUrl ? `<a href="${escapeHtml(group.folderUrl)}" target="_blank" rel="noopener noreferrer" style="color:#34d399; font-size:12px; font-weight:bold; text-decoration:none;">📁 Mở thư mục Drive ngày này ➡</a>` : ''}
                    </div>
                    <div class="bcttb-date-content">${cardsHtml}</div>
                </div>
            `;
        });

        body.innerHTML = html;

        body.querySelectorAll('.bcttb-thumb-box').forEach(box => {
            box.onclick = () => {
                try {
                    const imgs = JSON.parse(box.getAttribute('data-imgs'));
                    const idx = parseInt(box.getAttribute('data-idx'), 10) || 0;
                    openImageLightbox(imgs, idx);
                } catch (e) {}
            };
        });

        body.querySelectorAll('.bcttb-video-chip').forEach(btn => {
            btn.onclick = () => {
                try { openVideoLightbox(JSON.parse(btn.getAttribute('data-file'))); } catch (e) {}
            };
        });

        body.querySelectorAll('.bcttb-del-log').forEach(btn => {
            btn.onclick = async () => {
                const id = btn.getAttribute('data-id');
                if (!confirm('Xác nhận xóa dòng lịch sử báo cáo này khỏi Google Sheet?\n(File ảnh/video trên Google Drive vẫn giữ nguyên)')) return;
                btn.innerText = '⏳...';
                btn.disabled = true;
                try {
                    const res = await callAPI({ action: 'delete_report_log', id: id });
                    if (res.status === 'success') {
                        state.records = state.records.filter(r => r.id !== id);
                        renderCurrentView();
                    } else {
                        alert('❌ ' + (res.msg || 'Không thể xóa'));
                    }
                } catch (e) {
                    alert('❌ Lỗi kết nối máy chủ!');
                }
            };
        });
    };

    const renderCurrentView = () => {
        syncFilterDropdowns();
        const filtered = getFilteredRecords();

        const tabOv = document.getElementById('bcttb-tab-ov');
        const tabDt = document.getElementById('bcttb-tab-dt');
        if (tabOv && tabDt) {
            tabOv.classList.toggle('active', state.activeTab === 'overview');
            tabDt.classList.toggle('active', state.activeTab === 'detail');
        }

        const resetBtn = document.getElementById('bcttb-f-reset');
        const hasFilter = state.filterMonth !== 'ALL' || state.filterDate !== 'ALL' || state.filterUser !== 'ALL' || state.filterCat !== 'ALL';
        if (resetBtn) resetBtn.style.display = hasFilter ? 'inline-block' : 'none';

        if (state.activeTab === 'overview') renderOverview(filtered);
        else renderDetail(filtered);
    };

    const openApp = async () => {
        if (!BCTT_API_URL || BCTT_API_URL.includes('THAY_LINK_WEB_APP')) {
            return showAlert('Chưa cấu hình API', 'Vui lòng dán link Web App GAS vào biến BCTT_API_URL!');
        }

        const auth = getBossContext();
        if (!auth) {
            return showAlert('Thông báo', 'Tiện ích này chỉ dành cho tài khoản Quản lý (Boss)!');
        }

        let wrapper = document.getElementById('bcttb-wrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.id = 'bcttb-wrapper';
            wrapper.innerHTML = `
                <div id="bcttb-lightbox">
                    <button type="button" id="bcttb-lb-close" class="bcttb-lb-close">✕</button>
                    <button type="button" id="bcttb-lb-prev" class="bcttb-lb-nav" style="left:16px;">◀</button>
                    <div id="bcttb-lb-stage"></div>
                    <button type="button" id="bcttb-lb-next" class="bcttb-lb-nav" style="right:16px;">▶</button>
                </div>
                <div class="bcttb-shell">
                    <div class="bcttb-header">
                        <div class="bcttb-brand">
                            <div class="bcttb-brand-icon">📢</div>
                            <div style="min-width:0;">
                                <div class="bcttb-brand-title">BÁO CÁO TRUYỀN THÔNG (QUẢN LÝ)</div>
                                <div class="bcttb-brand-sub" id="bcttb-boss-sub">Tổng hợp & chi tiết báo cáo của nhân sự</div>
                            </div>
                        </div>
                        <div class="bcttb-header-actions">
                            <button type="button" id="bcttb-refresh" class="bcttb-btn-icon" title="Làm mới">🔄<span class="bcttb-refresh-txt"> Làm mới</span></button>
                            <button type="button" id="bcttb-close" class="bcttb-close">✕</button>
                        </div>
                    </div>
                    <div class="bcttb-toolbar">
                        <div class="bcttb-tabs">
                            <button type="button" id="bcttb-tab-ov" class="bcttb-tab active">📊 Tổng quan</button>
                            <button type="button" id="bcttb-tab-dt" class="bcttb-tab">🗂️ Chi tiết theo ngày</button>
                        </div>
                        <div class="bcttb-filters">
                            <select id="bcttb-f-month" class="bcttb-select"></select>
                            <select id="bcttb-f-date" class="bcttb-select"></select>
                            <select id="bcttb-f-user" class="bcttb-select"></select>
                            <select id="bcttb-f-cat" class="bcttb-select">
                                <option value="ALL">📌 Tất cả hạng mục</option>
                                <option value="Tờ rơi">📄 Tờ rơi</option>
                                <option value="Roadshow">🚗 Roadshow</option>
                                <option value="Livestream">🎥 Livestream</option>
                                <option value="Mạng xã hội">🌐 Mạng xã hội</option>
                            </select>
                            <button type="button" id="bcttb-f-reset" class="bcttb-reset-btn" style="display:none;">✕ Xóa lọc</button>
                        </div>
                    </div>
                    <div class="bcttb-body" id="bcttb-body"></div>
                </div>
            `;
            document.body.appendChild(wrapper);

            document.getElementById('bcttb-close').onclick = () => wrapper.classList.remove('open');
            document.getElementById('bcttb-tab-ov').onclick = () => { state.activeTab = 'overview'; renderCurrentView(); };
            document.getElementById('bcttb-tab-dt').onclick = () => { state.activeTab = 'detail'; renderCurrentView(); };

            document.getElementById('bcttb-f-month').onchange = (e) => { state.filterMonth = e.target.value; state.filterDate = 'ALL'; renderCurrentView(); };
            document.getElementById('bcttb-f-date').onchange = (e) => { state.filterDate = e.target.value; renderCurrentView(); };
            document.getElementById('bcttb-f-user').onchange = (e) => { state.filterUser = e.target.value; renderCurrentView(); };
            document.getElementById('bcttb-f-cat').onchange = (e) => { state.filterCat = e.target.value; renderCurrentView(); };
            document.getElementById('bcttb-f-reset').onclick = () => {
                state.filterMonth = 'ALL'; state.filterDate = 'ALL'; state.filterUser = 'ALL'; state.filterCat = 'ALL';
                renderCurrentView();
            };

            const lb = document.getElementById('bcttb-lightbox');
            document.getElementById('bcttb-lb-close').onclick = () => { lb.classList.remove('open'); document.getElementById('bcttb-lb-stage').innerHTML = ''; };
            document.getElementById('bcttb-lb-prev').onclick = () => {
                if (state.lbImages.length > 0) {
                    state.lbIdx = (state.lbIdx - 1 + state.lbImages.length) % state.lbImages.length;
                    renderLightboxItem();
                }
            };
            document.getElementById('bcttb-lb-next').onclick = () => {
                if (state.lbImages.length > 0) {
                    state.lbIdx = (state.lbIdx + 1) % state.lbImages.length;
                    renderLightboxItem();
                }
            };
        }

        document.getElementById('bcttb-boss-sub').innerText = `Quản lý: ${auth.displayName}`;
        wrapper.classList.add('open');

        const loadData = async () => {
            const body = document.getElementById('bcttb-body');
            body.innerHTML = `<div style="text-align:center; padding:50px 20px;"><div class="bcttb-spinner"></div><div style="color:#94a3b8; font-size:13px;">Đang đồng bộ báo cáo truyền thông...</div></div>`;
            try {
                const json = await callAPI({ action: 'get_boss_overview' });
                if (json.status !== 'success') throw new Error(json.msg || 'Lỗi tải dữ liệu');

                state.todayStr = json.todayStr || '';
                state.records = Array.isArray(json.records) ? json.records : [];
                state.employees = (json.employees && json.employees.length > 0)
                    ? json.employees
                    : buildFallbackEmployees(auth.localCfg);

                renderCurrentView();
            } catch (err) {
                body.innerHTML = `<div style="color:#ef4444; text-align:center; padding:30px;">❌ ${escapeHtml(err.message)}</div>`;
            }
        };

        document.getElementById('bcttb-refresh').onclick = loadData;
        await loadData();
    };

    return {
        name: 'BC Truyền thông',
        bgColor: '#0284c7',
        icon: `<svg viewBox="0 0 24 24"><path fill="white" d="M18 11v2h4v-2h-4zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z"/></svg>`,
        css: CSS,
        action: openApp
    };
});
