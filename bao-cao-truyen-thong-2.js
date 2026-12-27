(function(context) {
    // ⚠️ LINK WEB APP GAS BÁO CÁO TRUYỀN THÔNG (chỉ dùng để ghi & đọc lịch sử trên idSheet):
    const BCTT_API_URL = 'https://script.google.com/macros/s/AKfycbwg5Om5AV6MWlT4ysnquR0M3AarKQGtewWr-HurrK-C50CJPUqA8Z6lYG6tK9eab6Gi/exec';

    const userData = context && context.AUTH_STATE ? context.AUTH_STATE.userData : null;

    // Chỉ hiển thị với user đăng nhập có thông tin Boss (không để trống)
    if (!userData || !userData.boss || String(userData.boss).trim() === '') {
        return null;
    }

    const CATEGORIES = [
        { key: 'Tờ rơi', icon: '📄', desc: 'Đính kèm nhiều hình ảnh (Tự động đếm số lượng)', accept: 'image/*', allowVideo: false },
        { key: 'Roadshow', icon: '🚗', desc: 'Đính kèm hình ảnh và video', accept: 'image/*,video/*', allowVideo: true },
        { key: 'Livestream', icon: '🎥', desc: 'Đính kèm hình ảnh và video', accept: 'image/*,video/*', allowVideo: true },
        { key: 'Mạng xã hội', icon: '🌐', desc: 'Đính kèm nhiều hình ảnh', accept: 'image/*', allowVideo: false }
    ];

    const selectedFiles = {
        'Tờ rơi': [],
        'Roadshow': [],
        'Livestream': [],
        'Mạng xã hội': []
    };

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const getVietnamDateStr = () => {
        try {
            const parts = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Ho_Chi_Minh',
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            }).formatToParts(new Date());
            const p = {};
            parts.forEach(x => p[x.type] = x.value);
            return `${p.day}-${p.month}-${p.year}`;
        } catch (e) {
            const d = new Date();
            return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
        }
    };

    const CSS = `
        #bctt-wrapper { position:fixed; top:0; right:0; bottom:0; left:0; background:rgba(15,23,42,0.95); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); z-index:2147483647; font-family:'Segoe UI', Arial, sans-serif; color:#f8fafc; display:none; justify-content:center; align-items:stretch; padding:12px; padding-bottom:calc(12px + env(safe-area-inset-bottom)); box-sizing:border-box; }
        #bctt-wrapper.open { display:flex; }
        #bctt-wrapper * { box-sizing:border-box; }
        .bctt-screen { display:flex; flex-direction:column; width:100%; max-width:860px; height:100%; max-height:100%; min-height:0; background:rgba(30,41,59,0.8); border-radius:16px; border:1px solid rgba(255,255,255,0.12); overflow:hidden; box-shadow:0 20px 50px rgba(0,0,0,0.6); }
        .bctt-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:flex-start; padding:14px 16px; background:rgba(15,23,42,0.9); border-bottom:1px solid rgba(255,255,255,0.1); gap:10px; }
        .bctt-header-main { flex:1; min-width:0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px 12px; }
        .bctt-header-meta { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
        .bctt-title { font-size:17px; font-weight:800; color:#38bdf8; display:flex; align-items:center; gap:8px; min-height:32px; }
        .bctt-drive-btn { padding:5px 10px; border-radius:8px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.35); color:#38bdf8; font-size:11px; font-weight:700; cursor:pointer; }
        .bctt-drive-btn.connected { background:rgba(16,185,129,0.15); border-color:rgba(16,185,129,0.4); color:#34d399; }
        .bctt-close-btn { flex-shrink:0; background:rgba(255,255,255,0.1); border:none; color:#fff; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:16px; display:flex; justify-content:center; align-items:center; }
        .bctt-close-btn:hover { background:#ef4444; }
        .bctt-tabs { display:flex; gap:10px; padding:10px 20px; background:rgba(15,23,42,0.6); border-bottom:1px solid rgba(255,255,255,0.06); flex-shrink:0; }
        .bctt-tab-btn { flex:1; padding:10px; border-radius:8px; border:none; background:rgba(255,255,255,0.05); color:#94a3b8; font-weight:700; cursor:pointer; transition:0.2s; font-size:13px; }
        .bctt-tab-btn.active { background:#38bdf8; color:#0f172a; }
        .bctt-body { flex:1; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:18px 20px; }
        .bctt-footer { flex-shrink:0; padding:12px 16px; background:rgba(15,23,42,0.9); border-top:1px solid rgba(255,255,255,0.1); }
        .bctt-submit-btn { width:100%; padding:14px; border-radius:10px; border:none; background:linear-gradient(135deg,#0284c7,#0369a1); color:#fff; font-weight:800; font-size:15px; cursor:pointer; box-shadow:0 6px 20px rgba(2,132,199,0.35); transition:0.2s; }
        .bctt-submit-btn:hover { filter:brightness(1.1); }
        .bctt-submit-btn:disabled { opacity:0.5; cursor:not-allowed; }

        .bctt-card { background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:16px; margin-bottom:16px; }
        .bctt-card-head { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:6px; flex-wrap:wrap; }
        .bctt-card-title { font-size:15px; font-weight:700; color:#FFD700; }
        .bctt-count-badge { background:rgba(16,185,129,0.18); color:#34d399; border:1px solid rgba(16,185,129,0.4); padding:3px 10px; border-radius:20px; font-size:12px; font-weight:700; }
        .bctt-card-desc { font-size:12px; color:#94a3b8; margin-bottom:12px; }
        .bctt-dropzone { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; padding:12px; border:2px dashed rgba(255,255,255,0.2); border-radius:10px; cursor:pointer; color:#cbd5e1; background:rgba(0,0,0,0.2); font-size:13px; font-weight:600; transition:0.2s; }
        .bctt-dropzone:hover { border-color:#38bdf8; color:#38bdf8; }
        .bctt-preview-grid { display:flex; flex-wrap:wrap; gap:10px; margin-top:12px; }
        .bctt-prev-item { position:relative; width:76px; height:76px; border-radius:8px; overflow:hidden; border:1px solid rgba(255,255,255,0.2); background:#0f172a; display:flex; align-items:center; justify-content:center; }
        .bctt-prev-item img, .bctt-prev-item video { width:100%; height:100%; object-fit:cover; display:block; }
        .bctt-vid-tag { position:absolute; bottom:2px; left:2px; background:rgba(0,0,0,0.75); color:#38bdf8; font-size:9px; font-weight:bold; padding:1px 5px; border-radius:4px; }
        .bctt-del-file { position:absolute; top:2px; right:2px; width:20px; height:20px; border-radius:50%; background:rgba(239,68,68,0.9); color:#fff; border:none; font-size:11px; font-weight:bold; cursor:pointer; display:flex; align-items:center; justify-content:center; }

        #bctt-loading { display:none; position:fixed; top:0; right:0; bottom:0; left:0; background:rgba(5,8,18,0.88); z-index:2147483655; justify-content:center; align-items:center; flex-direction:column; color:#fff; padding:20px; text-align:center; }
        .bctt-spinner { border:4px solid rgba(255,255,255,0.12); border-top:4px solid #38bdf8; border-radius:50%; width:42px; height:42px; animation:bctt-spin 1s linear infinite; margin-bottom:14px; }
        @keyframes bctt-spin { 100% { transform:rotate(360deg); } }

        .bctt-his-card { background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:12px; margin-bottom:14px; overflow:hidden; }
        .bctt-his-head { display:flex; justify-content:space-between; align-items:center; padding:12px 16px; background:rgba(56,189,248,0.1); border-bottom:1px solid rgba(56,189,248,0.15); gap:10px; flex-wrap:wrap; }
        .bctt-his-body { padding:14px 16px; display:flex; flex-direction:column; gap:14px; }
        .bctt-his-cat-title { font-size:13px; font-weight:700; color:#FFD700; margin-bottom:8px; display:flex; align-items:center; gap:8px; }
        .bctt-his-media-grid { display:flex; flex-wrap:wrap; gap:10px; }
        .bctt-his-thumb { width:84px; height:84px; border-radius:8px; border:1px solid rgba(255,255,255,0.2); object-fit:cover; cursor:pointer; transition:0.2s; }
        .bctt-his-thumb:hover { transform:scale(1.05); border-color:#38bdf8; }
        .bctt-his-video-btn { display:inline-flex; align-items:center; gap:6px; padding:8px 12px; border-radius:8px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.35); color:#38bdf8; font-size:12px; font-weight:700; cursor:pointer; }
        .bctt-his-video-btn:hover { background:rgba(56,189,248,0.22); color:#fff; }

        #bctt-media-modal { display:none; position:fixed; top:0; right:0; bottom:0; left:0; background:rgba(0,0,0,0.92); z-index:2147483660; justify-content:center; align-items:center; flex-direction:column; padding:20px; }
        #bctt-media-modal.open { display:flex; }
        #bctt-media-close { position:absolute; top:18px; right:20px; width:38px; height:38px; border-radius:50%; background:rgba(255,255,255,0.15); border:none; color:#fff; font-size:20px; cursor:pointer; }
        #bctt-media-close:hover { background:#ef4444; }

        /* Modal yêu cầu kết nối Google Drive */
        #bctt-auth-prompt { display:none; position:fixed; top:0; right:0; bottom:0; left:0; background:rgba(5,8,18,0.82); backdrop-filter:blur(6px); z-index:2147483658; justify-content:center; align-items:center; padding:20px; }
        #bctt-auth-prompt.open { display:flex; }
        .bctt-prompt-box { width:100%; max-width:380px; background:#1e293b; border:1px solid rgba(56,189,248,0.4); border-radius:16px; padding:24px; text-align:center; box-shadow:0 20px 50px rgba(0,0,0,0.6); }
    `;

    const compressImageToBlob = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = (ev) => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                const maxDim = 1400;
                let w = img.width;
                let h = img.height;
                if (w > h && w > maxDim) { h = Math.round(h * maxDim / w); w = maxDim; }
                else if (h >= w && h > maxDim) { w = Math.round(w * maxDim / h); h = maxDim; }

                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                canvas.toBlob((blob) => {
                    if (blob) resolve(blob);
                    else reject(new Error('Không nén được ảnh!'));
                }, 'image/jpeg', 0.8);
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });

    const callSheetAPI = async (payload) => {
        const currentUser = window.GLOBAL_AUTH && window.GLOBAL_AUTH.currentUserData;
        const body = Object.assign({ actorUser: currentUser.user }, payload);
        const res = await fetch(BCTT_API_URL, { method: 'POST', body: JSON.stringify(body) });
        const text = await res.text();
        if (text && text.trim().startsWith('<')) {
            throw new Error('Link Web App GAS chưa cấp quyền "Bất kỳ ai (Anyone)" hoặc sai URL!');
        }
        return JSON.parse(text);
    };

    const showLoading = (msg) => {
        const el = document.getElementById('bctt-loading');
        if (el) {
            document.getElementById('bctt-load-text').innerText = msg || 'Đang xử lý...';
            el.style.display = 'flex';
        }
    };
    const hideLoading = () => {
        const el = document.getElementById('bctt-loading');
        if (el) el.style.display = 'none';
    };

    const refreshDriveButtonUI = () => {
        const btn = document.getElementById('bctt-drive-btn');
        const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
        if (!btn || !gds) return;
        const c = gds.getCachedAuth();
        if (gds.hasValidToken() && c?.email) {
            btn.textContent = `✅ Drive: ${c.email}`;
            btn.classList.add('connected');
        } else {
            btn.textContent = `☁️ Kết nối Google Drive`;
            btn.classList.remove('connected');
        }
    };

    const renderCategoryPreviews = (catKey) => {
        const files = selectedFiles[catKey];
        const safeKey = catKey.replace(/[^a-zA-Z0-9]/g, '_');
        const grid = document.getElementById(`bctt-prev-${safeKey}`);
        const badge = document.getElementById(`bctt-badge-${safeKey}`);

        if (badge) {
            if (catKey === 'Tờ rơi') {
                badge.innerText = `Số lượng: ${files.length} hình`;
            } else {
                const imgCount = files.filter(f => f.type.startsWith('image/')).length;
                const vidCount = files.filter(f => f.type.startsWith('video/')).length;
                const parts = [];
                if (imgCount > 0) parts.push(`${imgCount} ảnh`);
                if (vidCount > 0) parts.push(`${vidCount} video`);
                badge.innerText = parts.length > 0 ? parts.join(' • ') : 'Chưa đính kèm';
            }
        }

        if (!grid) return;
        grid.innerHTML = '';

        files.forEach((file, idx) => {
            const url = URL.createObjectURL(file);
            const item = document.createElement('div');
            item.className = 'bctt-prev-item';
            const isVid = file.type.startsWith('video/');

            item.innerHTML = isVid
                ? `<video src="${url}" muted></video><span class="bctt-vid-tag">VIDEO</span><button type="button" class="bctt-del-file" title="Bỏ file này">✕</button>`
                : `<img src="${url}" alt="preview"><button type="button" class="bctt-del-file" title="Bỏ file này">✕</button>`;

            item.querySelector('.bctt-del-file').onclick = () => {
                selectedFiles[catKey].splice(idx, 1);
                renderCategoryPreviews(catKey);
            };
            grid.appendChild(item);
        });
    };

    const buildFormUI = () => {
        const body = document.getElementById('bctt-tab-form');
        body.innerHTML = CATEGORIES.map(cat => {
            const safeKey = cat.key.replace(/[^a-zA-Z0-9]/g, '_');
            return `
                <div class="bctt-card">
                    <div class="bctt-card-head">
                        <span class="bctt-card-title">${cat.icon} ${escapeHtml(cat.key)}</span>
                        <span class="bctt-count-badge" id="bctt-badge-${safeKey}">${cat.key === 'Tờ rơi' ? 'Số lượng: 0 hình' : 'Chưa đính kèm'}</span>
                    </div>
                    <div class="bctt-card-desc">${escapeHtml(cat.desc)}</div>
                    <label class="bctt-dropzone" for="bctt-inp-${safeKey}">
                        <span>📎 Chọn ${cat.allowVideo ? 'hình ảnh / video' : 'hình ảnh'} cho ${escapeHtml(cat.key)}</span>
                    </label>
                    <input type="file" id="bctt-inp-${safeKey}" accept="${cat.accept}" multiple style="display:none;">
                    <div class="bctt-preview-grid" id="bctt-prev-${safeKey}"></div>
                </div>
            `;
        }).join('');

        CATEGORIES.forEach(cat => {
            const safeKey = cat.key.replace(/[^a-zA-Z0-9]/g, '_');
            const inp = document.getElementById(`bctt-inp-${safeKey}`);
            inp.onchange = (e) => {
                const added = Array.from(e.target.files || []);
                if (added.length > 0) {
                    selectedFiles[cat.key] = selectedFiles[cat.key].concat(added);
                    renderCategoryPreviews(cat.key);
                }
                inp.value = '';
            };
        });
    };

    const openMediaModal = (fileObj) => {
        const modal = document.getElementById('bctt-media-modal');
        const stage = document.getElementById('bctt-media-stage');
        const isVideo = String(fileObj.mimeType || '').startsWith('video/');

        if (isVideo) {
            stage.innerHTML = `
                <div style="width:90vw; max-width:720px; height:65vh; background:#000; border-radius:12px; overflow:hidden; border:1px solid rgba(255,255,255,0.2);">
                    <iframe src="https://drive.google.com/file/d/${escapeHtml(fileObj.id)}/preview" style="width:100%; height:100%; border:none;" allow="autoplay"></iframe>
                </div>
                <div style="margin-top:12px; text-align:center;">
                    <div style="font-size:13px; color:#cbd5e1; margin-bottom:8px;">${escapeHtml(fileObj.name)}</div>
                    <a href="${escapeHtml(fileObj.url)}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8; font-size:13px; font-weight:bold;">🔗 Mở trực tiếp trên Google Drive</a>
                </div>
            `;
        } else {
            stage.innerHTML = `
                <img src="https://drive.google.com/thumbnail?id=${escapeHtml(fileObj.id)}&sz=w1400" style="max-width:92vw; max-height:78vh; border-radius:10px; object-fit:contain;">
                <div style="margin-top:10px; text-align:center;">
                    <div style="font-size:13px; color:#cbd5e1; margin-bottom:4px;">${escapeHtml(fileObj.name)}</div>
                    <a href="${escapeHtml(fileObj.url)}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8; font-size:12px; font-weight:bold;">🔗 Mở ảnh gốc trên Drive</a>
                </div>
            `;
        }
        modal.classList.add('open');
    };

    const loadHistoryUI = async () => {
        const body = document.getElementById('bctt-tab-history');
        body.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                <span style="font-size:14px; font-weight:bold; color:#FFD700;">📜 LỊCH SỬ BÁO CÁO CỦA BẠN</span>
                <button id="bctt-his-refresh" style="background:rgba(255,255,255,0.1); border:none; color:#38bdf8; padding:6px 12px; border-radius:6px; font-size:12px; font-weight:bold; cursor:pointer;">🔄 Tải lại</button>
            </div>
            <div id="bctt-his-list" style="text-align:center; padding:30px; color:#94a3b8;">⏳ Đang tải lịch sử báo cáo...</div>
        `;
        document.getElementById('bctt-his-refresh').onclick = loadHistoryUI;

        try {
            const json = await callSheetAPI({ action: 'get_history' });
            if (json.status !== 'success') throw new Error(json.msg || 'Lỗi tải lịch sử');

            const records = Array.isArray(json.records) ? json.records : [];
            const listEl = document.getElementById('bctt-his-list');

            if (records.length === 0) {
                listEl.innerHTML = `<div style="padding:30px; color:#94a3b8;">Bạn chưa có lịch sử báo cáo nào.</div>`;
                return;
            }

            listEl.style.textAlign = 'left';
            listEl.style.padding = '0';

            const renderMediaGroup = (label, icon, arr) => {
                if (!arr || arr.length === 0) return '';
                return `
                    <div>
                        <div class="bctt-his-cat-title">${icon} ${escapeHtml(label)} <span style="color:#34d399; font-size:12px;">(${arr.length} file)</span></div>
                        <div class="bctt-his-media-grid">
                            ${arr.map(f => {
                                const isVid = String(f.mimeType || '').startsWith('video/');
                                const fJson = escapeHtml(JSON.stringify(f));
                                if (isVid) {
                                    return `<button type="button" class="bctt-his-video-btn" data-file="${fJson}">🎬 ${escapeHtml(f.name)}</button>`;
                                }
                                return `<img class="bctt-his-thumb" src="https://drive.google.com/thumbnail?id=${escapeHtml(f.id)}&sz=w400" title="${escapeHtml(f.name)}" data-file="${fJson}">`;
                            }).join('')}
                        </div>
                    </div>
                `;
            };

            listEl.innerHTML = records.map(rec => `
                <div class="bctt-his-card">
                    <div class="bctt-his-head">
                        <div>
                            <b style="color:#38bdf8; font-size:14px;">📅 Ngày: ${escapeHtml(rec.date)}</b>
                            <span style="color:#94a3b8; font-size:12px; margin-left:10px;">🕒 ${escapeHtml(rec.time)}</span>
                        </div>
                        ${rec.dayFolderUrl ? `<a href="${escapeHtml(rec.dayFolderUrl)}" target="_blank" rel="noopener noreferrer" style="color:#34d399; font-size:12px; font-weight:bold; text-decoration:none;">📁 Mở thư mục Drive ➡</a>` : ''}
                    </div>
                    <div class="bctt-his-body">
                        ${renderMediaGroup('Tờ rơi', '📄', rec.toRoi)}
                        ${renderMediaGroup('Roadshow', '🚗', rec.roadshow)}
                        ${renderMediaGroup('Livestream', '🎥', rec.livestream)}
                        ${renderMediaGroup('Mạng xã hội', '🌐', rec.mangXaHoi)}
                    </div>
                </div>
            `).join('');

            listEl.querySelectorAll('.bctt-his-thumb, .bctt-his-video-btn').forEach(el => {
                el.onclick = () => {
                    try {
                        const obj = JSON.parse(el.getAttribute('data-file'));
                        openMediaModal(obj);
                    } catch (e) {}
                };
            });
        } catch (err) {
            const listEl = document.getElementById('bctt-his-list');
            if (listEl) listEl.innerHTML = `<div style="color:#ef4444; padding:20px;">❌ ${escapeHtml(err.message)}</div>`;
        }
    };

    const submitReport = async () => {
        const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
        if (!gds) {
            return alert('❌ Không tìm thấy GOOGLE_DRIVE_SERVICE trong index.html!');
        }

        const currentUser = window.GLOBAL_AUTH && window.GLOBAL_AUTH.currentUserData;
        if (!currentUser || !currentUser.idFolder) {
            return alert('❌ Tài khoản chưa có ID Folder Google Drive của Boss!');
        }

        const activeCats = CATEGORIES.map(c => c.key).filter(k => selectedFiles[k].length > 0);
        if (activeCats.length === 0) {
            return alert('⚠️ Bạn chưa đính kèm hình ảnh hoặc video nào!');
        }

        // Bắt buộc người dùng phải kết nối Google Drive trước khi báo cáo
        if (!gds.hasValidToken()) {
            document.getElementById('bctt-auth-prompt').classList.add('open');
            return;
        }

        const totalFiles = activeCats.reduce((sum, k) => sum + selectedFiles[k].length, 0);
        const btn = document.getElementById('bctt-btn-submit');
        btn.disabled = true;

        try {
            showLoading('🔐 Đang kiểm tra quyền thư mục Google Drive...');
            await gds.verifyFolderAccess(currentUser.idFolder);
            refreshDriveButtonUI();

            showLoading('📁 Đang kiểm tra & tạo cây thư mục trên Drive Boss...');
            const rootBcttFolderId = await gds.findOrCreateFolder('Báo cáo truyền thông', currentUser.idFolder);
            const todayStr = getVietnamDateStr();
            const dayFolderId = await gds.findOrCreateFolder(todayStr, rootBcttFolderId);
            const dayFolderUrl = `https://drive.google.com/drive/folders/${dayFolderId}`;

            const fullName = currentUser.name || currentUser.user;
            const filesByCat = {};
            let uploadedCount = 0;

            for (const catKey of activeCats) {
                const catFolderId = await gds.findOrCreateFolder(catKey, dayFolderId);
                const prefix = `${currentUser.user} - ${fullName} - ${catKey} - `;
                let currentIdx = await gds.getMaxFileIndexByPrefix(catFolderId, prefix);

                const files = selectedFiles[catKey];
                filesByCat[catKey] = [];

                for (const file of files) {
                    currentIdx++;
                    uploadedCount++;
                    const targetFileName = `${prefix}${currentIdx}`;
                    showLoading(`🚀 Đang tải lên Drive (${uploadedCount}/${totalFiles}):\n${targetFileName}`);

                    const blobToUpload = file.type.startsWith('video/')
                        ? file
                        : await compressImageToBlob(file);

                    const uploaded = await gds.uploadFileToFolder(blobToUpload, catFolderId, targetFileName);
                    filesByCat[catKey].push(uploaded);
                }
            }

            showLoading('💾 Đang ghi lịch sử vào Google Sheet...');
            const logRes = await callSheetAPI({
                action: 'save_report_log',
                dateStr: todayStr,
                dayFolderUrl: dayFolderUrl,
                filesByCat: filesByCat
            });
            if (logRes.status !== 'success') throw new Error(logRes.msg || 'Lỗi ghi lịch sử vào Sheet');

            CATEGORIES.forEach(c => {
                selectedFiles[c.key] = [];
                renderCategoryPreviews(c.key);
            });

            hideLoading();
            if (context.UI && context.UI.showToast) context.UI.showToast('✅ Đã lưu báo cáo lên Drive Boss!');
            else alert('✅ Đã lưu báo cáo lên Drive Boss!');

            document.getElementById('bctt-tab-btn-his').click();
        } catch (err) {
            hideLoading();
            alert('❌ Thất bại: ' + (err?.message || err));
        } finally {
            btn.disabled = false;
        }
    };

    const openApp = () => {
        if (!BCTT_API_URL || BCTT_API_URL.includes('THAY_LINK_WEB_APP')) {
            return context.UI.showMsg('Chưa cấu hình API', 'Vui lòng dán link Web App GAS vào biến BCTT_API_URL!', 'error');
        }

        const currentUser = window.GLOBAL_AUTH && window.GLOBAL_AUTH.currentUserData;
        if (!currentUser || !currentUser.boss) {
            return context.UI.showMsg('Thông báo', 'Tiện ích này chỉ dành cho tài khoản có thông tin Boss!', 'error');
        }

        let wrapper = document.getElementById('bctt-wrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.id = 'bctt-wrapper';
            wrapper.innerHTML = `
                <div id="bctt-loading"><div class="bctt-spinner"></div><div id="bctt-load-text" style="font-size:14px; font-weight:bold; white-space:pre-line;">Đang xử lý...</div></div>
                <div id="bctt-media-modal"><button id="bctt-media-close">✕</button><div id="bctt-media-stage"></div></div>
                <div id="bctt-auth-prompt">
                    <div class="bctt-prompt-box">
                        <div style="font-size:40px; margin-bottom:10px;">☁️</div>
                        <div style="font-size:17px; font-weight:800; color:#38bdf8; margin-bottom:8px;">Yêu cầu kết nối Google Drive</div>
                        <p style="font-size:13px; color:#cbd5e1; line-height:1.5; margin-bottom:20px;">Bạn chưa kết nối tài khoản Google của mình. Vui lòng kết nối Google Drive để hệ thống tải hình ảnh và video báo cáo lên.</p>
                        <div style="display:flex; gap:10px;">
                            <button type="button" id="bctt-prompt-cancel" style="flex:1; padding:10px; border-radius:8px; border:none; background:#334155; color:#fff; font-weight:bold; cursor:pointer;">Để sau</button>
                            <button type="button" id="bctt-prompt-connect" style="flex:1.5; padding:10px; border-radius:8px; border:none; background:linear-gradient(135deg,#0284c7,#0369a1); color:#fff; font-weight:bold; cursor:pointer;">☁️ Kết nối ngay</button>
                        </div>
                    </div>
                </div>
                <div class="bctt-screen">
                    <div class="bctt-header">
                        <div class="bctt-header-main">
                            <div class="bctt-title">📢 BÁO CÁO TRUYỀN THÔNG</div>
                            <div class="bctt-header-meta">
                                <button type="button" id="bctt-drive-btn" class="bctt-drive-btn">☁️ Kết nối Google Drive</button>
                                <span id="bctt-user-lbl" style="color:#94a3b8; font-size:13px; font-weight:600;"></span>
                            </div>
                        </div>
                        <button id="bctt-btn-close" class="bctt-close-btn">✕</button>
                    </div>
                    <div class="bctt-tabs">
                        <button id="bctt-tab-btn-form" class="bctt-tab-btn active">📝 Gửi Báo Cáo</button>
                        <button id="bctt-tab-btn-his" class="bctt-tab-btn">🕒 Lịch Sử Báo Cáo</button>
                    </div>
                    <div class="bctt-body" id="bctt-tab-form"></div>
                    <div class="bctt-body" id="bctt-tab-history" style="display:none;"></div>
                    <div class="bctt-footer" id="bctt-footer">
                        <button id="bctt-btn-submit" class="bctt-submit-btn">🚀 BÁO CÁO</button>
                    </div>
                </div>
            `;
            document.body.appendChild(wrapper);

            buildFormUI();

            document.getElementById('bctt-drive-btn').onclick = async () => {
                const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
                if (gds) {
                    await gds.connectInteractive();
                    refreshDriveButtonUI();
                }
            };
            document.getElementById('bctt-prompt-cancel').onclick = () => {
                document.getElementById('bctt-auth-prompt').classList.remove('open');
            };
            document.getElementById('bctt-prompt-connect').onclick = async () => {
                const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
                if (gds) {
                    const ok = await gds.connectInteractive();
                    refreshDriveButtonUI();
                    if (ok) {
                        document.getElementById('bctt-auth-prompt').classList.remove('open');
                        submitReport();
                    }
                }
            };
            document.getElementById('bctt-btn-close').onclick = () => wrapper.classList.remove('open');
            document.getElementById('bctt-btn-submit').onclick = submitReport;
            document.getElementById('bctt-media-close').onclick = () => {
                document.getElementById('bctt-media-modal').classList.remove('open');
                document.getElementById('bctt-media-stage').innerHTML = '';
            };

            document.getElementById('bctt-tab-btn-form').onclick = () => {
                document.getElementById('bctt-tab-btn-form').classList.add('active');
                document.getElementById('bctt-tab-btn-his').classList.remove('active');
                document.getElementById('bctt-tab-form').style.display = 'block';
                document.getElementById('bctt-tab-history').style.display = 'none';
                document.getElementById('bctt-footer').style.display = 'block';
            };

            document.getElementById('bctt-tab-btn-his').onclick = () => {
                document.getElementById('bctt-tab-btn-his').classList.add('active');
                document.getElementById('bctt-tab-btn-form').classList.remove('active');
                document.getElementById('bctt-tab-form').style.display = 'none';
                document.getElementById('bctt-tab-history').style.display = 'block';
                document.getElementById('bctt-footer').style.display = 'none';
                loadHistoryUI();
            };
        }

        document.getElementById('bctt-user-lbl').innerText = `👤 ${currentUser.name || currentUser.user}`;
        refreshDriveButtonUI();
        document.getElementById('bctt-tab-btn-form').click();
        wrapper.classList.add('open');
    };

    return {
        name: 'Báo cáo truyền thông',
        bgColor: '#0284c7',
        icon: `<svg viewBox="0 0 24 24"><path fill="white" d="M18 11v2h4v-2h-4zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z"/></svg>`,
        css: CSS,
        action: openApp
    };
});
