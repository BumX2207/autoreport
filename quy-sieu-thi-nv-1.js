(function(context) {
    // ⚠️ DÁN LINK WEB APP GAS QUỸ SIÊU THỊ VÀO ĐÂY:
    const QST_API_URL = 'https://script.google.com/macros/s/AKfycbwzu0ZET3TvxlRX-odBLuad39hNr9tNHqD_FbMvcDXvk8vxpYjPsr_u6_XOv46Lk_0b/exec';

    const userData = context && context.AUTH_STATE ? context.AUTH_STATE.userData : null;
    if (!userData || !userData.boss || String(userData.boss).trim() === '') {
        return null;
    }

    const uLower = String(userData.user || '').trim().toLowerCase();
    const bossStr = String(userData.boss || '').trim().toLowerCase();
    const bossCode = bossStr.split('-')[0].trim();
    const roleLower = String(userData.role || '').trim().toLowerCase();
    const isBoss = ['boss', 'ql', 'admin', 'manager', 'ch'].includes(roleLower) ||
                   (uLower !== '' && (uLower === bossCode || uLower === bossStr));

    // Tiện ích này chỉ hiển thị cho Nhân viên (không phải Boss)
    if (isBoss) return null;

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const formatVNĐ = (num) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);

    const CSS = `
        #qst-nv-wrapper { position:fixed; inset:0; background:rgba(15,23,42,0.95); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); z-index:2147483647; font-family:'Segoe UI', Arial, sans-serif; color:#f8fafc; display:none; justify-content:center; align-items:flex-start; padding:20px; }
        #qst-nv-wrapper.open { display:flex; }
        #qst-nv-wrapper * { box-sizing:border-box; }
        .qst-nv-screen { display:flex; flex-direction:column; width:100%; max-width:900px; height:calc(100vh - 40px); background:rgba(30,41,59,0.75); border-radius:12px; border:1px solid rgba(255,255,255,0.1); overflow:hidden; box-shadow:0 15px 40px rgba(0,0,0,0.5); }
        .qst-nv-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:15px 20px; background:rgba(15,23,42,0.85); border-bottom:1px solid rgba(255,255,255,0.1); gap:10px; }
        .qst-nv-title { font-size:18px; font-weight:bold; color:#38bdf8; display:flex; align-items:center; gap:8px; }
        .qst-nv-close-btn { background:rgba(255,255,255,0.1); border:none; color:#fff; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:14px; display:flex; justify-content:center; align-items:center; }
        .qst-nv-close-btn:hover { background:#ef4444; }
        .qst-nv-body { flex:1; overflow-y:auto; padding:20px; }
        .qst-nv-sec-title { font-size:15px; font-weight:600; color:#FFD700; margin-bottom:15px; }
        .qst-nv-btn-unlock { background:rgba(255,255,255,0.1); border:none; color:#38bdf8; padding:6px 12px; border-radius:6px; font-size:12px; cursor:pointer; font-weight:bold; }
        .qst-nv-btn-unlock:hover { background:rgba(56,189,248,0.2); color:#fff; }
        .qst-nv-spinner { border:4px solid rgba(255,255,255,0.1); border-top:4px solid #38bdf8; border-radius:50%; width:38px; height:38px; animation:qst-nv-spin 1s linear infinite; margin-bottom:12px; }
        @keyframes qst-nv-spin { 100% { transform:rotate(360deg); } }
        #qst-nv-loading { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.85); z-index:2147483655; justify-content:center; align-items:center; flex-direction:column; color:#fff; }

        .qst-nv-fund-dash { display:flex; gap:15px; margin-bottom:20px; flex-wrap:wrap; }
        .qst-nv-card-main { flex:1; min-width:250px; background:linear-gradient(135deg,#1e293b,#0f172a); border:1px solid rgba(56,189,248,0.4); border-radius:12px; padding:20px; position:relative; overflow:hidden; box-shadow:0 10px 20px rgba(0,0,0,0.3); }
        .qst-nv-card-main::before { content:'💰'; position:absolute; right:10px; bottom:-10px; font-size:80px; opacity:0.1; pointer-events:none; }
        .qst-nv-balance { font-size:32px; font-weight:900; color:#38bdf8; margin:10px 0; text-shadow:0 2px 5px rgba(0,0,0,0.5); }
        .qst-nv-keeper-badge { padding:6px 12px; border-radius:20px; background:rgba(16,185,129,0.2); color:#10b981; border:1px solid rgba(16,185,129,0.3); font-weight:bold; font-size:13px; display:inline-block; }
        .qst-nv-actions { display:flex; gap:10px; margin-bottom:20px; }
        .qst-nv-btn-thu { flex:1; background:linear-gradient(135deg,#10b981,#047857); border:none; color:#fff; padding:12px; border-radius:8px; font-weight:bold; cursor:pointer; box-shadow:0 4px 10px rgba(16,185,129,0.3); }
        .qst-nv-btn-chi { flex:1; background:linear-gradient(135deg,#ef4444,#b91c1c); border:none; color:#fff; padding:12px; border-radius:8px; font-weight:bold; cursor:pointer; box-shadow:0 4px 10px rgba(239,68,68,0.3); }
        .qst-nv-list { display:flex; flex-direction:column; gap:10px; }
        .qst-nv-item { background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.05); border-radius:10px; padding:12px; cursor:pointer; transition:0.2s; display:flex; flex-direction:column; gap:8px; }
        .qst-nv-item:hover { background:rgba(255,255,255,0.05); border-color:rgba(56,189,248,0.4); }
        .qst-nv-row-1 { display:flex; justify-content:space-between; align-items:center; border-bottom:1px dashed rgba(255,255,255,0.1); padding-bottom:8px; }
        .qst-nv-time { font-size:12px; color:#94a3b8; font-weight:600; }
        .qst-nv-row-2 { display:flex; align-items:center; gap:10px; overflow:hidden; }
        .qst-nv-icon { width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:bold; flex-shrink:0; }
        .qst-nv-icon-thu { background:rgba(16,185,129,0.2); color:#10b981; }
        .qst-nv-icon-chi { background:rgba(239,68,68,0.2); color:#ef4444; }
        .qst-nv-reason { flex:1; min-width:0; font-size:14px; font-weight:bold; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .qst-nv-user { font-size:11px; color:#cbd5e1; white-space:nowrap; flex-shrink:0; background:rgba(0,0,0,0.3); padding:3px 8px; border-radius:4px; }
        .qst-nv-amount { font-size:16px; font-weight:900; white-space:nowrap; flex-shrink:0; }
        .qst-nv-text-thu { color:#10b981; }
        .qst-nv-text-chi { color:#ef4444; }
        .qst-nv-badge-pending { background:#ef4444; color:#fff; padding:2px 6px; border-radius:4px; font-size:10px; font-weight:bold; }
        .qst-nv-btn-action { padding:5px 12px; border-radius:6px; font-size:11px; font-weight:bold; cursor:pointer; border:none; color:#fff; }
        .qst-nv-modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.8); z-index:2147483652; display:flex; justify-content:center; align-items:center; opacity:0; pointer-events:none; transition:0.25s; backdrop-filter:blur(3px); }
        .qst-nv-modal-overlay.show { opacity:1; pointer-events:auto; }
        .qst-nv-modal-box { background:linear-gradient(135deg,#1e293b,#0f172a); border:1px solid #38bdf8; border-radius:12px; padding:20px; width:90%; max-width:360px; box-shadow:0 15px 40px rgba(0,0,0,0.5); max-height:90vh; display:flex; flex-direction:column; }
        .qst-nv-input { width:100%; padding:12px; border-radius:8px; border:1px solid rgba(255,255,255,0.2); background:rgba(0,0,0,0.3); color:#fff; margin-bottom:15px; outline:none; }
        .qst-nv-label { display:block; font-size:13px; color:#94a3b8; margin-bottom:6px; font-weight:600; }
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

    const checkIsKeeper = (keeperStr, userCode) => {
        if (!keeperStr || !userCode) return false;
        const u = String(userCode).trim().toLowerCase();
        const tokens = String(keeperStr).split('-').map(x => x.trim().toLowerCase());
        return tokens.includes(u) || String(keeperStr).toLowerCase().includes(u);
    };

    const callFundAPI = async (payload) => {
        const currentUser = window.GLOBAL_AUTH.currentUserData;
        const body = Object.assign({ actorUser: currentUser.user }, payload);
        const res = await fetch(QST_API_URL, { method: 'POST', body: JSON.stringify(body) });
        return JSON.parse(await res.text());
    };

    const showLoading = (text) => {
        const el = document.getElementById('qst-nv-loading');
        if (el) {
            document.getElementById('qst-nv-load-text').innerText = text || 'Đang xử lý...';
            el.style.display = 'flex';
        }
    };
    const hideLoading = () => {
        const el = document.getElementById('qst-nv-loading');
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
        const old = document.getElementById('qst-nv-add-modal');
        if (old) old.remove();

        const colorMain = type === 'Thu' ? '#10b981' : '#ef4444';
        const today = new Date();
        const defaultDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        const html = `
            <div class="qst-nv-modal-overlay" id="qst-nv-add-modal">
                <div class="qst-nv-modal-box">
                    <div style="font-size:18px; font-weight:bold; color:${colorMain}; margin-bottom:15px; display:flex; align-items:center; gap:10px;">
                        <div class="qst-nv-icon" style="background:${colorMain}33; color:${colorMain};">${type === 'Thu' ? '↓' : '↑'}</div>
                        THÊM PHIẾU ${type.toUpperCase()}
                    </div>
                    <label class="qst-nv-label">Ngày giao dịch:</label>
                    <input type="date" id="qst-n-date" class="qst-nv-input" value="${defaultDate}" style="color:${colorMain}; font-weight:bold;">
                    <label class="qst-nv-label">Số tiền (VNĐ):</label>
                    <input type="text" id="qst-n-amount" class="qst-nv-input" placeholder="Ví dụ: 50,000" style="font-size:20px; font-weight:bold; color:${colorMain};" autocomplete="off">
                    <label class="qst-nv-label">Nội dung ${type} ${shopCode && shopCode !== 'CHUNG' ? `(Kho ${escapeHtml(shopCode)})` : ''}:</label>
                    <textarea id="qst-n-reason" class="qst-nv-input" placeholder="Nhập nội dung chi tiết..." rows="2" style="resize:none; font-family:inherit; margin-bottom:0;"></textarea>
                    <div style="display:flex; gap:10px; margin-top:20px;">
                        <button id="qst-n-cancel" style="flex:1; padding:10px; background:rgba(255,255,255,0.1); border:none; border-radius:8px; color:#fff; font-weight:bold; cursor:pointer;">Hủy</button>
                        <button id="qst-n-save" style="flex:1; padding:10px; background:${colorMain}; border:none; border-radius:8px; color:#fff; font-weight:bold; cursor:pointer;">Lưu</button>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('qst-nv-wrapper').insertAdjacentHTML('beforeend', html);
        const modal = document.getElementById('qst-nv-add-modal');
        setTimeout(() => modal.classList.add('show'), 10);

        document.getElementById('qst-n-amount').addEventListener('input', (e) => {
            const val = e.target.value.replace(/[^0-9]/g, '');
            e.target.value = val ? new Intl.NumberFormat('en-US').format(val) : '';
        });

        document.getElementById('qst-n-cancel').onclick = () => { modal.classList.remove('show'); setTimeout(() => modal.remove(), 250); };
        document.getElementById('qst-n-save').onclick = () => {
            const rawDate = document.getElementById('qst-n-date').value;
            const amount = parseInt(document.getElementById('qst-n-amount').value.replace(/[^0-9]/g, ''), 10);
            const reason = document.getElementById('qst-n-reason').value.trim();

            if (!rawDate) return alert('Vui lòng chọn ngày giao dịch!');
            if (isNaN(amount) || amount <= 0) return alert('Vui lòng nhập số tiền hợp lệ!');
            if (!reason) return alert('Vui lòng nhập nội dung!');

            const [yyyy, mm, dd] = rawDate.split('-');
            modal.classList.remove('show');
            setTimeout(() => modal.remove(), 250);

            executeAPI('fund_add', {
                type: type, amount: amount, reason: reason, status: 'Pending', time: `${dd}-${mm}-${yyyy}`, shop: shopCode
            }, reloadFn);
        };
    };

    const showDetailModal = (t, shopCode) => {
        const old = document.getElementById('qst-nv-detail-modal');
        if (old) old.remove();

        const isThu = t.type === 'Thu';
        const colorMain = isThu ? '#10b981' : '#ef4444';
        const statusHtml = t.status === 'Approved'
            ? `<span style="color:#10b981;">✅ Đã duyệt</span>`
            : `<span style="color:#ef4444;">⏳ Chờ quản lý duyệt</span>`;

        const html = `
            <div class="qst-nv-modal-overlay" id="qst-nv-detail-modal">
                <div class="qst-nv-modal-box" style="padding:0;">
                    <div style="background:rgba(0,0,0,0.3); padding:15px 20px; border-bottom:1px solid rgba(255,255,255,0.05); display:flex; justify-content:space-between; align-items:center;">
                        <b style="color:#38bdf8; font-size:16px;">Chi Tiết Thu/Chi ${shopCode && shopCode !== 'CHUNG' ? `(Kho ${escapeHtml(shopCode)})` : ''}</b>
                        <button id="qst-ndet-close" style="background:none; border:none; color:#fff; font-size:18px; cursor:pointer;">✕</button>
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
        document.getElementById('qst-nv-wrapper').insertAdjacentHTML('beforeend', html);
        const modal = document.getElementById('qst-nv-detail-modal');
        setTimeout(() => modal.classList.add('show'), 10);
        const close = () => { modal.classList.remove('show'); setTimeout(() => modal.remove(), 250); };
        document.getElementById('qst-ndet-close').onclick = close;
        modal.onclick = (e) => { if (e.target === modal) close(); };
    };

    const renderNvFund = (keeper, trans, employees, userKhoFromServer, reloadFn) => {
        EMPLOYEES_LIST = Array.isArray(employees) ? employees : [];
        const currentUser = window.GLOBAL_AUTH.currentUserData;

        // Lấy Kho từ server (nếu localStorage chưa có thì tự dò trong employees và cập nhật luôn)
        let resolvedKho = userKhoFromServer || currentUser.kho;
        if (!resolvedKho && EMPLOYEES_LIST.length > 0) {
            const me = EMPLOYEES_LIST.find(e => String(e.u).trim().toLowerCase() === String(currentUser.user).trim().toLowerCase());
            if (me && me.s) resolvedKho = me.s;
        }
        if (resolvedKho && !currentUser.kho) {
            currentUser.kho = resolvedKho;
            try { localStorage.setItem('tgdd_guest_account_v2', JSON.stringify(currentUser)); } catch (e) {}
        }

        const myShop = String(resolvedKho || 'CHUNG').trim();
        const body = document.getElementById('qst-nv-body');

        let keeperObj = {};
        if (keeper) {
            const kStr = String(keeper).trim();
            if (kStr.startsWith('{')) {
                try { keeperObj = JSON.parse(kStr); } catch (e) { keeperObj[myShop] = kStr; }
            } else { keeperObj[myShop] = kStr; }
        }

        // Tìm đúng key kho (không phân biệt hoa thường/khoảng trắng)
        const keeperKey = Object.keys(keeperObj).find(k => String(k).trim().toLowerCase() === myShop.toLowerCase());
        const currentKeeper = keeperKey ? keeperObj[keeperKey] : '';
        const isKeeper = checkIsKeeper(currentKeeper, currentUser.user);

        let balance = 0;
        const myTrans = [];
        trans.forEach(t => {
            const tShop = String(t.shop || '').trim();
            if (!tShop || tShop.toLowerCase() === myShop.toLowerCase()) {
                myTrans.push(t);
                if (t.status === 'Approved') {
                    balance += (t.type === 'Thu' ? 1 : -1) * parseInt(t.amount || 0, 10);
                }
            }
        });

        const listHtml = myTrans.length === 0
            ? `<div style="padding:20px; text-align:center; color:#94a3b8; border:1px dashed rgba(255,255,255,0.1); border-radius:8px;">Chưa có phát sinh thu/chi nào.</div>`
            : myTrans.slice().reverse().map(t => {
                const isThu = t.type === 'Thu';
                const isPending = t.status === 'Pending';
                const canDelete = isKeeper && isPending && String(t.user).trim().toLowerCase() === String(currentUser.user).trim().toLowerCase();

                let actionsHtml = isPending ? `<span class="qst-nv-badge-pending">⏳ Chờ duyệt</span>` : '';
                if (canDelete) {
                    actionsHtml += `<button class="qst-nv-btn-action qst-nv-act-del" data-id="${escapeHtml(t.id)}" style="background:#ef4444;">Xóa</button>`;
                }

                return `
                    <div class="qst-nv-item" data-id="${escapeHtml(t.id)}">
                        <div class="qst-nv-row-1">
                            <div class="qst-nv-time">📅 ${escapeHtml(t.time)}</div>
                            <div class="qst-nv-action-wrap" style="display:flex; gap:5px; align-items:center;">${actionsHtml}</div>
                        </div>
                        <div class="qst-nv-row-2">
                            <div class="qst-nv-icon ${isThu ? 'qst-nv-icon-thu' : 'qst-nv-icon-chi'}">${isThu ? '↓' : '↑'}</div>
                            <div class="qst-nv-reason" style="min-width:0;" title="${escapeHtml(t.reason)}">${escapeHtml(t.reason)}</div>
                            <div class="qst-nv-user" style="max-width:none; overflow:visible; text-overflow:clip; flex-shrink:0; white-space:nowrap;" title="${escapeHtml(getEmpDisplayName(t.user))}">👤 ${escapeHtml(getCreatorNameOnly(t.user))}</div>
                            <div class="qst-nv-amount ${isThu ? 'qst-nv-text-thu' : 'qst-nv-text-chi'}">${isThu ? '+' : '-'}${formatVNĐ(t.amount)}</div>
                        </div>
                    </div>
                `;
            }).join('');

        body.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                <div class="qst-nv-sec-title" style="margin:0;">🏦 TỔNG QUAN QUỸ</div>
                <button id="qst-nv-refresh" class="qst-nv-btn-unlock">🔄 Làm mới</button>
            </div>
            <div class="qst-nv-fund-dash">
                <div class="qst-nv-card-main">
                    <div style="color:#94a3b8; font-size:14px; font-weight:bold; text-transform:uppercase;">Tổng Quỹ Hiện Tại ${myShop !== 'CHUNG' ? `(Kho ${escapeHtml(myShop)})` : ''}</div>
                    <div class="qst-nv-balance">${formatVNĐ(balance)}</div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:15px; border-top:1px dashed rgba(255,255,255,0.1); padding-top:15px;">
                        <span style="font-size:12px; color:#94a3b8;">Thủ quỹ:</span>
                        <span class="qst-nv-keeper-badge">👤 ${escapeHtml(currentKeeper || 'Chưa chỉ định')}</span>
                    </div>
                </div>
            </div>
            ${isKeeper ? `
                <div class="qst-nv-actions">
                    <button class="qst-nv-btn-thu" data-type="Thu">+ THU</button>
                    <button class="qst-nv-btn-chi" data-type="Chi">- CHI</button>
                </div>
            ` : ''}
            <div class="qst-nv-sec-title">📝 LỊCH SỬ THU CHI</div>
            <div class="qst-nv-list">${listHtml}</div>
        `;

        document.getElementById('qst-nv-refresh').onclick = reloadFn;

        body.querySelectorAll('.qst-nv-btn-thu, .qst-nv-btn-chi').forEach(btn => {
            btn.onclick = () => showTransactionModal(btn.getAttribute('data-type'), myShop, reloadFn);
        });

        body.querySelectorAll('.qst-nv-action-wrap').forEach(wrap => {
            wrap.onclick = (e) => {
                e.stopPropagation();
                if (e.target.classList.contains('qst-nv-act-del')) {
                    if (confirm('Xóa giao dịch này?')) executeAPI('fund_delete', { id: e.target.getAttribute('data-id') }, reloadFn);
                }
            };
        });

        body.querySelectorAll('.qst-nv-item').forEach(item => {
            item.onclick = () => {
                const tObj = myTrans.find(x => x.id === item.getAttribute('data-id'));
                if (tObj) showDetailModal(tObj, myShop);
            };
        });
    };

    const openApp = async () => {
        if (!QST_API_URL || QST_API_URL.includes('THAY_LINK_WEB_APP')) {
            return context.UI.showMsg('Chưa cấu hình API', 'Vui lòng dán link Web App GAS Quỹ Siêu Thị vào biến QST_API_URL!', 'error');
        }

        let wrapper = document.getElementById('qst-nv-wrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.id = 'qst-nv-wrapper';
            wrapper.innerHTML = `
                <div id="qst-nv-loading"><div class="qst-nv-spinner"></div><div id="qst-nv-load-text">Đang tải dữ liệu...</div></div>
                <div class="qst-nv-screen">
                    <div class="qst-nv-header">
                        <div class="qst-nv-title">💰 QUỸ SIÊU THỊ</div>
                        <div style="display:flex; align-items:center; gap:12px;">
                            <span id="qst-nv-user-lbl" style="color:#94a3b8; font-size:13px; font-weight:600;"></span>
                            <button id="qst-nv-close" class="qst-nv-close-btn">✕</button>
                        </div>
                    </div>
                    <div class="qst-nv-body" id="qst-nv-body"></div>
                </div>
            `;
            document.body.appendChild(wrapper);
            document.getElementById('qst-nv-close').onclick = () => wrapper.classList.remove('open');
        }

        const currentUser = window.GLOBAL_AUTH.currentUserData;
        document.getElementById('qst-nv-user-lbl').innerText = `👤 ${currentUser.name || currentUser.user}`;
        wrapper.classList.add('open');

        const loadData = async () => {
            const body = document.getElementById('qst-nv-body');
            body.innerHTML = `<div style="text-align:center; padding:30px;"><div class="qst-nv-spinner" style="margin:0 auto;"></div><br>Đang tải dữ liệu quỹ...</div>`;
            try {
                const json = await callFundAPI({ action: 'fund_get' });
                if (json.status !== 'success') throw new Error(json.msg || 'Lỗi tải dữ liệu');
                renderNvFund(json.keeper, json.trans || [], json.employees || [], json.userKho, loadData);
            } catch (e) {
                body.innerHTML = `<div style="color:#ef4444; text-align:center; padding:20px;">❌ ${escapeHtml(e.message)}</div>`;
            }
        };

        await loadData();
    };

    return {
        name: 'Quỹ Siêu Thị',
        bgColor: '#10b981',
        icon: `<svg viewBox="0 0 24 24"><path fill="white" d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>`,
        css: CSS,
        action: openApp
    };
});
