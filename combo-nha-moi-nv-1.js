(function(context) {
    // ⚠️ DÁN LINK WEB APP GAS COMBO NHÀ MỚI VÀO ĐÂY:
    const COMBO_API_URL = 'https://script.google.com/macros/s/AKfycbwkBlwedQLrrRS1-Yvu18s0i1h0XHlQpiXtoDudKe8A1Ozdxxbot1y4GQq333KyEG1IDg/exec';

    const userData = context && context.AUTH_STATE ? context.AUTH_STATE.userData : null;
    if (!userData || !userData.boss || String(userData.boss).trim() === '') return null;

    const uLower = String(userData.user || '').trim().toLowerCase();
    const bossStr = String(userData.boss || '').trim().toLowerCase();
    const bossCode = bossStr.split('-')[0].trim();
    const roleLower = String(userData.role || '').trim().toLowerCase();
    const isBoss = ['boss', 'ql', 'admin', 'manager', 'ch'].includes(roleLower) ||
                   (uLower !== '' && (uLower === bossCode || uLower === bossStr));

    if (isBoss) return null; // Chỉ hiển thị cho Nhân viên

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const CSS = `
        #cnm-nv-wrapper { position:fixed; inset:0; background:rgba(7,11,20,0.94); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); z-index:2147483647; font-family:'Segoe UI', Arial, sans-serif; color:#f1f5f9; display:none; justify-content:center; align-items:center; padding:12px; }
        #cnm-nv-wrapper.open { display:flex; }
        #cnm-nv-wrapper * { box-sizing:border-box; }
        .cnm-shell { width:100%; max-width:1120px; height:calc(100vh - 24px); background:linear-gradient(180deg,#0f172a,#090d16); border:1px solid rgba(56,189,248,0.22); border-radius:16px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 25px 60px rgba(0,0,0,0.75); }
        .cnm-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:14px 18px; background:rgba(15,23,42,0.95); border-bottom:1px solid rgba(255,255,255,0.08); gap:10px; flex-wrap:wrap; }
        .cnm-title { font-size:16px; font-weight:800; color:#38bdf8; display:flex; align-items:center; gap:8px; }
        .cnm-drive-btn { padding:5px 10px; border-radius:8px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.35); color:#38bdf8; font-size:11px; font-weight:700; cursor:pointer; }
        .cnm-drive-btn.connected { background:rgba(16,185,129,0.15); border-color:rgba(16,185,129,0.4); color:#34d399; }
        .cnm-close { width:32px; height:32px; border-radius:50%; background:rgba(255,255,255,0.08); border:none; color:#fff; font-size:16px; cursor:pointer; }
        .cnm-close:hover { background:#ef4444; }

        .cnm-tabs { flex-shrink:0; display:flex; gap:10px; padding:10px 18px; background:rgba(15,23,42,0.6); border-bottom:1px solid rgba(255,255,255,0.06); }
        .cnm-tab { flex:1; padding:10px; border-radius:9px; border:none; background:rgba(255,255,255,0.05); color:#94a3b8; font-weight:700; font-size:13px; cursor:pointer; transition:0.2s; }
        .cnm-tab.active { background:linear-gradient(135deg,#0284c7,#2563eb); color:#fff; }
        .cnm-body { flex:1; overflow-y:auto; padding:18px; }

        .cnm-form-card { max-width:680px; margin:0 auto; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:20px; }
        .cnm-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
        @media(max-width:640px) { .cnm-grid-2 { grid-template-columns:1fr; } }
        .cnm-field { margin-bottom:14px; }
        .cnm-label { display:block; font-size:12px; font-weight:700; color:#94a3b8; margin-bottom:6px; }
        .cnm-input, .cnm-select, .cnm-textarea { width:100%; padding:11px 12px; border-radius:9px; border:1px solid rgba(255,255,255,0.16); background:#070b14; color:#f8fafc; font-size:13px; outline:none; font-family:inherit; }
        .cnm-input:focus, .cnm-select:focus, .cnm-textarea:focus { border-color:#38bdf8; }
        .cnm-dropzone { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; padding:12px; border:2px dashed rgba(255,255,255,0.2); border-radius:10px; cursor:pointer; color:#cbd5e1; background:rgba(0,0,0,0.2); font-size:13px; font-weight:600; }
        .cnm-dropzone:hover { border-color:#38bdf8; color:#38bdf8; }
        .cnm-prev-grid { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
        .cnm-prev-item { position:relative; width:72px; height:72px; border-radius:8px; overflow:hidden; border:1px solid rgba(255,255,255,0.2); }
        .cnm-prev-item img { width:100%; height:100%; object-fit:cover; display:block; }
        .cnm-del-img { position:absolute; top:2px; right:2px; width:20px; height:20px; border-radius:50%; background:rgba(239,68,68,0.9); color:#fff; border:none; font-size:11px; font-weight:bold; cursor:pointer; }
        .cnm-submit-btn { width:100%; padding:13px; border-radius:10px; border:none; background:linear-gradient(135deg,#10b981,#059669); color:#fff; font-weight:800; font-size:14px; cursor:pointer; margin-top:6px; }
        .cnm-submit-btn:disabled { opacity:0.5; cursor:not-allowed; }

        /* Table Theo dõi */
        .cnm-table-wrap { overflow-x:auto; border:1px solid rgba(255,255,255,0.08); border-radius:12px; background:#070b14; }
        .cnm-table { width:100%; min-width:1180px; border-collapse:collapse; font-size:12.5px; }
        .cnm-table th { background:#0f172a; color:#94a3b8; font-size:11px; font-weight:800; text-transform:uppercase; padding:11px 10px; text-align:left; border-bottom:1px solid rgba(255,255,255,0.1); white-space:nowrap; }
        .cnm-table td { padding:10px; border-bottom:1px solid rgba(255,255,255,0.05); vertical-align:middle; color:#e2e8f0; }
        .cnm-table tbody tr:hover { background:rgba(56,189,248,0.06); }
        .cnm-badge { display:inline-block; padding:3px 9px; border-radius:20px; font-size:11px; font-weight:700; white-space:nowrap; }
        .cnm-b-warn { background:rgba(245,158,11,0.16); color:#fbbf24; border:1px solid rgba(245,158,11,0.35); }
        .cnm-b-info { background:rgba(56,189,248,0.16); color:#38bdf8; border:1px solid rgba(56,189,248,0.35); }
        .cnm-b-ok { background:rgba(16,185,129,0.16); color:#34d399; border:1px solid rgba(16,185,129,0.35); }
        .cnm-b-fail { background:rgba(244,63,94,0.16); color:#fda4af; border:1px solid rgba(244,63,94,0.35); }
        .cnm-b-muted { background:rgba(148,163,184,0.12); color:#94a3b8; border:1px solid rgba(148,163,184,0.25); }
        .cnm-thumb-mini { width:38px; height:38px; border-radius:6px; object-fit:cover; border:1px solid rgba(255,255,255,0.2); cursor:pointer; }
        .cnm-map-btn { display:inline-block; padding:4px 9px; border-radius:6px; background:rgba(56,189,248,0.15); border:1px solid rgba(56,189,248,0.35); color:#38bdf8; text-decoration:none; font-size:11px; font-weight:bold; white-space:nowrap; }
        .cnm-edit-btn { padding:5px 10px; border-radius:6px; border:none; background:#f59e0b; color:#0f172a; font-weight:800; font-size:11px; cursor:pointer; }

        /* Modals */
        .cnm-overlay-modal { display:none; position:fixed; inset:0; background:rgba(5,8,18,0.85); backdrop-filter:blur(6px); z-index:2147483656; justify-content:center; align-items:center; padding:16px; }
        .cnm-overlay-modal.open { display:flex; }
        .cnm-modal-box { width:100%; max-width:540px; max-height:90vh; background:#0f172a; border:1px solid rgba(56,189,248,0.35); border-radius:14px; display:flex; flex-direction:column; overflow:hidden; }
        .cnm-spinner { border:4px solid rgba(255,255,255,0.12); border-top:4px solid #38bdf8; border-radius:50%; width:38px; height:38px; animation:cnm-spin 1s linear infinite; margin:0 auto 12px; }
        @keyframes cnm-spin { 100% { transform:rotate(360deg); } }
    `;

    const state = {
        activeTab: 'form',
        records: [],
        newFiles: [],
        editExistingImgs: [],
        editNewFiles: [],
        pendingActionAfterDrive: null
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
        const cur = window.GLOBAL_AUTH.currentUserData;
        const res = await fetch(COMBO_API_URL, {
            method: 'POST',
            body: JSON.stringify(Object.assign({ actorUser: cur.user }, payload))
        });
        const text = await res.text();
        if (text && text.trim().startsWith('<')) throw new Error('API chưa cấp quyền Anyone!');
        return JSON.parse(text);
    };

    const showLoading = (msg) => {
        document.getElementById('cnm-nv-load-txt').innerText = msg || 'Đang xử lý...';
        document.getElementById('cnm-nv-loading').style.display = 'flex';
    };
    const hideLoading = () => {
        document.getElementById('cnm-nv-loading').style.display = 'none';
    };

    const refreshDriveBtn = () => {
        const btn = document.getElementById('cnm-nv-drive-btn');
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

    const uploadImagesToBossDrive = async (filesArr, ownerName, shopCode) => {
        if (!filesArr || filesArr.length === 0) return [];
        const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
        const cur = window.GLOBAL_AUTH.currentUserData;
        if (!gds) throw new Error('Thiếu GOOGLE_DRIVE_SERVICE trong index.html');
        if (!cur.idFolder) throw new Error('Tài khoản chưa có ID Folder Drive của Boss!');

        await gds.verifyFolderAccess(cur.idFolder);
        const rootComboId = await gds.findOrCreateFolder('Combo nhà mới', cur.idFolder);
        const safeOwner = String(ownerName || 'Khach').replace(/[\/\\:*?"<>|]/g, '-').trim();
        const prefix = `${shopCode || cur.kho || 'Kho'} - ${cur.user} - ${safeOwner} - `;
        let idx = await gds.getMaxFileIndexByPrefix(rootComboId, prefix);

        const uploadedList = [];
        for (let i = 0; i < filesArr.length; i++) {
            idx++;
            showLoading(`🚀 Đang tải ảnh lên Drive (${i + 1}/${filesArr.length})...`);
            const blob = await compressImageToBlob(filesArr[i]);
            const up = await gds.uploadFileToFolder(blob, rootComboId, `${prefix}${idx}`);
            uploadedList.push({ id: up.id, name: up.name, url: up.url });
        }
        return uploadedList;
    };

    const renderNewFormPreviews = () => {
        const box = document.getElementById('cnm-nv-prev');
        if (!box) return;
        box.innerHTML = '';
        state.newFiles.forEach((f, idx) => {
            const url = URL.createObjectURL(f);
            const div = document.createElement('div');
            div.className = 'cnm-prev-item';
            div.innerHTML = `<img src="${url}"><button type="button" class="cnm-del-img">✕</button>`;
            div.querySelector('.cnm-del-img').onclick = () => {
                state.newFiles.splice(idx, 1);
                renderNewFormPreviews();
            };
            box.appendChild(div);
        });
    };

    const renderFormTab = () => {
        const body = document.getElementById('cnm-nv-body');
        body.innerHTML = `
            <div class="cnm-form-card">
                <div style="font-size:15px; font-weight:800; color:#FFD700; margin-bottom:14px;">🏠 CẬP NHẬT THÔNG TIN NHÀ MỚI</div>
                <div class="cnm-field">
                    <label class="cnm-label">Địa chỉ *</label>
                    <input type="text" id="cnm-f-addr" class="cnm-input" placeholder="Nhập địa chỉ nhà khách hàng...">
                </div>
                <div class="cnm-grid-2">
                    <div class="cnm-field">
                        <label class="cnm-label">Chủ nhà *</label>
                        <input type="text" id="cnm-f-owner" class="cnm-input" placeholder="Nhập họ tên chủ nhà...">
                    </div>
                    <div class="cnm-field">
                        <label class="cnm-label">Số điện thoại *</label>
                        <input type="tel" id="cnm-f-phone" class="cnm-input" placeholder="VD: 0912345678">
                    </div>
                </div>
                <div class="cnm-grid-2">
                    <div class="cnm-field">
                        <label class="cnm-label">Tiến độ thi công</label>
                        <select id="cnm-f-prog" class="cnm-select">
                            <option value="Đang thi công">Đang thi công</option>
                            <option value="Sắp hoàn tất">Sắp hoàn tất</option>
                            <option value="Hoàn tất">Hoàn tất</option>
                        </select>
                    </div>
                    <div class="cnm-field">
                        <label class="cnm-label">Link ghim Google map</label>
                        <input type="url" id="cnm-f-map" class="cnm-input" placeholder="Dán link ghim vị trí Google Maps...">
                    </div>
                </div>
                <div class="cnm-field">
                    <label class="cnm-label">Ghi chú</label>
                    <textarea id="cnm-f-note" rows="3" class="cnm-textarea" placeholder="Ví dụ: Khách có nhu cầu mua bếp gas, tivi, tủ lạnh, ..."></textarea>
                </div>
                <div class="cnm-field">
                    <label class="cnm-label">Hình ảnh nhà</label>
                    <label class="cnm-dropzone" for="cnm-f-img">📸 Chọn tệp ảnh đính kèm</label>
                    <input type="file" id="cnm-f-img" accept="image/*" multiple style="display:none;">
                    <div class="cnm-prev-grid" id="cnm-nv-prev"></div>
                </div>
                <button type="button" id="cnm-f-submit" class="cnm-submit-btn">💾 LƯU THÔNG TIN NHÀ MỚI</button>
            </div>
        `;

        document.getElementById('cnm-f-img').onchange = (e) => {
            const added = Array.from(e.target.files || []);
            if (added.length) {
                state.newFiles = state.newFiles.concat(added);
                renderNewFormPreviews();
            }
            e.target.value = '';
        };
        renderNewFormPreviews();

        document.getElementById('cnm-f-submit').onclick = submitNewHouse;
    };

    const submitNewHouse = async () => {
        const address = document.getElementById('cnm-f-addr').value.trim();
        const owner = document.getElementById('cnm-f-owner').value.trim();
        const phone = document.getElementById('cnm-f-phone').value.trim();
        const progress = document.getElementById('cnm-f-prog').value;
        const mapLink = document.getElementById('cnm-f-map').value.trim();
        const note = document.getElementById('cnm-f-note').value.trim();

        if (!address || !owner || !phone) {
            return alert('⚠️ Vui lòng nhập đầy đủ Địa chỉ, Chủ nhà và Số điện thoại!');
        }

        const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
        if (!gds || !gds.hasValidToken()) {
            state.pendingActionAfterDrive = () => submitNewHouse();
            document.getElementById('cnm-nv-drive-prompt').classList.add('open');
            return;
        }

        const btn = document.getElementById('cnm-f-submit');
        btn.disabled = true;

        try {
            const cur = window.GLOBAL_AUTH.currentUserData;
            let uploadedImgs = [];
            if (state.newFiles.length > 0) {
                showLoading('🔐 Đang kiểm tra kết nối Google Drive...');
                uploadedImgs = await uploadImagesToBossDrive(state.newFiles, owner, cur.kho);
                refreshDriveBtn();
            }

            showLoading('💾 Đang lưu thông tin vào Google Sheet...');
            const res = await callAPI({
                action: 'add_record',
                shop: cur.kho || '',
                address, owner, phone, progress, note, mapLink,
                images: uploadedImgs
            });

            if (res.status !== 'success') throw new Error(res.msg || 'Lỗi lưu dữ liệu');

            state.newFiles = [];
            hideLoading();
            if (context.UI && context.UI.showToast) context.UI.showToast('✅ Đã lưu thông tin nhà mới!');
            state.activeTab = 'track';
            switchTabUI();
        } catch (err) {
            hideLoading();
            alert('❌ Lỗi: ' + (err?.message || err));
        } finally {
            btn.disabled = false;
        }
    };

    const openImageViewer = (imgUrl, imgId, title) => {
        const modal = document.getElementById('cnm-nv-img-modal');
        const src = imgId ? `https://drive.google.com/thumbnail?id=${escapeHtml(imgId)}&sz=w1400` : escapeHtml(imgUrl);
        document.getElementById('cnm-nv-img-stage').innerHTML = `
            <img src="${src}" style="max-width:92vw; max-height:78vh; border-radius:10px; object-fit:contain;">
            <div style="margin-top:10px; text-align:center;">
                <div style="font-size:13px; color:#e2e8f0; margin-bottom:4px;">${escapeHtml(title)}</div>
                <a href="${escapeHtml(imgUrl)}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8; font-size:12px; font-weight:bold;">🔗 Mở ảnh gốc trên Drive</a>
            </div>
        `;
        modal.classList.add('open');
    };

    const renderEditModalPreviews = () => {
        const box = document.getElementById('cnm-e-prev');
        if (!box) return;
        box.innerHTML = '';

        state.editExistingImgs.forEach((im, idx) => {
            const div = document.createElement('div');
            div.className = 'cnm-prev-item';
            div.innerHTML = `<img src="https://drive.google.com/thumbnail?id=${escapeHtml(im.id)}&sz=w300"><button type="button" class="cnm-del-img">✕</button>`;
            div.querySelector('.cnm-del-img').onclick = () => {
                state.editExistingImgs.splice(idx, 1);
                renderEditModalPreviews();
            };
            box.appendChild(div);
        });

        state.editNewFiles.forEach((f, idx) => {
            const url = URL.createObjectURL(f);
            const div = document.createElement('div');
            div.className = 'cnm-prev-item';
            div.style.borderColor = '#38bdf8';
            div.innerHTML = `<img src="${url}"><button type="button" class="cnm-del-img">✕</button>`;
            div.querySelector('.cnm-del-img').onclick = () => {
                state.editNewFiles.splice(idx, 1);
                renderEditModalPreviews();
            };
            box.appendChild(div);
        });
    };

    const openEditModal = (rec) => {
        state.editExistingImgs = Array.isArray(rec.images) ? rec.images.slice() : [];
        state.editNewFiles = [];

        const modal = document.getElementById('cnm-nv-edit-modal');
        modal.innerHTML = `
            <div class="cnm-modal-box">
                <div style="padding:14px 18px; background:#0b1120; border-bottom:1px solid rgba(255,255,255,0.1); display:flex; justify-content:space-between; align-items:center;">
                    <b style="color:#38bdf8; font-size:15px;">✏️ CẬP NHẬT THÔNG TIN</b>
                    <button type="button" id="cnm-e-close" class="cnm-close">✕</button>
                </div>
                <div style="padding:16px 18px; overflow-y:auto; flex:1;">
                    <div class="cnm-grid-2">
                        <div class="cnm-field">
                            <label class="cnm-label">Siêu thị</label>
                            <input type="text" id="cnm-e-shop" class="cnm-input" value="${escapeHtml(rec.shop)}">
                        </div>
                        <div class="cnm-field">
                            <label class="cnm-label">Tên nhân viên</label>
                            <input type="text" id="cnm-e-staff" class="cnm-input" value="${escapeHtml(rec.staffName)}">
                        </div>
                    </div>
                    <div class="cnm-field">
                        <label class="cnm-label">Địa chỉ</label>
                        <input type="text" id="cnm-e-addr" class="cnm-input" value="${escapeHtml(rec.address)}">
                    </div>
                    <div class="cnm-grid-2">
                        <div class="cnm-field">
                            <label class="cnm-label">Chủ nhà</label>
                            <input type="text" id="cnm-e-owner" class="cnm-input" value="${escapeHtml(rec.owner)}">
                        </div>
                        <div class="cnm-field">
                            <label class="cnm-label">Số điện thoại</label>
                            <input type="tel" id="cnm-e-phone" class="cnm-input" value="${escapeHtml(rec.phone)}">
                        </div>
                    </div>
                    <div class="cnm-grid-2">
                        <div class="cnm-field">
                            <label class="cnm-label">Tiến độ thi công</label>
                            <select id="cnm-e-prog" class="cnm-select">
                                <option value="Đang thi công" ${rec.progress === 'Đang thi công' ? 'selected' : ''}>Đang thi công</option>
                                <option value="Sắp hoàn tất" ${rec.progress === 'Sắp hoàn tất' ? 'selected' : ''}>Sắp hoàn tất</option>
                                <option value="Hoàn tất" ${rec.progress === 'Hoàn tất' ? 'selected' : ''}>Hoàn tất</option>
                            </select>
                        </div>
                        <div class="cnm-field">
                            <label class="cnm-label">Trạng thái liên hệ</label>
                            <select id="cnm-e-contact" class="cnm-select">
                                <option value="Chưa liên hệ" ${rec.contact === 'Chưa liên hệ' ? 'selected' : ''}>Chưa liên hệ</option>
                                <option value="Đã liên hệ" ${rec.contact === 'Đã liên hệ' ? 'selected' : ''}>Đã liên hệ</option>
                            </select>
                        </div>
                    </div>
                    <div class="cnm-grid-2">
                        <div class="cnm-field">
                            <label class="cnm-label">Thành công / Không</label>
                            <select id="cnm-e-result" class="cnm-select">
                                <option value="" ${!rec.result ? 'selected' : ''}>-- Chưa chốt --</option>
                                <option value="Thành công" ${rec.result === 'Thành công' ? 'selected' : ''}>Thành công</option>
                                <option value="Không thành công" ${rec.result === 'Không thành công' ? 'selected' : ''}>Không thành công</option>
                            </select>
                        </div>
                        <div class="cnm-field">
                            <label class="cnm-label">Link ghim Google map</label>
                            <input type="url" id="cnm-e-map" class="cnm-input" value="${escapeHtml(rec.mapLink)}">
                        </div>
                    </div>
                    <div class="cnm-field">
                        <label class="cnm-label">Ghi chú</label>
                        <textarea id="cnm-e-note" rows="2" class="cnm-textarea">${escapeHtml(rec.note)}</textarea>
                    </div>
                    <div class="cnm-field">
                        <label class="cnm-label">Hình ảnh nhà</label>
                        <label class="cnm-dropzone" for="cnm-e-img" style="padding:8px;">➕ Thêm ảnh mới</label>
                        <input type="file" id="cnm-e-img" accept="image/*" multiple style="display:none;">
                        <div class="cnm-prev-grid" id="cnm-e-prev"></div>
                    </div>
                </div>
                <div style="padding:12px 18px; background:#0b1120; border-top:1px solid rgba(255,255,255,0.1); display:flex; gap:10px; justify-content:space-between;">
                    <button type="button" id="cnm-e-del" style="padding:10px 14px; border-radius:8px; border:none; background:rgba(244,63,94,0.2); color:#fda4af; font-weight:bold; cursor:pointer;">🗑️ Xóa</button>
                    <button type="button" id="cnm-e-save" style="flex:1; padding:10px; border-radius:8px; border:none; background:linear-gradient(135deg,#10b981,#059669); color:#fff; font-weight:bold; cursor:pointer;">💾 Lưu cập nhật</button>
                </div>
            </div>
        `;

        renderEditModalPreviews();
        document.getElementById('cnm-e-close').onclick = () => modal.classList.remove('open');
        document.getElementById('cnm-e-img').onchange = (e) => {
            const added = Array.from(e.target.files || []);
            if (added.length) { state.editNewFiles = state.editNewFiles.concat(added); renderEditModalPreviews(); }
            e.target.value = '';
        };

        const saveEditFn = async () => {
            const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
            if (state.editNewFiles.length > 0 && (!gds || !gds.hasValidToken())) {
                state.pendingActionAfterDrive = () => saveEditFn();
                document.getElementById('cnm-nv-drive-prompt').classList.add('open');
                return;
            }
            const shop = document.getElementById('cnm-e-shop').value.trim();
            const owner = document.getElementById('cnm-e-owner').value.trim();
            try {
                let newlyUploaded = [];
                if (state.editNewFiles.length > 0) {
                    showLoading('🚀 Đang tải ảnh mới lên Drive...');
                    newlyUploaded = await uploadImagesToBossDrive(state.editNewFiles, owner, shop);
                    refreshDriveBtn();
                }
                showLoading('💾 Đang cập nhật Google Sheet...');
                const finalImgs = state.editExistingImgs.concat(newlyUploaded);
                const res = await callAPI({
                    action: 'update_record',
                    id: rec.id,
                    shop,
                    staffName: document.getElementById('cnm-e-staff').value.trim(),
                    address: document.getElementById('cnm-e-addr').value.trim(),
                    owner,
                    phone: document.getElementById('cnm-e-phone').value.trim(),
                    progress: document.getElementById('cnm-e-prog').value,
                    contact: document.getElementById('cnm-e-contact').value,
                    result: document.getElementById('cnm-e-result').value,
                    mapLink: document.getElementById('cnm-e-map').value.trim(),
                    note: document.getElementById('cnm-e-note').value.trim(),
                    images: finalImgs
                });
                hideLoading();
                if (res.status !== 'success') throw new Error(res.msg || 'Lỗi cập nhật');
                modal.classList.remove('open');
                if (context.UI && context.UI.showToast) context.UI.showToast('✅ Đã cập nhật!');
                loadTrackTab();
            } catch (err) {
                hideLoading();
                alert('❌ ' + (err?.message || err));
            }
        };

        document.getElementById('cnm-e-save').onclick = saveEditFn;
        document.getElementById('cnm-e-del').onclick = async () => {
            if (!confirm(`Xác nhận xóa khách hàng "${rec.owner}"?`)) return;
            showLoading('🗑️ Đang xóa...');
            try {
                const res = await callAPI({ action: 'delete_record', id: rec.id });
                hideLoading();
                if (res.status !== 'success') throw new Error(res.msg);
                modal.classList.remove('open');
                loadTrackTab();
            } catch (err) {
                hideLoading();
                alert('❌ ' + (err?.message || err));
            }
        };

        modal.classList.add('open');
    };

    const loadTrackTab = async () => {
        const body = document.getElementById('cnm-nv-body');
        body.innerHTML = `<div style="text-align:center; padding:45px;"><div class="cnm-spinner"></div><div style="color:#94a3b8; font-size:13px;">Đang tải danh sách theo dõi...</div></div>`;

        try {
            const json = await callAPI({ action: 'get_list' });
            if (json.status !== 'success') throw new Error(json.msg || 'Lỗi tải dữ liệu');
            state.records = Array.isArray(json.records) ? json.records : [];

            const badgeProg = (p) => {
                if (p === 'Hoàn tất') return `<span class="cnm-badge cnm-b-ok">Hoàn tất</span>`;
                if (p === 'Sắp hoàn tất') return `<span class="cnm-badge cnm-b-info">Sắp hoàn tất</span>`;
                return `<span class="cnm-badge cnm-b-warn">Đang thi công</span>`;
            };
            const badgeContact = (c) => c === 'Đã liên hệ'
                ? `<span class="cnm-badge cnm-b-ok">Đã liên hệ</span>`
                : `<span class="cnm-badge cnm-b-muted">Chưa liên hệ</span>`;
            const badgeResult = (r) => {
                if (r === 'Thành công') return `<span class="cnm-badge cnm-b-ok">Thành công</span>`;
                if (r === 'Không thành công') return `<span class="cnm-badge cnm-b-fail">Không thành công</span>`;
                return `<span class="cnm-badge cnm-b-muted">Chưa chốt</span>`;
            };

            const rowsHtml = state.records.length === 0
                ? `<tr><td colspan="12" style="text-align:center; padding:35px; color:#64748b;">Chưa có dữ liệu nhà mới nào.</td></tr>`
                : state.records.map((r, idx) => {
                    const imgsHtml = (r.images && r.images.length > 0)
                        ? `<div style="display:flex; gap:4px; flex-wrap:wrap;">${r.images.map(im => `<img class="cnm-thumb-mini" src="https://drive.google.com/thumbnail?id=${escapeHtml(im.id)}&sz=w200" data-url="${escapeHtml(im.url)}" data-id="${escapeHtml(im.id)}" data-name="${escapeHtml(im.name)}">`).join('')}</div>`
                        : `<span style="color:#475569;">-</span>`;
                    const mapHtml = r.mapLink
                        ? `<a class="cnm-map-btn" href="${escapeHtml(r.mapLink)}" target="_blank" rel="noopener noreferrer">🗺️ Map</a>`
                        : `<span style="color:#475569;">-</span>`;

                    return `
                        <tr>
                            <td><b>${escapeHtml(r.shop || '-')}</b></td>
                            <td style="min-width:160px;">${escapeHtml(r.address)}</td>
                            <td><b>${escapeHtml(r.owner)}</b></td>
                            <td><a href="tel:${escapeHtml(r.phone)}" style="color:#38bdf8; text-decoration:none; font-weight:bold;">${escapeHtml(r.phone)}</a></td>
                            <td>${badgeProg(r.progress)}</td>
                            <td>${escapeHtml(r.staffName)}</td>
                            <td>${badgeContact(r.contact)}</td>
                            <td>${badgeResult(r.result)}</td>
                            <td style="min-width:160px; color:#cbd5e1;">${escapeHtml(r.note || '-')}</td>
                            <td>${imgsHtml}</td>
                            <td>${mapHtml}</td>
                            <td><button type="button" class="cnm-edit-btn" data-idx="${idx}">✏️ Sửa</button></td>
                        </tr>
                    `;
                }).join('');

            body.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <span style="font-size:14px; font-weight:800; color:#FFD700;">📋 DANH SÁCH THEO DÕI (${state.records.length})</span>
                    <button type="button" id="cnm-nv-refresh" style="background:rgba(255,255,255,0.08); border:none; color:#38bdf8; padding:6px 12px; border-radius:6px; font-size:12px; font-weight:bold; cursor:pointer;">🔄 Làm mới</button>
                </div>
                <div class="cnm-table-wrap">
                    <table class="cnm-table">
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
                        <tbody>${rowsHtml}</tbody>
                    </table>
                </div>
            `;

            document.getElementById('cnm-nv-refresh').onclick = loadTrackTab;
            body.querySelectorAll('.cnm-edit-btn').forEach(btn => {
                btn.onclick = () => {
                    const rec = state.records[parseInt(btn.getAttribute('data-idx'), 10)];
                    if (rec) openEditModal(rec);
                };
            });
            body.querySelectorAll('.cnm-thumb-mini').forEach(img => {
                img.onclick = () => openImageViewer(img.getAttribute('data-url'), img.getAttribute('data-id'), img.getAttribute('data-name'));
            });
        } catch (err) {
            body.innerHTML = `<div style="color:#ef4444; text-align:center; padding:30px;">❌ ${escapeHtml(err.message)}</div>`;
        }
    };

    const switchTabUI = () => {
        document.getElementById('cnm-nv-tab-form').classList.toggle('active', state.activeTab === 'form');
        document.getElementById('cnm-nv-tab-track').classList.toggle('active', state.activeTab === 'track');
        if (state.activeTab === 'form') renderFormTab();
        else loadTrackTab();
    };

    const openApp = () => {
        if (!COMBO_API_URL || COMBO_API_URL.includes('THAY_LINK_WEB_APP')) {
            return context.UI.showMsg('Chưa cấu hình API', 'Vui lòng dán link Web App GAS Combo nhà mới vào biến COMBO_API_URL!', 'error');
        }
        const cur = window.GLOBAL_AUTH && window.GLOBAL_AUTH.currentUserData;
        if (!cur || !cur.boss) return context.UI.showMsg('Thông báo', 'Chỉ dành cho tài khoản có Boss!', 'error');

        let wrapper = document.getElementById('cnm-nv-wrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.id = 'cnm-nv-wrapper';
            wrapper.innerHTML = `
                <div id="cnm-nv-loading" class="cnm-overlay-modal" style="z-index:2147483659;"><div style="text-align:center;"><div class="cnm-spinner"></div><div id="cnm-nv-load-txt" style="font-weight:bold;">Đang xử lý...</div></div></div>
                <div id="cnm-nv-edit-modal" class="cnm-overlay-modal"></div>
                <div id="cnm-nv-img-modal" class="cnm-overlay-modal" style="z-index:2147483658;"><button type="button" id="cnm-nv-img-close" class="cnm-close" style="position:fixed;top:16px;right:20px;width:40px;height:40px;">✕</button><div id="cnm-nv-img-stage"></div></div>
                <div id="cnm-nv-drive-prompt" class="cnm-overlay-modal" style="z-index:2147483658;">
                    <div style="width:100%; max-width:360px; background:#1e293b; border:1px solid #38bdf8; border-radius:16px; padding:24px; text-align:center;">
                        <div style="font-size:38px; margin-bottom:10px;">☁️</div>
                        <div style="font-size:16px; font-weight:800; color:#38bdf8; margin-bottom:8px;">Yêu cầu kết nối Google Drive</div>
                        <p style="font-size:13px; color:#cbd5e1; margin-bottom:18px;">Vui lòng kết nối tài khoản Google của bạn để lưu thông tin & hình ảnh nhà mới.</p>
                        <div style="display:flex; gap:10px;">
                            <button type="button" id="cnm-nv-dp-cancel" style="flex:1; padding:10px; border-radius:8px; border:none; background:#334155; color:#fff; font-weight:bold; cursor:pointer;">Hủy</button>
                            <button type="button" id="cnm-nv-dp-ok" style="flex:1.5; padding:10px; border-radius:8px; border:none; background:#0284c7; color:#fff; font-weight:bold; cursor:pointer;">☁️ Kết nối ngay</button>
                        </div>
                    </div>
                </div>
                <div class="cnm-shell">
                    <div class="cnm-header">
                        <div class="cnm-title">🏡 COMBO NHÀ MỚI</div>
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <button type="button" id="cnm-nv-drive-btn" class="cnm-drive-btn">☁️ Kết nối Google Drive</button>
                            <span id="cnm-nv-user" style="font-size:13px; color:#94a3b8; font-weight:600;"></span>
                            <button type="button" id="cnm-nv-close" class="cnm-close">✕</button>
                        </div>
                    </div>
                    <div class="cnm-tabs">
                        <button type="button" id="cnm-nv-tab-form" class="cnm-tab active">📝 Cập nhật nhà mới</button>
                        <button type="button" id="cnm-nv-tab-track" class="cnm-tab">📋 Theo dõi</button>
                    </div>
                    <div class="cnm-body" id="cnm-nv-body"></div>
                </div>
            `;
            document.body.appendChild(wrapper);

            document.getElementById('cnm-nv-close').onclick = () => wrapper.classList.remove('open');
            document.getElementById('cnm-nv-img-close').onclick = () => document.getElementById('cnm-nv-img-modal').classList.remove('open');
            document.getElementById('cnm-nv-tab-form').onclick = () => { state.activeTab = 'form'; switchTabUI(); };
            document.getElementById('cnm-nv-tab-track').onclick = () => { state.activeTab = 'track'; switchTabUI(); };
            document.getElementById('cnm-nv-drive-btn').onclick = async () => {
                const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
                if (gds) { await gds.connectInteractive(); refreshDriveBtn(); }
            };
            document.getElementById('cnm-nv-dp-cancel').onclick = () => {
                state.pendingActionAfterDrive = null;
                document.getElementById('cnm-nv-drive-prompt').classList.remove('open');
            };
            document.getElementById('cnm-nv-dp-ok').onclick = async () => {
                const gds = context.GOOGLE_DRIVE_SERVICE || window.GOOGLE_DRIVE_SERVICE;
                if (gds) {
                    const ok = await gds.connectInteractive();
                    refreshDriveBtn();
                    if (ok) {
                        document.getElementById('cnm-nv-drive-prompt').classList.remove('open');
                        const fn = state.pendingActionAfterDrive;
                        state.pendingActionAfterDrive = null;
                        if (typeof fn === 'function') fn();
                    }
                }
            };
        }

        document.getElementById('cnm-nv-user').innerText = `👤 ${cur.name || cur.user} (Kho ${cur.kho || '-'})`;
        refreshDriveBtn();
        state.activeTab = 'form';
        switchTabUI();
        wrapper.classList.add('open');
    };

    return {
        name: 'Combo nhà mới',
        bgColor: '#0d9488',
        icon: `<svg viewBox="0 0 24 24"><path fill="white" d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>`,
        css: CSS,
        action: openApp
    };
});
