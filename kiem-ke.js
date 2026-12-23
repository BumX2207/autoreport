/*
   MODULE: TẠO QR CODE HÀNG LOẠT TỪ EXCEL
   - Giao diện toàn trang 100%, chia 2 cột (Trái dưới: QR Code | Phải: Thông tin & Điều khiển)
   - Tự nhận diện Mẫu 1 (masanpham, tensanpham, soluong) & Mẫu 2 (C: Mã SP, D: Tên SP, E: IMEI, F: Trạng thái)
*/
((context) => {
    const { UI } = context;

    const MY_CSS = `
        #qrb-wrapper { display:none; position:fixed; inset:0; width:100%; height:100%; background:#07090e; z-index:2147483647; font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif; color:#cbd5e1; }
        #qrb-wrapper.open { display:flex; flex-direction:column; }
        #qrb-wrapper * { box-sizing:border-box; }

        /* HEADER */
        .qrb-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:12px 20px; background:#0b0e17; border-bottom:1px solid #1b2234; gap:10px; flex-wrap:wrap; }
        .qrb-brand { display:flex; align-items:center; gap:10px; }
        .qrb-brand-icon { width:36px; height:36px; border-radius:10px; background:linear-gradient(135deg,#00f2fe,#2563eb,#9d4edd); display:flex; align-items:center; justify-content:center; font-size:18px; box-shadow:0 0 18px rgba(0,242,254,0.35); border:1px solid rgba(0,242,254,0.35); }
        .qrb-title { font-size:17px; font-weight:800; color:#fff; letter-spacing:0.3px; }
        .qrb-title span { background:linear-gradient(90deg,#00f2fe,#9d4edd,#f72585); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }
        .qrb-header-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
        .qrb-btn-sample { padding:7px 12px; border-radius:9px; background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.35); color:#10b981; font-size:12px; font-weight:700; cursor:pointer; transition:0.2s; }
        .qrb-btn-sample:hover { background:rgba(16,185,129,0.25); color:#fff; }
        .qrb-close { width:34px; height:34px; border-radius:10px; background:#0f1420; border:1px solid #1b2234; color:#94a3b8; font-size:16px; cursor:pointer; transition:0.2s; }
        .qrb-close:hover { background:rgba(247,37,133,0.18); border-color:#f72585; color:#fff; }

        /* MAIN SPLIT LAYOUT */
        .qrb-main { flex:1; min-height:0; display:grid; grid-template-columns:42% 58%; width:100%; height:100%; overflow:hidden; }
        @media(max-width:860px) {
            .qrb-main { grid-template-columns:1fr; grid-template-rows:auto 1fr; overflow-y:auto; }
        }

        /* LEFT PANE: KHUNG QR ĐẶT THẤP PHÍA DƯỚI */
        .qrb-left {
            display:flex; flex-direction:column; justify-content:flex-end; align-items:center;
            padding:20px 24px 38px 24px;
            background:radial-gradient(circle at 30% 80%, rgba(0,242,254,0.08), transparent 60%), #07090e;
            border-right:1px solid #1b2234;
            min-height:0;
        }
        @media(max-width:860px) {
            .qrb-left { border-right:none; border-bottom:1px solid #1b2234; padding:18px 16px 24px 16px; order:2; }
            .qrb-right { order:1; }
        }

        .qrb-qr-stage {
            width:100%; display:flex; flex-direction:column; align-items:center; justify-content:center;
            background:#ffffff; border-radius:20px; padding:26px 20px 20px 20px;
            box-shadow:0 20px 55px rgba(0,0,0,0.65), 0 0 28px rgba(0,242,254,0.16);
            border:3px solid rgba(0,242,254,0.45);
            touch-action:pan-y;
        }
        .qrb-qr-canvas-wrap { display:flex; justify-content:center; align-items:center; min-height:240px; width:100%; }
        #qrb-canvas { width:260px; height:260px; object-fit:contain; image-rendering:pixelated; display:none; }
        .qrb-qr-placeholder { color:#64748b; font-size:14px; font-weight:700; text-align:center; padding:30px 15px; line-height:1.5; }
        .qrb-code-text-box {
            margin-top:14px; width:100%; padding:10px 14px; border-radius:10px;
            background:#f1f5f9; border:1px solid #cbd5e1; color:#0f172a;
            font-family:monospace; font-size:17px; font-weight:900; text-align:center;
            word-break:break-all; letter-spacing:0.6px; display:none;
        }
        .qrb-qr-sub-actions { display:flex; gap:8px; margin-top:12px; width:100%; }
        .qrb-mini-btn { flex:1; padding:9px; border-radius:10px; border:1px solid #1b2234; background:#0f1420; color:#94a3b8; font-size:12px; font-weight:700; cursor:pointer; transition:0.2s; }
        .qrb-mini-btn:hover { border-color:#00f2fe; color:#00f2fe; }

        /* RIGHT PANE: UPLOAD + OPTIONS + THÔNG TIN + NÚT TRƯỚC/SAU */
        .qrb-right {
            display:flex; flex-direction:column; justify-content:space-between;
            padding:18px 22px; overflow-y:auto; min-height:0; gap:14px;
            background:#090c14;
        }

        .qrb-card { background:#0f1420; border:1px solid #1b2234; border-radius:14px; padding:16px; }
        .qrb-card-title { font-size:12px; font-weight:800; color:#00f2fe; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }

        .qrb-upload-label {
            display:flex; align-items:center; justify-content:center; gap:10px;
            width:100%; padding:13px; border:2px dashed #1b2234; border-radius:12px;
            background:#07090e; color:#cbd5e1; font-size:13px; font-weight:700; cursor:pointer; transition:0.2s;
        }
        .qrb-upload-label:hover { border-color:#00f2fe; color:#00f2fe; background:rgba(0,242,254,0.04); }

        .qrb-file-badge { display:inline-block; padding:4px 10px; border-radius:20px; font-size:11px; font-weight:700; background:rgba(0,242,254,0.12); color:#00f2fe; border:1px solid rgba(0,242,254,0.3); }

        .qrb-options-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:12px; align-items:center; }
        @media(max-width:600px) { .qrb-options-grid { grid-template-columns:1fr; } }

        .qrb-checkbox-wrap {
            display:flex; align-items:center; gap:10px; padding:10px 12px;
            border-radius:10px; border:1px solid #1b2234; background:#07090e; cursor:pointer; user-select:none;
        }
        .qrb-checkbox-wrap input { width:17px; height:17px; accent-color:#00f2fe; cursor:pointer; }

        .qrb-select, .qrb-input {
            width:100%; padding:10px 12px; border-radius:10px; border:1px solid #1b2234;
            background:#07090e; color:#f1f5f9; font-size:13px; outline:none; font-family:inherit;
        }
        .qrb-select:focus, .qrb-input:focus { border-color:#00f2fe; }

        .qrb-btn-start {
            width:100%; margin-top:12px; padding:12px; border-radius:11px; border:none;
            background:linear-gradient(90deg,#00f2fe,#2563eb); color:#07090e;
            font-weight:900; font-size:14px; cursor:pointer; box-shadow:0 0 20px rgba(0,242,254,0.3);
            transition:0.2s;
        }
        .qrb-btn-start:hover { filter:brightness(1.08); }
        .qrb-btn-start:disabled { opacity:0.45; cursor:not-allowed; }

        /* INFO PANEL */
        .qrb-info-header { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px; }
        .qrb-counter-pill { font-size:14px; font-weight:900; color:#00f2fe; background:rgba(0,242,254,0.12); border:1px solid rgba(0,242,254,0.35); padding:5px 14px; border-radius:20px; }

        .qrb-search-row { display:flex; gap:8px; margin-bottom:14px; flex-wrap:wrap; }
        .qrb-info-box {
            padding:14px 16px; border-radius:12px; background:#07090e; border:1px solid #1b2234; margin-bottom:12px;
        }
        .qrb-info-lbl { font-size:11px; font-weight:800; color:#94a3b8; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:5px; }
        .qrb-prod-name { font-size:19px; font-weight:800; color:#ffffff; line-height:1.4; word-break:break-word; }

        .qrb-stats-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px; }
        @media(max-width:520px) { .qrb-stats-row { grid-template-columns:1fr; } }
        .qrb-qty-val { font-size:28px; font-weight:900; color:#10b981; text-shadow:0 0 12px rgba(16,185,129,0.35); }
        .qrb-status-val { font-size:15px; font-weight:800; color:#f59e0b; }

        .qrb-meta-row { display:flex; gap:10px; flex-wrap:wrap; font-size:12.5px; color:#94a3b8; }
        .qrb-meta-chip { background:#07090e; border:1px solid #1b2234; padding:6px 11px; border-radius:8px; }
        .qrb-meta-chip b { color:#e2e8f0; }

        /* NAVIGATION BUTTONS */
        .qrb-nav-bar { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:6px; }
        .qrb-nav-btn {
            padding:15px 16px; border-radius:12px; border:1px solid #1b2234;
            background:#0f1420; color:#fff; font-size:15px; font-weight:800;
            cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px; transition:0.15s;
        }
        .qrb-nav-btn:hover:not(:disabled) { border-color:#00f2fe; background:rgba(0,242,254,0.12); color:#00f2fe; }
        .qrb-nav-btn.primary:not(:disabled) { background:linear-gradient(90deg,#0284c7,#2563eb); border-color:transparent; }
        .qrb-nav-btn.primary:hover:not(:disabled) { filter:brightness(1.1); color:#fff; }
        .qrb-nav-btn:disabled { opacity:0.35; cursor:not-allowed; }
        .qrb-shortcut-hint { text-align:center; font-size:11px; color:#64748b; margin-top:8px; }
    `;

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const normText = (str) => String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');

    const loadScript = (src) => new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });

    const ensureLibraries = async () => {
        if (typeof window.bwipjs === 'undefined') {
            await loadScript('https://unpkg.com/bwip-js@3.0.4/dist/bwip-js-min.js');
        }
        if (typeof window.XLSX === 'undefined') {
            try {
                await loadScript('https://cdn.sheetjs.com/xlsx-0.20.2/package/dist/xlsx.full.min.js');
            } catch (e) {
                await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
            }
        }
    };

    const readCellText = (sheet, r, c) => {
        const addr = window.XLSX.utils.encode_cell({ r, c });
        const cell = sheet[addr];
        if (!cell) return '';
        if (cell.t === 'n' && typeof cell.v === 'number') {
            if (cell.w && /[eE]\+/.test(cell.w)) return cell.v.toFixed(0);
            return (cell.w !== undefined ? String(cell.w) : String(cell.v)).trim();
        }
        return String(cell.v !== undefined ? cell.v : (cell.w || '')).trim();
    };

    const parseExcelWorkbook = (workbook) => {
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        if (!sheet || !sheet['!ref']) throw new Error('File Excel không có dữ liệu!');

        const range = window.XLSX.utils.decode_range(sheet['!ref']);
        const maxR = range.e.r;

        // Kiểm tra A1 có phải là "masanpham" (Trường hợp 1)
        const a1Norm = normText(readCellText(sheet, 0, 0));
        if (a1Norm === 'masanpham') {
            const items = [];
            for (let r = 1; r <= maxR; r++) {
                const ma = readCellText(sheet, r, 0);
                const ten = readCellText(sheet, r, 1);
                const sl = readCellText(sheet, r, 2);
                if (!ma && !ten) continue;
                items.push({
                    code: ma,
                    name: ten || '---',
                    qty: sl || '1',
                    imei: '',
                    status: ''
                });
            }
            return { caseType: 1, items };
        }

        // Trường hợp 2: Cột A không có tiêu đề masanpham -> Cột C (2): Mã SP, D (3): Tên SP, E (4): IMEI, F (5): Trạng thái
        let startRow = 0;
        for (let r = 0; r <= Math.min(maxR, 25); r++) {
            const cNorm = normText(readCellText(sheet, r, 2));
            const eNorm = normText(readCellText(sheet, r, 4));
            if (cNorm.includes('masanpham') || cNorm === 'masp' || eNorm === 'imei' || eNorm.includes('imei')) {
                startRow = r + 1;
                break;
            }
        }

        const items = [];
        for (let r = startRow; r <= maxR; r++) {
            const ma = readCellText(sheet, r, 2);
            const ten = readCellText(sheet, r, 3);
            const imei = readCellText(sheet, r, 4);
            const status = readCellText(sheet, r, 5);
            if (!ma && !imei && !ten) continue;

            items.push({
                code: ma,
                name: ten || '---',
                qty: '1', // Mỗi IMEI có số lượng là 1, giữ nguyên từng dòng
                imei: imei,
                status: status || 'Không rõ'
            });
        }
        return { caseType: 2, items };
    };

    const state = {
        fileName: '',
        caseType: 0, // 1 hoặc 2
        rawItems: [],
        filteredItems: [],
        useImei: true, // Ở TH2: true = tạo QR theo IMEI, false = theo Mã sản phẩm
        statusFilter: 'ALL',
        started: false,
        currentIdx: 0
    };

    const downloadSampleExcel = async () => {
        try {
            await ensureLibraries();
            const wb = window.XLSX.utils.book_new();
            const wsData = [
                ['masanpham', 'tensanpham', 'soluong'],
                ['0160319001234', 'iPhone 16 Pro Max 256GB Titan Sa Mạc', 2],
                ['0160319005678', 'Samsung Galaxy S25 Ultra 512GB', 5]
            ];
            const ws = window.XLSX.utils.aoa_to_sheet(wsData);
            ws['!cols'] = [{ wch: 22 }, { wch: 45 }, { wch: 12 }];
            // Ép định dạng Text cho cột A để giữ số 0 ở đầu khi người dùng nhập
            ['A2', 'A3'].forEach(addr => { if (ws[addr]) ws[addr].z = '@'; });
            window.XLSX.utils.book_append_sheet(wb, ws, 'Mau_QR');
            window.XLSX.writeFile(wb, 'Mau_Tao_QR_Hang_Loat.xlsx');
            if (UI && UI.showToast) UI.showToast('✅ Đã tải file Excel mẫu!');
        } catch (err) {
            alert('❌ Lỗi tải file mẫu: ' + err.message);
        }
    };

    const applyFilterList = () => {
        if (state.caseType === 2 && state.statusFilter !== 'ALL') {
            state.filteredItems = state.rawItems.filter(it => it.status === state.statusFilter);
        } else {
            state.filteredItems = state.rawItems.slice();
        }
        state.currentIdx = 0;
    };

    const getQrStringForItem = (item) => {
        if (!item) return '';
        if (state.caseType === 2) {
            return state.useImei ? (item.imei || item.code) : (item.code || item.imei);
        }
        return item.code;
    };

    const renderCurrentItem = () => {
        const canvas = document.getElementById('qrb-canvas');
        const placeholder = document.getElementById('qrb-placeholder');
        const codeBox = document.getElementById('qrb-code-text');
        const counterEl = document.getElementById('qrb-counter');
        const prodNameEl = document.getElementById('qrb-prod-name');
        const qtyEl = document.getElementById('qrb-qty-val');
        const statusWrap = document.getElementById('qrb-status-wrap');
        const statusVal = document.getElementById('qrb-status-val');
        const metaRow = document.getElementById('qrb-meta-row');
        const btnPrev = document.getElementById('qrb-btn-prev');
        const btnNext = document.getElementById('qrb-btn-next');

        if (!state.started || state.filteredItems.length === 0) {
            canvas.style.display = 'none';
            codeBox.style.display = 'none';
            placeholder.style.display = 'block';
            placeholder.innerText = state.rawItems.length === 0
                ? 'Vui lòng chọn file Excel ở bên phải để bắt đầu'
                : (state.started ? '⚠️ Không có dữ liệu khớp bộ lọc!' : 'Hãy chọn các tùy chọn bên phải rồi bấm "🚀 Bắt đầu tạo mã"');
            counterEl.innerText = `0 / ${state.filteredItems.length}`;
            prodNameEl.innerText = '---';
            qtyEl.innerText = '0';
            if (statusWrap) statusWrap.style.display = state.caseType === 2 ? 'block' : 'none';
            if (statusVal) statusVal.innerText = '---';
            metaRow.innerHTML = '';
            btnPrev.disabled = true;
            btnNext.disabled = true;
            return;
        }

        const total = state.filteredItems.length;
        if (state.currentIdx < 0) state.currentIdx = 0;
        if (state.currentIdx >= total) state.currentIdx = total - 1;

        const item = state.filteredItems[state.currentIdx];
        const qrStr = getQrStringForItem(item);

        counterEl.innerText = `${state.currentIdx + 1} / ${total}`;
        prodNameEl.innerText = item.name || '---';
        qtyEl.innerText = item.qty || '1';

        if (state.caseType === 2) {
            statusWrap.style.display = 'block';
            statusVal.innerText = item.status || '---';
            metaRow.innerHTML = `
                <div class="qrb-meta-chip">Mã SP: <b>${escapeHtml(item.code || '---')}</b></div>
                <div class="qrb-meta-chip">IMEI: <b>${escapeHtml(item.imei || '---')}</b></div>
                <div class="qrb-meta-chip">Đang tạo QR theo: <b style="color:#00f2fe;">${state.useImei ? 'IMEI' : 'Mã sản phẩm'}</b></div>
            `;
        } else {
            statusWrap.style.display = 'none';
            metaRow.innerHTML = `<div class="qrb-meta-chip">Mã SP: <b>${escapeHtml(item.code || '---')}</b></div>`;
        }

        btnPrev.disabled = (state.currentIdx <= 0);
        btnNext.disabled = (state.currentIdx >= total - 1);

        if (!qrStr) {
            canvas.style.display = 'none';
            codeBox.style.display = 'none';
            placeholder.style.display = 'block';
            placeholder.innerText = '⚠️ Dòng này không có dữ liệu mã để tạo QR!';
            return;
        }

        try {
            placeholder.style.display = 'none';
            canvas.style.display = 'block';
            codeBox.style.display = 'block';
            codeBox.innerText = qrStr;

            window.bwipjs.toCanvas(canvas, {
                bcid: 'qrcode',
                text: qrStr,
                scale: 5,
                width: 44,
                height: 44,
                includetext: false
            });
        } catch (err) {
            canvas.style.display = 'none';
            codeBox.style.display = 'none';
            placeholder.style.display = 'block';
            placeholder.innerText = '❌ Lỗi tạo QR: ' + err.message;
        }
    };

    const renderSetupPanel = () => {
        const panel = document.getElementById('qrb-setup-panel');
        if (state.rawItems.length === 0) {
            panel.innerHTML = '';
            return;
        }

        const caseDesc = state.caseType === 1
            ? 'Mẫu 1: Mã SP (A) • Tên SP (B) • Số lượng (C)'
            : 'Mẫu 2: Mã SP (C) • Tên SP (D) • IMEI (E) • Trạng thái (F)';

        let case2Controls = '';
        if (state.caseType === 2) {
            const statusCountMap = {};
            state.rawItems.forEach(it => {
                const st = it.status || 'Không rõ';
                statusCountMap[st] = (statusCountMap[st] || 0) + 1;
            });
            const statusOpts = Object.keys(statusCountMap).map(st =>
                `<option value="${escapeHtml(st)}">${escapeHtml(st)} (${statusCountMap[st]})</option>`
            ).join('');

            case2Controls = `
                <div class="qrb-options-grid">
                    <label class="qrb-checkbox-wrap">
                        <input type="checkbox" id="qrb-cb-imei" ${state.useImei ? 'checked' : ''}>
                        <div>
                            <div style="font-size:12.5px; font-weight:800; color:#fff;">Tạo QR theo IMEI</div>
                            <div style="font-size:11px; color:#94a3b8;">Bỏ tick = tạo theo Mã sản phẩm</div>
                        </div>
                    </label>
                    <div>
                        <div style="font-size:11px; font-weight:700; color:#94a3b8; margin-bottom:4px;">Lọc theo Trạng thái sản phẩm:</div>
                        <select id="qrb-status-filter" class="qrb-select">
                            <option value="ALL">Tất cả trạng thái (${state.rawItems.length})</option>
                            ${statusOpts}
                        </select>
                    </div>
                </div>
            `;
        }

        panel.innerHTML = `
            <div style="margin-top:12px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="qrb-file-badge">✅ ${escapeHtml(caseDesc)}</span>
                <span style="font-size:12px; color:#10b981; font-weight:bold;">Tổng: ${state.rawItems.length} dòng</span>
            </div>
            ${case2Controls}
            <button type="button" id="qrb-btn-start" class="qrb-btn-start">
                ${state.started ? '🔄 ÁP DỤNG & TẠO LẠI TỪ ĐẦU' : '🚀 BẮT ĐẦU TẠO MÃ'}
            </button>
        `;

        const cbImei = document.getElementById('qrb-cb-imei');
        if (cbImei) {
            cbImei.onchange = (e) => {
                state.useImei = e.target.checked;
                if (state.started) renderCurrentItem();
            };
        }

        const stFilter = document.getElementById('qrb-status-filter');
        if (stFilter) {
            stFilter.value = state.statusFilter;
            stFilter.onchange = (e) => {
                state.statusFilter = e.target.value;
                applyFilterList();
                if (state.started) renderCurrentItem();
            };
        }

        document.getElementById('qrb-btn-start').onclick = () => {
            applyFilterList();
            state.started = true;
            renderSetupPanel();
            renderCurrentItem();
        };
    };

    const goPrev = () => {
        if (!state.started || state.currentIdx <= 0) return;
        state.currentIdx--;
        renderCurrentItem();
    };

    const goNext = () => {
        if (!state.started || state.currentIdx >= state.filteredItems.length - 1) return;
        state.currentIdx++;
        renderCurrentItem();
    };

    const runTool = async () => {
        let wrapper = document.getElementById('qrb-wrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.id = 'qrb-wrapper';
            wrapper.innerHTML = `
                <div class="qrb-header">
                    <div class="qrb-brand">
                        <div class="qrb-brand-icon">📱</div>
                        <div class="qrb-title">Tạo QR <span>Hàng Loạt!</span></div>
                    </div>
                    <div class="qrb-header-actions">
                        <button type="button" id="qrb-btn-sample" class="qrb-btn-sample">📥 Tải Excel mẫu</button>
                        <button type="button" id="qrb-btn-close" class="qrb-close" title="Đóng">✕</button>
                    </div>
                </div>

                <div class="qrb-main">
                    <!-- BÊN TRÁI: KHUNG QR ĐẶT THẤP XUỐNG DƯỚI -->
                    <div class="qrb-left">
                        <div style="width:100%;">
                            <div class="qrb-qr-stage" id="qrb-touch-area">
                                <div class="qrb-qr-canvas-wrap">
                                    <canvas id="qrb-canvas"></canvas>
                                    <div class="qrb-qr-placeholder" id="qrb-placeholder">Vui lòng chọn file Excel ở bên phải để bắt đầu</div>
                                </div>
                                <div class="qrb-code-text-box" id="qrb-code-text"></div>
                            </div>
                            <div class="qrb-qr-sub-actions">
                                <button type="button" id="qrb-btn-copy" class="qrb-mini-btn">📋 Copy mã</button>
                                <button type="button" id="qrb-btn-dl" class="qrb-mini-btn">📸 Tải ảnh QR này</button>
                            </div>
                        </div>
                    </div>

                    <!-- BÊN PHẢI: FILE, TÙY CHỌN, THÔNG TIN SẢN PHẨM & NÚT TRƯỚC/SAU -->
                    <div class="qrb-right">
                        <div class="qrb-card">
                            <div class="qrb-card-title">
                                <span>1. Nhập file Excel & Cấu hình</span>
                                <span id="qrb-file-name" style="color:#94a3b8; font-weight:600; text-transform:none;">Chưa chọn file</span>
                            </div>
                            <label class="qrb-upload-label" for="qrb-file-input">
                                <span>📂 Chọn file Excel (.xlsx, .xls, .csv)</span>
                            </label>
                            <input type="file" id="qrb-file-input" accept=".xlsx,.xls,.csv" style="display:none;">
                            <div id="qrb-setup-panel"></div>
                        </div>

                        <div class="qrb-card" style="flex:1; display:flex; flex-direction:column; justify-content:space-between;">
                            <div>
                                <div class="qrb-info-header">
                                    <span class="qrb-card-title" style="margin:0;">2. Thông tin sản phẩm</span>
                                    <span class="qrb-counter-pill" id="qrb-counter">0 / 0</span>
                                </div>

                                <div class="qrb-search-row">
                                    <input type="text" id="qrb-search-inp" class="qrb-input" style="flex:2; min-width:160px;" placeholder="🔍 Tìm nhanh theo Tên, Mã SP, IMEI...">
                                    <input type="number" id="qrb-jump-inp" class="qrb-input" style="flex:1; min-width:90px; text-align:center;" min="1" placeholder="STT...">
                                    <button type="button" id="qrb-jump-btn" class="qrb-mini-btn" style="flex:0 0 auto; padding:0 14px;">Đi tới</button>
                                </div>

                                <div class="qrb-info-box">
                                    <div class="qrb-info-lbl">Tên sản phẩm</div>
                                    <div class="qrb-prod-name" id="qrb-prod-name">---</div>
                                </div>

                                <div class="qrb-stats-row">
                                    <div class="qrb-info-box" style="margin-bottom:0;">
                                        <div class="qrb-info-lbl">Số lượng sản phẩm</div>
                                        <div class="qrb-qty-val" id="qrb-qty-val">0</div>
                                    </div>
                                    <div class="qrb-info-box" id="qrb-status-wrap" style="margin-bottom:0; display:none;">
                                        <div class="qrb-info-lbl">Trạng thái sản phẩm</div>
                                        <div class="qrb-status-val" id="qrb-status-val">---</div>
                                    </div>
                                </div>

                                <div class="qrb-meta-row" id="qrb-meta-row" style="margin-top:12px;"></div>
                            </div>

                            <div style="margin-top:16px;">
                                <div class="qrb-nav-bar">
                                    <button type="button" id="qrb-btn-prev" class="qrb-nav-btn" disabled>⬅ Trước</button>
                                    <button type="button" id="qrb-btn-next" class="qrb-nav-btn primary" disabled>Sau ➡</button>
                                </div>
                                <div class="qrb-shortcut-hint">Phím tắt: <b>Mũi tên Trái (←)</b> để lùi • <b>Mũi tên Phải (→)</b> để tiếp • Hoặc vuốt ngang khung QR</div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(wrapper);

            document.getElementById('qrb-btn-close').onclick = () => wrapper.classList.remove('open');
            document.getElementById('qrb-btn-sample').onclick = downloadSampleExcel;
            document.getElementById('qrb-btn-prev').onclick = goPrev;
            document.getElementById('qrb-btn-next').onclick = goNext;

            document.getElementById('qrb-file-input').onchange = async (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                try {
                    if (UI && UI.showToast) UI.showToast('⏳ Đang đọc file Excel...');
                    await ensureLibraries();
                    const buf = await file.arrayBuffer();
                    const wb = window.XLSX.read(buf, { type: 'array' });
                    const parsed = parseExcelWorkbook(wb);

                    if (!parsed.items || parsed.items.length === 0) {
                        alert('⚠️ Không tìm thấy dòng dữ liệu hợp lệ nào trong file!');
                        return;
                    }

                    state.fileName = file.name;
                    state.caseType = parsed.caseType;
                    state.rawItems = parsed.items;
                    state.statusFilter = 'ALL';
                    state.useImei = true;
                    state.started = false;
                    state.currentIdx = 0;
                    applyFilterList();

                    document.getElementById('qrb-file-name').innerText = file.name;
                    renderSetupPanel();
                    renderCurrentItem();
                } catch (err) {
                    alert('❌ Lỗi đọc file Excel: ' + err.message);
                } finally {
                    e.target.value = '';
                }
            };

            // Tìm kiếm & nhảy nhanh tới STT
            document.getElementById('qrb-search-inp').oninput = (e) => {
                if (!state.started) return;
                const kw = e.target.value.trim().toLowerCase();
                if (!kw) return;
                const foundIdx = state.filteredItems.findIndex(it =>
                    `${it.code} ${it.name} ${it.imei}`.toLowerCase().includes(kw)
                );
                if (foundIdx !== -1) {
                    state.currentIdx = foundIdx;
                    renderCurrentItem();
                }
            };

            const jumpAction = () => {
                if (!state.started || state.filteredItems.length === 0) return;
                const n = parseInt(document.getElementById('qrb-jump-inp').value, 10);
                if (!isNaN(n) && n >= 1 && n <= state.filteredItems.length) {
                    state.currentIdx = n - 1;
                    renderCurrentItem();
                }
            };
            document.getElementById('qrb-jump-btn').onclick = jumpAction;
            document.getElementById('qrb-jump-inp').onkeydown = (e) => { if (e.key === 'Enter') jumpAction(); };

            // Copy & Tải ảnh QR hiện tại
            document.getElementById('qrb-btn-copy').onclick = () => {
                const txt = document.getElementById('qrb-code-text').innerText;
                if (!txt || document.getElementById('qrb-code-text').style.display === 'none') {
                    return UI && UI.showToast ? UI.showToast('Chưa có mã!') : alert('Chưa có mã!');
                }
                if (UI && UI.copyToClipboard) UI.copyToClipboard(txt, 'Mã QR');
                else navigator.clipboard?.writeText(txt);
            };

            document.getElementById('qrb-btn-dl').onclick = () => {
                const canvas = document.getElementById('qrb-canvas');
                if (canvas.style.display === 'none') {
                    return UI && UI.showToast ? UI.showToast('Chưa có mã QR để tải!') : alert('Chưa có mã!');
                }
                const txt = document.getElementById('qrb-code-text').innerText || 'QR';
                const a = document.createElement('a');
                a.href = canvas.toDataURL('image/png');
                a.download = `QR_${txt.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
                document.body.appendChild(a);
                a.click();
                a.remove();
            };

            // Vuốt trái / phải trên vùng QR cho điện thoại
            let touchStartX = 0;
            const touchArea = document.getElementById('qrb-touch-area');
            touchArea.addEventListener('touchstart', (e) => {
                if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
            }, { passive: true });
            touchArea.addEventListener('touchend', (e) => {
                if (e.changedTouches.length === 1) {
                    const diffX = e.changedTouches[0].clientX - touchStartX;
                    if (diffX < -45) goNext();
                    else if (diffX > 45) goPrev();
                }
            }, { passive: true });

            // Phím tắt mũi tên Trái / Phải
            if (!window._qrbKeyListenerBound) {
                window._qrbKeyListenerBound = true;
                document.addEventListener('keydown', (e) => {
                    const w = document.getElementById('qrb-wrapper');
                    if (!w || !w.classList.contains('open')) return;
                    const tag = (document.activeElement && document.activeElement.tagName || '').toUpperCase();
                    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

                    if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev(); }
                    else if (e.key === 'ArrowRight') { e.preventDefault(); goNext(); }
                });
            }
        }

        wrapper.classList.add('open');
        try { await ensureLibraries(); } catch (e) {}
    };

    return {
        name: 'Tạo mã kiểm kê',
        icon: `<svg viewBox="0 0 24 24"><path d="M3 3h6v6H3V3zm2 2v2h2V5H5zm8-2h6v6h-6V3zm2 2v2h2V5h-2zM3 13h6v6H3v-6zm2 2v2h2v-2H5zm13-2h3v2h-3v-2zm-3 0h2v2h-2v-2zm3 3h3v3h-3v-3zm-6-3h2v2h-2v-2zm3 3h2v3h-2v-3zm-3 3h2v3h-2v-3z" fill="white"/></svg>`,
        bgColor: '#2563eb',
        css: MY_CSS,
        action: runTool
    };
});
