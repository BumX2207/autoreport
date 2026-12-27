(function(context) {
    // ⚠️ DÁN LINK WEB APP GAS RIÊNG CỦA TIỆN ÍCH QUẢN LÝ VI PHẠM VÀO ĐÂY:
    const VIPHAM_API_URL = 'https://script.google.com/macros/s/AKfycbwAiyT6l-tmdBCK1V-oq_it9BwItUuPS6yHJjQfQoSO8ws6DRzWlczJo2g9Y6PX4N6oaQ/exec';

    const userData = context && context.AUTH_STATE ? context.AUTH_STATE.userData : null;

    // Chỉ hiển thị khi đã đăng nhập và tài khoản có Boss (không rỗng)
    if (!userData || !userData.boss || String(userData.boss).trim() === '') {
        return null;
    }

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    };

    const parseVNDate = (dateStr) => {
        if (!dateStr) return null;
        const s = String(dateStr).trim();
        const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (dmy) {
            return {
                day: parseInt(dmy[1], 10),
                month: parseInt(dmy[2], 10),
                year: parseInt(dmy[3], 10),
                monthKey: `${String(dmy[2]).padStart(2, '0')}/${dmy[3]}`
            };
        }
        const ymd = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (ymd) {
            return {
                day: parseInt(ymd[3], 10),
                month: parseInt(ymd[2], 10),
                year: parseInt(ymd[1], 10),
                monthKey: `${ymd[2]}/${ymd[1]}`
            };
        }
        return null;
    };

    const getWeekIndex = (day) => {
        if (!day || day < 1) return 0;
        if (day <= 7) return 1;
        if (day <= 14) return 2;
        if (day <= 21) return 3;
        if (day <= 28) return 4;
        return 5;
    };

    const isRedCard = (typeStr) => {
        const t = String(typeStr || '').toLowerCase();
        return t.includes('đỏ') || t.includes('do') || t.includes('red');
    };

    const css = `
        #qlvp-overlay {
            display: none; position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 2147483655;
            background: rgba(5, 8, 18, 0.82); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
            justify-content: center; align-items: center; padding: 12px;
            padding-bottom: calc(12px + env(safe-area-inset-bottom)); box-sizing: border-box;
            font-family: Arial, sans-serif;
        }
        #qlvp-overlay.open { display: flex; }
        #qlvp-overlay * { box-sizing: border-box; }
        .qlvp-container {
            width: 100%; max-width: 1100px; max-height: 100%; min-height: 0;
            background: #0d1322; color: #e2e8f0;
            border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 16px;
            box-shadow: 0 25px 60px rgba(0, 0, 0, 0.7);
            display: flex; flex-direction: column; overflow: hidden;
        }
        .qlvp-header {
            flex-shrink: 0; display: flex; align-items: flex-start; justify-content: space-between;
            gap: 10px; padding: 14px 16px; background: #111827;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        .qlvp-header-main {
            flex: 1; min-width: 0; display: flex; align-items: center; justify-content: space-between;
            flex-wrap: wrap; gap: 10px 14px;
        }
        .qlvp-title-wrap { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-height: 32px; }
        .qlvp-title { font-size: 15px; font-weight: 800; letter-spacing: 0.4px; color: #f8fafc; text-transform: uppercase; }
        .qlvp-month-select {
            background: #1e293b; color: #f8fafc; border: 1px solid rgba(255, 255, 255, 0.18);
            border-radius: 8px; padding: 6px 10px; font-size: 12px; font-weight: bold; outline: none; cursor: pointer;
        }
        .qlvp-legend-wrap { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; font-size: 12px; color: #94a3b8; }
        .qlvp-legend-item { display: flex; align-items: center; gap: 6px; }
        .qlvp-swatch { width: 12px; height: 15px; border-radius: 3px; display: inline-block; }
        .qlvp-swatch.yellow { background: linear-gradient(180deg, #fde047, #eab308); border: 1px solid #fef08a; }
        .qlvp-swatch.red { background: linear-gradient(180deg, #f87171, #dc2626); border: 1px solid #fecaca; }
        .qlvp-note-hint { color: #38bdf8; font-size: 12px; }
        .qlvp-close-btn {
            flex-shrink: 0; background: rgba(255, 255, 255, 0.08); color: #cbd5e1; border: none;
            width: 32px; height: 32px; border-radius: 50%; font-size: 20px;
            cursor: pointer; display: flex; align-items: center; justify-content: center;
        }
        .qlvp-close-btn:hover { background: #ef4444; color: #fff; }
        .qlvp-body { flex: 1; min-height: 0; padding: 16px 20px 24px; overflow: auto; -webkit-overflow-scrolling: touch; }
        .qlvp-table-scroll { overflow-x: auto; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; background: #090d16; }
        .qlvp-table { width: 100%; min-width: 720px; border-collapse: collapse; }
        .qlvp-table th {
            background: #111827; color: #cbd5e1; font-size: 12px; font-weight: 700;
            padding: 12px 10px; text-align: center; border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        .qlvp-table th:first-child { text-align: left; padding-left: 16px; min-width: 220px; }
        .qlvp-th-sub { display: block; font-size: 10px; font-weight: 400; color: #64748b; margin-top: 2px; }
        .qlvp-table td {
            padding: 18px 10px; text-align: center; vertical-align: middle;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05); font-size: 13px; color: #f1f5f9;
        }
        .qlvp-table td:first-child { text-align: left; padding-left: 16px; font-weight: 700; }
        .qlvp-role-badge {
            display: inline-block; margin-left: 8px; padding: 2px 6px; border-radius: 4px;
            font-size: 10px; font-weight: 700; background: rgba(245, 158, 11, 0.15);
            color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.35);
        }
        .qlvp-total-num { font-size: 16px; font-weight: 800; line-height: 1.2; }
        .qlvp-total-num.zero { color: #475569; }
        .qlvp-total-num.warn { color: #facc15; }
        .qlvp-total-num.danger { color: #f87171; }
        .qlvp-mini-stats { display: flex; justify-content: center; gap: 6px; margin-top: 4px; font-size: 11px; color: #cbd5e1; }
        .qlvp-mini-stat { display: inline-flex; align-items: center; gap: 3px; }
        .qlvp-cards-cell { display: flex; justify-content: center; align-items: center; gap: 6px; flex-wrap: wrap; min-height: 28px; }
        .qlvp-card-btn {
            width: 18px; height: 25px; border-radius: 4px; border: 1px solid transparent;
            cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease; padding: 0;
        }
        .qlvp-card-btn:hover { transform: translateY(-2px) scale(1.08); }
        .qlvp-card-btn.yellow {
            background: linear-gradient(180deg, #fde047 0%, #eab308 100%);
            border-color: #fef08a; box-shadow: 0 0 10px rgba(234, 179, 8, 0.45);
        }
        .qlvp-card-btn.red {
            background: linear-gradient(180deg, #f87171 0%, #dc2626 100%);
            border-color: #fecaca; box-shadow: 0 0 10px rgba(220, 38, 38, 0.5);
        }
        .qlvp-dash { color: #475569; font-weight: bold; }
        .qlvp-state-box { text-align: center; padding: 40px 20px; color: #94a3b8; font-size: 14px; }

        /* Popup chi tiết vi phạm */
        #qlvp-detail-overlay {
            display: none; position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 2147483665;
            background: rgba(0, 0, 0, 0.65); backdrop-filter: blur(4px);
            justify-content: center; align-items: center; padding: 20px; box-sizing: border-box;
        }
        #qlvp-detail-overlay.open { display: flex; }
        #qlvp-detail-overlay * { box-sizing: border-box; }
        .qlvp-detail-box {
            width: 100%; max-width: 400px; background: #1e293b; color: #f8fafc;
            border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 16px;
            padding: 22px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
        }
        .qlvp-detail-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
        .qlvp-detail-badge { padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 800; }
        .qlvp-detail-badge.yellow { background: rgba(234, 179, 8, 0.2); color: #fde047; border: 1px solid #eab308; }
        .qlvp-detail-badge.red { background: rgba(220, 38, 38, 0.2); color: #fca5a5; border: 1px solid #dc2626; }
        .qlvp-detail-row { padding: 8px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.08); font-size: 13px; }
        .qlvp-detail-label { color: #94a3b8; font-size: 11px; display: block; margin-bottom: 2px; }
        .qlvp-detail-val { color: #f8fafc; font-weight: 600; word-break: break-word; }
        .qlvp-file-link {
            display: inline-block; margin-top: 4px; padding: 6px 12px; border-radius: 8px;
            background: #2563eb; color: #fff; text-decoration: none; font-size: 12px; font-weight: bold;
        }
        .qlvp-file-link:hover { background: #1d4ed8; }
        .qlvp-detail-close {
            width: 100%; margin-top: 16px; padding: 10px; border-radius: 10px; border: none;
            background: #334155; color: #fff; font-weight: bold; cursor: pointer; font-size: 13px;
        }
        .qlvp-detail-close:hover { background: #475569; }
    `;

    const ensureModals = () => {
        if (!document.getElementById('qlvp-overlay')) {
            const overlay = document.createElement('div');
            overlay.id = 'qlvp-overlay';
            overlay.innerHTML = `
                <div class="qlvp-container">
                    <div class="qlvp-header">
                        <div class="qlvp-header-main">
                            <div class="qlvp-title-wrap">
                                <span class="qlvp-title">BẢNG TỔNG HỢP VI PHẠM</span>
                                <select id="qlvp-month-filter" class="qlvp-month-select" style="display:none;"></select>
                            </div>
                            <div class="qlvp-legend-wrap">
                                <span class="qlvp-legend-item"><span class="qlvp-swatch yellow"></span> Thẻ vàng</span>
                                <span class="qlvp-legend-item"><span class="qlvp-swatch red"></span> Thẻ đỏ</span>
                                <span class="qlvp-note-hint">(Bấm vào thẻ để xem chi tiết)</span>
                            </div>
                        </div>
                        <button id="qlvp-btn-close" class="qlvp-close-btn">×</button>
                    </div>
                    <div class="qlvp-body" id="qlvp-body"></div>
                </div>
            `;
            document.body.appendChild(overlay);
            document.getElementById('qlvp-btn-close').onclick = () => overlay.classList.remove('open');
            overlay.onclick = (e) => { if (e.target === overlay) overlay.classList.remove('open'); };
        }

        if (!document.getElementById('qlvp-detail-overlay')) {
            const detail = document.createElement('div');
            detail.id = 'qlvp-detail-overlay';
            detail.innerHTML = `<div class="qlvp-detail-box" id="qlvp-detail-box"></div>`;
            document.body.appendChild(detail);
            detail.onclick = (e) => { if (e.target === detail) detail.classList.remove('open'); };
        }
    };

    const showDetailModal = (item) => {
        const detailOverlay = document.getElementById('qlvp-detail-overlay');
        const detailBox = document.getElementById('qlvp-detail-box');
        const red = isRedCard(item.type);

        const fileHtml = item.fileUrl
            ? `<a class="qlvp-file-link" href="${escapeHtml(item.fileUrl)}" target="_blank" rel="noopener noreferrer">📎 Xem file đính kèm</a>`
            : `<span style="color:#64748b;">Không có file đính kèm</span>`;

        detailBox.innerHTML = `
            <div class="qlvp-detail-head">
                <strong style="font-size:15px;">Chi tiết lỗi vi phạm</strong>
                <span class="qlvp-detail-badge ${red ? 'red' : 'yellow'}">${escapeHtml(item.type || (red ? 'Thẻ đỏ' : 'Thẻ vàng'))}</span>
            </div>
            <div class="qlvp-detail-row">
                <span class="qlvp-detail-label">Ngày tháng</span>
                <span class="qlvp-detail-val">${escapeHtml(item.date || '---')}</span>
            </div>
            <div class="qlvp-detail-row">
                <span class="qlvp-detail-label">Nhân viên</span>
                <span class="qlvp-detail-val">${escapeHtml(item.employee || `${userData.user} - ${userData.name}`)}</span>
            </div>
            <div class="qlvp-detail-row">
                <span class="qlvp-detail-label">Nội dung vi phạm</span>
                <span class="qlvp-detail-val">${escapeHtml(item.content || 'Không có mô tả')}</span>
            </div>
            <div class="qlvp-detail-row" style="border-bottom:none;">
                <span class="qlvp-detail-label">File đính kèm</span>
                <div>${fileHtml}</div>
            </div>
            <button id="qlvp-detail-close-btn" class="qlvp-detail-close">Đóng</button>
        `;
        document.getElementById('qlvp-detail-close-btn').onclick = () => detailOverlay.classList.remove('open');
        detailOverlay.classList.add('open');
    };

    const renderTable = (allViolations, selectedMonth) => {
        const body = document.getElementById('qlvp-body');
        const filtered = selectedMonth === 'ALL'
            ? allViolations
            : allViolations.filter(v => {
                const p = parseVNDate(v.date);
                return p && p.monthKey === selectedMonth;
            });

        const weeks = { 1: [], 2: [], 3: [], 4: [], 5: [] };
        let yellowCount = 0;
        let redCount = 0;

        filtered.forEach(v => {
            const p = parseVNDate(v.date);
            const w = p ? getWeekIndex(p.day) : 1;
            if (weeks[w]) weeks[w].push(v);
            if (isRedCard(v.type)) redCount++;
            else yellowCount++;
        });

        const total = filtered.length;
        const totalClass = total === 0 ? 'zero' : (redCount > 0 ? 'danger' : 'warn');
        const roleBadge = userData.role && String(userData.role).trim().toUpperCase() === 'PG'
            ? `<span class="qlvp-role-badge">PG</span>` : '';

        const miniHtml = total > 0 ? `
            <div class="qlvp-mini-stats">
                ${yellowCount > 0 ? `<span class="qlvp-mini-stat">${yellowCount}<span class="qlvp-swatch yellow" style="width:9px;height:11px;"></span></span>` : ''}
                ${redCount > 0 ? `<span class="qlvp-mini-stat">${redCount}<span class="qlvp-swatch red" style="width:9px;height:11px;"></span></span>` : ''}
            </div>` : '';

        const renderWeekCell = (list) => {
            if (!list || list.length === 0) return `<span class="qlvp-dash">-</span>`;
            return `<div class="qlvp-cards-cell">
                ${list.map(item => {
                    const idx = filtered.indexOf(item);
                    const cls = isRedCard(item.type) ? 'red' : 'yellow';
                    return `<button type="button" class="qlvp-card-btn ${cls}" data-idx="${idx}" title="${escapeHtml(item.date + ' - ' + item.content)}"></button>`;
                }).join('')}
            </div>`;
        };

        body.innerHTML = `
            <div class="qlvp-table-scroll">
                <table class="qlvp-table">
                    <thead>
                        <tr>
                            <th>Họ tên</th>
                            <th>Tổng vi phạm</th>
                            <th>Tuần 1 <span class="qlvp-th-sub">(Ngày 1–7)</span></th>
                            <th>Tuần 2 <span class="qlvp-th-sub">(Ngày 8–14)</span></th>
                            <th>Tuần 3 <span class="qlvp-th-sub">(Ngày 15–21)</span></th>
                            <th>Tuần 4 <span class="qlvp-th-sub">(Ngày 22–28)</span></th>
                            <th>Tuần 5 <span class="qlvp-th-sub">(Ngày 29–31)</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>${escapeHtml(userData.user)} - ${escapeHtml(userData.name)}${roleBadge}</td>
                            <td>
                                <div class="qlvp-total-num ${totalClass}">${total}</div>
                                ${miniHtml}
                            </td>
                            <td>${renderWeekCell(weeks[1])}</td>
                            <td>${renderWeekCell(weeks[2])}</td>
                            <td>${renderWeekCell(weeks[3])}</td>
                            <td>${renderWeekCell(weeks[4])}</td>
                            <td>${renderWeekCell(weeks[5])}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;

        body.querySelectorAll('.qlvp-card-btn').forEach(btn => {
            btn.onclick = () => {
                const idx = parseInt(btn.getAttribute('data-idx'), 10);
                if (!isNaN(idx) && filtered[idx]) showDetailModal(filtered[idx]);
            };
        });
    };

    return {
        name: 'Quản lý vi phạm',
        bgColor: '#e11d48',
        icon: `<svg viewBox="0 0 24 24"><path d="M12 2L1 21h22L12 2zm1 14h-2v-2h2v2zm0-4h-2V8h2v4z"/></svg>`,
        css: css,
        action: async () => {
            const currentUser = window.GLOBAL_AUTH && window.GLOBAL_AUTH.currentUserData;
            if (!currentUser || !currentUser.boss) {
                return context.UI.showMsg('Thông báo', 'Tiện ích này chỉ dành cho nhân viên có quản lý!', 'error');
            }

            if (!VIPHAM_API_URL || VIPHAM_API_URL.includes('THAY_LINK_WEB_APP')) {
                return context.UI.showMsg('Chưa cấu hình API', 'Vui lòng dán link Web App GAS mới vào biến VIPHAM_API_URL trong file quan-ly-vi-pham.js!', 'error');
            }

            ensureModals();
            const overlay = document.getElementById('qlvp-overlay');
            const body = document.getElementById('qlvp-body');
            const monthSelect = document.getElementById('qlvp-month-filter');

            monthSelect.style.display = 'none';
            body.innerHTML = `<div class="qlvp-state-box">⏳ Đang tải dữ liệu ...</div>`;
            overlay.classList.add('open');

            try {
                const res = await fetch(VIPHAM_API_URL, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'get_violations', user: currentUser.user })
                });
                const json = JSON.parse(await res.text());

                if (json.status !== 'success') {
                    body.innerHTML = `<div class="qlvp-state-box" style="color:#f87171;">❌ ${escapeHtml(json.message || 'Lỗi tải dữ liệu')}</div>`;
                    return;
                }

                const violations = Array.isArray(json.violations) ? json.violations : [];
                const monthSet = new Set();
                violations.forEach(v => {
                    const p = parseVNDate(v.date);
                    if (p) monthSet.add(p.monthKey);
                });

                const sortedMonths = Array.from(monthSet).sort((a, b) => {
                    const [mA, yA] = a.split('/').map(Number);
                    const [mB, yB] = b.split('/').map(Number);
                    return (yB * 100 + mB) - (yA * 100 + mA);
                });

                const now = new Date();
                const currentMonthKey = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
                const defaultMonth = sortedMonths.length > 0 ? sortedMonths[0] : currentMonthKey;

                let optionsHtml = `<option value="ALL">Tất cả thời gian</option>`;
                if (!sortedMonths.includes(currentMonthKey)) {
                    optionsHtml += `<option value="${currentMonthKey}">Tháng ${currentMonthKey}</option>`;
                }
                sortedMonths.forEach(mk => {
                    optionsHtml += `<option value="${mk}">Tháng ${mk}</option>`;
                });

                monthSelect.innerHTML = optionsHtml;
                monthSelect.value = defaultMonth;
                monthSelect.style.display = 'inline-block';
                monthSelect.onchange = () => renderTable(violations, monthSelect.value);

                renderTable(violations, defaultMonth);
            } catch (err) {
                console.error(err);
                body.innerHTML = `<div class="qlvp-state-box" style="color:#f87171;">❌ Lỗi kết nối máy chủ!</div>`;
            }
        }
    };
});
