(function(context) {
    // ⚠️ DÁN LINK WEB APP GAS THỐNG KÊ BÀI TEST VÀO ĐÂY:
    const QUIZ_STATS_API_URL = 'https://script.google.com/macros/s/AKfycbyGF4BbgLsZUeXT8-y-uwx89vq1qrFNvZ0Izjm0tH5rrBHdfp7wHNnbVCDzSb_0GBnQ/exec';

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
            localCfg: localCfg
        };
    };

    // Chỉ hiển thị cho tài khoản Boss
    if (!getBossContext()) return null;

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    };

    const showAlert = (title, msg) => {
        if (context && context.UI && typeof context.UI.showMsg === 'function') {
            context.UI.showMsg(title, msg, 'error');
        } else {
            alert(`${title}: ${msg}`);
        }
    };

    const CSS = `
        #qz-boss-wrapper { position:fixed; inset:0; background:rgba(15,23,42,0.95); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); z-index:2147483647; font-family:'Segoe UI', Arial, sans-serif; color:#f8fafc; display:none; justify-content:center; align-items:flex-start; padding:20px; }
        #qz-boss-wrapper.open { display:flex; }
        #qz-boss-wrapper * { box-sizing:border-box; }
        .qz-screen { display:flex; flex-direction:column; width:100%; max-width:980px; height:calc(100vh - 40px); background:rgba(30,41,59,0.75); border-radius:12px; border:1px solid rgba(255,255,255,0.1); overflow:hidden; box-shadow:0 15px 40px rgba(0,0,0,0.5); }
        .qz-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:15px 20px; background:rgba(15,23,42,0.85); border-bottom:1px solid rgba(255,255,255,0.1); gap:10px; }
        .qz-title { font-size:17px; font-weight:bold; color:#38bdf8; display:flex; align-items:center; gap:8px; }
        .qz-header-right { display:flex; align-items:center; gap:12px; }
        .qz-close-btn { background:rgba(255,255,255,0.1); border:none; color:#fff; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:14px; display:flex; justify-content:center; align-items:center; }
        .qz-close-btn:hover { background:#ef4444; }
        .qz-body { flex:1; overflow-y:auto; padding:20px; }
        .qz-top-bar { display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; gap:10px; flex-wrap:wrap; }
        .qz-sec-title { font-size:15px; font-weight:700; color:#FFD700; margin-bottom:12px; }
        .qz-btn-refresh { background:rgba(255,255,255,0.1); border:none; color:#38bdf8; padding:6px 12px; border-radius:6px; font-size:12px; cursor:pointer; font-weight:bold; }
        .qz-btn-refresh:hover { background:rgba(56,189,248,0.2); color:#fff; }
        .qz-spinner { border:4px solid rgba(255,255,255,0.1); border-top:4px solid #38bdf8; border-radius:50%; width:38px; height:38px; animation:qz-spin 1s linear infinite; margin:0 auto 12px; }
        @keyframes qz-spin { 100% { transform:rotate(360deg); } }

        .qz-leaderboard { display:flex; gap:12px; margin-bottom:22px; flex-wrap:wrap; }
        .qz-lb-card { flex:1; min-width:220px; border-radius:12px; padding:16px; text-align:center; border:1px solid; }
        .qz-lb-title { font-size:11px; text-transform:uppercase; font-weight:bold; margin-bottom:6px; }
        .qz-lb-name { font-size:15px; font-weight:bold; color:#fff; margin-bottom:4px; }
        .qz-lb-score { font-size:14px; color:#FFD700; font-weight:bold; }

        .qz-card { background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07); padding:15px; border-radius:10px; margin-bottom:10px; transition:0.2s; }
        .qz-card:hover { border-color:#38bdf8; background:rgba(56,189,248,0.05); }
        .qz-card-head { display:flex; justify-content:space-between; align-items:center; cursor:pointer; gap:10px; }
        .qz-card-detail { display:none; margin-top:14px; padding-top:14px; border-top:1px dashed rgba(255,255,255,0.18); font-size:13px; color:#cbd5e1; }
        .qz-table { width:100%; border-collapse:collapse; font-size:13px; margin-top:8px; }
        .qz-table th { background:rgba(56,189,248,0.1); color:#38bdf8; padding:8px; border:1px solid rgba(255,255,255,0.1); text-align:left; }
        .qz-table td { padding:8px; border:1px solid rgba(255,255,255,0.06); }
    `;

    const buildFallbackEmployees = (localCfg) => {
        if (!localCfg || !Array.isArray(localCfg.staffList)) return [];
        return localCfg.staffList
            .filter(st => !st.role || String(st.role).trim().toUpperCase() !== 'PG')
            .map(st => {
                const fullName = String(st.name || '').trim();
                const dash = fullName.indexOf('-');
                const u = dash !== -1 ? fullName.substring(0, dash).trim() : fullName;
                const fn = dash !== -1 ? fullName.substring(dash + 1).trim() : fullName;
                const sIdx = st.shopIdx || '1';
                const kho = String(localCfg[`shopCode${sIdx}`] || localCfg[`makho${sIdx}`] || '').trim();
                return { u, fn, s: kho, role: 'NV' };
            });
    };

    const getScoreColor = (scoreStr) => {
        const parts = String(scoreStr || '').split('/');
        if (parts.length === 2) {
            const pct = parseFloat(parts[0]) / parseFloat(parts[1]);
            if (isFinite(pct)) return pct >= 0.8 ? '#10b981' : (pct >= 0.5 ? '#f59e0b' : '#ef4444');
        }
        return '#fff';
    };

    const renderQuizUI = (employees, quizData, reloadFn) => {
        const body = document.getElementById('qz-boss-body');
        const nvList = (employees || []).filter(e => !e.role || String(e.role).toUpperCase() === 'NV');

        if (nvList.length === 0) {
            body.innerHTML = `<div style="text-align:center; padding:30px; color:#94a3b8;">Chưa có nhân viên nào (Role: NV) được khai báo.</div>`;
            return;
        }

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1;
        const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek).getTime();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

        const todayStats = [];
        const weeklyCounts = {};
        const monthlyCounts = {};
        let detailHtml = '';

        nvList.forEach((nv, idx) => {
            const dispName = nv.fn ? `${nv.fn} - ${nv.u}` : nv.u;
            const rawHistory = quizData[nv.u];
            let historyArr = [];

            if (Array.isArray(rawHistory)) {
                historyArr = rawHistory;
            } else if (rawHistory) {
                try { historyArr = JSON.parse(rawHistory); } catch (e) { historyArr = []; }
            }

            let todayTests = [];
            let weekCount = 0;
            let monthCount = 0;
            let historyHtml = '';

            if (historyArr.length === 0) {
                historyHtml = `<div style="color:#94a3b8; font-size:13px; text-align:center; padding:10px;">Nhân viên này chưa làm bài test nào.</div>`;
            } else {
                historyArr.sort((a, b) => (Number(b.time) || 0) - (Number(a.time) || 0));

                historyHtml = `
                    <table class="qz-table">
                        <tr>
                            <th>Thời gian</th>
                            <th>Tên bài test</th>
                            <th style="text-align:center;">Điểm</th>
                        </tr>
                        ${historyArr.map(h => {
                            const tNum = Number(h.time) || 0;
                            if (tNum >= startOfToday) todayTests.push(h);
                            if (tNum >= startOfWeek) weekCount++;
                            if (tNum >= startOfMonth) monthCount++;

                            const d = new Date(tNum);
                            const timeStr = isNaN(d.getTime()) ? '---' : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
                            const color = getScoreColor(h.score);

                            return `
                                <tr>
                                    <td style="color:#cbd5e1;">${escapeHtml(timeStr)}</td>
                                    <td style="color:#fff;">${escapeHtml(h.quizName || 'Bài test')}</td>
                                    <td style="text-align:center; font-weight:bold; color:${color};">${escapeHtml(h.score)}</td>
                                </tr>
                            `;
                        }).join('')}
                    </table>
                `;
            }

            if (todayTests.length > 0) {
                const formattedScores = todayTests.map(t => {
                    const c = getScoreColor(t.score);
                    return `<span style="color:${c}; font-weight:bold;">${escapeHtml(t.score)}</span>`;
                }).join(' , ');
                todayStats.push({ name: dispName, count: todayTests.length, scores: formattedScores });
            }

            if (weekCount > 0) weeklyCounts[nv.u] = { name: dispName, count: weekCount };
            if (monthCount > 0) monthlyCounts[nv.u] = { name: dispName, count: monthCount };

            const totalTests = historyArr.length;
            let lastTestStr = 'Chưa làm test';
            if (totalTests > 0) {
                const ld = new Date(Number(historyArr[0].time) || 0);
                if (!isNaN(ld.getTime())) {
                    lastTestStr = `${String(ld.getDate()).padStart(2, '0')}/${String(ld.getMonth() + 1).padStart(2, '0')} ${String(ld.getHours()).padStart(2, '0')}:${String(ld.getMinutes()).padStart(2, '0')}`;
                }
            }

            const detailId = `qz-det-${idx}`;
            detailHtml += `
                <div class="qz-card">
                    <div class="qz-card-head" data-target="${detailId}">
                        <div>
                            <b style="color:#38bdf8;">👤 ${escapeHtml(dispName)}</b>
                            <div style="font-size:12px; color:#94a3b8; margin-top:4px;">
                                Kho: ${escapeHtml(nv.s || 'N/A')} | Đã thi: <b style="color:#FFD700;">${totalTests} bài</b> | Gần nhất: ${escapeHtml(lastTestStr)}
                            </div>
                        </div>
                        <span style="font-size:12px; color:#FFD700; flex-shrink:0;">▼ Xem lịch sử</span>
                    </div>
                    <div class="qz-card-detail" id="${detailId}">${historyHtml}</div>
                </div>
            `;
        });

        const topWeek = Object.values(weeklyCounts).sort((a, b) => b.count - a.count)[0];
        const topMonth = Object.values(monthlyCounts).sort((a, b) => b.count - a.count)[0];

        const todayTableHtml = todayStats.length > 0
            ? `
                <table class="qz-table">
                    <tr>
                        <th>Nhân viên</th>
                        <th style="text-align:center;">Số lần test</th>
                        <th>Các mức điểm</th>
                    </tr>
                    ${todayStats.sort((a, b) => b.count - a.count).map(ts => `
                        <tr>
                            <td style="color:#fff;">👤 ${escapeHtml(ts.name)}</td>
                            <td style="text-align:center; color:#FFD700; font-weight:bold;">${ts.count}</td>
                            <td>${ts.scores}</td>
                        </tr>
                    `).join('')}
                </table>
            `
            : `<div style="color:#94a3b8; font-size:13px; font-style:italic;">Chưa có ai tham gia làm bài test trong hôm nay.</div>`;

        body.innerHTML = `
            <div class="qz-top-bar">
                <div class="qz-sec-title" style="margin:0;">🏆 TOP CHĂM CHỈ</div>
                <button id="qz-btn-refresh" class="qz-btn-refresh">🔄 Làm mới</button>
            </div>

            <div class="qz-leaderboard">
                <div class="qz-lb-card" style="border-color:#f59e0b; background:linear-gradient(180deg, rgba(245,158,11,0.15) 0%, rgba(0,0,0,0.2) 100%);">
                    <div class="qz-lb-title" style="color:#f59e0b;">🔥 Làm bài test nhiều nhất trong tuần</div>
                    <div class="qz-lb-name">${escapeHtml(topWeek ? topWeek.name : '---')}</div>
                    <div class="qz-lb-score">${topWeek ? topWeek.count + ' bài' : '0 bài'}</div>
                </div>
                <div class="qz-lb-card" style="border-color:#10b981; background:linear-gradient(180deg, rgba(16,185,129,0.15) 0%, rgba(0,0,0,0.2) 100%);">
                    <div class="qz-lb-title" style="color:#10b981;">🌟 Làm bài test nhiều nhất trong tháng</div>
                    <div class="qz-lb-name">${escapeHtml(topMonth ? topMonth.name : '---')}</div>
                    <div class="qz-lb-score">${topMonth ? topMonth.count + ' bài' : '0 bài'}</div>
                </div>
            </div>

            <div class="qz-sec-title">📊 THỐNG KÊ HÔM NAY</div>
            <div class="qz-card" style="border-color:#38bdf8; background:rgba(56,189,248,0.05); margin-bottom:24px;">
                <div style="margin-bottom:10px;">
                    <b style="color:#fff;">Hôm nay có <span style="color:#FFD700; font-size:16px;">${todayStats.length}</span> nhân viên làm bài test.</b>
                </div>
                ${todayTableHtml}
            </div>

            <div class="qz-sec-title">📋 LỊCH SỬ CHI TIẾT TỪNG NHÂN VIÊN</div>
            <div>${detailHtml}</div>
        `;

        document.getElementById('qz-btn-refresh').onclick = reloadFn;
        body.querySelectorAll('.qz-card-head').forEach(head => {
            head.onclick = () => {
                const target = document.getElementById(head.getAttribute('data-target'));
                if (target) target.style.display = target.style.display === 'block' ? 'none' : 'block';
            };
        });
    };

    const openApp = async () => {
        if (!QUIZ_STATS_API_URL || QUIZ_STATS_API_URL.includes('THAY_LINK_WEB_APP')) {
            return showAlert('Chưa cấu hình API', 'Vui lòng dán link Web App GAS Thống kê bài test vào biến QUIZ_STATS_API_URL!');
        }

        const auth = getBossContext();
        if (!auth) {
            return showAlert('Thông báo', 'Tính năng này chỉ dành cho tài khoản Quản lý (Boss)!');
        }

        let wrapper = document.getElementById('qz-boss-wrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.id = 'qz-boss-wrapper';
            wrapper.innerHTML = `
                <div class="qz-screen">
                    <div class="qz-header">
                        <div class="qz-title">📝 THỐNG KÊ BÀI TEST NHÂN VIÊN</div>
                        <div class="qz-header-right">
                            <span id="qz-boss-user-lbl" style="color:#94a3b8; font-size:13px; font-weight:600;"></span>
                            <button id="qz-boss-close" class="qz-close-btn">✕</button>
                        </div>
                    </div>
                    <div class="qz-body" id="qz-boss-body"></div>
                </div>
            `;
            document.body.appendChild(wrapper);
            document.getElementById('qz-boss-close').onclick = () => wrapper.classList.remove('open');
        }

        document.getElementById('qz-boss-user-lbl').innerText = `👤 ${auth.displayName}`;
        wrapper.classList.add('open');

        const loadData = async () => {
            const body = document.getElementById('qz-boss-body');
            body.innerHTML = `<div style="text-align:center; padding:40px;"><div class="qz-spinner"></div><div style="color:#94a3b8;">Đang tải dữ liệu bài test...</div></div>`;

            try {
                const fallbackEmployees = buildFallbackEmployees(auth.localCfg);
                const res = await fetch(QUIZ_STATS_API_URL, {
                    method: 'POST',
                    body: JSON.stringify({
                        action: 'get_quiz_stats',
                        actorUser: auth.actorUser,
                        fallbackEmployees: fallbackEmployees
                    })
                });
                const text = await res.text();
                if (text && text.trim().startsWith('<')) {
                    throw new Error('Link API GAS chưa cấp quyền "Bất kỳ ai (Anyone)" hoặc sai đường dẫn!');
                }
                const json = JSON.parse(text);
                if (json.status !== 'success') {
                    throw new Error(json.msg || 'Lỗi tải dữ liệu bài test');
                }
                const empList = (json.employees && json.employees.length > 0) ? json.employees : fallbackEmployees;
                renderQuizUI(empList, json.data || {}, loadData);
            } catch (err) {
                body.innerHTML = `<div style="color:#ef4444; text-align:center; padding:25px;">❌ ${escapeHtml(err.message)}</div>`;
            }
        };

        await loadData();
    };

    return {
        name: 'Thống kê Bài Test',
        bgColor: '#7c3aed',
        icon: `<svg viewBox="0 0 24 24"><path fill="white" d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2zm0-4H7V7h10v2zm-4 8H7v-2h6v2z"/></svg>`,
        css: CSS,
        action: openApp
    };
});
