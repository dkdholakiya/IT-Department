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
    let currentDateFilter = getTodayIsoDate();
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

    function renderTable() {
        const tbody = document.getElementById('summaryTableBody');
        const tableInfoText = document.getElementById('tableInfoText');
        if (!tbody) return;

        const total = filteredRecords.length;
        const totalPages = pageSize >= 999999 ? 1 : (Math.ceil(total / pageSize) || 1);
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        const startIdx = pageSize >= 999999 ? 0 : (currentPage - 1) * pageSize;
        const endIdx = pageSize >= 999999 ? total : Math.min(startIdx + pageSize, total);
        const pageRecords = filteredRecords.slice(startIdx, endIdx);

        if (pageRecords.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="11" class="py-10 text-center text-[var(--text-muted)]">
                        No saved Drive scan summaries found for the selected filters.
                    </td>
                </tr>
            `;
            if (tableInfoText) tableInfoText.textContent = 'Showing 0 of 0 entries';
            renderPagination(0, 1);
            return;
        }

        tbody.innerHTML = pageRecords.map((r, idx) => {
            const globalIndex = startIdx + idx + 1;
            const emailBadge = r.emailSent
                ? `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">Sent</span>`
                : `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold text-[10px]">${escapeHtml(r.emailStatus || 'Not Sent')}</span>`;

            return `
                <tr class="hover:bg-black/5 dark:hover:bg-white/5 transition">
                    <td class="py-2.5 px-3 font-mono text-[var(--text-muted)]">${globalIndex}</td>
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
                    <td class="py-2.5 px-3 text-center">${emailBadge}</td>
                    <td class="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                        <button type="button" onclick="openDetailModal('${escapeHtml(r.id)}')" class="px-2 py-1 rounded-lg glass-pill text-[11px] font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white transition cursor-pointer">View</button>
                        <button type="button" onclick="deleteSummaryRecord('${escapeHtml(r.id)}')" class="px-2 py-1 rounded-lg glass-pill text-[11px] font-bold text-rose-500 hover:bg-rose-500 hover:text-white transition cursor-pointer">Delete</button>
                    </td>
                </tr>
            `;
        }).join('');

        if (tableInfoText) {
            tableInfoText.textContent = `Showing ${startIdx + 1}–${endIdx} of ${total} entries`;
        }
        renderPagination(totalPages, currentPage);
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

    window.openDetailModal = function (id) {
        const rec = allRecords.find(r => r.id === id);
        if (!rec) return;
        const modal = document.getElementById('detailModal');
        document.getElementById('detailModalTitle').textContent = `${rec.facultyName} — ${rec.folderName || 'Drive Scan'}`;
        document.getElementById('detailModalSub').textContent = `Scanned: ${rec.scannedAt || rec.scanDate} | Email: ${rec.emailStatus}`;

        const details = Array.isArray(rec.details) ? rec.details : [];
        const body = document.getElementById('detailModalBody');
        if (details.length === 0) {
            body.innerHTML = `<p class="text-[var(--text-muted)] py-4 text-center">No folder breakdown stored for this record.</p>`;
        } else {
            body.innerHTML = `
                <table class="w-full border-collapse text-xs">
                    <thead>
                        <tr class="bg-black/5 dark:bg-white/5">
                            <th class="p-2 text-left">Class / Activity</th>
                            <th class="p-2 text-center">Status</th>
                            <th class="p-2 text-center">Files</th>
                            <th class="p-2 text-left">File Names</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${details.map(d => `
                            <tr class="border-t border-black/5 dark:border-white/5">
                                <td class="p-2 font-semibold">${escapeHtml(d.className)} &gt; ${escapeHtml(d.activityName)}</td>
                                <td class="p-2 text-center font-bold ${d.status === 'EMPTY' ? 'text-rose-500' : 'text-emerald-500'}">${escapeHtml(d.status)}</td>
                                <td class="p-2 text-center font-mono">${Number(d.fileCount || 0)}</td>
                                <td class="p-2 text-[var(--text-muted)]">${escapeHtml((d.files || []).join(', ') || '-')}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        }
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    };

    window.closeDetailModal = function () {
        const modal = document.getElementById('detailModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    };

    window.deleteSummaryRecord = async function (id) {
        if (!confirm('Delete this saved scan summary?')) return;
        const apiUrl = (window.APP_BASE_URL ? window.APP_BASE_URL.replace(/\/?$/, '/') : './') + 'api/ctldrive-records?id=' + encodeURIComponent(id);
        try {
            const res = await fetch(apiUrl, { method: 'DELETE' });
            const data = await res.json();
            if (!res.ok || !data.success) throw new Error(data.error || 'Delete failed');
            allRecords = allRecords.filter(r => r.id !== id);
            applyFilters();
            if (window.showPortalToast) window.showPortalToast('Record deleted.', 'success');
        } catch (err) {
            alert('Error deleting record: ' + err.message);
        }
    };

    window.exportIndexSummary = function (mode = 'both') {
        if (filteredRecords.length === 0) {
            alert('No records to export.');
            return;
        }
        const suffix = currentDateFilter || new Date().toISOString().slice(0, 10);

        if ((mode === 'excel' || mode === 'both') && typeof XLSX !== 'undefined') {
            const rows = filteredRecords.map((r, i) => ({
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
            const ws = XLSX.utils.json_to_sheet(rows);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Drive Scan Summaries');
            XLSX.writeFile(wb, `CTLDrive_Summaries_${suffix}.xlsx`);
        }

        if ((mode === 'pdf' || mode === 'both') && typeof html2pdf !== 'undefined') {
            const rowsHtml = filteredRecords.map((r, i) => `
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

            const container = document.createElement('div');
            container.innerHTML = `
                <div style="font-family:Arial,sans-serif;padding:16px;color:#0f172a;">
                    <h2 style="margin:0 0 4px;">CTL Drive — Date-Wise Scan Summaries</h2>
                    <p style="margin:0 0 12px;font-size:12px;color:#475569;">Filter: ${escapeHtml(currentDateFilter || 'All Dates')} | Dept: ${escapeHtml(currentDeptFilter)} | Records: ${filteredRecords.length}</p>
                    <table style="width:100%;border-collapse:collapse;font-size:11px;">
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

