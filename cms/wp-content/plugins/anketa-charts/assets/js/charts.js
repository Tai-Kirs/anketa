(function () {
    'use strict';

    const cfg = window.AnketaChartsConfig || {
        restUrl: '/wp-json/anketa-charts/v1',
        accentColor: '#866EE8',
        showPercentages: true,
        showScores: true,
        showCsvExport: true,
    };

    const tooltip = document.createElement('div');
    tooltip.className = 'ac-tooltip';
    tooltip.hidden = true;
    document.body.appendChild(tooltip);

    function showTooltip(e, html) {
        tooltip.innerHTML = html;
        tooltip.hidden = false;
        const pad = 14;
        const rect = tooltip.getBoundingClientRect();
        let x = e.clientX + pad;
        let y = e.clientY - rect.height - pad;
        if (x + rect.width > window.innerWidth - 10) {
            x = e.clientX - rect.width - pad;
        }
        if (y < 10) {
            y = e.clientY + pad;
        }
        tooltip.style.left = x + 'px';
        tooltip.style.top = y + 'px';
    }

    function hideTooltip() {
        tooltip.hidden = true;
    }

    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function toIso(d) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function formatRu(iso) {
        if (!iso) return '';
        const p = iso.split('-');
        return p.length === 3 ? `${p[2]}.${p[1]}.${p[0]}` : iso;
    }

    function getPresetRange(preset) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const d = (offset) => {
            const copy = new Date(today);
            copy.setDate(copy.getDate() + offset);
            return copy;
        };
        const dayOfWeek = (today.getDay() + 6) % 7; // пн = 0

        switch (preset) {
            case 'today':
                return { from: toIso(today), to: toIso(today), label: 'Сегодня' };
            case 'yesterday':
                return { from: toIso(d(-1)), to: toIso(d(-1)), label: 'Вчера' };
            case 'week':
                return { from: toIso(d(-dayOfWeek)), to: toIso(today), label: 'Эта неделя' };
            case 'last_week':
                return { from: toIso(d(-dayOfWeek - 7)), to: toIso(d(-dayOfWeek - 1)), label: 'Прошлая неделя' };
            case 'month':
                return { from: toIso(new Date(today.getFullYear(), today.getMonth(), 1)), to: toIso(today), label: 'Этот месяц' };
            case 'last_month':
                return {
                    from: toIso(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
                    to: toIso(new Date(today.getFullYear(), today.getMonth(), 0)),
                    label: 'Прошлый месяц',
                };
            case 'all':
            default:
                return { from: '', to: '', label: 'За всё время' };
        }
    }

    function renderKpis(el, summary) {
        if (!el || !summary) return;
        const cards = [
            { label: 'Всего ответов', value: summary.totalSubmissions ?? 0 },
            { label: 'Вопросов в анкете', value: summary.questionsCount ?? 0 },
            { label: 'Дней с ответами', value: summary.uniqueDays ?? 0 },
        ];
        if (summary.hasScores && summary.avgScore !== null) {
            cards.push({
                label: 'Средний балл',
                value: `${summary.avgScore} / ${summary.maxPossibleScore}`,
            });
        }
        el.innerHTML = cards.map(c => `
            <div class="ac-kpi-card">
                <span class="ac-kpi-label">${esc(c.label)}</span>
                <strong class="ac-kpi-value">${esc(c.value)}</strong>
            </div>
        `).join('');
    }

    function renderLineChart(container, timeline) {
        if (!container) return;
        if (!Array.isArray(timeline) || timeline.length === 0) {
            container.innerHTML = '<div class="ac-empty-box">Нет данных для отображения за выбранный период</div>';
            return;
        }

        const W = 900;
        const H = 320;
        const padL = 52;
        const padR = 26;
        const padT = 22;
        const padB = 42;
        const innerW = W - padL - padR;
        const innerH = H - padT - padB;

        const maxVal = Math.max(1, ...timeline.map(p => p.answers));
        const yMax = Math.ceil(maxVal * 1.15);
        const yTicks = Math.min(5, Math.max(1, yMax));

        const xFor = (i) => timeline.length === 1 ? padL + innerW / 2 : padL + (innerW * i) / (timeline.length - 1);
        const yFor = (v) => padT + innerH - (v / yMax) * innerH;

        let gridSvg = '';
        for (let i = 0; i <= yTicks; i++) {
            const val = Math.round((yMax * i) / yTicks);
            const y = yFor(val);
            gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(15,4,57,0.08)" stroke-width="1" />`;
            gridSvg += `<text x="${padL - 10}" y="${y + 4}" text-anchor="end" font-size="12" fill="rgba(15,4,57,0.6)">${val}</text>`;
        }

        const stepLabel = Math.max(1, Math.ceil(timeline.length / 10));
        let xLabels = '';
        timeline.forEach((pt, idx) => {
            if (idx % stepLabel === 0 || idx === timeline.length - 1) {
                const x = xFor(idx);
                xLabels += `<text x="${x}" y="${H - 12}" text-anchor="middle" font-size="12" fill="rgba(15,4,57,0.7)">${esc(pt.label)}</text>`;
            }
        });

        const coords = timeline.map((pt, i) => ({ x: xFor(i), y: yFor(pt.answers), pt }));
        const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
        const areaPath = coords.length > 1
            ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`
            : '';

        const dots = coords.map((c, idx) => `
            <circle class="ac-dot" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5"
                fill="#fff" stroke="${esc(cfg.accentColor)}" stroke-width="3"
                data-idx="${idx}" style="cursor:pointer;" />
        `).join('');

        container.innerHTML = `
            <svg class="ac-line-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
                <defs>
                    <linearGradient id="acAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="${esc(cfg.accentColor)}" stop-opacity="0.22" />
                        <stop offset="100%" stop-color="${esc(cfg.accentColor)}" stop-opacity="0.01" />
                    </linearGradient>
                </defs>
                ${gridSvg}
                <line x1="${padL}" y1="${padT + innerH}" x2="${W - padR}" y2="${padT + innerH}" stroke="rgba(15,4,57,0.3)" stroke-width="1" />
                ${areaPath ? `<path d="${areaPath}" fill="url(#acAreaGrad)" />` : ''}
                ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="${esc(cfg.accentColor)}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />` : ''}
                ${xLabels}
                ${dots}
            </svg>
        `;

        container.querySelectorAll('.ac-dot').forEach(dot => {
            const idx = Number(dot.getAttribute('data-idx'));
            const pt = timeline[idx];
            dot.addEventListener('mouseenter', (e) => {
                dot.setAttribute('r', '7');
                showTooltip(e, `<strong>${esc(formatRu(pt.date))}</strong><br/>Ответов: <strong>${esc(pt.answers)}</strong>`);
            });
            dot.addEventListener('mousemove', (e) => {
                showTooltip(e, `<strong>${esc(formatRu(pt.date))}</strong><br/>Ответов: <strong>${esc(pt.answers)}</strong>`);
            });
            dot.addEventListener('mouseleave', () => {
                dot.setAttribute('r', '5');
                hideTooltip();
            });
        });
    }

    function renderBars(container, questions) {
        if (!container) return;
        if (!Array.isArray(questions) || questions.length === 0) {
            container.innerHTML = '<div class="ac-empty-box">В анкете пока нет вопросов с ответами</div>';
            return;
        }

        container.innerHTML = questions.map(q => {
            const segs = (q.options || []).filter(o => o.count > 0).map(o => `
                <div class="ac-bar-seg"
                     style="width:${o.percent}%;background-color:${esc(o.color)};"
                     data-tip-title="${esc(o.name)}"
                     data-tip-count="${esc(o.count)}"
                     data-tip-pct="${esc(o.percent)}"></div>
            `).join('');

            const legend = (q.options || []).map(o => `
                <div class="ac-variant">
                    <div class="ac-color-circle">
                        <div class="ac-color-dot" style="background-color:${esc(o.color)};"></div>
                    </div>
                    <span class="ac-variant-name">${esc(o.name)}${q.isScore && cfg.showScores ? ` <small style="color:rgba(15,4,57,0.45)">(${o.score} б.)</small>` : ''}</span>
                    <span class="ac-variant-meta">${esc(o.count)}${cfg.showPercentages ? ` (${esc(o.percent)}%)` : ''}</span>
                </div>
            `).join('');

            const scoreBadge = (q.isScore && q.avgScore !== null && cfg.showScores)
                ? `<span class="ac-score-badge">Средний балл: ${esc(q.avgScore)}</span>`
                : '';

            return `
                <article class="ac-stats-card">
                    <div class="ac-stats-card-head">
                        <h3 class="ac-stats-title">${esc(q.name)}</h3>
                        ${scoreBadge}
                    </div>
                    <div class="ac-bar-track">${segs}</div>
                    <div class="ac-answers-grid">${legend}</div>
                </article>
            `;
        }).join('');

        container.querySelectorAll('.ac-bar-seg').forEach(seg => {
            const title = seg.getAttribute('data-tip-title');
            const count = seg.getAttribute('data-tip-count');
            const pct = seg.getAttribute('data-tip-pct');
            seg.addEventListener('mouseenter', (e) => {
                showTooltip(e, `<strong>${esc(title)}</strong><br/>Ответов: <strong>${esc(count)}</strong> (${esc(pct)}%)`);
            });
            seg.addEventListener('mousemove', (e) => {
                showTooltip(e, `<strong>${esc(title)}</strong><br/>Ответов: <strong>${esc(count)}</strong> (${esc(pct)}%)`);
            });
            seg.addEventListener('mouseleave', hideTooltip);
        });
    }

    function renderSummary(container, data) {
        if (!container) return;
        const rows = (data.questions || []).map((q, i) => {
            const topOpt = [...(q.options || [])].sort((a, b) => b.count - a.count)[0];
            return `
                <tr>
                    <td>${i + 1}</td>
                    <td><strong>${esc(q.name)}</strong></td>
                    <td>${q.type === 1 ? 'Несколько' : 'Один'}</td>
                    <td>${esc(q.responses)}</td>
                    <td>${topOpt ? `${esc(topOpt.name)} (${esc(topOpt.percent)}%)` : '—'}</td>
                    <td>${q.isScore && q.avgScore !== null ? `<strong>${esc(q.avgScore)}</strong>` : '—'}</td>
                </tr>
            `;
        }).join('');

        container.innerHTML = `
            <div class="ac-summary-table-wrap">
                <h2 class="ac-section-title" style="margin-bottom:1rem;">Сводная таблица и баллы</h2>
                <table class="ac-summary-table">
                    <thead>
                        <tr>
                            <th>№</th>
                            <th>Вопрос</th>
                            <th>Тип</th>
                            <th>Ответов</th>
                            <th>Популярный вариант</th>
                            <th>Ср. балл</th>
                        </tr>
                    </thead>
                    <tbody>${rows || '<tr><td colspan="6">Нет данных</td></tr>'}</tbody>
                </table>
            </div>
        `;
    }

    function initRoot(root) {
        const anketId = root.getAttribute('data-anket-id');
        const exportBase = root.getAttribute('data-export-url');
        const kpiEl = root.querySelector('[data-ac-kpis]');
        const lineEl = root.querySelector('[data-ac-line-chart]');
        const barsEl = root.querySelector('[data-ac-bars-list]');
        const summaryEl = root.querySelector('[data-ac-summary]');
        const exportBtn = root.querySelector('[data-ac-export]');

        const dateWrap = root.querySelector('[data-ac-datepicker]');
        const dateToggle = root.querySelector('[data-ac-date-toggle]');
        const datePopup = root.querySelector('[data-ac-date-popup]');
        const dateLabel = root.querySelector('[data-ac-date-label]');
        const fromInput = root.querySelector('[data-ac-from]');
        const toInput = root.querySelector('[data-ac-to]');
        const applyBtn = root.querySelector('[data-ac-apply]');

        let currentFrom = '';
        let currentTo = '';

        function renderAll(data) {
            renderKpis(kpiEl, data.summary);
            renderLineChart(lineEl, data.timeline);
            renderBars(barsEl, data.questions);
            renderSummary(summaryEl, data);
            if (exportBtn) {
                const params = new URLSearchParams();
                if (currentFrom) params.set('from', currentFrom);
                if (currentTo) params.set('to', currentTo);
                exportBtn.href = exportBase + (params.toString() ? '?' + params.toString() : '');
            }
        }

        try {
            const initial = JSON.parse(root.getAttribute('data-initial') || '{}');
            if (initial && initial.summary) {
                renderAll(initial);
            }
        } catch (err) {
            console.error('Ошибка разбора начальных данных графиков:', err);
        }

        async function fetchStats(from, to) {
            currentFrom = from || '';
            currentTo = to || '';
            const params = new URLSearchParams();
            if (currentFrom) params.set('from', currentFrom);
            if (currentTo) params.set('to', currentTo);
            const url = `${cfg.restUrl}/anket/${anketId}/stats` + (params.toString() ? `?${params.toString()}` : '');
            try {
                root.style.opacity = '0.6';
                const res = await fetch(url);
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const data = await res.json();
                renderAll(data);
            } catch (err) {
                console.error('Не удалось обновить графики:', err);
            } finally {
                root.style.opacity = '1';
            }
        }

        // Tabs
        root.querySelectorAll('[data-ac-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.getAttribute('data-ac-tab');
                root.querySelectorAll('[data-ac-tab]').forEach(b => b.classList.toggle('is-active', b === btn));
                root.querySelectorAll('[data-ac-panel]').forEach(p => {
                    p.hidden = p.getAttribute('data-ac-panel') !== target;
                });
            });
        });

        // Date picker
        if (dateToggle && datePopup) {
            dateToggle.addEventListener('click', (e) => {
                e.stopPropagation();
                datePopup.hidden = !datePopup.hidden;
            });
            document.addEventListener('click', (e) => {
                if (dateWrap && !dateWrap.contains(e.target)) {
                    datePopup.hidden = true;
                }
            });

            datePopup.querySelectorAll('[data-preset]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const preset = btn.getAttribute('data-preset');
                    const range = getPresetRange(preset);
                    datePopup.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('is-active', b === btn));
                    if (fromInput) fromInput.value = range.from;
                    if (toInput) toInput.value = range.to;
                    if (dateLabel) dateLabel.textContent = range.label;
                    datePopup.hidden = true;
                    fetchStats(range.from, range.to);
                });
            });

            if (applyBtn) {
                applyBtn.addEventListener('click', () => {
                    const f = fromInput ? fromInput.value : '';
                    const t = toInput ? toInput.value : '';
                    datePopup.querySelectorAll('[data-preset]').forEach(b => b.classList.remove('is-active'));
                    if (dateLabel) {
                        dateLabel.textContent = (f || t)
                            ? `${f ? formatRu(f) : '…'} — ${t ? formatRu(t) : '…'}`
                            : 'За всё время';
                    }
                    datePopup.hidden = true;
                    fetchStats(f, t);
                });
            }
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('[data-anketa-charts]').forEach(initRoot);
    });
})();
