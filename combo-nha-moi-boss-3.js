(function(context) {
    // ⚠️ DÁN LINK WEB APP GAS COMBO NHÀ MỚI VÀO ĐÂY:
    const COMBO_API_URL = 'https://script.google.com/macros/s/AKfycbwkBlwedQLrrRS1-Yvu18s0i1h0XHlQpiXtoDudKe8A1Ozdxxbot1y4GQq333KyEG1IDg/exec';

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
                displayName: userData.boss || `${userData.user} - ${userData.name || ''}`,
                sheetId: userData.idSheet || '',
                idFolder: userData.idFolder || '',
                kho: userData.kho || '',
                localCfg: {}
            };
        }

        let netlifyAuth = null;
        try { netlifyAuth = JSON.parse(sessionStorage.getItem('UHWOA_AUTH') || 'null'); } catch (e) {}

        const stateUser = context && context.AUTH_STATE && context.AUTH_STATE.isAuthorized ? context.AUTH_STATE.userName : '';
        const actorUser = (netlifyAuth && netlifyAuth.userBI) ? netlifyAuth.userBI : stateUser;
        if (!actorUser || actorUser === '---') return null;

        let localCfg = {};
        try { localCfg = JSON.parse(localStorage.getItem('TGDD_BI_STORE_PERMANENT_CONFIG_GM_V1') || '{}'); } catch (e) {}

        return {
            actorUser: actorUser,
            displayName: actorUser, // Lấy đúng tên từ userBI
            sheetId: localCfg.historySheetId || '',
            idFolder: localCfg.driveFolderId || '',
            kho: localCfg.shopCode1 || localCfg.makho1 || '',
            localCfg: localCfg
        };
    };

    if (!getBossContext()) return null;

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const showAlert = (title, msg) => {
        if (context && context.UI && typeof context.UI.showMsg === 'function') context.UI.showMsg(title, msg, 'error');
        else alert(`${title}: ${msg}`);
    };

    const CSS = `
        #cnm-boss-wrapper { position:fixed; top:0; right:0; bottom:0; left:0; background:#07090e; z-index:2147483647; font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif; color:#cbd5e1; display:none; box-sizing:border-box; }
        #cnm-boss-wrapper.open { display:block; }
        #cnm-boss-wrapper * { box-sizing:border-box; }
        .cnmb-shell { width:100%; height:100%; max-height:100%; min-height:0; background:#07090e; display:flex; flex-direction:column; overflow:hidden; padding-bottom:env(safe-area-inset-bottom); }

        .cnmb-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:flex-start; padding:12px 16px; background:#0b0e17; border-bottom:1px solid #1b2234; gap:10px; }
        .cnmb-header-main { flex:1; min-width:0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px 12px; }
        .cnmb-header-meta { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
        .cnmb-brand { display:flex; align-items:center; gap:10px; min-height:34px; }
        .cnmb-brand-icon { flex-shrink:0; width:36px; height:36px; border-radius:10px; background:linear-gradient(135deg,#00f2fe,#2563eb,#9d4edd); display:flex; align-items:center; justify-content:center; font-size:18px; box-shadow:0 0 18px rgba(0,242,254,0.35); border:1px solid rgba(0,242,254,0.35); }
        .cnmb-title { font-size:17px; font-weight:800; color:#fff; letter-spacing:0.3px; }
        .cnmb-title span { background:linear-gradient(90deg,#00f2fe,#9d4edd,#f72585); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }

        .cnmb-drive-btn { padding:6px 12px; border-radius:10px; background:rgba(0,242,254,0.1); border:1px solid rgba(0,242,254,0.3); color:#00f2fe; font-size:11.5px; font-weight:700; cursor:pointer; transition:0.2s; }
        .cnmb-drive-btn:hover { background:rgba(0,242,254,0.2); }
        .cnmb-drive-btn.connected { background:rgba(16,185,129,0.12); border-color:rgba(16,185,129,0.35); color:#10b981; }
        .cnmb-close { flex-shrink:0; width:34px; height:34px; border-radius:10px; background:#0f1420; border:1px solid #1b2234; color:#94a3b8; font-size:16px; cursor:pointer; transition:0.2s; display:flex; align-items:center; justify-content:center; }
        .cnmb-close:hover { background:rgba(247,37,133,0.18); border-color:#f72585; color:#fff; }

        .cnmb-tabs { flex-shrink:0; display:flex; gap:8px; padding:10px 20px; background:#0b0e17; border-bottom:1px solid #1b2234; }
        .cnmb-tab { flex:1; padding:10px 14px; border-radius:10px; border:1px solid #1b2234; background:#0f1420; color:#94a3b8; font-weight:700; font-size:13px; cursor:pointer; transition:0.2s; }
        .cnmb-tab:hover { color:#fff; border-color:rgba(0,242,254,0.3); }
        .cnmb-tab.active { background:linear-gradient(90deg,rgba(0,242,254,0.16),rgba(157,78,221,0.14)); color:#00f2fe; border-color:rgba(0,242,254,0.45); box-shadow:0 0 16px rgba(0,242,254,0.15); }
        .cnmb-body { flex:1; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:18px 20px; background:#07090e; }

        .cnmb-kpi-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:14px; margin-bottom:16px; }
        .cnmb-kpi { background:#0f1420; border:1px solid #1b2234; border-radius:16px; padding:16px 14px; text-align:center; display:flex; flex-direction:column; align-items:center; justify-content:center; transition:0.2s; }
        .cnmb-kpi.blue:hover { border-color:rgba(0,242,254,0.35); }
        .cnmb-kpi.amber:hover { border-color:rgba(245,158,11,0.35); }
        .cnmb-kpi.purple:hover { border-color:rgba(168,85,247,0.35); }
        .cnmb-kpi.emerald:hover { border-color:rgba(16,185,129,0.35); }
        .cnmb-kpi-val { font-size:32px; font-weight:900; line-height:1.1; margin:2px 0 6px; }
        .cnmb-kpi-lbl { font-size:11px; font-weight:800; color:#94a3b8; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:10px; }
        .cnmb-kpi-sub { font-size:11px; color:#94a3b8; width:100%; padding-top:8px; border-top:1px solid #1b2234; }

        .cnmb-filter-bar { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px; padding:12px; background:#0f1420; border:1px solid #1b2234; border-radius:14px; margin-bottom:14px; align-items:center; }
        .cnmb-input, .cnmb-select, .cnmb-textarea { width:100%; min-width:0; padding:10px 12px; border-radius:10px; border:1px solid #1b2234; background:#07090e; color:#f1f5f9; font-size:12.5px; outline:none; font-family:inherit; transition:0.2s; }
        .cnmb-input:focus, .cnmb-select:focus, .cnmb-textarea:focus { border-color:#00f2fe; box-shadow:0 0 10px rgba(0,242,254,0.18); }

        .cnmb-form-card { width:100%; background:#0f1420; border:1px solid #1b2234; border-radius:16px; padding:22px; box-shadow:0 12px 35px rgba(0,0,0,0.45); }
        .cnmb-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
        @media(max-width:640px) { .cnmb-grid-2 { grid-template-columns:1fr; } }
        .cnmb-field { margin-bottom:14px; }
        .cnmb-label { display:block; font-size:11.5px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:0.4px; margin-bottom:6px; }
        .cnmb-dropzone { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; padding:14px; border:2px dashed #1b2234; border-radius:12px; cursor:pointer; color:#94a3b8; background:#07090e; font-size:13px; font-weight:700; transition:0.2s; }
        .cnmb-dropzone:hover { border-color:#00f2fe; color:#00f2fe; background:rgba(0,242,254,0.04); }
        .cnmb-prev-grid { display:flex; flex-wrap:wrap; gap:10px; margin-top:10px; }
        .cnmb-prev-item { position:relative; width:76px; height:76px; border-radius:10px; overflow:hidden; border:1px solid #1b2234; }
        .cnmb-prev-item img { width:100%; height:100%; object-fit:cover; display:block; }
        .cnmb-del-img { position:absolute; top:3px; right:3px; width:20px; height:20px; border-radius:50%; background:rgba(247,37,133,0.92); color:#fff; border:none; font-size:11px; font-weight:bold; cursor:pointer; }
        .cnmb-submit-btn { width:100%; padding:13px; border-radius:12px; border:none; background:linear-gradient(90deg,#00f2fe,#2563eb); color:#07090e; font-weight:800; font-size:14px; cursor:pointer; box-shadow:0 0 20px rgba(0,242,254,0.28); transition:0.2s; }
        .cnmb-submit-btn:hover { filter:brightness(1.08); }

        .cnmb-table-wrap { width:100%; overflow-x:auto; border:1px solid #1b2234; border-radius:14px; background:#0f1420; }
        .cnmb-table { width:100%; min-width:1200px; border-collapse:collapse; font-size:12.5px; }
        .cnmb-table th { background:#0b0e17; color:#94a3b8; font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.4px; padding:12px 10px; text-align:left; border-bottom:1px solid #1b2234; white-space:nowrap; }
        .cnmb-table td { padding:11px 10px; border-bottom:1px solid #1b2234; vertical-align:middle; color:#e2e8f0; }
        .cnmb-table tbody tr:hover { background:rgba(0,242,254,0.05); }
        .cnmb-badge { display:inline-block; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:700; white-space:nowrap; }
        .cnmb-b-warn { background:rgba(245,158,11,0.14); color:#f59e0b; border:1px solid rgba(245,158,11,0.35); }
        .cnmb-b-info { background:rgba(0,242,254,0.12); color:#00f2fe; border:1px solid rgba(0,242,254,0.35); }
        .cnmb-b-ok { background:rgba(16,185,129,0.14); color:#10b981; border:1px solid rgba(16,185,129,0.35); }
        .cnmb-b-fail { background:rgba(247,37,133,0.14); color:#f72585; border:1px solid rgba(247,37,133,0.35); }
        .cnmb-b-muted { background:rgba(148,163,184,0.1); color:#94a3b8; border:1px solid #1b2234; }
        .cnmb-thumb-mini { width:38px; height:38px; border-radius:7px; object-fit:cover; border:1px solid #1b2234; cursor:pointer; }
        .cnmb-thumb-mini:hover { border-color:#00f2fe; }
        .cnmb-map-btn { display:inline-block; padding:5px 10px; border-radius:8px; background:rgba(0,242,254,0.1); border:1px solid rgba(0,242,254,0.3); color:#00f2fe; text-decoration:none; font-size:11px; font-weight:700; white-space:nowrap; }
        .cnmb-edit-btn { padding:6px 11px; border-radius:8px; border:1px solid rgba(245,158,11,0.35); background:rgba(245,158,11,0.15); color:#fbbf24; font-weight:800; font-size:11px; cursor:pointer; }
        .cnmb-edit-btn:hover { background:#f59e0b; color:#07090e; }

        .cnmb-overlay-modal { display:none; position:fixed; top:0; right:0; bottom:0; left:0; background:rgba(7,9,14,0.88); backdrop-filter:blur(8px); z-index:2147483656; justify-content:center; align-items:center; padding:16px; }
        .cnmb-overlay-modal.open { display:flex; }
        .cnmb-modal-box { width:92%; height:90%; background:#0f1420; border:1px solid rgba(0,242,254,0.3); border-radius:16px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 0 40px rgba(0,242,254,0.15); }
        .cnmb-spinner { border:4px solid #1b2234; border-top:4px solid #00f2fe; border-radius:50%; width:38px; height:38px; animation:cnmb-spin 1s linear infinite; margin:0 auto 12px; }
        .cnmb-btn-spin { display:inline-block; width:14px; height:14px; border:2px solid rgba(255,255,255,0.35); border-top-color:#fff; border-radius:50%; animation:cnmb-spin 0.8s linear infinite; vertical-align:middle; margin-right:6px; }
        @keyframes cnmb-spin { 100% { transform:rotate(360deg); } }

        /* Mobile Responsive Layout */
        @media (max-width: 680px) {
            .cnmb-header { padding:10px 12px; }
            .cnmb-brand-icon { width:32px; height:32px; font-size:16px; }
            .cnmb-title { font-size:15px; }
            .cnmb-tabs { padding:8px 12px; }
            .cnmb-tab { padding:9px 8px; font-size:12px; }
            .cnmb-body { padding:12px 12px 20px; }

            .cnmb-kpi-grid { grid-template-columns:repeat(2, 1fr); gap:8px; margin-bottom:12px; }
            .cnmb-kpi { padding:12px 10px; border-radius:12px; }
            .cnmb-kpi-val { font-size:24px; margin:0 0 4px; }
            .cnmb-kpi-lbl { font-size:10px; margin-bottom:6px; letter-spacing:0.3px; }
            .cnmb-kpi-sub { font-size:10px; padding-top:6px; }

            .cnmb-filter-bar { grid-template-columns:repeat(2, 1fr); gap:8px; padding:10px; margin-bottom:12px; border-radius:12px; }
            .cnmb-filter-bar > .cnmb-input:first-child { grid-column:1 / -1; }
            #cnmb-fresult { grid-column:1 / -1; }
            .cnmb-filter-bar > div:last-child { grid-column:1 / -1; }
            .cnmb-input, .cnmb-select { padding:8px 10px; font-size:12px; }

            .cnmb-form-card { padding:14px; border-radius:12px; }
        }
    `;

    const state = {
        activeTab: 'track',
        records: [],
        employees: [],
        newFiles: [],
        editExistingImgs: [],
        editNewFiles: [],
        filters: { q: '', shop: 'ALL', staff: 'ALL', progress: 'ALL', contact: 'ALL', result: 'ALL' }
    };

    const compressImageToBlob = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = (ev) => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                const maxDim = 1400;
                let w = img.width, h = img.height;
                if (w > h && w > maxDim) { h = Math.round(h * maxDim / w); w = maxDim; }
                else if (h >= w && h > maxDim) { w = Math.round(w * maxDim / h); h = maxDim; }
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                canvas.toBlob(b => b ? resolve(b) : reject(new Error('Lỗi nén ảnh')), 'image/jpeg', 0.8);
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });

    const callAPI = async (payload) => {
        const auth = getBossContext();
        const res = await fetch(COMBO_API_URL, {
            method: 'POST',
            body: JSON.stringify(Object.assign({ actorUser: auth.actorUser, sheetId: auth.sheetId || '' }, payload))
        });
        const text = await res.text();
        if (text && text.trim().startsWith('<')) throw new Error('API GAS chưa cấp quyền Anyone!');
        return JSON.parse(text);
    };

    const showLoading = (msg) => {
        document.getElementById('cnm-b-load-txt').innerText = msg || 'Đang xử lý...';
        document.getElementById('cnm-b-loading').style.display = 'flex';
    };
    const hideLoading = () => {
        document.getElementById('cnm-b-loading').style.display = 'none';
    };

    const refreshDriveBtn = () => {
        const btn = document.getElementById('cnm-b-drive-btn');
        const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
        if (!btn) return;
        if (!gds) {
            btn.textContent = '☁️ Chưa kết nối Drive';
            btn.classList.remove('connected');
            return;
        }
        const c = typeof gds.getCachedAuth === 'function' ? gds.getCachedAuth() : null;
        const isConnected = typeof gds.hasValidToken === 'function' && gds.hasValidToken();
        if (isConnected && c?.email) {
            btn.textContent = `✅ Drive: ${c.email}`;
            btn.classList.add('connected');
        } else if (c?.email) {
            btn.textContent = `☁️ Kết nối lại (${c.email})`;
            btn.classList.remove('connected');
        } else {
            btn.textContent = `☁️ Kết nối Google Drive`;
            btn.classList.remove('connected');
        }
    };

    const connectBossDrive = async () => {
        const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
        if (!gds) return false;
        try {
            if (typeof gds.connectInteractive === 'function') {
                await gds.connectInteractive();
            } else if (typeof gds.ensureToken === 'function') {
                await gds.ensureToken(true, true);
                if (typeof gds.ensureDataFolder === 'function') await gds.ensureDataFolder();
                if (typeof gds.refreshStatusBadges === 'function') gds.refreshStatusBadges();
            }
            refreshDriveBtn();
            return true;
        } catch (err) {
            alert('❌ Kết nối Google Drive thất bại: ' + (err?.message || err));
            return false;
        }
    };

    const uploadImagesForBoss = async (filesArr, ownerName, shopCode, onProgress) => {
        if (!filesArr || filesArr.length === 0) return [];
        const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
        if (!gds) throw new Error('Không tìm thấy GOOGLE_DRIVE_SERVICE để upload ảnh!');

        const auth = getBossContext();
        const safeOwner = String(ownerName || 'Khach').replace(/[\/\\:*?"<>|]/g, '-').trim();
        const uploadedList = [];

        if (typeof gds.uploadFile === 'function') {
            for (let i = 0; i < filesArr.length; i++) {
                if (typeof onProgress === 'function') onProgress(i + 1, filesArr.length);
                const blob = await compressImageToBlob(filesArr[i]);
                const fileName = `${shopCode || auth.kho || 'Kho'} - ${safeOwner} - ${Date.now()}_${i + 1}.jpg`;
                const up = await gds.uploadFile(blob, 'Combo nhà mới', fileName);
                uploadedList.push({ id: up.id, name: up.name, url: up.webViewLink });
            }
        } else if (typeof gds.uploadFileToFolder === 'function') {
            if (!auth.idFolder) throw new Error('Tài khoản chưa có ID Folder Drive!');
            const rootComboId = await gds.findOrCreateFolder('Combo nhà mới', auth.idFolder);
            const prefix = `${shopCode || auth.kho || 'Kho'} - ${auth.actorUser} - ${safeOwner} - `;
            let idx = await gds.getMaxFileIndexByPrefix(rootComboId, prefix);
            for (let i = 0; i < filesArr.length; i++) {
                idx++;
                if (typeof onProgress === 'function') onProgress(i + 1, filesArr.length);
                const blob = await compressImageToBlob(filesArr[i]);
                const up = await gds.uploadFileToFolder(blob, rootComboId, `${prefix}${idx}`);
                uploadedList.push({ id: up.id, name: up.name, url: up.url });
            }
        }
        refreshDriveBtn();
        return uploadedList;
    };

    const getShopOptions = () => {
        const auth = getBossContext();
        const shops = new Set();
        if (auth.kho) shops.add(String(auth.kho).trim());
        if (auth.localCfg) {
            for (let i = 1; i <= 5; i++) {
                const c = String(auth.localCfg[`shopCode${i}`] || auth.localCfg[`makho${i}`] || '').trim();
                if (c) shops.add(c);
            }
        }
        state.employees.forEach(e => { if (e.s) shops.add(String(e.s).trim()); });
        state.records.forEach(r => { if (r.shop) shops.add(String(r.shop).trim()); });
        return Array.from(shops).filter(Boolean);
    };

    const renderNewFormPreviews = () => {
        const box = document.getElementById('cnm-b-prev');
        if (!box) return;
        box.innerHTML = '';
        state.newFiles.forEach((f, idx) => {
            const url = URL.createObjectURL(f);
            const div = document.createElement('div');
            div.className = 'cnmb-prev-item';
            div.innerHTML = `<img src="${url}"><button type="button" class="cnmb-del-img">✕</button>`;
            div.querySelector('.cnmb-del-img').onclick = () => {
                state.newFiles.splice(idx, 1);
                renderNewFormPreviews();
            };
            box.appendChild(div);
        });
    };

    const renderFormTab = () => {
        const body = document.getElementById('cnm-b-body');
        const shops = getShopOptions();
        const shopFieldHtml = shops.length > 1
            ? `<select id="cnmb-f-shop" class="cnmb-select">${shops.map(s => `<option value="${escapeHtml(s)}">Kho ${escapeHtml(s)}</option>`).join('')}</select>`
            : `<input type="text" id="cnmb-f-shop" class="cnmb-input" value="${escapeHtml(shops[0] || '')}" placeholder="Nhập mã kho siêu thị...">`;

        body.innerHTML = `
            <div class="cnmb-form-card">
                <div style="font-size:15px; font-weight:800; color:#00f2fe; margin-bottom:16px; text-transform:uppercase;">🏠 Cập nhật thông tin nhà mới</div>
                <div class="cnmb-grid-2">
                    <div class="cnmb-field">
                        <label class="cnmb-label">Siêu thị (Mã kho)</label>
                        ${shopFieldHtml}
                    </div>
                    <div class="cnmb-field">
                        <label class="cnmb-label">Tiến độ thi công</label>
                        <select id="cnmb-f-prog" class="cnmb-select">
                            <option value="Đang thi công">Đang thi công</option>
                            <option value="Sắp hoàn tất">Sắp hoàn tất</option>
                            <option value="Hoàn tất">Hoàn tất</option>
                        </select>
                    </div>
                </div>
                <div class="cnmb-field">
                    <label class="cnmb-label">Địa chỉ *</label>
                    <input type="text" id="cnmb-f-addr" class="cnmb-input" placeholder="Nhập địa chỉ nhà khách hàng...">
                </div>
                <div class="cnmb-grid-2">
                    <div class="cnmb-field">
                        <label class="cnmb-label">Chủ nhà *</label>
                        <input type="text" id="cnmb-f-owner" class="cnmb-input" placeholder="Nhập họ tên chủ nhà...">
                    </div>
                    <div class="cnmb-field">
                        <label class="cnmb-label">Số điện thoại *</label>
                        <input type="tel" id="cnmb-f-phone" class="cnmb-input" placeholder="VD: 0912345678">
                    </div>
                </div>
                <div class="cnmb-field">
                    <label class="cnmb-label">Link ghim Google map</label>
                    <input type="url" id="cnmb-f-map" class="cnmb-input" placeholder="Dán link ghim vị trí Google Maps...">
                </div>
                <div class="cnmb-field">
                    <label class="cnmb-label">Ghi chú</label>
                    <textarea id="cnmb-f-note" rows="3" class="cnmb-textarea" placeholder="Ví dụ: Khách có nhu cầu mua bếp gas, tivi, tủ lạnh, ..."></textarea>
                </div>
                <div class="cnmb-field">
                    <label class="cnmb-label">Hình ảnh nhà</label>
                    <label class="cnmb-dropzone" for="cnmb-f-img">📸 Chọn tệp ảnh đính kèm</label>
                    <input type="file" id="cnmb-f-img" accept="image/*" multiple style="display:none;">
                    <div class="cnmb-prev-grid" id="cnm-b-prev"></div>
                </div>
                <button type="button" id="cnmb-f-submit" class="cnmb-submit-btn">💾 LƯU THÔNG TIN NHÀ MỚI</button>
            </div>
        `;

        document.getElementById('cnmb-f-img').onchange = (e) => {
            const added = Array.from(e.target.files || []);
            if (added.length) { state.newFiles = state.newFiles.concat(added); renderNewFormPreviews(); }
            e.target.value = '';
        };
        renderNewFormPreviews();

        document.getElementById('cnmb-f-submit').onclick = async () => {
            const shop = document.getElementById('cnmb-f-shop').value.trim();
            const address = document.getElementById('cnmb-f-addr').value.trim();
            const owner = document.getElementById('cnmb-f-owner').value.trim();
            const phone = document.getElementById('cnmb-f-phone').value.trim();
            const progress = document.getElementById('cnmb-f-prog').value;
            const mapLink = document.getElementById('cnmb-f-map').value.trim();
            const note = document.getElementById('cnmb-f-note').value.trim();

            if (!address || !owner || !phone) return alert('⚠️ Vui lòng nhập Địa chỉ, Chủ nhà và Số điện thoại!');

            const auth = getBossContext();
            try {
                const imgs = state.newFiles.length > 0
                    ? await uploadImagesForBoss(state.newFiles, owner, shop, (i, tot) => showLoading(`🚀 Đang tải ảnh lên Google Drive (${i}/${tot})...`))
                    : [];
                showLoading('💾 Đang lưu thông tin vào Google Sheet...');
                const res = await callAPI({
                    action: 'add_record',
                    shop, address, owner, phone, progress, note, mapLink,
                    staffName: auth.displayName,
                    images: imgs
                });
                hideLoading();
                if (res.status !== 'success') throw new Error(res.msg || 'Lỗi lưu dữ liệu');
                state.newFiles = [];
                state.activeTab = 'track';
                switchTabUI();
            } catch (err) {
                hideLoading();
                alert('❌ ' + (err?.message || err));
            }
        };
    };

    const openImageViewer = (imgUrl, imgId, title) => {
        const modal = document.getElementById('cnm-b-img-modal');
        const src = imgId ? `https://drive.google.com/thumbnail?id=${escapeHtml(imgId)}&sz=w1400` : escapeHtml(imgUrl);
        document.getElementById('cnm-b-img-stage').innerHTML = `
            <img src="${src}" style="width:90%; height:80%; object-fit:contain; border-radius:10px;">
            <div style="margin-top:10px; text-align:center;">
                <div style="font-size:13px; color:#e2e8f0; margin-bottom:4px;">${escapeHtml(title)}</div>
                <a href="${escapeHtml(imgUrl)}" target="_blank" rel="noopener noreferrer" style="color:#00f2fe; font-size:12px; font-weight:bold;">🔗 Mở ảnh gốc trên Drive</a>
            </div>
        `;
        modal.classList.add('open');
    };

    const renderEditModalPreviews = () => {
        const box = document.getElementById('cnmb-e-prev');
        if (!box) return;
        box.innerHTML = '';

        state.editExistingImgs.forEach((im, idx) => {
            const div = document.createElement('div');
            div.className = 'cnmb-prev-item';
            div.innerHTML = `<img src="https://drive.google.com/thumbnail?id=${escapeHtml(im.id)}&sz=w300"><button type="button" class="cnmb-del-img">✕</button>`;
            div.querySelector('.cnmb-del-img').onclick = () => { state.editExistingImgs.splice(idx, 1); renderEditModalPreviews(); };
            box.appendChild(div);
        });
        state.editNewFiles.forEach((f, idx) => {
            const url = URL.createObjectURL(f);
            const div = document.createElement('div');
            div.className = 'cnmb-prev-item';
            div.style.borderColor = '#00f2fe';
            div.innerHTML = `<img src="${url}"><button type="button" class="cnmb-del-img">✕</button>`;
            div.querySelector('.cnmb-del-img').onclick = () => { state.editNewFiles.splice(idx, 1); renderEditModalPreviews(); };
            box.appendChild(div);
        });
    };

    const openEditModal = (rec) => {
        state.editExistingImgs = Array.isArray(rec.images) ? rec.images.slice() : [];
        state.editNewFiles = [];

        const modal = document.getElementById('cnm-b-edit-modal');
        modal.innerHTML = `
            <div class="cnmb-modal-box">
                <div style="padding:14px 18px; background:#0b0e17; border-bottom:1px solid #1b2234; display:flex; justify-content:space-between; align-items:center;">
                    <b style="color:#00f2fe; font-size:15px;">✏️ CẬP NHẬT THÔNG TIN</b>
                    <button type="button" id="cnmb-e-close" class="cnmb-close">✕</button>
                </div>
                <div style="padding:16px 18px; overflow-y:auto; flex:1;">
                    <div class="cnmb-grid-2">
                        <div class="cnmb-field"><label class="cnmb-label">Siêu thị</label><input type="text" id="cnmb-e-shop" class="cnmb-input" value="${escapeHtml(rec.shop)}"></div>
                        <div class="cnmb-field"><label class="cnmb-label">Tên nhân viên</label><input type="text" id="cnmb-e-staff" class="cnmb-input" value="${escapeHtml(rec.staffName)}"></div>
                    </div>
                    <div class="cnmb-field"><label class="cnmb-label">Địa chỉ</label><input type="text" id="cnmb-e-addr" class="cnmb-input" value="${escapeHtml(rec.address)}"></div>
                    <div class="cnmb-grid-2">
                        <div class="cnmb-field"><label class="cnmb-label">Chủ nhà</label><input type="text" id="cnmb-e-owner" class="cnmb-input" value="${escapeHtml(rec.owner)}"></div>
                        <div class="cnmb-field"><label class="cnmb-label">Số điện thoại</label><input type="tel" id="cnmb-e-phone" class="cnmb-input" value="${escapeHtml(rec.phone)}"></div>
                    </div>
                    <div class="cnmb-grid-2">
                        <div class="cnmb-field">
                            <label class="cnmb-label">Tiến độ thi công</label>
                            <select id="cnmb-e-prog" class="cnmb-select">
                                <option value="Đang thi công" ${rec.progress === 'Đang thi công' ? 'selected' : ''}>Đang thi công</option>
                                <option value="Sắp hoàn tất" ${rec.progress === 'Sắp hoàn tất' ? 'selected' : ''}>Sắp hoàn tất</option>
                                <option value="Hoàn tất" ${rec.progress === 'Hoàn tất' ? 'selected' : ''}>Hoàn tất</option>
                            </select>
                        </div>
                        <div class="cnmb-field">
                            <label class="cnmb-label">Trạng thái liên hệ</label>
                            <select id="cnmb-e-contact" class="cnmb-select">
                                <option value="Chưa liên hệ" ${rec.contact === 'Chưa liên hệ' ? 'selected' : ''}>Chưa liên hệ</option>
                                <option value="Đã liên hệ" ${rec.contact === 'Đã liên hệ' ? 'selected' : ''}>Đã liên hệ</option>
                            </select>
                        </div>
                    </div>
                    <div class="cnmb-grid-2">
                        <div class="cnmb-field">
                            <label class="cnmb-label">Thành công / Không</label>
                            <select id="cnmb-e-result" class="cnmb-select">
                                <option value="" ${!rec.result ? 'selected' : ''}>-- Chưa chốt --</option>
                                <option value="Thành công" ${rec.result === 'Thành công' ? 'selected' : ''}>Thành công</option>
                                <option value="Không thành công" ${rec.result === 'Không thành công' ? 'selected' : ''}>Không thành công</option>
                            </select>
                        </div>
                        <div class="cnmb-field"><label class="cnmb-label">Link ghim Google map</label><input type="url" id="cnmb-e-map" class="cnmb-input" value="${escapeHtml(rec.mapLink)}"></div>
                    </div>
                    <div class="cnmb-field"><label class="cnmb-label">Ghi chú</label><textarea id="cnmb-e-note" rows="2" class="cnmb-textarea">${escapeHtml(rec.note)}</textarea></div>
                    <div class="cnmb-field">
                        <label class="cnmb-label">Hình ảnh nhà</label>
                        <label class="cnmb-dropzone" for="cnmb-e-img" style="padding:10px;">➕ Thêm ảnh mới</label>
                        <input type="file" id="cnmb-e-img" accept="image/*" multiple style="display:none;">
                        <div class="cnmb-prev-grid" id="cnmb-e-prev"></div>
                    </div>
                </div>
                <div style="padding:12px 18px; background:#0b0e17; border-top:1px solid #1b2234; display:flex; gap:10px; justify-content:space-between;">
                    <button type="button" id="cnmb-e-del" style="padding:10px 14px; border-radius:10px; border:1px solid rgba(247,37,133,0.35); background:rgba(247,37,133,0.14); color:#f72585; font-weight:bold; cursor:pointer;">🗑️ Xóa</button>
                    <button type="button" id="cnmb-e-save" style="flex:1; padding:10px; border-radius:10px; border:none; background:linear-gradient(90deg,#10b981,#059669); color:#fff; font-weight:bold; cursor:pointer; display:flex; align-items:center; justify-content:center;">💾 Lưu cập nhật</button>
                </div>
            </div>
        `;

        renderEditModalPreviews();
        document.getElementById('cnmb-e-close').onclick = () => modal.classList.remove('open');
        document.getElementById('cnmb-e-img').onchange = (e) => {
            const added = Array.from(e.target.files || []);
            if (added.length) { state.editNewFiles = state.editNewFiles.concat(added); renderEditModalPreviews(); }
            e.target.value = '';
        };

        document.getElementById('cnmb-e-save').onclick = async () => {
            const saveBtn = document.getElementById('cnmb-e-save');
            const delBtn = document.getElementById('cnmb-e-del');
            const origHtml = saveBtn.innerHTML;
            saveBtn.disabled = true;
            if (delBtn) delBtn.disabled = true;
            saveBtn.style.opacity = '0.8';
            saveBtn.innerHTML = `<span class="cnmb-btn-spin"></span> Đang cập nhật...`;

            const shop = document.getElementById('cnmb-e-shop').value.trim();
            const owner = document.getElementById('cnmb-e-owner').value.trim();
            try {
                let newlyUploaded = [];
                if (state.editNewFiles.length > 0) {
                    newlyUploaded = await uploadImagesForBoss(state.editNewFiles, owner, shop, (i, tot) => {
                        saveBtn.innerHTML = `<span class="cnmb-btn-spin"></span> Đang tải ảnh (${i}/${tot})...`;
                    });
                    saveBtn.innerHTML = `<span class="cnmb-btn-spin"></span> Đang cập nhật...`;
                }
                const res = await callAPI({
                    action: 'update_record',
                    id: rec.id,
                    shop,
                    staffName: document.getElementById('cnmb-e-staff').value.trim(),
                    address: document.getElementById('cnmb-e-addr').value.trim(),
                    owner,
                    phone: document.getElementById('cnmb-e-phone').value.trim(),
                    progress: document.getElementById('cnmb-e-prog').value,
                    contact: document.getElementById('cnmb-e-contact').value,
                    result: document.getElementById('cnmb-e-result').value,
                    mapLink: document.getElementById('cnmb-e-map').value.trim(),
                    note: document.getElementById('cnmb-e-note').value.trim(),
                    images: state.editExistingImgs.concat(newlyUploaded)
                });
                if (res.status !== 'success') throw new Error(res.msg);
                modal.classList.remove('open');
                if (typeof window.showToast === 'function') window.showToast('✅ Đã cập nhật thành công!', 2500);
                loadTrackTab();
            } catch (err) {
                alert('❌ ' + (err?.message || err));
            } finally {
                saveBtn.disabled = false;
                if (delBtn) delBtn.disabled = false;
                saveBtn.style.opacity = '1';
                saveBtn.innerHTML = origHtml;
            }
        };

        document.getElementById('cnmb-e-del').onclick = async () => {
            if (!confirm(`Xác nhận xóa khách hàng "${rec.owner}"?`)) return;
            const delBtn = document.getElementById('cnmb-e-del');
            const saveBtn = document.getElementById('cnmb-e-save');
            delBtn.disabled = true;
            if (saveBtn) saveBtn.disabled = true;
            delBtn.innerHTML = `<span class="cnmb-btn-spin"></span> Đang xóa...`;
            try {
                const res = await callAPI({ action: 'delete_record', id: rec.id });
                if (res.status !== 'success') throw new Error(res.msg);
                modal.classList.remove('open');
                if (typeof window.showToast === 'function') window.showToast('🗑️ Đã xóa!', 2500);
                loadTrackTab();
            } catch (err) {
                alert('❌ ' + (err?.message || err));
                delBtn.disabled = false;
                if (saveBtn) saveBtn.disabled = false;
                delBtn.innerHTML = '🗑️ Xóa';
            }
        };

        modal.classList.add('open');
    };

    const getFilteredRecords = () => {
        const f = state.filters;
        const q = f.q.trim().toLowerCase();
        return state.records.filter(r => {
            if (f.shop !== 'ALL' && String(r.shop || '').trim() !== f.shop) return false;
            if (f.staff !== 'ALL' && String(r.staffName || '').trim() !== f.staff) return false;
            if (f.progress !== 'ALL' && r.progress !== f.progress) return false;
            if (f.contact !== 'ALL' && r.contact !== f.contact) return false;
            if (f.result === 'NONE' && r.result !== '') return false;
            if (f.result !== 'ALL' && f.result !== 'NONE' && r.result !== f.result) return false;
            if (q) {
                const hay = `${r.address} ${r.owner} ${r.phone} ${r.note} ${r.staffName}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    };

    const renderTrackContent = () => {
        const filtered = getFilteredRecords();

        const total = filtered.length;
        const dangTC = filtered.filter(r => r.progress === 'Đang thi công').length;
        const sapHT = filtered.filter(r => r.progress === 'Sắp hoàn tất').length;
        const hoanTat = filtered.filter(r => r.progress === 'Hoàn tất').length;
        const daLH = filtered.filter(r => r.contact === 'Đã liên hệ').length;
        const thanhCong = filtered.filter(r => r.result === 'Thành công').length;
        const khongTC = filtered.filter(r => r.result === 'Không thành công').length;
        const contactPct = total > 0 ? Math.round((daLH / total) * 100) : 0;
        const winPct = total > 0 ? Math.round((thanhCong / total) * 100) : 0;

        document.getElementById('cnmb-dash').innerHTML = `
            <div class="cnmb-kpi-grid">
                <div class="cnmb-kpi blue">
                    <div class="cnmb-kpi-val" style="color:#00d2ff; text-shadow:0 0 12px rgba(0,210,255,0.4);">${total}</div>
                    <div class="cnmb-kpi-lbl">TỔNG NHÀ MỚI</div>
                    <div class="cnmb-kpi-sub">Hiển thị theo bộ lọc</div>
                </div>
                <div class="cnmb-kpi amber">
                    <div class="cnmb-kpi-val" style="color:#f59e0b; text-shadow:0 0 12px rgba(245,158,11,0.4);">${hoanTat}</div>
                    <div class="cnmb-kpi-lbl">ĐÃ HOÀN TẤT</div>
                    <div class="cnmb-kpi-sub">Đang TC: <b style="color:#e2e8f0;">${dangTC}</b> | Sắp HT: <b style="color:#e2e8f0;">${sapHT}</b></div>
                </div>
                <div class="cnmb-kpi purple">
                    <div class="cnmb-kpi-val" style="color:#a855f7; text-shadow:0 0 12px rgba(168,85,247,0.4);">${contactPct}%</div>
                    <div class="cnmb-kpi-lbl">TỈ LỆ ĐÃ LIÊN HỆ</div>
                    <div class="cnmb-kpi-sub">Đã LH: <b style="color:#e2e8f0;">${daLH}</b> | Chưa LH: <b style="color:#e2e8f0;">${total - daLH}</b></div>
                </div>
                <div class="cnmb-kpi emerald">
                    <div class="cnmb-kpi-val" style="color:#10b981; text-shadow:0 0 12px rgba(16,185,129,0.4);">${thanhCong}</div>
                    <div class="cnmb-kpi-lbl">CHỐT THÀNH CÔNG (${winPct}%)</div>
                    <div class="cnmb-kpi-sub">Không TC: <b style="color:#f72585;">${khongTC}</b> | Chờ: <b style="color:#e2e8f0;">${total - thanhCong - khongTC}</b></div>
                </div>
            </div>
        `;

        const badgeProg = (p) => {
            if (p === 'Hoàn tất') return `<span class="cnmb-badge cnmb-b-ok">Hoàn tất</span>`;
            if (p === 'Sắp hoàn tất') return `<span class="cnmb-badge cnmb-b-info">Sắp hoàn tất</span>`;
            return `<span class="cnmb-badge cnmb-b-warn">Đang thi công</span>`;
        };
        const badgeContact = (c) => c === 'Đã liên hệ'
            ? `<span class="cnmb-badge cnmb-b-ok">Đã liên hệ</span>`
            : `<span class="cnmb-badge cnmb-b-muted">Chưa liên hệ</span>`;
        const badgeResult = (r) => {
            if (r === 'Thành công') return `<span class="cnmb-badge cnmb-b-ok">Thành công</span>`;
            if (r === 'Không thành công') return `<span class="cnmb-badge cnmb-b-fail">Không thành công</span>`;
            return `<span class="cnmb-badge cnmb-b-muted">Chưa chốt</span>`;
        };

        const rowsHtml = filtered.length === 0
            ? `<tr><td colspan="12" style="text-align:center; padding:35px; color:#64748b;">Không có dữ liệu phù hợp với bộ lọc.</td></tr>`
            : filtered.map(r => {
                const imgsHtml = (r.images && r.images.length > 0)
                    ? `<div style="display:flex; gap:4px; flex-wrap:wrap;">${r.images.map(im => `<img class="cnmb-thumb-mini" src="https://drive.google.com/thumbnail?id=${escapeHtml(im.id)}&sz=w200" data-url="${escapeHtml(im.url)}" data-id="${escapeHtml(im.id)}" data-name="${escapeHtml(im.name)}">`).join('')}</div>`
                    : `<span style="color:#475569;">-</span>`;
                const mapHtml = r.mapLink
                    ? `<a class="cnmb-map-btn" href="${escapeHtml(r.mapLink)}" target="_blank" rel="noopener noreferrer">🗺️ Map</a>`
                    : `<span style="color:#475569;">-</span>`;

                return `
                    <tr>
                        <td><b style="color:#00f2fe;">${escapeHtml(r.shop || '-')}</b></td>
                        <td style="min-width:160px;">${escapeHtml(r.address)}</td>
                        <td><b>${escapeHtml(r.owner)}</b></td>
                        <td><a href="tel:${escapeHtml(r.phone)}" style="color:#00f2fe; text-decoration:none; font-weight:bold;">${escapeHtml(r.phone)}</a></td>
                        <td>${badgeProg(r.progress)}</td>
                        <td>${escapeHtml(r.staffName)}</td>
                        <td>${badgeContact(r.contact)}</td>
                        <td>${badgeResult(r.result)}</td>
                        <td style="min-width:160px; color:#94a3b8;">${escapeHtml(r.note || '-')}</td>
                        <td>${imgsHtml}</td>
                        <td>${mapHtml}</td>
                        <td><button type="button" class="cnmb-edit-btn" data-id="${escapeHtml(r.id)}">✏️ Sửa</button></td>
                    </tr>
                `;
            }).join('');

        const tbody = document.getElementById('cnmb-tbody');
        if (tbody) {
            tbody.innerHTML = rowsHtml;
            tbody.querySelectorAll('.cnmb-edit-btn').forEach(btn => {
                btn.onclick = () => {
                    const rec = state.records.find(x => x.id === btn.getAttribute('data-id'));
                    if (rec) openEditModal(rec);
                };
            });
            tbody.querySelectorAll('.cnmb-thumb-mini').forEach(img => {
                img.onclick = () => openImageViewer(img.getAttribute('data-url'), img.getAttribute('data-id'), img.getAttribute('data-name'));
            });
        }
    };

    const loadTrackTab = async () => {
        const body = document.getElementById('cnm-b-body');
        body.innerHTML = `<div style="text-align:center; padding:45px;"><div class="cnmb-spinner"></div><div style="color:#94a3b8; font-size:13px;">Đang tải dữ liệu Combo nhà mới...</div></div>`;

        try {
            const json = await callAPI({ action: 'get_list' });
            if (json.status !== 'success') throw new Error(json.msg || 'Lỗi tải dữ liệu');

            state.records = Array.isArray(json.records) ? json.records : [];
            state.employees = Array.isArray(json.employees) ? json.employees : [];

            const shopsSet = new Set(getShopOptions());
            const staffSet = new Set();
            state.records.forEach(r => {
                if (r.shop) shopsSet.add(String(r.shop).trim());
                if (r.staffName) staffSet.add(String(r.staffName).trim());
            });

            body.innerHTML = `
                <div id="cnmb-dash"></div>
                <div class="cnmb-filter-bar">
                    <input type="text" id="cnmb-fq" class="cnmb-input" placeholder="🔍 Tìm địa chỉ, chủ nhà, SĐT..." value="${escapeHtml(state.filters.q)}">
                    <select id="cnmb-fshop" class="cnmb-select">
                        <option value="ALL">🏪 Tất cả Siêu thị</option>
                        ${Array.from(shopsSet).map(s => `<option value="${escapeHtml(s)}">Kho ${escapeHtml(s)}</option>`).join('')}
                    </select>
                    <select id="cnmb-fstaff" class="cnmb-select">
                        <option value="ALL">👤 Tất cả Nhân viên</option>
                        ${Array.from(staffSet).map(st => `<option value="${escapeHtml(st)}">${escapeHtml(st)}</option>`).join('')}
                    </select>
                    <select id="cnmb-fprog" class="cnmb-select">
                        <option value="ALL">🏗️ Tất cả Tiến độ</option>
                        <option value="Đang thi công">Đang thi công</option>
                        <option value="Sắp hoàn tất">Sắp hoàn tất</option>
                        <option value="Hoàn tất">Hoàn tất</option>
                    </select>
                    <select id="cnmb-fcontact" class="cnmb-select">
                        <option value="ALL">📞 Tất cả Liên hệ</option>
                        <option value="Đã liên hệ">Đã liên hệ</option>
                        <option value="Chưa liên hệ">Chưa liên hệ</option>
                    </select>
                    <select id="cnmb-fresult" class="cnmb-select">
                        <option value="ALL">🎯 Tất cả Kết quả</option>
                        <option value="Thành công">Thành công</option>
                        <option value="Không thành công">Không thành công</option>
                        <option value="NONE">Chưa chốt</option>
                    </select>
                    <div style="display:flex; gap:6px;">
                        <button type="button" id="cnmb-freset" style="flex:1; padding:9px; border-radius:9px; border:1px solid rgba(247,37,133,0.35); background:rgba(247,37,133,0.12); color:#f72585; font-size:11px; font-weight:bold; cursor:pointer;">✕ Xóa lọc</button>
                        <button type="button" id="cnmb-refresh" style="flex:1; padding:9px; border-radius:9px; border:1px solid rgba(0,242,254,0.35); background:rgba(0,242,254,0.1); color:#00f2fe; font-size:11px; font-weight:bold; cursor:pointer;">🔄 Tải lại</button>
                    </div>
                </div>
                <div class="cnmb-table-wrap">
                    <table class="cnmb-table">
                        <thead>
                            <tr>
                                <th>Siêu thị</th>
                                <th>Địa chỉ</th>
                                <th>Chủ nhà</th>
                                <th>Số điện thoại</th>
                                <th>Tiến độ thi công</th>
                                <th>Tên nhân viên</th>
                                <th>Trạng thái liên hệ</th>
                                <th>Thành công/Không</th>
                                <th>Ghi chú</th>
                                <th>Hình ảnh nhà</th>
                                <th>Google map</th>
                                <th>Thao tác</th>
                            </tr>
                        </thead>
                        <tbody id="cnmb-tbody"></tbody>
                    </table>
                </div>
            `;

            document.getElementById('cnmb-fshop').value = state.filters.shop;
            document.getElementById('cnmb-fstaff').value = state.filters.staff;
            document.getElementById('cnmb-fprog').value = state.filters.progress;
            document.getElementById('cnmb-fcontact').value = state.filters.contact;
            document.getElementById('cnmb-fresult').value = state.filters.result;

            document.getElementById('cnmb-fq').oninput = (e) => { state.filters.q = e.target.value; renderTrackContent(); };
            document.getElementById('cnmb-fshop').onchange = (e) => { state.filters.shop = e.target.value; renderTrackContent(); };
            document.getElementById('cnmb-fstaff').onchange = (e) => { state.filters.staff = e.target.value; renderTrackContent(); };
            document.getElementById('cnmb-fprog').onchange = (e) => { state.filters.progress = e.target.value; renderTrackContent(); };
            document.getElementById('cnmb-fcontact').onchange = (e) => { state.filters.contact = e.target.value; renderTrackContent(); };
            document.getElementById('cnmb-fresult').onchange = (e) => { state.filters.result = e.target.value; renderTrackContent(); };
            document.getElementById('cnmb-refresh').onclick = loadTrackTab;
            document.getElementById('cnmb-freset').onclick = () => {
                state.filters = { q: '', shop: 'ALL', staff: 'ALL', progress: 'ALL', contact: 'ALL', result: 'ALL' };
                document.getElementById('cnmb-fq').value = '';
                document.getElementById('cnmb-fshop').value = 'ALL';
                document.getElementById('cnmb-fstaff').value = 'ALL';
                document.getElementById('cnmb-fprog').value = 'ALL';
                document.getElementById('cnmb-fcontact').value = 'ALL';
                document.getElementById('cnmb-fresult').value = 'ALL';
                renderTrackContent();
            };

            renderTrackContent();
        } catch (err) {
            body.innerHTML = `<div style="color:#f72585; text-align:center; padding:30px;">❌ ${escapeHtml(err.message)}</div>`;
        }
    };

    const switchTabUI = () => {
        document.getElementById('cnm-b-tab-form').classList.toggle('active', state.activeTab === 'form');
        document.getElementById('cnm-b-tab-track').classList.toggle('active', state.activeTab === 'track');
        if (state.activeTab === 'form') renderFormTab();
        else loadTrackTab();
    };

    const openApp = () => {
        if (!COMBO_API_URL || COMBO_API_URL.includes('THAY_LINK_WEB_APP')) {
            return showAlert('Chưa cấu hình API', 'Vui lòng dán link Web App GAS Combo nhà mới vào biến COMBO_API_URL!');
        }
        const auth = getBossContext();
        if (!auth) return showAlert('Thông báo', 'Chỉ dành cho tài khoản Quản lý (Boss)!');

        let wrapper = document.getElementById('cnm-boss-wrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.id = 'cnm-boss-wrapper';
            wrapper.innerHTML = `
                <div id="cnm-b-loading" class="cnmb-overlay-modal" style="z-index:2147483659;"><div style="text-align:center;"><div class="cnmb-spinner"></div><div id="cnm-b-load-txt" style="font-weight:bold;">Đang xử lý...</div></div></div>
                <div id="cnm-b-edit-modal" class="cnmb-overlay-modal"></div>
                <div id="cnm-b-img-modal" class="cnmb-overlay-modal" style="z-index:2147483658;"><button type="button" id="cnm-b-img-close" class="cnmb-close" style="position:fixed;top:16px;right:20px;width:40px;height:40px;">✕</button><div id="cnm-b-img-stage" style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;"></div></div>
                <div class="cnmb-shell">
                    <div class="cnmb-header">
                        <div class="cnmb-header-main">
                            <div class="cnmb-brand">
                                <div class="cnmb-brand-icon">🏡</div>
                                <div class="cnmb-title">Combo <span>Nhà Mới!</span> <small style="font-size:11px; color:#94a3b8; font-weight:600;">(Quản lý)</small></div>
                            </div>
                            <div class="cnmb-header-meta">
                                <button type="button" id="cnm-b-drive-btn" class="cnmb-drive-btn">☁️ Kết nối Google Drive</button>
                                <span id="cnm-b-user" style="font-size:12.5px; color:#94a3b8; font-weight:700;"></span>
                            </div>
                        </div>
                        <button type="button" id="cnm-b-close" class="cnmb-close">✕</button>
                    </div>
                    <div class="cnmb-tabs">
                        <button type="button" id="cnm-b-tab-form" class="cnmb-tab">📝 Cập nhật nhà mới</button>
                        <button type="button" id="cnm-b-tab-track" class="cnmb-tab active">📊 Theo dõi</button>
                    </div>
                    <div class="cnmb-body" id="cnm-b-body"></div>
                </div>
            `;
            document.body.appendChild(wrapper);

            document.getElementById('cnm-b-close').onclick = () => wrapper.classList.remove('open');
            document.getElementById('cnm-b-img-close').onclick = () => document.getElementById('cnm-b-img-modal').classList.remove('open');
            document.getElementById('cnm-b-tab-form').onclick = () => { state.activeTab = 'form'; switchTabUI(); };
            document.getElementById('cnm-b-tab-track').onclick = () => { state.activeTab = 'track'; switchTabUI(); };
            document.getElementById('cnm-b-drive-btn').onclick = connectBossDrive;
        }

        document.getElementById('cnm-b-user').innerText = `👤 ${auth.displayName}`;
        refreshDriveBtn();
        state.activeTab = 'track';
        switchTabUI();
        wrapper.classList.add('open');
    };

    return {
        name: 'Combo nhà mới',
        bgColor: '#0284c7',
        icon: `<svg viewBox="0 0 24 24"><path fill="white" d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>`,
        css: CSS,
        action: openApp
    };
});
