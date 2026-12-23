/*
   MODULE: TẠO MÃ KIỂM KÊ (V3 - 3 MẪU EXCEL + START/STOP + MÃ LẺ)
   - Tỉ lệ Trái / Phải: 40% / 60%
   - Trong cột Trái: Trên 60% (Cấu hình cố định, Mã lẻ, Thông tin SP) | Dưới 40% (Khung QR nền trắng)
   - Hỗ trợ 3 mẫu Excel:
     + Mẫu 1: A(masanpham), B(tensanpham), C(soluong)
     + Mẫu 2: C(Mã SP), D(Tên SP), E(IMEI), F(Trạng thái)
     + Mẫu 3: A(Mã SP - cắt 13 ký tự phải), B(Tên SP), C(Trạng thái), SL mặc định = 1
*/
((context) => {
    const { UI } = context;

    const MY_CSS = `
        #qrb-wrapper { display:none; position:fixed; inset:0; width:100%; height:100%; background:#07090e; z-index:2147483647; font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif; color:#cbd5e1; }
        #qrb-wrapper.open { display:flex; flex-direction:column; }
        #qrb-wrapper * { box-sizing:border-box; }

        /* HEADER */
        .qrb-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:10px 18px; background:#0b0e17; border-bottom:1px solid #1b2234; gap:10px; flex-wrap:wrap; width:100%; }
        .qrb-brand { display:flex; align-items:center; gap:10px; }
        .qrb-brand-icon { width:34px; height:34px; border-radius:10px; background:linear-gradient(135deg,#00f2fe,#2563eb,#9d4edd); display:flex; align-items:center; justify-content:center; font-size:17px; box-shadow:0 0 16px rgba(0,242,254,0.35); border:1px solid rgba(0,242,254,0.35); }
        .qrb-title { font-size:16px; font-weight:800; color:#fff; letter-spacing:0.3px; }
        .qrb-title span { background:linear-gradient(90deg,#00f2fe,#9d4edd,#f72585); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }

        .qrb-header-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
        .qrb-file-pill { font-size:11.5px; font-weight:700; color:#94a3b8; background:#0f1420; border:1px solid #1b2234; padding:6px 10px; border-radius:8px; }
        .qrb-btn-upload { padding:7px 12px; border-radius:9px; background:linear-gradient(90deg,#00f2fe,#2563eb); border:none; color:#07090e; font-size:12px; font-weight:800; cursor:pointer; transition:0.2s; display:inline-flex; align-items:center; gap:5px; }
        .qrb-btn-upload:hover { filter:brightness(1.08); }
        .qrb-btn-upload.disabled { opacity:0.45; pointer-events:none; cursor:not-allowed; }
        .qrb-btn-sample { padding:7px 12px; border-radius:9px; background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.35); color:#10b981; font-size:12px; font-weight:700; cursor:pointer; transition:0.2s; }
        .qrb-btn-sample:hover { background:rgba(16,185,129,0.25); color:#fff; }
        .qrb-close { width:34px; height:34px; border-radius:9px; background:#0f1420; border:1px solid #1b2234; color:#94a3b8; font-size:16px; cursor:pointer; transition:0.2s; }
        .qrb-close:hover { background:rgba(247,37,133,0.18); border-color:#f72585; color:#fff; }

        /* MAIN 40% TRÁI - 60% PHẢI */
        .qrb-main { flex:1; min-height:0; display:grid; grid-template-columns:40% 60%; width:100%; height:100%; overflow:hidden; }
        @media(max-width:900px) {
            .qrb-main { grid-template-columns:1fr; grid-template-rows:auto auto; overflow-y:auto; }
        }

        /* LEFT COLUMN (40%): TRÊN 60% | DƯỚI 40% */
        .qrb-left {
            display:flex; flex-direction:column; align-items:stretch;
            padding:12px 14px;
            background:#07090e;
            border-right:1px solid #1b2234;
            width:100%; height:100%; min-height:0; overflow:hidden; gap:10px;
        }
        @media(max-width:900px) {
            .qrb-left { border-right:none; border-bottom:1px solid #1b2234; height:auto; overflow:visible; }
        }

        .qrb-left-top {
            flex:4 1 0%; min-height:0; width:100% !important;
            overflow-y:auto; display:flex; flex-direction:column; align-items:stretch; gap:9px;
        }

        .qrb-card { width:100% !important; background:#0f1420; border:1px solid #1b2234; border-radius:12px; padding:11px 13px; flex-shrink:0; }
        .qrb-card-head { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; width:100%; }
        .qrb-card-title { font-size:11.5px; font-weight:800; color:#00f2fe; text-transform:uppercase; letter-spacing:0.5px; }

        .qrb-badge { display:inline-block; padding:3px 9px; border-radius:20px; font-size:11px; font-weight:700; background:rgba(0,242,254,0.12); color:#00f2fe; border:1px solid rgba(0,242,254,0.3); }
        .qrb-options-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; align-items:center; width:100%; }
        @media(max-width:540px) { .qrb-options-grid { grid-template-columns:1fr; } }

        .qrb-checkbox-wrap { display:flex; align-items:center; gap:8px; padding:9px 10px; border-radius:9px; border:1px solid #1b2234; background:#07090e; cursor:pointer; user-select:none; width:100%; transition:0.15s; }
        .qrb-checkbox-wrap.disabled { opacity:0.45; cursor:not-allowed; }
        .qrb-checkbox-wrap input { width:16px; height:16px; accent-color:#00f2fe; cursor:pointer; flex-shrink:0; }
        .qrb-checkbox-wrap input:disabled { cursor:not-allowed; }

        .qrb-select, .qrb-input {
            width:100%; padding:9px 10px; border-radius:9px; border:1px solid #1b2234;
            background:#07090e; color:#f1f5f9; font-size:12.5px; outline:none; font-family:inherit;
        }
        .qrb-select:focus, .qrb-input:focus { border-color:#00f2fe; }
        .qrb-select:disabled { opacity:0.45; cursor:not-allowed; }

        .qrb-btn-start {
            width:100%; margin-top:9px; padding:10px; border-radius:9px; border:none;
            background:linear-gradient(90deg,#10b981,#059669); color:#fff;
            font-weight:800; font-size:13px; cursor:pointer; box-shadow:0 0 14px rgba(16,185,129,0.28);
            transition:0.2s;
        }
        .qrb-btn-start:hover:not(:disabled) { filter:brightness(1.08); }
        .qrb-btn-start:disabled { opacity:0.45; cursor:not-allowed; box-shadow:none; }
        .qrb-btn-start.stop-mode {
            background:linear-gradient(90deg,#e11d48,#be123c);
            box-shadow:0 0 14px rgba(225,29,72,0.35);
        }

        /* Ô TẠO MÃ LẺ NHANH */
        .qrb-single-row { display:flex; gap:8px; align-items:center; width:100%; }
        .qrb-btn-clear-single {
            padding:8px 11px; border-radius:9px; border:1px solid rgba(247,37,133,0.4);
            background:rgba(247,37,133,0.14); color:#f72585; font-size:11.5px; font-weight:800;
            cursor:pointer; white-space:nowrap; display:none; flex-shrink:0;
        }
        .qrb-btn-clear-single.show { display:inline-block; }

        /* THÔNG TIN SẢN PHẨM */
        .qrb-info-grid { display:grid; grid-template-columns:1fr 96px; gap:8px; margin-top:8px; width:100%; }
        @media(max-width:500px) { .qrb-info-grid { grid-template-columns:1fr; } }
        .qrb-sub-box { padding:8px 10px; border-radius:9px; background:#07090e; border:1px solid #1b2234; width:100%; }
        .qrb-sub-lbl { font-size:10px; font-weight:800; color:#64748b; text-transform:uppercase; letter-spacing:0.4px; margin-bottom:3px; }
        .qrb-prod-name { font-size:14.5px; font-weight:800; color:#fff; line-height:1.35; word-break:break-word; }
        .qrb-qty-val { font-size:21px; font-weight:900; color:#10b981; text-align:center; line-height:1.1; }

        .qrb-nav-bar { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:9px; width:100%; }
        .qrb-nav-btn {
            padding:10px; border-radius:9px; border:1px solid #1b2234;
            background:#07090e; color:#e2e8f0; font-size:13px; font-weight:800;
            cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; transition:0.15s; width:100%;
        }
        .qrb-nav-btn:hover:not(:disabled) { border-color:#00f2fe; color:#00f2fe; background:rgba(0,242,254,0.1); }
        .qrb-nav-btn.primary:not(:disabled) { background:linear-gradient(90deg,#0284c7,#2563eb); border-color:transparent; color:#fff; }
        .qrb-nav-btn:disabled { opacity:0.35; cursor:not-allowed; }

        /* KHUNG QR BÊN DƯỚI CỘT TRÁI (40% CHIỀU CAO) */
        .qrb-left-bottom {
            flex:4 1 0%; min-height:0; width:100% !important;
            display:flex; flex-direction:column; justify-content:flex-end; gap:7px;
        }
        @media(max-width:900px) { .qrb-left-bottom { flex:none; height:auto; } }

        .qrb-qr-stage {
            flex:1; min-height:0; width:100% !important;
            display:flex; flex-direction:column; align-items:center; justify-content:center;
            background:#ffffff; border-radius:16px; padding:12px 14px 10px 14px;
            box-shadow:0 12px 35px rgba(0,0,0,0.6), 0 0 22px rgba(0,242,254,0.15);
            border:2px solid rgba(0,242,254,0.45);
            touch-action:pan-y; overflow:hidden;
        }
        .qrb-qr-canvas-wrap { flex:1; min-height:0; width:100%; display:flex; justify-content:center; align-items:center; overflow:hidden; }
        #qrb-canvas { height:100%; width:auto; max-height:100%; aspect-ratio:1/1; object-fit:contain; image-rendering:pixelated; display:none; }
        @media(max-width:900px) { #qrb-canvas { height:190px; width:190px; } }
        .qrb-qr-placeholder { color:#64748b; font-size:13px; font-weight:700; text-align:center; padding:15px 10px; line-height:1.45; }
        .qrb-code-text-box {
            flex-shrink:0; margin-top:8px; width:100%; padding:6px 10px; border-radius:8px;
            background:#f1f5f9; border:1px solid #cbd5e1; color:#0f172a;
            font-family:monospace; font-size:14.5px; font-weight:900; text-align:center;
            word-break:break-all; letter-spacing:0.5px; display:none;
        }
        .qrb-qr-sub-actions { flex-shrink:0; display:flex; gap:8px; width:100%; }
        .qrb-mini-btn { flex:1; padding:7px; border-radius:8px; border:1px solid #1b2234; background:#0f1420; color:#94a3b8; font-size:11.5px; font-weight:700; cursor:pointer; }
        .qrb-mini-btn:hover { border-color:#00f2fe; color:#00f2fe; }

        /* RIGHT COLUMN (60%): BẢNG DANH SÁCH SẢN PHẨM */
        .qrb-right {
            display:flex; flex-direction:column; padding:12px 16px;
            background:#090c14; width:100%; min-height:0; height:100%; overflow:hidden; gap:10px;
        }
        @media(max-width:900px) { .qrb-right { height:auto; overflow:visible; } }

        .qrb-table-header-bar { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; width:100%; }
        .qrb-table-wrap { flex:1; min-height:0; width:100%; overflow:auto; border:1px solid #1b2234; border-radius:12px; background:#0f1420; }
        .qrb-table { width:100%; border-collapse:collapse; font-size:12.5px; }
        .qrb-table thead th {
            position:sticky; top:0; z-index:2;
            background:#0b0e17; color:#94a3b8; font-size:11px; font-weight:800;
            text-transform:uppercase; letter-spacing:0.4px; padding:10px; text-align:left;
            border-bottom:1px solid #1b2234; white-space:nowrap;
        }
        .qrb-table td { padding:9px 10px; border-bottom:1px solid #1b2234; color:#e2e8f0; vertical-align:middle; }
        .qrb-table tbody tr { cursor:pointer; transition:0.12s; }
        .qrb-table tbody tr:hover { background:rgba(0,242,254,0.06); }
        .qrb-table tbody tr.active-row { background:rgba(0,242,254,0.16); box-shadow:inset 3px 0 0 #00f2fe; }
        .qrb-table tbody tr.active-row td { color:#fff; font-weight:700; }
    `;

    const escapeHtml = (str) => {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const normText = (str) => String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');

    const cleanHiddenAndRight13 = (rawCode) => {
        let s = String(rawCode || '').replace(/[\u200B-\u200D\uFEFF\u00A0\x00-\x1F\x7F]/g, '').trim();
        if (s.length > 13) s = s.slice(-13);
        return s;
    };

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
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        if (!sheet || !sheet['!ref']) throw new Error('File Excel không có dữ liệu!');

        const range = window.XLSX.utils.decode_range(sheet['!ref']);
        const maxR = range.e.r;

        // Dò hàng tiêu đề cho Mẫu 1 hoặc Mẫu 3 (Cột A có tiêu đề Mã sản phẩm / masanpham)
        for (let r = 0; r <= Math.min(maxR, 15); r++) {
            const aNorm = normText(readCellText(sheet, r, 0));
            const bNorm = normText(readCellText(sheet, r, 1));
            const cNorm = normText(readCellText(sheet, r, 2));

            if (aNorm === 'masanpham' || aNorm === 'masp') {
                // Phân biệt Mẫu 1 (cột C = soluong) vs Mẫu 3 (cột C = Trạng thái sản phẩm)
                const isCase3 = cNorm.includes('trangthai') || (cNorm !== 'soluong' && cNorm !== 'sl' && bNorm.includes('tensanpham'));
                if (isCase3 && cNorm !== 'soluong' && cNorm !== 'sl') {
                    // Mẫu 3: A(Mã SP - cắt 13 ký tự phải), B(Tên SP), C(Trạng thái SP), SL = 1
                    const items = [];
                    for (let i = r + 1; i <= maxR; i++) {
                        const rawMa = readCellText(sheet, i, 0);
                        const ma = cleanHiddenAndRight13(rawMa);
                        const ten = readCellText(sheet, i, 1);
                        const status = readCellText(sheet, i, 2);
                        if (!ma && !ten) continue;
                        items.push({
                            code: ma,
                            name: ten || '---',
                            qty: '1',
                            imei: '',
                            status: status || 'Không rõ'
                        });
                    }
                    return { caseType: 3, items };
                } else {
                    // Mẫu 1: A(masanpham), B(tensanpham), C(soluong)
                    const items = [];
                    for (let i = r + 1; i <= maxR; i++) {
                        const ma = readCellText(sheet, i, 0);
                        const ten = readCellText(sheet, i, 1);
                        const sl = readCellText(sheet, i, 2);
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
            }
        }

        // Trường hợp 2: Cột A trống, dữ liệu từ Cột C..F
        let startRow = 0;
        for (let r = 0; r <= Math.min(maxR, 25); r++) {
            const cNorm = normText(readCellText(sheet, r, 2));
            const eNorm = normText(readCellText(sheet, r, 4));
            if (cNorm.includes('masanpham') || cNorm === 'masp' || eNorm.includes('imei')) {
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
                qty: '1',
                imei: imei,
                status: status || 'Không rõ'
            });
        }
        return { caseType: 2, items };
    };

    const state = {
        fileName: '',
        caseType: 0, // 0: chưa nạp, 1: Mẫu 1, 2: Mẫu 2, 3: Mẫu 3
        rawItems: [],
        filteredItems: [],
        useImei: false,
        statusFilter: 'ALL',
        started: false,
        currentIdx: 0,
        singleCode: '',
        tableSearch: ''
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
            ['A2', 'A3'].forEach(addr => { if (ws[addr]) ws[addr].z = '@'; });
            window.XLSX.utils.book_append_sheet(wb, ws, 'Mau_Kiem_Ke');
            window.XLSX.writeFile(wb, 'Mau_Tao_Ma_Kiem_Ke.xlsx');
            if (UI && UI.showToast) UI.showToast('✅ Đã tải file Excel mẫu!');
        } catch (err) {
            alert('❌ Lỗi tải file mẫu: ' + err.message);
        }
    };

    const getModeItems = () => {
        if (state.caseType !== 2) return state.rawItems.slice();
        return state.rawItems.filter(it => {
            const hasImei = Boolean(it.imei && it.imei.trim() !== '');
            return state.useImei ? hasImei : !hasImei;
        });
    };

    const applyFilterList = () => {
        const modeItems = getModeItems();
        if ((state.caseType === 2 || state.caseType === 3) && state.statusFilter !== 'ALL') {
            state.filteredItems = modeItems.filter(it => it.status === state.statusFilter);
        } else {
            state.filteredItems = modeItems;
        }
        state.currentIdx = 0;
    };

    const getQrStringForItem = (item) => {
        if (!item) return '';
        if (state.caseType === 2) {
            return state.useImei ? item.imei : item.code;
        }
        return item.code;
    };

    const drawQrOnCanvas = (qrStr) => {
        const canvas = document.getElementById('qrb-canvas');
        const placeholder = document.getElementById('qrb-placeholder');
        const codeBox = document.getElementById('qrb-code-text');

        if (!qrStr) {
            canvas.style.display = 'none';
            codeBox.style.display = 'none';
            placeholder.style.display = 'block';
            return false;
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
                width: 40,
                height: 40,
                includetext: false
            });
            return true;
        } catch (err) {
            canvas.style.display = 'none';
            codeBox.style.display = 'none';
            placeholder.style.display = 'block';
            placeholder.innerText = '❌ Lỗi tạo mã: ' + err.message;
            return false;
        }
    };

    const renderRightTable = () => {
        const tbody = document.getElementById('qrb-tbody');
        const countPill = document.getElementById('qrb-table-count');
        const statusColHead = document.getElementById('qrb-th-status');
        if (!tbody) return;

        const hasStatusCol = (state.caseType === 2 || state.caseType === 3);
        if (statusColHead) statusColHead.style.display = hasStatusCol ? '' : 'none';

        const list = state.filteredItems;
        countPill.innerText = `${list.length} sản phẩm`;

        if (state.rawItems.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:45px 15px; color:#64748b;">Chưa có dữ liệu. Hãy chọn file Excel ở thanh trên cùng.</td></tr>`;
            return;
        }

        if (list.length === 0) {
            const msg = state.caseType === 2
                ? (state.useImei ? 'Không có sản phẩm nào có IMEI phù hợp bộ lọc.' : 'Không có sản phẩm nào không có IMEI phù hợp bộ lọc.')
                : 'Không có sản phẩm nào phù hợp bộ lọc.';
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:45px 15px; color:#64748b;">${msg}</td></tr>`;
            return;
        }

        const kw = state.tableSearch.trim().toLowerCase();
        const isScanningFile = state.started && !state.singleCode;

        tbody.innerHTML = list.map((it, idx) => {
            if (kw && !`${it.code} ${it.name} ${it.imei} ${it.status}`.toLowerCase().includes(kw)) {
                return '';
            }
            const isActive = isScanningFile && idx === state.currentIdx;
            const statusTd = hasStatusCol
                ? `<td style="color:#f59e0b; font-weight:600; white-space:nowrap;">${escapeHtml(it.status)}</td>`
                : '';

            return `
                <tr class="${isActive ? 'active-row' : ''}" data-idx="${idx}">
                    <td style="color:#64748b; text-align:center; width:44px;">${idx + 1}</td>
                    <td style="font-family:monospace; color:#00f2fe; white-space:nowrap;">${escapeHtml(it.code || '-')}</td>
                    <td>${escapeHtml(it.name)}</td>
                    <td style="font-family:monospace; color:${it.imei ? '#e2e8f0' : '#475569'}; white-space:nowrap;">${escapeHtml(it.imei || '-')}</td>
                    <td style="text-align:center; font-weight:bold; color:#10b981;">${escapeHtml(it.qty)}</td>
                    ${statusTd}
                </tr>
            `;
        }).join('');

        tbody.querySelectorAll('tr[data-idx]').forEach(tr => {
            tr.onclick = () => {
                if (!state.started) {
                    if (UI && UI.showToast) UI.showToast('👉 Hãy bấm "🚀 Bắt đầu tạo mã" để bắt đầu quét!');
                    else alert('Hãy bấm "Bắt đầu tạo mã" trước!');
                    return;
                }
                exitSingleCodeMode();
                state.currentIdx = parseInt(tr.getAttribute('data-idx'), 10) || 0;
                renderAllDisplay();
            };
        });

        const activeTr = tbody.querySelector('tr.active-row');
        if (activeTr) {
            activeTr.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    };

    const renderCurrentLeft = () => {
        const placeholder = document.getElementById('qrb-placeholder');
        const counterEl = document.getElementById('qrb-counter');
        const prodNameEl = document.getElementById('qrb-prod-name');
        const qtyEl = document.getElementById('qrb-qty-val');
        const btnPrev = document.getElementById('qrb-btn-prev');
        const btnNext = document.getElementById('qrb-btn-next');
        const clearSingleBtn = document.getElementById('qrb-btn-clear-single');

        const isSingle = state.singleCode.trim() !== '';
        if (clearSingleBtn) clearSingleBtn.classList.toggle('show', isSingle);

        // Chế độ tạo mã lẻ
        if (isSingle) {
            drawQrOnCanvas(state.singleCode.trim());
            counterEl.innerText = 'Mã lẻ';
            prodNameEl.innerText = `Mã lẻ: ${state.singleCode.trim()}`;
            qtyEl.innerText = '1';
            btnPrev.disabled = !(state.started && state.currentIdx > 0);
            btnNext.disabled = !(state.started && state.currentIdx < state.filteredItems.length - 1);
            return;
        }

        // Chế độ theo file Excel
        if (!state.started || state.filteredItems.length === 0) {
            drawQrOnCanvas('');
            placeholder.innerText = state.rawItems.length === 0
                ? 'Chọn file Excel ở thanh trên cùng hoặc nhập vào ô "Tạo mã lẻ"'
                : (state.started ? '⚠️ Không có sản phẩm nào phù hợp với bộ lọc hiện tại!' : 'Chọn tùy chọn ở trên rồi bấm "🚀 Bắt đầu tạo mã"');
            counterEl.innerText = `0 / ${state.filteredItems.length}`;
            prodNameEl.innerText = '---';
            qtyEl.innerText = '0';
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

        btnPrev.disabled = (state.currentIdx <= 0);
        btnNext.disabled = (state.currentIdx >= total - 1);

        if (!qrStr) {
            drawQrOnCanvas('');
            placeholder.innerText = '⚠️ Dòng này không có dữ liệu mã!';
        } else {
            drawQrOnCanvas(qrStr);
        }
    };

    const renderSetupPanel = () => {
        const cbWrap = document.getElementById('qrb-cb-wrap');
        const cbImei = document.getElementById('qrb-cb-imei');
        const cbSub = document.getElementById('qrb-cb-sub');
        const stFilter = document.getElementById('qrb-status-filter');
        const btnStart = document.getElementById('qrb-btn-start');
        const uploadLbl = document.getElementById('qrb-upload-lbl');
        const fileInput = document.getElementById('qrb-file-input');
        if (!cbImei || !stFilter || !btnStart) return;

        const hasFile = state.rawItems.length > 0;
        const canToggleImei = hasFile && state.caseType === 2 && !state.started;
        const canFilterStatus = hasFile && (state.caseType === 2 || state.caseType === 3) && !state.started;

        // Cập nhật trạng thái Checkbox IMEI
        cbImei.checked = state.useImei;
        cbImei.disabled = !canToggleImei;
        cbWrap.classList.toggle('disabled', !canToggleImei);

        if (state.caseType === 2) {
            const withImeiCount = state.rawItems.filter(it => it.imei && it.imei.trim() !== '').length;
            const noImeiCount = state.rawItems.length - withImeiCount;
            cbSub.innerText = `Có IMEI: ${withImeiCount} • Không IMEI: ${noImeiCount}`;
        } else if (hasFile) {
            cbSub.innerText = `Chỉ dùng cho file có cột IMEI`;
        } else {
            cbSub.innerText = `Bỏ tick = mã SP không IMEI`;
        }

        // Cập nhật Dropdown Lọc Trạng thái
        if (state.caseType === 2 || state.caseType === 3) {
            const modeItems = getModeItems();
            const statusCountMap = {};
            modeItems.forEach(it => {
                const st = it.status || 'Không rõ';
                statusCountMap[st] = (statusCountMap[st] || 0) + 1;
            });
            if (state.statusFilter !== 'ALL' && !statusCountMap[state.statusFilter]) {
                state.statusFilter = 'ALL';
            }
            const opts = Object.keys(statusCountMap).map(st =>
                `<option value="${escapeHtml(st)}">${escapeHtml(st)} (${statusCountMap[st]})</option>`
            ).join('');
            stFilter.innerHTML = `<option value="ALL">Tất cả trạng thái (${modeItems.length})</option>${opts}`;
            stFilter.value = state.statusFilter;
        } else {
            state.statusFilter = 'ALL';
            stFilter.innerHTML = `<option value="ALL">Tất cả trạng thái${hasFile ? ` (${state.rawItems.length})` : ''}</option>`;
            stFilter.value = 'ALL';
        }
        stFilter.disabled = !canFilterStatus;

        // Khóa / Mở nút Chọn file Excel khi đang chạy
        if (fileInput) fileInput.disabled = state.started;
        if (uploadLbl) uploadLbl.classList.toggle('disabled', state.started);

        // Nút Bắt đầu / Dừng tạo mã
        btnStart.disabled = !hasFile;
        if (state.started) {
            btnStart.innerText = '⏹ DỪNG TẠO MÃ';
            btnStart.classList.add('stop-mode');
        } else {
            btnStart.innerText = '🚀 BẮT ĐẦU TẠO MÃ';
            btnStart.classList.remove('stop-mode');
        }
    };

    const renderAllDisplay = () => {
        renderCurrentLeft();
        renderRightTable();
    };

    const exitSingleCodeMode = () => {
        if (state.singleCode !== '') {
            state.singleCode = '';
            const inp = document.getElementById('qrb-single-inp');
            if (inp) inp.value = '';
        }
    };

    const goPrev = () => {
        if (!state.started || state.currentIdx <= 0) return;
        exitSingleCodeMode();
        state.currentIdx--;
        renderAllDisplay();
    };

    const goNext = () => {
        if (!state.started || state.currentIdx >= state.filteredItems.length - 1) return;
        exitSingleCodeMode();
        state.currentIdx++;
        renderAllDisplay();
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
                        <div class="qrb-title">Tạo Mã <span>Kiểm Kê!</span></div>
                    </div>
                    <div class="qrb-header-actions">
                        <span class="qrb-file-pill" id="qrb-file-name">Chưa chọn file</span>
                        <label for="qrb-file-input" id="qrb-upload-lbl" class="qrb-btn-upload">📂 Chọn file Excel</label>
                        <input type="file" id="qrb-file-input" accept=".xlsx,.xls,.csv" style="display:none;">
                        <button type="button" id="qrb-btn-sample" class="qrb-btn-sample">📥 Tải Excel mẫu</button>
                        <button type="button" id="qrb-btn-close" class="qrb-close" title="Đóng">✕</button>
                    </div>
                </div>

                <div class="qrb-main">
                    <!-- BÊN TRÁI 40%: TRÊN 60% (TÙY CHỌN CỐ ĐỊNH, MÃ LẺ, THÔNG TIN, NÚT) | DƯỚI 40% (KHUNG QR) -->
                    <div class="qrb-left">
                        <div class="qrb-left-top">
                            <!-- KHỐI TÙY CHỌN LUÔN HIỂN THỊ -->
                            <div class="qrb-card">
                                <div class="qrb-options-grid" style="margin-top:0;">
                                    <label class="qrb-checkbox-wrap disabled" id="qrb-cb-wrap">
                                        <input type="checkbox" id="qrb-cb-imei" disabled>
                                        <div>
                                            <div style="font-size:12px; font-weight:800; color:#fff;">Kiểm kê theo IMEI</div>
                                            <div id="qrb-cb-sub" style="font-size:10.5px; color:#94a3b8;">Bỏ tick = mã SP không IMEI</div>
                                        </div>
                                    </label>
                                    <div>
                                        <div style="font-size:10.5px; font-weight:700; color:#94a3b8; margin-bottom:4px;">Lọc Trạng thái:</div>
                                        <select id="qrb-status-filter" class="qrb-select" disabled>
                                            <option value="ALL">Tất cả trạng thái</option>
                                        </select>
                                    </div>
                                </div>
                                <button type="button" id="qrb-btn-start" class="qrb-btn-start" disabled>🚀 BẮT ĐẦU TẠO MÃ</button>
                            </div>

                            <!-- TẠO MÃ LẺ NHANH -->
                            <div class="qrb-card">
                                <div class="qrb-card-head" style="margin-bottom:7px;">
                                    <span class="qrb-card-title">✏️ Tạo mã lẻ nhanh (không theo file)</span>
                                </div>
                                <div class="qrb-single-row">
                                    <input type="text" id="qrb-single-inp" class="qrb-input" placeholder="Gõ hoặc dán mã SP / IMEI để tạo mã ngay...">
                                    <button type="button" id="qrb-btn-clear-single" class="qrb-btn-clear-single">✖ Xóa mã lẻ</button>
                                </div>
                            </div>

                            <!-- THÔNG TIN SẢN PHẨM -->
                            <div class="qrb-card">
                                <div class="qrb-card-head">
                                    <span class="qrb-card-title">📦 Thông tin sản phẩm</span>
                                    <span class="qrb-badge" id="qrb-counter">0 / 0</span>
                                </div>

                                <div class="qrb-info-grid">
                                    <div class="qrb-sub-box">
                                        <div class="qrb-sub-lbl">Tên sản phẩm</div>
                                        <div class="qrb-prod-name" id="qrb-prod-name">---</div>
                                    </div>
                                    <div class="qrb-sub-box">
                                        <div class="qrb-sub-lbl" style="text-align:center;">Số lượng</div>
                                        <div class="qrb-qty-val" id="qrb-qty-val">0</div>
                                    </div>
                                </div>

                                <div class="qrb-nav-bar">
                                    <button type="button" id="qrb-btn-prev" class="qrb-nav-btn" disabled>⬅ Trước (←)</button>
                                    <button type="button" id="qrb-btn-next" class="qrb-nav-btn primary" disabled>Sau (→) ➡</button>
                                </div>
                            </div>
                        </div>

                        <!-- KHUNG QR BÊN DƯỚI (CHIẾM 40% CHIỀU CAO CỘT TRÁI) -->
                        <div class="qrb-left-bottom">
                            <div class="qrb-qr-stage" id="qrb-touch-area">
                                <div class="qrb-qr-canvas-wrap">
                                    <canvas id="qrb-canvas"></canvas>
                                    <div class="qrb-qr-placeholder" id="qrb-placeholder">Chọn file Excel ở thanh trên cùng hoặc nhập vào ô "Tạo mã lẻ"</div>
                                </div>
                                <div class="qrb-code-text-box" id="qrb-code-text"></div>
                            </div>
                            <div class="qrb-qr-sub-actions">
                                <button type="button" id="qrb-btn-copy" class="qrb-mini-btn">📋 Copy mã</button>
                                <button type="button" id="qrb-btn-dl" class="qrb-mini-btn">📸 Tải ảnh mã này</button>
                            </div>
                        </div>
                    </div>

                    <!-- BÊN PHẢI 60%: BẢNG HIỂN THỊ DANH SÁCH SẢN PHẨM -->
                    <div class="qrb-right">
                        <div class="qrb-table-header-bar">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span class="qrb-card-title" style="font-size:13px;">📋 Danh sách sản phẩm</span>
                                <span class="qrb-badge" id="qrb-table-count">0 sản phẩm</span>
                            </div>
                            <input type="text" id="qrb-table-search" class="qrb-input" style="width:260px;" placeholder="🔍 Lọc nhanh trong bảng...">
                        </div>

                        <div class="qrb-table-wrap">
                            <table class="qrb-table">
                                <thead>
                                    <tr>
                                        <th style="text-align:center;">STT</th>
                                        <th>Mã sản phẩm</th>
                                        <th>Tên sản phẩm</th>
                                        <th>IMEI</th>
                                        <th style="text-align:center;">Số lượng</th>
                                        <th id="qrb-th-status" style="display:none;">Trạng thái</th>
                                    </tr>
                                </thead>
                                <tbody id="qrb-tbody"></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(wrapper);

            document.getElementById('qrb-btn-close').onclick = () => wrapper.classList.remove('open');
            document.getElementById('qrb-btn-sample').onclick = downloadSampleExcel;
            document.getElementById('qrb-btn-prev').onclick = goPrev;
            document.getElementById('qrb-btn-next').onclick = goNext;

            // Chọn file Excel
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
                    state.started = false;
                    state.currentIdx = 0;

                    if (parsed.caseType === 2) {
                        state.useImei = parsed.items.some(it => it.imei && it.imei.trim() !== '');
                    } else {
                        state.useImei = false;
                    }

                    applyFilterList();
                    document.getElementById('qrb-file-name').innerText = `📄 ${file.name}`;
                    renderSetupPanel();
                    renderAllDisplay();
                } catch (err) {
                    alert('❌ Lỗi đọc file Excel: ' + err.message);
                } finally {
                    e.target.value = '';
                }
            };

            // Checkbox kiểm kê theo IMEI
            document.getElementById('qrb-cb-imei').onchange = (e) => {
                if (state.started) return;
                state.useImei = e.target.checked;
                state.statusFilter = 'ALL';
                applyFilterList();
                renderSetupPanel();
                renderAllDisplay();
            };

            // Dropdown lọc trạng thái
            document.getElementById('qrb-status-filter').onchange = (e) => {
                if (state.started) return;
                state.statusFilter = e.target.value;
                applyFilterList();
                renderAllDisplay();
            };

            // Nút Bắt đầu / Dừng tạo mã
            document.getElementById('qrb-btn-start').onclick = () => {
                if (state.rawItems.length === 0) return;

                if (state.started) {
                    // Dừng tạo mã -> quay lại trạng thái ban đầu để điều chỉnh
                    state.started = false;
                    state.currentIdx = 0;
                    renderSetupPanel();
                    renderAllDisplay();
                } else {
                    // Bắt đầu tạo mã -> khóa các nút cấu hình
                    exitSingleCodeMode();
                    applyFilterList();
                    state.started = true;
                    renderSetupPanel();
                    renderAllDisplay();
                }
            };

            // Tạo mã lẻ nhanh
            const singleInp = document.getElementById('qrb-single-inp');
            singleInp.oninput = (e) => {
                state.singleCode = e.target.value;
                renderAllDisplay();
            };
            document.getElementById('qrb-btn-clear-single').onclick = () => {
                exitSingleCodeMode();
                renderAllDisplay();
            };

            // Lọc nhanh trong bảng phải
            document.getElementById('qrb-table-search').oninput = (e) => {
                state.tableSearch = e.target.value;
                renderRightTable();
            };

            // Copy & Tải ảnh QR
            document.getElementById('qrb-btn-copy').onclick = () => {
                const txt = document.getElementById('qrb-code-text').innerText;
                if (!txt || document.getElementById('qrb-code-text').style.display === 'none') {
                    return UI && UI.showToast ? UI.showToast('Chưa có mã!') : alert('Chưa có mã!');
                }
                if (UI && UI.copyToClipboard) UI.copyToClipboard(txt, 'Mã kiểm kê');
                else navigator.clipboard?.writeText(txt);
            };

            document.getElementById('qrb-btn-dl').onclick = () => {
                const canvas = document.getElementById('qrb-canvas');
                if (canvas.style.display === 'none') {
                    return UI && UI.showToast ? UI.showToast('Chưa có mã để tải!') : alert('Chưa có mã!');
                }
                const txt = document.getElementById('qrb-code-text').innerText || 'QR';
                const a = document.createElement('a');
                a.href = canvas.toDataURL('image/png');
                a.download = `KiemKe_${txt.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
                document.body.appendChild(a);
                a.click();
                a.remove();
            };

            // Vuốt trái / phải trên khung QR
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

            renderSetupPanel();
            renderAllDisplay();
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
