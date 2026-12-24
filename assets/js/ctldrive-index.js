/**
 * CTL Drive Saved Summaries Directory (Index Page)
 * Role-filtered (Super Admin, Sub Admin, HOD see all; Faculty see own)
 */
(function () {
    function getTodayIsoDate() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    let allRecords = Array.isArray(window.CTLDRIVE_INITIAL_RECORDS) ? window.CTLDRIVE_INITIAL_RECORDS : [];
    let filteredRecords = [...allRecords];
    let currentDeptFilter = 'ALL';
    let currentDateFilter = '';
    let currentSearchQuery = '';
    let currentPage = 1;
    let pageSize = 20;
    let datePickerInstance = null;

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function applyFilters() {
        filteredRecords = allRecords.filter(r => {
            if (currentDateFilter && (r.scanDate || '') !== currentDateFilter) {
                return false;
            }
            if (currentDeptFilter !== 'ALL') {
                const d = (r.department || '').toUpperCase();
                if (d !== currentDeptFilter && !d.includes(currentDeptFilter)) return false;
            }
            if (currentSearchQuery) {
                const hay = `${r.facultyName || ''} ${r.email || ''} ${r.department || ''} ${r.folderName || ''} ${r.scanDate || ''}`.toLowerCase();
                if (!hay.includes(currentSearchQuery)) return false;
            }
            return true;
        });

        currentPage = 1;
        renderKPIs();
        renderTable();
    }

    function renderKPIs() {
        let nonEmpty = 0;
        let empty = 0;
        let emails = 0;

        filteredRecords.forEach(r => {
            nonEmpty += Number(r.nonEmptyFolders || 0);
            empty += Number(r.emptyFolders || 0);
            if (r.emailSent) emails++;
        });

        const elScans = document.getElementById('kpiScans');
        const elNonEmpty = document.getElementById('kpiNonEmpty');
        const elEmpty = document.getElementById('kpiEmpty');
        const elEmails = document.getElementById('kpiEmails');
        const elCount = document.getElementById('showingCountLabel');

        if (elScans) elScans.textContent = filteredRecords.length;
        if (elNonEmpty) elNonEmpty.textContent = nonEmpty;
        if (elEmpty) elEmpty.textContent = empty;
        if (elEmails) elEmails.textContent = emails;
        if (elCount) elCount.textContent = `Showing ${filteredRecords.length} record${filteredRecords.length === 1 ? '' : 's'}`;
    }

    function isDeptMatch(record, dept) {
        const d = String(record.department || '').toUpperCase();
        return d === dept || d.includes(dept);
    }

    function buildTableRowsHtml(records, emptyMessage) {
        if (records.length === 0) {
            return `
                <tr>
                    <td colspan="9" class="py-6 text-center text-[var(--text-muted)]">
                        ${escapeHtml(emptyMessage)}
                    </td>
                </tr>
            `;
        }

        return records.map((r, idx) => `
            <tr class="hover:bg-black/5 dark:hover:bg-white/5 transition">
                <td class="py-2.5 px-3 font-mono text-[var(--text-muted)]">${idx + 1}</td>
                <td class="py-2.5 px-3 font-mono whitespace-nowrap">${escapeHtml(r.scanDate)}</td>
                <td class="py-2.5 px-3">
                    <div class="font-bold text-[var(--text-primary)]">${escapeHtml(r.facultyName)}</div>
                    <div class="text-[10.5px] text-[var(--text-muted)]">${escapeHtml(r.email)}</div>
                </td>
                <td class="py-2.5 px-3 font-semibold">${escapeHtml(r.department)}</td>
                <td class="py-2.5 px-3 max-w-[180px] truncate" title="${escapeHtml(r.folderName)}">${escapeHtml(r.folderName || '-')}</td>
                <td class="py-2.5 px-3 text-center font-mono font-bold">${Number(r.totalFolders || 0)}</td>
                <td class="py-2.5 px-3 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">${Number(r.nonEmptyFolders || 0)}</td>
                <td class="py-2.5 px-3 text-center font-mono font-bold text-rose-600 dark:text-rose-400">${Number(r.emptyFolders || 0)}</td>
                <td class="py-2.5 px-3 text-center font-mono">${Number(r.totalDocs || 0)}</td>
            </tr>
        `).join('');
    }

    function renderTable() {
        const itTbody = document.getElementById('itSummaryTableBody');
        const ceTbody = document.getElementById('ceSummaryTableBody');
        const itSection = document.getElementById('itSectionWrapper');
        const ceSection = document.getElementById('ceSectionWrapper');
        const itBadge = document.getElementById('itCountBadge');
        const ceBadge = document.getElementById('ceCountBadge');
        const tableInfoText = document.getElementById('tableInfoText');

        const itRecords = filteredRecords.filter(r => isDeptMatch(r, 'IT'));
        const ceRecords = filteredRecords.filter(r => isDeptMatch(r, 'CE'));

        if (itSection) {
            const showIt = currentDeptFilter === 'ALL' || currentDeptFilter === 'IT';
            itSection.classList.toggle('hidden', !showIt);
        }
        if (ceSection) {
            const showCe = currentDeptFilter === 'ALL' || currentDeptFilter === 'CE';
            ceSection.classList.toggle('hidden', !showCe);
        }

        if (itBadge) itBadge.textContent = `${itRecords.length} record${itRecords.length === 1 ? '' : 's'}`;
        if (ceBadge) ceBadge.textContent = `${ceRecords.length} record${ceRecords.length === 1 ? '' : 's'}`;

        if (itTbody) {
            itTbody.innerHTML = buildTableRowsHtml(itRecords, 'No IT Department Drive scan summaries found for the selected filters.');
        }
        if (ceTbody) {
            ceTbody.innerHTML = buildTableRowsHtml(ceRecords, 'No CE Department Drive scan summaries found for the selected filters.');
        }

        if (tableInfoText) {
            const total = filteredRecords.length;
            tableInfoText.textContent = total === 0
                ? 'Showing 0 of 0 entries'
                : `Showing ${total} entries (IT: ${itRecords.length}, CE: ${ceRecords.length})`;
        }
        renderPagination(1, 1);
    }

    function renderPagination(totalPages, current) {
        const paginationControls = document.getElementById('paginationControls');
        if (!paginationControls) return;
        paginationControls.innerHTML = '';

        if (totalPages < 1) totalPages = 1;

        let html = `
            <button
                type="button"
                class="zs-page-btn"
                ${current <= 1 ? 'disabled' : ''}
                onclick="window.goToCtlDrivePage(${current - 1})"
                title="Previous Page"
            >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/>
                </svg>
            </button>
        `;

        for (let p = 1; p <= totalPages; p++) {
            if (totalPages > 7) {
                if (p > 2 && p < totalPages - 1 && Math.abs(p - current) > 1) {
                    if (p === 3 || p === totalPages - 2) {
                        html += `<span class="px-1 text-xs text-[var(--text-muted)] select-none">...</span>`;
                    }
                    continue;
                }
            }
            html += `
                <button
                    type="button"
                    class="zs-page-btn ${p === current ? 'active' : ''}"
                    onclick="window.goToCtlDrivePage(${p})"
                >
                    ${p}
                </button>
            `;
        }

        html += `
            <button
                type="button"
                class="zs-page-btn"
                ${current >= totalPages ? 'disabled' : ''}
                onclick="window.goToCtlDrivePage(${current + 1})"
                title="Next Page"
            >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/>
                </svg>
            </button>
        `;

        paginationControls.innerHTML = html;
    }

    window.goToCtlDrivePage = function (p) {
        const total = filteredRecords.length;
        const totalPages = pageSize >= 999999 ? 1 : (Math.ceil(total / pageSize) || 1);
        if (p >= 1 && p <= totalPages) {
            currentPage = p;
            renderTable();
        }
    };

    window.setDeptFilter = function (dept) {
        currentDeptFilter = dept;
        document.querySelectorAll('.dept-filter-btn').forEach(btn => {
            const active = btn.dataset.dept === dept;
            btn.classList.toggle('bg-[var(--color-primary)]', active);
            btn.classList.toggle('text-white', active);
            btn.classList.toggle('text-[var(--text-muted)]', !active);
        });
        applyFilters();
    };

    window.clearDateFilter = function () {
        currentDateFilter = '';
        if (datePickerInstance) datePickerInstance.clear();
        const el = document.getElementById('filterDate');
        if (el) el.value = '';
        const clearBtn = document.getElementById('clearDateBtn');
        if (clearBtn) clearBtn.classList.add('hidden');
        applyFilters();
    };

    function getExportMeta() {
        const brandName = window.PORTAL_BRAND_NAME || 'Engineering Dept CE & IT';
        const filterParts = [
            `Date: ${currentDateFilter || 'All Dates'}`,
            `Dept: ${currentDeptFilter || 'ALL'}`
        ];
        if (currentSearchQuery) {
            filterParts.push(`Search: "${currentSearchQuery}"`);
        }
        const now = new Date();
        const generatedAt = now.toLocaleString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
        return {
            brandName,
            logoUrl: window.PORTAL_LOGO_URL || '',
            filterLabel: filterParts.join(' | '),
            generatedAt
        };
    }

    function computeTotals(records) {
        return records.reduce((acc, r) => {
            acc.totalFolders += Number(r.totalFolders || 0);
            acc.nonEmpty += Number(r.nonEmptyFolders || 0);
            acc.empty += Number(r.emptyFolders || 0);
            acc.totalDocs += Number(r.totalDocs || 0);
            return acc;
        }, { totalFolders: 0, nonEmpty: 0, empty: 0, totalDocs: 0 });
    }

    function buildExcelSheet(title, records, meta) {
        const headers = [
            'Index', 'Date', 'Faculty Name', 'Department', 'Email',
            'Folder Name', 'Total Folders', 'Non-Empty', 'Empty', 'Total Docs'
        ];
        const totals = computeTotals(records);
        const rows = records.map((r, i) => [
            i + 1,
            r.scanDate || '',
            r.facultyName || '',
            r.department || '',
            r.email || '',
            r.folderName || '-',
            Number(r.totalFolders || 0),
            Number(r.nonEmptyFolders || 0),
            Number(r.emptyFolders || 0),
            Number(r.totalDocs || 0)
        ]);

        const aoa = [
            [`${meta.brandName} — CE & IT Academic Portal`],
            [`CTL Drive — ${title} Date-Wise Scan Summaries`],
            [`${meta.filterLabel} | Generated: ${meta.generatedAt} | Records: ${records.length}`],
            [],
            headers,
            ...rows,
            ['', '', 'TOTAL', '', '', '', totals.totalFolders, totals.nonEmpty, totals.empty, totals.totalDocs]
        ];

        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } },
            { s: { r: 2, c: 0 }, e: { r: 2, c: 9 } },
            { s: { r: 3, c: 0 }, e: { r: 3, c: 9 } }
        ];
        ws['!cols'] = [
            { wch: 7 },
            { wch: 13 },
            { wch: 24 },
            { wch: 12 },
            { wch: 28 },
            { wch: 26 },
            { wch: 13 },
            { wch: 11 },
            { wch: 10 },
            { wch: 12 }
        ];
        ws['!autofilter'] = { ref: `A5:J${5 + records.length}` };
        return ws;
    }

    function loadLogoDataUrl(url) {
        return new Promise((resolve) => {
            if (!url) {
                resolve(null);
                return;
            }
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth || 128;
                    canvas.height = img.naturalHeight || 128;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/png'));
                } catch (_err) {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = url;
        });
    }

    function buildPdfSectionHtml(title, records, accentHex) {
        if (records.length === 0) return '';
        const totals = computeTotals(records);
        const cellBorder = 'border:1px solid #94a3b8;';
        const thBorder = 'border:1px solid rgba(255,255,255,0.35);';

        const cellPad = '3.5px 6px';
        const numPad = '3.5px 4px';

        const rowsHtml = records.map((r, i) => {
            const rowBg = i % 2 === 1 ? '#f8fafc' : '#ffffff';
            return `
                <tr style="background:${rowBg};">
                    <td style="padding:${numPad};${cellBorder}text-align:center;color:#64748b;">${i + 1}</td>
                    <td style="padding:${numPad};${cellBorder}text-align:center;white-space:nowrap;">${escapeHtml(r.scanDate)}</td>
                    <td style="padding:${cellPad};${cellBorder}word-break:break-word;line-height:1.2;">
                        <div style="font-weight:700;color:#0f172a;">${escapeHtml(r.facultyName)}</div>
                        <div style="font-size:9px;color:#64748b;margin-top:1px;">${escapeHtml(r.email)}</div>
                    </td>
                    <td style="padding:${cellPad};${cellBorder}word-break:break-word;color:#334155;">${escapeHtml(r.folderName || '-')}</td>
                    <td style="padding:${numPad};${cellBorder}text-align:center;font-weight:600;">${Number(r.totalFolders || 0)}</td>
                    <td style="padding:${numPad};${cellBorder}text-align:center;color:#059669;font-weight:700;">${Number(r.nonEmptyFolders || 0)}</td>
                    <td style="padding:${numPad};${cellBorder}text-align:center;color:#dc2626;font-weight:700;">${Number(r.emptyFolders || 0)}</td>
                    <td style="padding:${numPad};${cellBorder}text-align:center;color:#1e293b;">${Number(r.totalDocs || 0)}</td>
                </tr>
            `;
        }).join('');

        return `
            <div style="width:100%;">
                <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;margin-bottom:6px;background:#f1f5f9;border-left:4px solid ${accentHex};border-radius:4px;">
                    <div>
                        <div style="font-size:14px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.4px;">${escapeHtml(title)}</div>
                        <div style="font-size:10.5px;color:#475569;margin-top:1px;">Total Scans: <strong>${records.length}</strong></div>
                    </div>
                    <div style="font-size:10.5px;color:#334155;text-align:right;">
                        Folders: <strong>${totals.totalFolders}</strong> &nbsp;|&nbsp;
                        <span style="color:#059669;">Non-Empty: <strong>${totals.nonEmpty}</strong></span> &nbsp;|&nbsp;
                        <span style="color:#dc2626;">Empty: <strong>${totals.empty}</strong></span> &nbsp;|&nbsp;
                        Docs: <strong>${totals.totalDocs}</strong>
                    </div>
                </div>
                <table style="width:100%;box-sizing:border-box;table-layout:fixed;border-collapse:separate;border-spacing:2px;border:1.5px solid #475569;background:#ffffff;font-size:11px;line-height:1.3;">
                    <thead>
                        <tr style="background:${accentHex};color:#ffffff;font-size:11.5px;">
                            <th style="width:7%;padding:6px 4px;${thBorder}text-align:center;">Index</th>
                            <th style="width:12%;padding:6px 4px;${thBorder}text-align:center;">Date</th>
                            <th style="padding:6px 6px;${thBorder}text-align:left;">Faculty</th>
                            <th style="width:20%;padding:6px 6px;${thBorder}text-align:left;">Folder Name</th>
                            <th style="width:9%;padding:6px 4px;${thBorder}text-align:center;">Folders</th>
                            <th style="width:11%;padding:6px 4px;${thBorder}text-align:center;">Non-Empty</th>
                            <th style="width:8%;padding:6px 4px;${thBorder}text-align:center;">Empty</th>
                            <th style="width:8%;padding:6px 4px;${thBorder}text-align:center;">Docs</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr style="background:#ffffff;">
                            <td colspan="8" style="height:8px;padding:3px 6px;${cellBorder}">&nbsp;</td>
                        </tr>
                        ${rowsHtml}
                    </tbody>
                    <tfoot>
                        <tr style="background:#e2e8f0;font-weight:700;color:#0f172a;">
                            <td colspan="4" style="padding:6px;${cellBorder}text-align:right;">Department Total (${records.length} scans)</td>
                            <td style="padding:6px 4px;${cellBorder}text-align:center;">${totals.totalFolders}</td>
                            <td style="padding:6px 4px;${cellBorder}text-align:center;color:#059669;">${totals.nonEmpty}</td>
                            <td style="padding:6px 4px;${cellBorder}text-align:center;color:#dc2626;">${totals.empty}</td>
                            <td style="padding:6px 4px;${cellBorder}text-align:center;">${totals.totalDocs}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        `;
    }

    function applyPdfHeaderAndFooter(pdf, meta, logoDataUrl) {
        const totalPages = pdf.internal.getNumberOfPages();
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const marginX = 5;

        for (let i = 1; i <= totalPages; i++) {
            pdf.setPage(i);

            // Running Header
            let textX = marginX;
            if (logoDataUrl) {
                try {
                    pdf.addImage(logoDataUrl, 'PNG', marginX, 5.5, 11.5, 11.5);
                    textX = marginX + 14.5;
                } catch (_err) {
                    textX = marginX;
                }
            }

            pdf.setFont('times', 'bold');
            pdf.setFontSize(13.5);
            pdf.setTextColor(15, 23, 42);
            pdf.text(meta.brandName, textX, 10.5);

            pdf.setFont('times', 'normal');
            pdf.setFontSize(10);
            pdf.setTextColor(71, 85, 105);
            pdf.text('CTL Drive — Date-Wise Scan Summaries', textX, 15.5);

            pdf.setFont('times', 'normal');
            pdf.setFontSize(9);
            pdf.setTextColor(71, 85, 105);
            pdf.text(meta.filterLabel, pageWidth - marginX, 10.5, { align: 'right' });
            pdf.setTextColor(100, 116, 139);
            pdf.text(`Generated: ${meta.generatedAt}`, pageWidth - marginX, 15.5, { align: 'right' });

            pdf.setDrawColor(203, 213, 225);
            pdf.setLineWidth(0.4);
            pdf.line(marginX, 19.5, pageWidth - marginX, 19.5);

            // Running Footer
            pdf.setDrawColor(203, 213, 225);
            pdf.setLineWidth(0.3);
            pdf.line(marginX, pageHeight - 11.5, pageWidth - marginX, pageHeight - 11.5);

            pdf.setFont('times', 'normal');
            pdf.setFontSize(9.5);
            pdf.setTextColor(100, 116, 139);
            pdf.text(`${meta.brandName} • CE & IT Academic Portal`, marginX, pageHeight - 6.5);

            pdf.setFont('times', 'bold');
            pdf.setTextColor(51, 65, 85);
            pdf.text(`Page ${i} of ${totalPages}`, pageWidth - marginX, pageHeight - 6.5, { align: 'right' });
        }
    }

    window.exportIndexSummary = async function (mode = 'both') {
        if (filteredRecords.length === 0) {
            alert('No records to export.');
            return;
        }
        const suffix = currentDateFilter || new Date().toISOString().slice(0, 10);
        const itRecords = filteredRecords.filter(r => isDeptMatch(r, 'IT'));
        const ceRecords = filteredRecords.filter(r => isDeptMatch(r, 'CE'));
        const otherRecords = filteredRecords.filter(r => !isDeptMatch(r, 'IT') && !isDeptMatch(r, 'CE'));
        const meta = getExportMeta();

        if ((mode === 'excel' || mode === 'both') && typeof XLSX !== 'undefined') {
            const wb = XLSX.utils.book_new();
            if (itRecords.length > 0) {
                XLSX.utils.book_append_sheet(wb, buildExcelSheet('IT Department', itRecords, meta), 'IT Department');
            }
            if (ceRecords.length > 0) {
                XLSX.utils.book_append_sheet(wb, buildExcelSheet('CE Department', ceRecords, meta), 'CE Department');
            }
            if (otherRecords.length > 0 || (itRecords.length === 0 && ceRecords.length === 0)) {
                const fallbackRows = otherRecords.length > 0 ? otherRecords : filteredRecords;
                XLSX.utils.book_append_sheet(wb, buildExcelSheet('Other Departments', fallbackRows, meta), 'Drive Scan Summaries');
            }
            XLSX.writeFile(wb, `CTLDrive_Summaries_${suffix}.xlsx`);
        }

        if ((mode === 'pdf' || mode === 'both') && typeof html2pdf !== 'undefined') {
            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }
            const logoDataUrl = await loadLogoDataUrl(meta.logoUrl);
            const sections = [];
            if (itRecords.length > 0) {
                sections.push({ title: 'IT Department', records: itRecords, color: '#312e81' });
            }
            if (ceRecords.length > 0) {
                sections.push({ title: 'CE Department', records: ceRecords, color: '#4c1d95' });
            }
            if (otherRecords.length > 0) {
                sections.push({ title: 'Other Departments', records: otherRecords, color: '#1e293b' });
            }

            const themeFont = window.PORTAL_FONT_FAMILY
                || (window.getComputedStyle && getComputedStyle(document.body).fontFamily)
                || "'PT Serif', Georgia, 'Times New Roman', serif";

            const emptyPlaceholder = document.createElement('div');
            const pdf = await html2pdf().set({
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            }).from(emptyPlaceholder).toPdf().get('pdf');

            const marginTop = 21.5;
            const pageFullWidth = 210;
            const maxContentHeight = 262.5;

            for (let idx = 0; idx < sections.length; idx++) {
                const sec = sections[idx];
                const sectionEl = document.createElement('div');
                sectionEl.style.width = '210mm';
                sectionEl.style.margin = '0';
                sectionEl.style.padding = '0 5mm';
                sectionEl.style.boxSizing = 'border-box';
                sectionEl.style.background = '#ffffff';
                sectionEl.style.fontFamily = themeFont;
                sectionEl.style.color = '#0f172a';
                sectionEl.innerHTML = `<style>.ctldrive-pdf-root, .ctldrive-pdf-root * { font-family: ${themeFont} !important; box-sizing: border-box; }</style><div class="ctldrive-pdf-root" style="width:100%;">${buildPdfSectionHtml(sec.title, sec.records, sec.color)}</div>`;

                const canvas = await html2pdf().set({
                    margin: 0,
                    html2canvas: {
                        scale: 2,
                        useCORS: true,
                        backgroundColor: '#ffffff',
                        scrollX: 0,
                        scrollY: 0
                    }
                }).from(sectionEl).toCanvas().get('canvas');

                if (idx > 0) {
                    pdf.addPage();
                }

                const drawWidth = pageFullWidth;
                let drawHeight = (canvas.height * drawWidth) / canvas.width;

                // Keep full 200mm content width (210mm canvas with 5mm padding each side)
                if (drawHeight > maxContentHeight) {
                    drawHeight = maxContentHeight;
                }

                const imgData = canvas.toDataURL('image/jpeg', 0.98);
                pdf.addImage(imgData, 'JPEG', 0, marginTop, drawWidth, drawHeight);
            }

            applyPdfHeaderAndFooter(pdf, meta, logoDataUrl);
            pdf.save(`CTLDrive_Summaries_${suffix}.pdf`);
        }
    };

    window.addEventListener('portal:search', (e) => {
        currentSearchQuery = (e.detail?.query || '').toLowerCase().trim();
        applyFilters();
    });

    window.addEventListener('DOMContentLoaded', () => {
        const dateEl = document.getElementById('filterDate');
        const clearBtn = document.getElementById('clearDateBtn');
        if (dateEl && typeof flatpickr !== 'undefined') {
            datePickerInstance = flatpickr(dateEl, {
                dateFormat: 'Y-m-d',
                defaultDate: currentDateFilter,
                onChange: function (_selectedDates, dateStr) {
                    currentDateFilter = dateStr || '';
                    if (clearBtn) clearBtn.classList.toggle('hidden', !currentDateFilter);
                    applyFilters();
                }
            });
            if (clearBtn && currentDateFilter) {
                clearBtn.classList.remove('hidden');
            }
        } else if (dateEl && currentDateFilter) {
            dateEl.value = currentDateFilter;
            if (clearBtn) clearBtn.classList.remove('hidden');
        }

        const pageSizeSelect = document.getElementById('pageSizeSelect');
        if (pageSizeSelect) {
            pageSizeSelect.addEventListener('change', (e) => {
                const val = e.target.value;
                pageSize = (val === 'all') ? 999999 : (parseInt(val, 10) || 20);
                currentPage = 1;
                renderTable();
            });
        }

        applyFilters();
    });
})();

