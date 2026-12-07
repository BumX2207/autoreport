(function(context) {
    // ⚠️ DÁN LINK WEB APP GAS QUỸ SIÊU THỊ VÀO ĐÂY:
    const QST_API_URL = 'https://script.google.com/macros/s/AKfycbwzu0ZET3TvxlRX-odBLuad39hNr9tNHqD_FbMvcDXvk8vxpYjPsr_u6_XOv46Lk_0b/exec';

    const getAuthContext = () => {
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
                kho: userData.kho || '',
                sheetId: userData.idSheet || ''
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
            kho: localCfg.shopCode1 || '',
            sheetId: localCfg.historySheetId || '',
            localCfg: localCfg
        };
    };

    const initAuth = getAuthContext();
    if (!initAuth) return null;

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const formatVNĐ = (num) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);

    const showAlert = (title, msg) => {
        if (context && context.UI && typeof context.UI.showMsg === 'function') {
            context.UI.showMsg(title, msg, 'error');
        } else {
            alert(`${title}: ${msg}`);
        }
    };

    const CSS = `
        #qst-boss-wrapper { position:fixed; inset:0; background:rgba(15,23,42,0.95); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); z-index:2147483647; font-family:'Segoe UI', Arial, sans-serif; color:#f8fafc; display:none; justify-content:center; align-items:flex-start; padding:20px; }
        #qst-boss-wrapper.open { display:flex; }
        #qst-boss-wrapper * { box-sizing:border-box; }
        .qst-screen { display:flex; flex-direction:column; width:100%; max-width:950px; height:calc(100vh - 40px); background:rgba(30,41,59,0.75); border-radius:12px; border:1px solid rgba(255,255,255,0.1); overflow:hidden; box-shadow:0 15px 40px rgba(0,0,0,0.5); }
        .qst-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:15px 20px; background:rgba(15,23,42,0.85); border-bottom:1px solid rgba(255,255,255,0.1); gap:10px; }
        .qst-title { font-size:18px; font-weight:bold; color:#38bdf8; display:flex; align-items:center; gap:8px; }
        .qst-header-right { display:flex; align-items:center; gap:12px; }
        .qst-close-btn { background:rgba(255,255,255,0.1); border:none; color:#fff; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:14px; display:flex; justify-content:center; align-items:center; }
        .qst-close-btn:hover { background:#ef4444; }
        .qst-body { flex:1; overflow-y:auto; padding:20px; }
        .qst-sec-title { font-size:15px; font-weight:600; color:#FFD700; margin-bottom:15px; }
        .qst-btn-unlock { background:rgba(255,255,255,0.1); border:none; color:#38bdf8; padding:6px 12px; border-radius:6px; font-size:12px; cursor:pointer; font-weight:bold; }
        .qst-btn-unlock:hover { background:rgba(56,189,248,0.2); color:#fff; }
        .qst-spinner { border:4px solid rgba(255,255,255,0.1); border-top:4px solid #38bdf8; border-radius:50%; width:38px; height:38px; animation:qst-spin 1s linear infinite; margin-bottom:12px; }
        @keyframes qst-spin { 100% { transform:rotate(360deg); } }
        #qst-boss-loading { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.85); z-index:2147483655; justify-content:center; align-items:center; flex-direction:column; color:#fff; }

        .qst-fund-dash { display:flex; gap:15px; margin-bottom:20px; flex-wrap:wrap; }
        .qst-fund-card-main { flex:1; min-width:250px; background:linear-gradient(135deg,#1e293b,#0f172a); border:1px solid rgba(56,189,248,0.4); border-radius:12px; padding:20px; position:relative; overflow:hidden; box-shadow:0 10px 20px rgba(0,0,0,0.3); }
        .qst-fund-card-main::before { content:'💰'; position:absolute; right:10px; bottom:-10px; font-size:80px; opacity:0.1; pointer-events:none; }
        .qst-fund-balance { font-size:32px; font-weight:900; color:#38bdf8; margin:10px 0; text-shadow:0 2px 5px rgba(0,0,0,0.5); }
        .qst-fund-keeper-select { padding:6px 10px; border-radius:6px; background:rgba(0,0,0,0.5); color:#fff; border:1px solid #38bdf8; outline:none; font-size:13px; max-width:100%; }
        .qst-fund-keeper-select.locked { appearance:none; -webkit-appearance:none; background:rgba(16,185,129,0.2) !important; color:#10b981 !important; border:1px solid rgba(16,185,129,0.3) !important; border-radius:20px !important; font-weight:bold; opacity:1 !important; text-align:center; }
        .qst-fund-actions { display:flex; gap:10px; margin-bottom:20px; }
        .qst-fund-btn-thu { flex:1; background:linear-gradient(135deg,#10b981,#047857); border:none; color:#fff; padding:12px; border-radius:8px; font-weight:bold; cursor:pointer; box-shadow:0 4px 10px rgba(16,185,129,0.3); }
        .qst-fund-btn-chi { flex:1; background:linear-gradient(135deg,#ef4444,#b91c1c); border:none; color:#fff; padding:12px; border-radius:8px; font-weight:bold; cursor:pointer; box-shadow:0 4px 10px rgba(239,68,68,0.3); }
        .qst-fund-sub-tabs { display:flex; gap:10px; margin-bottom:15px; border-bottom:1px solid rgba(255,255,255,0.05); padding-bottom:10px; overflow-x:auto; }
        .qst-fund-sub-tab { padding:8px 15px; background:rgba(0,0,0,0.3); border-radius:6px; cursor:pointer; color:#94a3b8; font-weight:bold; border:1px solid transparent; white-space:nowrap; }
        .qst-fund-sub-tab.active { background:rgba(56,189,248,0.1); color:#38bdf8; border-color:#38bdf8; }
        .qst-fund-list { display:flex; flex-direction:column; gap:10px; }
        .qst-fund-item-new { background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.05); border-radius:10px; padding:12px; cursor:pointer; transition:0.2s; display:flex; flex-direction:column; gap:8px; }
        .qst-fund-item-new:hover { background:rgba(255,255,255,0.05); border-color:rgba(56,189,248,0.4); }
        .qst-fi-row-1 { display:flex; justify-content:space-between; align-items:center; border-bottom:1px dashed rgba(255,255,255,0.1); padding-bottom:8px; }
        .qst-fi-time { font-size:12px; color:#94a3b8; font-weight:600; }
        .qst-fi-row-2 { display:flex; align-items:center; gap:10px; overflow:hidden; }
        .qst-fund-icon { width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:bold; flex-shrink:0; }
        .qst-f-icon-thu { background:rgba(16,185,129,0.2); color:#10b981; }
        .qst-f-icon-chi { background:rgba(239,68,68,0.2); color:#ef4444; }
        .qst-fi-reason { flex:1; min-width:0; font-size:14px; font-weight:bold; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .qst-fi-user { font-size:11px; color:#cbd5e1; white-space:nowrap; flex-shrink:0; background:rgba(0,0,0,0.3); padding:3px 8px; border-radius:4px; }
        .qst-fi-amount { font-size:16px; font-weight:900; white-space:nowrap; flex-shrink:0; }
        .qst-f-text-thu { color:#10b981; }
        .qst-f-text-chi { color:#ef4444; }
        .qst-badge-pending { background:#ef4444; color:#fff; padding:2px 6px; border-radius:4px; font-size:10px; font-weight:bold; }
        .qst-btn-action { padding:5px 12px; border-radius:6px; font-size:11px; font-weight:bold; cursor:pointer; border:none; color:#fff; }
        .qst-modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.8); z-index:2147483652; display:flex; justify-content:center; align-items:center; opacity:0; pointer-events:none; transition:0.25s; backdrop-filter:blur(3px); }
        .qst-modal-overlay.show { opacity:1; pointer-events:auto; }
        .qst-modal-box { background:linear-gradient(135deg,#1e293b,#0f172a); border:1px solid #38bdf8; border-radius:12px; padding:20px; width:90%; max-width:360px; box-shadow:0 15px 40px rgba(0,0,0,0.5); max-height:90vh; display:flex; flex-direction:column; }
        .qst-input { width:100%; padding:12px; border-radius:8px; border:1px solid rgba(255,255,255,0.2); background:rgba(0,0,0,0.3); color:#fff; margin-bottom:15px; outline:none; }
        .qst-label { display:block; font-size:13px; color:#94a3b8; margin-bottom:6px; font-weight:600; }
    `;

    let EMPLOYEES_LIST = [];

    const getEmpDisplayName = (u) => {
        if (!u) return '---';
        const emp = EMPLOYEES_LIST.find(x => String(x.u).toLowerCase() === String(u).toLowerCase());
        return (emp && emp.fn) ? `${emp.fn} - ${emp.u}` : u;
    };

    const getCreatorNameOnly = (u) => {
        const full = String(getEmpDisplayName(u) || '').trim();
        if (!full || full === '---') return '---';
        const parts = full.split('-').map(p => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
            return /^\d+$/.test(parts[0]) ? parts.slice(1).join(' - ') : parts[0];
        }
        return full;
    };

    const callFundAPI = async (payload) => {
        const auth = getAuthContext();
        const body = Object.assign({
            actorUser: auth.actorUser,
            sheetId: auth.sheetId || ''
        }, payload);
        const res = await fetch(QST_API_URL, { method: 'POST', body: JSON.stringify(body) });
        return JSON.parse(await res.text());
    };

    const showLoading = (text) => {
        const el = document.getElementById('qst-boss-loading');
        if (el) {
            document.getElementById('qst-boss-load-text').innerText = text || 'Đang xử lý...';
            el.style.display = 'flex';
        }
    };
    const hideLoading = () => {
        const el = document.getElementById('qst-boss-loading');
        if (el) el.style.display = 'none';
    };

    const executeAPI = async (action, dataObj, onDone) => {
        showLoading('Đang xử lý quỹ...');
        try {
            const json = await callFundAPI(Object.assign({ action: action }, dataObj));
            if (json.status === 'success') { if (onDone) onDone(); }
            else alert('Lỗi: ' + (json.msg || json.message || 'Không rõ'));
        } catch (e) { alert('Lỗi kết nối Server!'); }
        hideLoading();
    };

    const showTransactionModal = (type, shopCode, reloadFn) => {
        const old = document.getElementById('qst-boss-add-modal');
        if (old) old.remove();

        const colorMain = type === 'Thu' ? '#10b981' : '#ef4444';
        const today = new Date();
        const defaultDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        const html = `
            <div class="qst-modal-overlay" id="qst-boss-add-modal">
                <div class="qst-modal-box">
                    <div style="font-size:18px; font-weight:bold; color:${colorMain}; margin-bottom:15px; display:flex; align-items:center; gap:10px;">
                        <div class="qst-fund-icon" style="background:${colorMain}33; color:${colorMain};">${type === 'Thu' ? '↓' : '↑'}</div>
                        THÊM PHIẾU ${type.toUpperCase()}
                    </div>
                    <label class="qst-label">Ngày giao dịch:</label>
                    <input type="date" id="qst-b-date" class="qst-input" value="${defaultDate}" style="color:${colorMain}; font-weight:bold;">
                    <label class="qst-label">Số tiền (VNĐ):</label>
                    <input type="text" id="qst-b-amount" class="qst-input" placeholder="Ví dụ: 50,000" style="font-size:20px; font-weight:bold; color:${colorMain};" autocomplete="off">
                    <label class="qst-label">Nội dung ${type} ${shopCode ? `(Kho ${escapeHtml(shopCode)})` : ''}:</label>
                    <textarea id="qst-b-reason" class="qst-input" placeholder="Nhập nội dung chi tiết..." rows="2" style="resize:none; font-family:inherit; margin-bottom:0;"></textarea>
                    <div style="display:flex; gap:10px; margin-top:20px;">
                        <button id="qst-b-cancel" style="flex:1; padding:10px; background:rgba(255,255,255,0.1); border:none; border-radius:8px; color:#fff; font-weight:bold; cursor:pointer;">Hủy</button>
                        <button id="qst-b-save" style="flex:1; padding:10px; background:${colorMain}; border:none; border-radius:8px; color:#fff; font-weight:bold; cursor:pointer;">Lưu</button>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('qst-boss-wrapper').insertAdjacentHTML('beforeend', html);
        const modal = document.getElementById('qst-boss-add-modal');
        setTimeout(() => modal.classList.add('show'), 10);

        document.getElementById('qst-b-amount').addEventListener('input', (e) => {
            const val = e.target.value.replace(/[^0-9]/g, '');
            e.target.value = val ? new Intl.NumberFormat('en-US').format(val) : '';
        });

        document.getElementById('qst-b-cancel').onclick = () => { modal.classList.remove('show'); setTimeout(() => modal.remove(), 250); };
        document.getElementById('qst-b-save').onclick = () => {
            const rawDate = document.getElementById('qst-b-date').value;
            const amount = parseInt(document.getElementById('qst-b-amount').value.replace(/[^0-9]/g, ''), 10);
            const reason = document.getElementById('qst-b-reason').value.trim();

            if (!rawDate) return alert('Vui lòng chọn ngày giao dịch!');
            if (isNaN(amount) || amount <= 0) return alert('Vui lòng nhập số tiền hợp lệ!');
            if (!reason) return alert('Vui lòng nhập nội dung!');

            const [yyyy, mm, dd] = rawDate.split('-');
            modal.classList.remove('show');
            setTimeout(() => modal.remove(), 250);

            executeAPI('fund_add', {
                type: type, amount: amount, reason: reason, status: 'Approved', time: `${dd}-${mm}-${yyyy}`, shop: shopCode
            }, reloadFn);
        };
    };

    const showDetailModal = (t, shopCode) => {
        const old = document.getElementById('qst-boss-detail-modal');
        if (old) old.remove();

        const isThu = t.type === 'Thu';
        const colorMain = isThu ? '#10b981' : '#ef4444';
        const statusHtml = t.status === 'Approved'
            ? `<span style="color:#10b981;">✅ Đã duyệt</span>`
            : `<span style="color:#ef4444;">⏳ Chờ quản lý duyệt</span>`;

        const html = `
            <div class="qst-modal-overlay" id="qst-boss-detail-modal">
                <div class="qst-modal-box" style="padding:0;">
                    <div style="background:rgba(0,0,0,0.3); padding:15px 20px; border-bottom:1px solid rgba(255,255,255,0.05); display:flex; justify-content:space-between; align-items:center;">
                        <b style="color:#38bdf8; font-size:16px;">Chi Tiết Thu/Chi ${shopCode ? `(Kho ${escapeHtml(shopCode)})` : ''}</b>
                        <button id="qst-bdet-close" style="background:none; border:none; color:#fff; font-size:18px; cursor:pointer;">✕</button>
                    </div>
                    <div style="padding:20px; overflow-y:auto;">
                        <div style="text-align:center; margin-bottom:20px;">
                            <div style="font-size:12px; color:#94a3b8; text-transform:uppercase; margin-bottom:5px;">Số Tiền ${escapeHtml(t.type)}</div>
                            <div style="font-size:30px; font-weight:900; color:${colorMain};">${isThu ? '+' : '-'}${formatVNĐ(t.amount)}</div>
                            <div style="margin-top:10px; font-size:13px; background:rgba(255,255,255,0.05); padding:5px 15px; border-radius:20px; display:inline-block;">Trạng thái: ${statusHtml}</div>
                        </div>
                        <div style="background:rgba(0,0,0,0.2); border:1px solid rgba(255,255,255,0.05); border-radius:8px; padding:15px;">
                            <div style="margin-bottom:12px;"><div style="font-size:11px; color:#94a3b8; margin-bottom:3px;">Thời gian:</div><div style="font-size:14px; color:#fff; font-weight:bold;">🕒 ${escapeHtml(t.time)}</div></div>
                            <div style="margin-bottom:12px;"><div style="font-size:11px; color:#94a3b8; margin-bottom:3px;">Người thao tác:</div><div style="font-size:14px; color:#fff; font-weight:bold;">👤 ${escapeHtml(getEmpDisplayName(t.user))}</div></div>
                            <div><div style="font-size:11px; color:#94a3b8; margin-bottom:5px;">Nội dung chi tiết:</div><div style="font-size:14px; color:#fff; line-height:1.5; white-space:pre-wrap; background:rgba(255,255,255,0.02); padding:10px; border-radius:6px; border-left:3px solid ${colorMain};">${escapeHtml(t.reason)}</div></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('qst-boss-wrapper').insertAdjacentHTML('beforeend', html);
        const modal = document.getElementById('qst-boss-detail-modal');
        setTimeout(() => modal.classList.add('show'), 10);
        const close = () => { modal.classList.remove('show'); setTimeout(() => modal.remove(), 250); };
        document.getElementById('qst-bdet-close').onclick = close;
        modal.onclick = (e) => { if (e.target === modal) close(); };
    };

    const renderBossFund = (keeper, trans, employees, auth, reloadFn) => {
        EMPLOYEES_LIST = Array.isArray(employees) ? employees : [];
        const body = document.getElementById('qst-boss-body');

        // Nếu sheet Nhanvien chưa có danh sách nhân viên thì lấy từ Cài đặt Netlify
        if (EMPLOYEES_LIST.length === 0 && auth.localCfg && Array.isArray(auth.localCfg.staffList)) {
            EMPLOYEES_LIST = auth.localCfg.staffList.map(st => {
                const fullName = String(st.name || '').trim();
                const dash = fullName.indexOf('-');
                const u = dash !== -1 ? fullName.substring(0, dash).trim() : fullName;
                const fn = dash !== -1 ? fullName.substring(dash + 1).trim() : fullName;
                const sIdx = st.shopIdx || '1';
                const kho = String(auth.localCfg[`shopCode${sIdx}`] || auth.localCfg[`makho${sIdx}`] || '').trim();
                return { u, fn, s: kho, role: st.role || 'NV' };
            });
        }

        let actualShops = [...new Set(EMPLOYEES_LIST.map(e => String(e.s || '').trim()).filter(Boolean))];
        if (auth.localCfg) {
            for (let i = 1; i <= 5; i++) {
                const c = String(auth.localCfg[`shopCode${i}`] || auth.localCfg[`makho${i}`] || '').trim();
                if (c && !actualShops.includes(c)) actualShops.push(c);
            }
        }
        if (auth.kho && !actualShops.includes(String(auth.kho).trim())) {
            actualShops.unshift(String(auth.kho).trim());
        }
        if (actualShops.length === 0) actualShops = ['CHUNG'];

        let keeperObj = {};
        if (keeper) {
            const kStr = String(keeper).trim();
            if (kStr.startsWith('{')) {
                try { keeperObj = JSON.parse(kStr); } catch (e) { keeperObj[actualShops[0]] = kStr; }
            } else { keeperObj[actualShops[0]] = kStr; }
        }

        const shopTrans = { 'ALL': { balance: 0, list: [] } };
        actualShops.forEach(s => shopTrans[s] = { balance: 0, list: [] });

        trans.forEach(t => {
            let assignedShop = t.shop ? String(t.shop).trim() : '';
            const matchedShop = actualShops.find(s => s.toLowerCase() === assignedShop.toLowerCase());
            if (matchedShop) {
                assignedShop = matchedShop;
            } else {
                const emp = EMPLOYEES_LIST.find(e => String(e.u).toLowerCase() === String(t.user).toLowerCase());
                assignedShop = (emp && actualShops.includes(String(emp.s).trim())) ? String(emp.s).trim() : actualShops[0];
            }
            t.displayShop = assignedShop;

            if (shopTrans[assignedShop]) {
                shopTrans[assignedShop].list.push(t);
                if (t.status === 'Approved') {
                    shopTrans[assignedShop].balance += (t.type === 'Thu' ? 1 : -1) * parseInt(t.amount || 0, 10);
                }
            }
            shopTrans['ALL'].list.push(t);
            if (t.status === 'Approved') {
                shopTrans['ALL'].balance += (t.type === 'Thu' ? 1 : -1) * parseInt(t.amount || 0, 10);
            }
        });

        const renderTransactionHTML = (tList, showShopBadge, isTabAll) => {
            if (tList.length === 0) {
                return `<div style="padding:20px; text-align:center; color:#94a3b8; border:1px dashed rgba(255,255,255,0.1); border-radius:8px;">Chưa có phát sinh thu/chi nào.</div>`;
            }
            return tList.slice().reverse().map(t => {
                const isThu = t.type === 'Thu';
                const isPending = t.status === 'Pending';
                const shopBadge = showShopBadge
                    ? `<span style="background:rgba(255,255,255,0.1); padding:2px 6px; border-radius:4px; font-size:10px; margin-right:5px; color:#38bdf8;">Kho ${escapeHtml(t.displayShop)}</span>`
                    : '';

                let actionsHtml = isPending ? `<span class="qst-badge-pending">⏳ Chưa duyệt</span>` : '';
                if (!isTabAll) {
                    if (isPending) actionsHtml += `<button class="qst-btn-action qst-act-approve" data-id="${escapeHtml(t.id)}" style="background:#10b981;">Duyệt</button>`;
                    actionsHtml += `<button class="qst-btn-action qst-act-delete" data-id="${escapeHtml(t.id)}" style="background:#ef4444;">Xóa</button>`;
                }

                return `
                    <div class="qst-fund-item-new" data-id="${escapeHtml(t.id)}" data-shop="${escapeHtml(t.displayShop)}">
                        <div class="qst-fi-row-1">
                            <div class="qst-fi-time">📅 ${escapeHtml(t.time)}</div>
                            <div class="qst-action-wrap" style="display:flex; gap:5px; align-items:center;">${actionsHtml}</div>
                        </div>
                        <div class="qst-fi-row-2">
                            <div class="qst-fund-icon ${isThu ? 'qst-f-icon-thu' : 'qst-f-icon-chi'}">${isThu ? '↓' : '↑'}</div>
                            <div class="qst-fi-reason" style="min-width:0;" title="${escapeHtml(t.reason)}">${shopBadge}${escapeHtml(t.reason)}</div>
                            <div class="qst-fi-user" style="max-width:none; overflow:visible; flex-shrink:0; white-space:nowrap;" title="${escapeHtml(getEmpDisplayName(t.user))}">👤 ${escapeHtml(getCreatorNameOnly(t.user))}</div>
                            <div class="qst-fi-amount ${isThu ? 'qst-f-text-thu' : 'qst-f-text-chi'}">${isThu ? '+' : '-'}${formatVNĐ(t.amount)}</div>
                        </div>
                    </div>
                `;
            }).join('');
        };

        let html = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                <div class="qst-sec-title" style="margin:0;">🏦 TỔNG QUAN QUỸ</div>
                <button id="qst-boss-refresh" class="qst-btn-unlock">🔄 Làm mới</button>
            </div>
        `;

        if (actualShops.length > 1) {
            html += `<div class="qst-fund-sub-tabs" id="qst-boss-subtabs">
                <div class="qst-fund-sub-tab active" data-target="qst-bshop-ALL">🌐 TỔNG QUAN</div>`;
            actualShops.forEach(s => {
                const safeS = s.replace(/[^a-zA-Z0-9]/g, '_');
                html += `<div class="qst-fund-sub-tab" data-target="qst-bshop-${safeS}">🏬 Kho ${escapeHtml(s)}</div>`;
            });
            html += `</div>`;

            html += `
                <div id="qst-bshop-ALL" class="qst-bshop-content" style="display:block;">
                    <div class="qst-fund-dash">
                        <div class="qst-fund-card-main">
                            <div style="color:#94a3b8; font-size:14px; font-weight:bold; text-transform:uppercase;">GRAND TOTAL - TẤT CẢ CÁC KHO</div>
                            <div class="qst-fund-balance" style="color:#FFD700;">${formatVNĐ(shopTrans['ALL'].balance)}</div>
                            <div style="display:flex; gap:10px; margin-top:15px; flex-wrap:wrap; border-top:1px dashed rgba(255,255,255,0.1); padding-top:15px;">
                                ${actualShops.map(s => `
                                    <div style="flex:1; min-width:80px; background:rgba(0,0,0,0.4); padding:10px; border-radius:8px; border:1px solid rgba(56,189,248,0.3); text-align:center;">
                                        <div style="font-size:11px; color:#cbd5e1; margin-bottom:5px;">Kho ${escapeHtml(s)}</div>
                                        <div style="font-size:14px; font-weight:bold; color:#38bdf8;">${formatVNĐ(shopTrans[s].balance)}</div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                        <div class="qst-sec-title" style="margin:0;">📝 LỊCH SỬ CHUNG</div>
                        <select id="qst-bfilter-all" class="qst-fund-keeper-select" style="max-width:140px;">
                            <option value="ALL">Tất cả Kho</option>
                            ${actualShops.map(s => `<option value="${escapeHtml(s)}">Kho ${escapeHtml(s)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="qst-fund-list" id="qst-blist-all">${renderTransactionHTML(shopTrans['ALL'].list, true, true)}</div>
                </div>
            `;
        }

        actualShops.forEach(s => {
            const safeS = s.replace(/[^a-zA-Z0-9]/g, '_');
            const keeperKey = Object.keys(keeperObj).find(k => String(k).trim().toLowerCase() === s.toLowerCase());
            const currentKeeper = keeperKey ? keeperObj[keeperKey] : '';
            const isLocked = !!currentKeeper;
            const displayStyle = actualShops.length === 1 ? 'display:block;' : 'display:none;';

            let empOpts = `<option value="">-- Chọn nhân viên --</option>`;
            EMPLOYEES_LIST.filter(e => String(e.s).trim() === s).forEach(e => {
                const sel = currentKeeper && currentKeeper.toLowerCase().includes(String(e.u).toLowerCase()) ? 'selected' : '';
                empOpts += `<option value="${escapeHtml(e.u)}" ${sel}>${escapeHtml(getEmpDisplayName(e.u))}</option>`;
            });

            html += `
                <div id="qst-bshop-${safeS}" class="qst-bshop-content" style="${displayStyle}">
                    <div class="qst-fund-dash">
                        <div class="qst-fund-card-main">
                            <div style="color:#94a3b8; font-size:14px; font-weight:bold; text-transform:uppercase;">Tổng Quỹ ${actualShops.length > 1 ? `Kho ${escapeHtml(s)}` : 'Hiện Tại'}</div>
                            <div class="qst-fund-balance">${formatVNĐ(shopTrans[s].balance)}</div>
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:15px; border-top:1px dashed rgba(255,255,255,0.1); padding-top:15px; gap:8px; flex-wrap:wrap;">
                                <span style="font-size:12px; color:#94a3b8;">Thủ quỹ:</span>
                                <div style="display:flex; align-items:center; gap:5px;">
                                    <select id="qst-bkeeper-${safeS}" class="qst-fund-keeper-select ${isLocked ? 'locked' : ''}" ${isLocked ? 'disabled' : ''}>${empOpts}</select>
                                    <button class="qst-btn-action qst-b-setkeeper" data-shop="${escapeHtml(s)}" data-safe="${safeS}" data-mode="${isLocked ? 'edit' : 'save'}" style="background:${isLocked ? '#f59e0b' : '#38bdf8'};">${isLocked ? 'Thay đổi' : 'Giao quỹ'}</button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="qst-fund-actions">
                        <button class="qst-fund-btn-thu qst-b-add" data-shop="${escapeHtml(s)}" data-type="Thu">+ THU</button>
                        <button class="qst-fund-btn-chi qst-b-add" data-shop="${escapeHtml(s)}" data-type="Chi">- CHI</button>
                    </div>
                    <div class="qst-sec-title">📝 LỊCH SỬ THU CHI</div>
                    <div class="qst-fund-list">${renderTransactionHTML(shopTrans[s].list, false, false)}</div>
                </div>
            `;
        });

        body.innerHTML = html;

        document.getElementById('qst-boss-refresh').onclick = reloadFn;

        const filterAll = document.getElementById('qst-bfilter-all');
        if (filterAll) {
            filterAll.onchange = (e) => {
                const val = e.target.value;
                document.querySelectorAll('#qst-blist-all .qst-fund-item-new').forEach(el => {
                    el.style.display = (val === 'ALL' || el.getAttribute('data-shop') === val) ? 'flex' : 'none';
                });
            };
        }

        const tabs = document.getElementById('qst-boss-subtabs');
        if (tabs) {
            tabs.querySelectorAll('.qst-fund-sub-tab').forEach(tab => {
                tab.onclick = () => {
                    tabs.querySelectorAll('.qst-fund-sub-tab').forEach(t => t.classList.remove('active'));
                    body.querySelectorAll('.qst-bshop-content').forEach(c => c.style.display = 'none');
                    tab.classList.add('active');
                    const target = document.getElementById(tab.getAttribute('data-target'));
                    if (target) target.style.display = 'block';
                };
            });
        }

        body.querySelectorAll('.qst-b-setkeeper').forEach(btn => {
            btn.onclick = () => {
                const s = btn.getAttribute('data-shop');
                const safeS = btn.getAttribute('data-safe');
                const sel = document.getElementById(`qst-bkeeper-${safeS}`);
                if (btn.getAttribute('data-mode') === 'edit') {
                    sel.disabled = false; sel.classList.remove('locked');
                    btn.setAttribute('data-mode', 'save'); btn.innerText = 'Lưu'; btn.style.background = '#10b981';
                } else {
                    const newK = sel.value;
                    if (!newK && !confirm(`Bạn đang để trống người giữ quỹ cho Kho ${s}. Đồng ý?`)) return;
                    keeperObj[s] = newK ? getEmpDisplayName(newK) : '';
                    executeAPI('fund_set_keeper', { keeper: JSON.stringify(keeperObj) }, reloadFn);
                }
            };
        });

        body.querySelectorAll('.qst-b-add').forEach(btn => {
            btn.onclick = () => showTransactionModal(btn.getAttribute('data-type'), btn.getAttribute('data-shop'), reloadFn);
        });

        body.querySelectorAll('.qst-action-wrap').forEach(wrap => {
            wrap.onclick = (e) => {
                e.stopPropagation();
                if (e.target.classList.contains('qst-act-approve')) {
                    executeAPI('fund_approve', { id: e.target.getAttribute('data-id') }, reloadFn);
                } else if (e.target.classList.contains('qst-act-delete')) {
                    if (confirm('Xóa giao dịch này?')) executeAPI('fund_delete', { id: e.target.getAttribute('data-id') }, reloadFn);
                }
            };
        });

        body.querySelectorAll('.qst-fund-item-new').forEach(item => {
            item.onclick = () => {
                const tObj = trans.find(x => x.id === item.getAttribute('data-id'));
                if (tObj) showDetailModal(tObj, item.getAttribute('data-shop'));
            };
        });
    };

    const openApp = async () => {
        if (!QST_API_URL || QST_API_URL.includes('THAY_LINK_WEB_APP')) {
            return showAlert('Chưa cấu hình API', 'Vui lòng dán link Web App GAS Quỹ Siêu Thị vào biến QST_API_URL!');
        }

        const auth = getAuthContext();
        if (!auth) {
            return showAlert('Thông báo', 'Không xác định được tài khoản Quản lý!');
        }

        let wrapper = document.getElementById('qst-boss-wrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.id = 'qst-boss-wrapper';
            wrapper.innerHTML = `
                <div id="qst-boss-loading"><div class="qst-spinner"></div><div id="qst-boss-load-text">Đang tải dữ liệu...</div></div>
                <div class="qst-screen">
                    <div class="qst-header">
                        <div class="qst-title">💰 QUỸ SIÊU THỊ (QUẢN LÝ)</div>
                        <div class="qst-header-right">
                            <span id="qst-boss-user-lbl" style="color:#94a3b8; font-size:13px; font-weight:600;"></span>
                            <button id="qst-boss-close" class="qst-close-btn">✕</button>
                        </div>
                    </div>
                    <div class="qst-body" id="qst-boss-body"></div>
                </div>
            `;
            document.body.appendChild(wrapper);
            document.getElementById('qst-boss-close').onclick = () => wrapper.classList.remove('open');
        }

        document.getElementById('qst-boss-user-lbl').innerText = `👤 ${auth.displayName}`;
        wrapper.classList.add('open');

        const loadData = async () => {
            const body = document.getElementById('qst-boss-body');
            body.innerHTML = `<div style="text-align:center; padding:30px;"><div class="qst-spinner" style="margin:0 auto;"></div><br>Đang tải dữ liệu quỹ...</div>`;
            try {
                const json = await callFundAPI({ action: 'fund_get' });
                if (json.status !== 'success') throw new Error(json.msg || 'Lỗi tải dữ liệu');
                renderBossFund(json.keeper, json.trans || [], json.employees || [], auth, loadData);
            } catch (e) {
                body.innerHTML = `<div style="color:#ef4444; text-align:center; padding:20px;">❌ ${escapeHtml(e.message)}</div>`;
            }
        };

        await loadData();
    };

    return {
        name: 'Quỹ Siêu Thị',
        bgColor: '#059669',
        icon: `<svg viewBox="0 0 24 24"><path fill="white" d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>`,
        css: CSS,
        action: openApp
    };
});
