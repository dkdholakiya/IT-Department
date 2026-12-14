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

    function mapExportRows(records) {
        return records.map((r, i) => ({
            '#': i + 1,
            'Date': r.scanDate,
            'Faculty Name': r.facultyName,
            'Department': r.department,
            'Email': r.email,
            'Folder Name': r.folderName,
            'Total Folders': Number(r.totalFolders || 0),
            'Non-Empty': Number(r.nonEmptyFolders || 0),
            'Empty': Number(r.emptyFolders || 0),
            'Total Docs': Number(r.totalDocs || 0)
        }));
    }

    function buildPdfSectionHtml(title, records) {
        if (records.length === 0) return '';
        const rowsHtml = records.map((r, i) => `
            <tr>
                <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;">${i + 1}</td>
                <td style="padding:6px;border:1px solid #cbd5e1;">${escapeHtml(r.scanDate)}</td>
                <td style="padding:6px;border:1px solid #cbd5e1;font-weight:600;">${escapeHtml(r.facultyName)}</td>
                <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;">${escapeHtml(r.department)}</td>
                <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;">${Number(r.totalFolders || 0)}</td>
                <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;color:#059669;font-weight:700;">${Number(r.nonEmptyFolders || 0)}</td>
                <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;color:#dc2626;font-weight:700;">${Number(r.emptyFolders || 0)}</td>
                <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;">${Number(r.totalDocs || 0)}</td>
            </tr>
        `).join('');

        return `
            <h3 style="margin:14px 0 6px;font-size:13px;color:#1e293b;">${escapeHtml(title)} (${records.length})</h3>
            <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:10px;">
                <thead>
                    <tr style="background:#f1f5f9;">
                        <th style="padding:6px;border:1px solid #cbd5e1;">#</th>
                        <th style="padding:6px;border:1px solid #cbd5e1;">Date</th>
                        <th style="padding:6px;border:1px solid #cbd5e1;text-align:left;">Faculty</th>
                        <th style="padding:6px;border:1px solid #cbd5e1;">Dept</th>
                        <th style="padding:6px;border:1px solid #cbd5e1;">Folders</th>
                        <th style="padding:6px;border:1px solid #cbd5e1;">Non-Empty</th>
                        <th style="padding:6px;border:1px solid #cbd5e1;">Empty</th>
                        <th style="padding:6px;border:1px solid #cbd5e1;">Docs</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
        `;
    }

    window.exportIndexSummary = function (mode = 'both') {
        if (filteredRecords.length === 0) {
            alert('No records to export.');
            return;
        }
        const suffix = currentDateFilter || new Date().toISOString().slice(0, 10);
        const itRecords = filteredRecords.filter(r => isDeptMatch(r, 'IT'));
        const ceRecords = filteredRecords.filter(r => isDeptMatch(r, 'CE'));

        if ((mode === 'excel' || mode === 'both') && typeof XLSX !== 'undefined') {
            const wb = XLSX.utils.book_new();
            if (itRecords.length > 0) {
                XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mapExportRows(itRecords)), 'IT Department');
            }
            if (ceRecords.length > 0) {
                XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mapExportRows(ceRecords)), 'CE Department');
            }
            if (itRecords.length === 0 && ceRecords.length === 0) {
                XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mapExportRows(filteredRecords)), 'Drive Scan Summaries');
            }
            XLSX.writeFile(wb, `CTLDrive_Summaries_${suffix}.xlsx`);
        }

        if ((mode === 'pdf' || mode === 'both') && typeof html2pdf !== 'undefined') {
            const sectionsHtml =
                buildPdfSectionHtml('IT Department', itRecords) +
                buildPdfSectionHtml('CE Department', ceRecords);

            const container = document.createElement('div');
            container.innerHTML = `
                <div style="font-family:Arial,sans-serif;padding:16px;color:#0f172a;">
                    <h2 style="margin:0 0 4px;">CTL Drive — Date-Wise Scan Summaries</h2>
                    <p style="margin:0 0 12px;font-size:12px;color:#475569;">Filter: ${escapeHtml(currentDateFilter || 'All Dates')} | Dept: ${escapeHtml(currentDeptFilter)} | Records: ${filteredRecords.length}</p>
                    ${sectionsHtml}
                </div>
            `;
            html2pdf().set({
                margin: 8,
                filename: `CTLDrive_Summaries_${suffix}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
            }).from(container).save();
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

