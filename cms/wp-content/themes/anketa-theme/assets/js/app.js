(function () {
    'use strict';

    const cfg = window.AnketaConfig || {};
    const icons = cfg.icons || {};

    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatRuDate(iso) {
        if (!iso) return '';
        const p = String(iso).slice(0, 10).split('-');
        return p.length === 3 ? `${p[2]}.${p[1]}.${p[0]}` : iso;
    }

    async function apiFetch(path, options = {}) {
        const headers = Object.assign({
            'Content-Type': 'application/json',
            'X-Anketa-Nonce': cfg.nonce || '',
        }, options.headers || {});

        if (cfg.restNonce && options.useWpNonce) {
            headers['X-WP-Nonce'] = cfg.restNonce;
        }

        const res = await fetch((cfg.restUrl || '/wp-json/anketa/v1') + path, Object.assign({}, options, {
            headers,
            credentials: 'same-origin',
        }));

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.message || ('Ошибка сервера: ' + res.status));
        }
        return data;
    }

    /* ==================== Auth Modal ==================== */
    function initAuthModal() {
        const modal = document.getElementById('auth-modal');
        if (!modal) return;

        const titleEl = document.getElementById('auth-modal-title');
        const loginForm = document.getElementById('login-form');
        const regForm = document.getElementById('register-form');
        const closeBtn = document.getElementById('close-auth-modal');

        function setMode(mode) {
            const isLogin = mode !== 'register';
            titleEl.textContent = isLogin ? 'Вход' : 'Регистрация';
            loginForm.hidden = !isLogin;
            regForm.hidden = isLogin;
            modal.querySelectorAll('[data-auth-mode]').forEach(btn => {
                btn.classList.toggle('is-active', btn.getAttribute('data-auth-mode') === (isLogin ? 'login' : 'register'));
            });
        }

        document.querySelectorAll('[data-open-auth]').forEach(btn => {
            btn.addEventListener('click', () => {
                setMode(btn.getAttribute('data-open-auth'));
                modal.hidden = false;
                document.body.style.overflow = 'hidden';
            });
        });

        function closeModal() {
            modal.hidden = true;
            document.body.style.overflow = '';
        }

        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !modal.hidden) closeModal();
        });

        modal.querySelectorAll('[data-auth-mode]').forEach(btn => {
            btn.addEventListener('click', () => setMode(btn.getAttribute('data-auth-mode')));
        });

        modal.querySelectorAll('[data-toggle-pass]').forEach(btn => {
            btn.addEventListener('click', () => {
                const input = document.getElementById(btn.getAttribute('data-toggle-pass'));
                if (!input) return;
                const isPass = input.type === 'password';
                input.type = isPass ? 'text' : 'password';
                const img = btn.querySelector('img');
                if (img && icons.eyeOpen && icons.eyeClosed) {
                    img.src = isPass ? icons.eyeOpen : icons.eyeClosed;
                }
            });
        });

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errEl = document.getElementById('login-error');
            const submitBtn = document.getElementById('login-submit-btn');
            errEl.hidden = true;
            submitBtn.disabled = true;
            try {
                const res = await apiFetch('/auth/login', {
                    method: 'POST',
                    body: JSON.stringify({
                        email: document.getElementById('login-email').value.trim(),
                        password: document.getElementById('login-password').value,
                    }),
                });
                window.location.href = (cfg.accountUrl || '/account/') + (res.user?.id ? res.user.id + '/' : '');
            } catch (err) {
                errEl.textContent = err.message;
                errEl.hidden = false;
            } finally {
                submitBtn.disabled = false;
            }
        });

        regForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errEl = document.getElementById('reg-error');
            const submitBtn = document.getElementById('reg-submit-btn');
            errEl.hidden = true;
            const pass = document.getElementById('reg-password').value;
            const conf = document.getElementById('reg-password-confirm').value;
            if (pass !== conf) {
                errEl.textContent = 'Пароли не совпадают';
                errEl.hidden = false;
                return;
            }
            submitBtn.disabled = true;
            try {
                const res = await apiFetch('/auth/register', {
                    method: 'POST',
                    body: JSON.stringify({
                        name: document.getElementById('reg-name').value.trim(),
                        email: document.getElementById('reg-email').value.trim(),
                        password: pass,
                    }),
                });
                window.location.href = (cfg.accountUrl || '/account/') + (res.user?.id ? res.user.id + '/' : '');
            } catch (err) {
                errEl.textContent = err.message;
                errEl.hidden = false;
            } finally {
                submitBtn.disabled = false;
            }
        });
    }

    /* ==================== Ankets List Page ==================== */
    function initAnketsPage() {
        const root = document.querySelector('[data-ankets-page]');
        if (!root) return;

        let items = [];
        try {
            items = JSON.parse(root.getAttribute('data-initial') || '[]');
        } catch (e) {
            items = [];
        }

        let currentSort = 'newest';
        let currentQuery = '';

        const listEl = document.getElementById('ankets-list');
        const searchInput = document.getElementById('ankets-search');
        const filterWrap = document.getElementById('ankets-filter');
        const filterTrigger = document.getElementById('filter-trigger');
        const filterDropdown = document.getElementById('filter-dropdown');
        const filterLabel = document.getElementById('filter-current-label');

        function render() {
            const q = currentQuery.trim().toLowerCase();
            let filtered = q ? items.filter(a => a.name.toLowerCase().includes(q)) : [...items];

            filtered.sort((a, b) => {
                if (currentSort === 'oldest') {
                    return a.dateLastUpdate.localeCompare(b.dateLastUpdate) || (a.id - b.id);
                }
                if (currentSort === 'alpha') {
                    return a.name.localeCompare(b.name, 'ru');
                }
                if (currentSort === 'status') {
                    return a.status.localeCompare(b.status) || b.dateLastUpdate.localeCompare(a.dateLastUpdate);
                }
                return b.dateLastUpdate.localeCompare(a.dateLastUpdate) || (b.id - a.id);
            });

            if (filtered.length === 0) {
                listEl.innerHTML = `<div class="empty-state">${q ? 'Ничего не найдено' : 'Анкеты не найдены'}</div>`;
                return;
            }

            listEl.innerHTML = filtered.map(a => {
                const isPub = a.status === 'PUBLISH';
                return `
                    <div class="anket-container" data-anket-card data-id="${a.id}" data-url="${esc(a.resultsUrl)}">
                        <div class="top-container">
                            <span class="anket-title">${esc(a.name)}</span>
                            <div class="right-section">
                                <div class="status ${isPub ? 'status-published' : 'status-draft'}">${isPub ? 'Опубликована' : 'Черновик'}</div>
                                <div class="card-menu-wrap">
                                    <button type="button" class="card-menu-btn" data-menu-toggle aria-label="Меню анкеты">
                                        <img class="menu" src="${esc(icons.menu)}" alt="Меню" />
                                    </button>
                                    <div class="card-menu-dropdown" hidden>
                                        <a href="${esc(a.resultsUrl)}">Графики и результаты</a>
                                        ${isPub ? `<a href="${esc(a.fillUrl)}">Пройти анкету</a>` : ''}
                                        <button type="button" data-action="toggle-status" data-id="${a.id}" data-status="${esc(a.status)}">
                                            ${isPub ? 'В черновик' : 'Опубликовать'}
                                        </button>
                                        <button type="button" class="danger-item" data-action="delete" data-id="${a.id}">
                                            Удалить
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="bottom-container">
                            <div class="info-container">
                                <div class="info-title">Количество ответов</div>
                                <div class="info-text">${esc(a.countOfAnswers)}</div>
                            </div>
                            <div class="info-container date">
                                <div class="info-title">Дата последнего изменения</div>
                                <div class="info-text">${esc(formatRuDate(a.dateLastUpdate))}</div>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            bindCards();
        }

        function bindCards() {
            listEl.querySelectorAll('[data-anket-card]').forEach(card => {
                card.addEventListener('click', (e) => {
                    if (e.target.closest('.card-menu-wrap')) return;
                    window.location.href = card.getAttribute('data-url');
                });
            });

            listEl.querySelectorAll('[data-menu-toggle]').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const dd = btn.nextElementSibling;
                    const wasHidden = dd.hidden;
                    document.querySelectorAll('.card-menu-dropdown').forEach(el => { el.hidden = true; });
                    dd.hidden = !wasHidden;
                });
            });

            listEl.querySelectorAll('[data-action="toggle-status"]').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    const id = Number(btn.getAttribute('data-id'));
                    const next = btn.getAttribute('data-status') === 'PUBLISH' ? 'UNPUBLISH' : 'PUBLISH';
                    try {
                        const updated = await apiFetch(`/ankets/${id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ status: next }),
                        });
                        items = items.map(it => it.id === id ? updated : it);
                        render();
                    } catch (err) {
                        alert(err.message);
                    }
                });
            });

            listEl.querySelectorAll('[data-action="delete"]').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    if (!confirm('Удалить анкету и все её ответы?')) return;
                    const id = Number(btn.getAttribute('data-id'));
                    try {
                        await apiFetch(`/ankets/${id}`, { method: 'DELETE' });
                        items = items.filter(it => it.id !== id);
                        render();
                    } catch (err) {
                        alert(err.message);
                    }
                });
            });
        }

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.card-menu-wrap')) {
                document.querySelectorAll('.card-menu-dropdown').forEach(el => { el.hidden = true; });
            }
            if (filterWrap && !filterWrap.contains(e.target)) {
                filterDropdown.hidden = true;
                filterTrigger.querySelector('.arrow')?.classList.remove('open');
            }
        });

        if (searchInput) {
            searchInput.addEventListener('input', () => {
                currentQuery = searchInput.value;
                render();
            });
        }

        if (filterTrigger && filterDropdown) {
            filterTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                filterDropdown.hidden = !filterDropdown.hidden;
                filterTrigger.querySelector('.arrow')?.classList.toggle('open', !filterDropdown.hidden);
            });

            filterDropdown.querySelectorAll('[data-sort]').forEach(opt => {
                opt.addEventListener('click', () => {
                    currentSort = opt.getAttribute('data-sort');
                    filterLabel.textContent = opt.textContent;
                    filterDropdown.querySelectorAll('[data-sort]').forEach(o => o.classList.toggle('selected', o === opt));
                    filterDropdown.hidden = true;
                    filterTrigger.querySelector('.arrow')?.classList.remove('open');
                    render();
                });
            });
        }

        bindCards();
    }

    /* ==================== Anket Create Page ==================== */
    function initCreatePage() {
        const form = document.querySelector('[data-create-page]');
        if (!form) return;

        const tocEl = document.getElementById('create-toc');
        const listEl = document.getElementById('questions-list');
        const addQBtn = document.getElementById('add-question-btn');
        const draftBtn = document.getElementById('save-draft-btn');
        const nameInput = document.getElementById('anket-name-input');
        const errEl = document.getElementById('create-error');

        let questions = [
            {
                id: 'q_' + Date.now(),
                name: '',
                type: 0,
                isRequired: false,
                isScore: false,
                answers: [{ name: '', score: 0 }, { name: '', score: 0 }],
            },
        ];

        function renderToc() {
            tocEl.innerHTML = questions.map((q, idx) => `
                <a class="content-toc-item" href="#q-card-${idx}">
                    <img src="${esc(q.type === 1 ? icons.many : icons.one)}" alt="" />
                    <span>Вопрос ${idx + 1}</span>
                </a>
            `).join('');
        }

        function renderQuestions() {
            renderToc();
            listEl.innerHTML = questions.map((q, qi) => `
                <div class="question-card" id="q-card-${qi}" data-qi="${qi}">
                    <div class="question-header">
                        <div class="question-type-select-wrap">
                            <span class="type-icon"><img src="${esc(q.type === 1 ? icons.many : icons.one)}" alt="" /></span>
                            <select class="type-select" data-q-type="${qi}">
                                <option value="0" ${q.type === 0 ? 'selected' : ''}>Один вариант</option>
                                <option value="1" ${q.type === 1 ? 'selected' : ''}>Несколько вариантов</option>
                            </select>
                        </div>
                        ${questions.length > 1 ? `<button type="button" class="remove-question-btn" data-remove-q="${qi}">Удалить вопрос</button>` : ''}
                    </div>
                    <div class="question-body">
                        <div class="question-row">
                            <span class="question-title">Вопрос</span>
                            <div class="inputs-container">
                                <input type="text" class="text-input" placeholder="Введите текст вопроса"
                                       value="${esc(q.name)}" data-q-name="${qi}" required />
                                <label class="checkbox-label">
                                    <input type="checkbox" data-q-req="${qi}" ${q.isRequired ? 'checked' : ''} />
                                    <span>Обязательный</span>
                                </label>
                            </div>
                        </div>
                        <div class="question-row">
                            <span class="question-title">Ответы</span>
                            <div class="answers-body">
                                <button type="button" class="points-button ${q.isScore ? 'active' : ''}" data-q-score-toggle="${qi}">
                                    <img src="${esc(icons.points)}" alt="Баллы" width="18" height="18" />
                                    <span>Баллы</span>
                                </button>
                                ${q.answers.map((a, ai) => `
                                    <div class="answer-row">
                                        <input type="text" class="text-input" placeholder="Вариант ответа ${ai + 1}"
                                               value="${esc(a.name)}" data-a-name="${qi}:${ai}" required />
                                        ${q.isScore ? `
                                            <div class="score-input-wrap">
                                                <input type="number" min="0" max="99" value="${esc(a.score)}" data-a-score="${qi}:${ai}" />
                                                <span class="score-suffix">баллов</span>
                                            </div>
                                        ` : ''}
                                        ${q.answers.length > 1 ? `
                                            <button type="button" class="delete-answer-btn" data-del-a="${qi}:${ai}" title="Удалить вариант">
                                                <img src="${esc(icons.x)}" alt="Удалить" width="22" height="22" />
                                            </button>
                                        ` : ''}
                                    </div>
                                `).join('')}
                                <button type="button" class="add-answer-button" data-add-a="${qi}">
                                    <img src="${esc(icons.plus)}" alt="" width="18" height="18" />
                                    <span>Добавить вариант</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `).join('');

            listEl.querySelectorAll('[data-q-type]').forEach(sel => {
                sel.addEventListener('change', () => {
                    questions[Number(sel.getAttribute('data-q-type'))].type = Number(sel.value);
                    renderQuestions();
                });
            });
            listEl.querySelectorAll('[data-q-name]').forEach(inp => {
                inp.addEventListener('input', () => {
                    questions[Number(inp.getAttribute('data-q-name'))].name = inp.value;
                });
            });
            listEl.querySelectorAll('[data-q-req]').forEach(cb => {
                cb.addEventListener('change', () => {
                    questions[Number(cb.getAttribute('data-q-req'))].isRequired = cb.checked;
                });
            });
            listEl.querySelectorAll('[data-q-score-toggle]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const qi = Number(btn.getAttribute('data-q-score-toggle'));
                    questions[qi].isScore = !questions[qi].isScore;
                    renderQuestions();
                });
            });
            listEl.querySelectorAll('[data-a-name]').forEach(inp => {
                inp.addEventListener('input', () => {
                    const [qi, ai] = inp.getAttribute('data-a-name').split(':').map(Number);
                    questions[qi].answers[ai].name = inp.value;
                });
            });
            listEl.querySelectorAll('[data-a-score]').forEach(inp => {
                inp.addEventListener('input', () => {
                    const [qi, ai] = inp.getAttribute('data-a-score').split(':').map(Number);
                    questions[qi].answers[ai].score = Number(inp.value) || 0;
                });
            });
            listEl.querySelectorAll('[data-add-a]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const qi = Number(btn.getAttribute('data-add-a'));
                    questions[qi].answers.push({ name: '', score: 0 });
                    renderQuestions();
                });
            });
            listEl.querySelectorAll('[data-del-a]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const [qi, ai] = btn.getAttribute('data-del-a').split(':').map(Number);
                    questions[qi].answers.splice(ai, 1);
                    renderQuestions();
                });
            });
            listEl.querySelectorAll('[data-remove-q]').forEach(btn => {
                btn.addEventListener('click', () => {
                    questions.splice(Number(btn.getAttribute('data-remove-q')), 1);
                    renderQuestions();
                });
            });
        }

        addQBtn.addEventListener('click', () => {
            questions.push({
                id: 'q_' + Date.now() + '_' + questions.length,
                name: '',
                type: 0,
                isRequired: false,
                isScore: false,
                answers: [{ name: '', score: 0 }, { name: '', score: 0 }],
            });
            renderQuestions();
        });

        async function submitAnket(status) {
            errEl.hidden = true;
            const name = nameInput.value.trim();
            if (!name) {
                errEl.textContent = 'Введите название анкеты';
                errEl.hidden = false;
                return;
            }
            const cleaned = questions
                .map((q, idx) => ({
                    id: 'q' + (idx + 1),
                    name: q.name.trim(),
                    type: q.type,
                    isRequired: q.isRequired,
                    isScore: q.isScore,
                    answers: q.answers
                        .filter(a => a.name.trim() !== '')
                        .map((a, ai) => ({ id: 'a' + (ai + 1), name: a.name.trim(), score: Number(a.score) || 0 })),
                }))
                .filter(q => q.name !== '' && q.answers.length > 0);

            if (cleaned.length === 0) {
                errEl.textContent = 'Заполните хотя бы один вопрос и один вариант ответа';
                errEl.hidden = false;
                return;
            }

            try {
                const created = await apiFetch('/ankets', {
                    method: 'POST',
                    body: JSON.stringify({ name, status, questions: cleaned }),
                });
                window.location.href = created.resultsUrl || cfg.anketsUrl || '/ankets/';
            } catch (err) {
                errEl.textContent = err.message;
                errEl.hidden = false;
            }
        }

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            submitAnket('PUBLISH');
        });
        draftBtn.addEventListener('click', () => submitAnket('UNPUBLISH'));

        renderQuestions();
    }

    /* ==================== Fill Anket Page ==================== */
    function initFillPage() {
        const form = document.getElementById('anket-fill-form');
        if (!form) return;

        const anketId = form.getAttribute('data-anket-id');
        const errEl = document.getElementById('fill-error');
        const submitBtn = document.getElementById('fill-submit-btn');
        const successBox = document.getElementById('fill-success');
        const successMsg = document.getElementById('fill-success-msg');
        const scoreEl = document.getElementById('fill-success-score');

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            errEl.hidden = true;
            const answers = {};

            form.querySelectorAll('[data-question-id]').forEach(card => {
                const qid = card.getAttribute('data-question-id');
                const checked = Array.from(card.querySelectorAll('input:checked')).map(el => el.value);
                answers[qid] = checked;
            });

            submitBtn.disabled = true;
            try {
                const res = await apiFetch(`/ankets/${anketId}/submit`, {
                    method: 'POST',
                    body: JSON.stringify({ answers }),
                });
                form.hidden = true;
                successBox.hidden = false;
                successMsg.textContent = res.message || 'Ваши ответы успешно сохранены.';
                if (res.totalScore > 0) {
                    scoreEl.textContent = `Набранные баллы: ${res.totalScore}`;
                    scoreEl.hidden = false;
                }
            } catch (err) {
                errEl.textContent = err.message;
                errEl.hidden = false;
            } finally {
                submitBtn.disabled = false;
            }
        });
    }

    /* ==================== Account Page ==================== */
    function initAccountPage() {
        const header = document.querySelector('[data-account-page]');
        if (!header) return;

        const viewBlock = document.getElementById('account-view-block');
        const editBlock = document.getElementById('account-edit-block');
        const editBtn = document.getElementById('account-edit-btn');
        const editLabel = document.getElementById('account-edit-label');
        const nameDisplay = document.getElementById('account-name-display');
        const emailDisplay = document.getElementById('account-email-display');
        const nameInput = document.getElementById('account-name-input');
        const emailInput = document.getElementById('account-email-input');
        const saveErr = document.getElementById('account-save-error');
        const logoutBtn = document.getElementById('account-logout-btn');

        let isEditing = false;

        editBtn.addEventListener('click', async () => {
            if (!isEditing) {
                isEditing = true;
                viewBlock.hidden = true;
                editBlock.hidden = false;
                editLabel.textContent = 'Сохранить';
                return;
            }
            saveErr.hidden = true;
            try {
                const updated = await apiFetch('/account', {
                    method: 'PUT',
                    useWpNonce: true,
                    body: JSON.stringify({
                        name: nameInput.value.trim(),
                        email: emailInput.value.trim(),
                    }),
                });
                nameDisplay.textContent = updated.name;
                emailDisplay.textContent = updated.email;
                isEditing = false;
                viewBlock.hidden = false;
                editBlock.hidden = true;
                editLabel.textContent = 'Редактировать';
            } catch (err) {
                saveErr.textContent = err.message;
                saveErr.hidden = false;
            }
        });

        logoutBtn.addEventListener('click', async () => {
            await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
            window.location.href = cfg.anketsUrl || '/';
        });

        // Employer modal
        const empModal = document.getElementById('employer-modal');
        const openEmpBtn = document.getElementById('open-employer-modal');
        const closeEmpBtn = document.getElementById('close-employer-modal');
        const empForm = document.getElementById('create-employer-form');
        const empErr = document.getElementById('emp-error');
        const empList = document.getElementById('employers-list');

        if (openEmpBtn && empModal) {
            openEmpBtn.addEventListener('click', () => {
                empModal.hidden = false;
                document.body.style.overflow = 'hidden';
            });
            const closeEmp = () => {
                empModal.hidden = true;
                document.body.style.overflow = '';
            };
            closeEmpBtn?.addEventListener('click', closeEmp);
            empModal.addEventListener('click', (e) => {
                if (e.target === empModal) closeEmp();
            });

            empForm?.addEventListener('submit', async (e) => {
                e.preventDefault();
                empErr.hidden = true;
                try {
                    const emp = await apiFetch('/account/employers', {
                        method: 'POST',
                        useWpNonce: true,
                        body: JSON.stringify({
                            name: document.getElementById('emp-name-input').value.trim(),
                            email: document.getElementById('emp-email-input').value.trim(),
                        }),
                    });
                    const emptyP = empList.querySelector('.empty-list');
                    if (emptyP) emptyP.remove();
                    const card = document.createElement('div');
                    card.className = 'employer-card';
                    card.setAttribute('data-emp-id', emp.id);
                    card.innerHTML = `
                        <div class="employer-info">
                            <span class="name">${esc(emp.name)}</span>
                            <span class="email">${esc(emp.email)}</span>
                        </div>
                        <div class="right-section-info">
                            <div class="answers-info">
                                <span class="answers-text">Собрано ответов:</span>
                                <span class="answer-quantity">0</span>
                            </div>
                            <button type="button" class="delete-emp-btn" data-delete-emp="${emp.id}" title="Удалить сотрудника">
                                <img src="${esc(icons.x)}" alt="Удалить" width="20" height="20" />
                            </button>
                        </div>
                    `;
                    empList.appendChild(card);
                    bindDeleteEmp(card.querySelector('[data-delete-emp]'));
                    empForm.reset();
                    closeEmp();
                } catch (err) {
                    empErr.textContent = err.message;
                    empErr.hidden = false;
                }
            });
        }

        function bindDeleteEmp(btn) {
            if (!btn) return;
            btn.addEventListener('click', async () => {
                if (!confirm('Удалить сотрудника?')) return;
                const id = btn.getAttribute('data-delete-emp');
                try {
                    await apiFetch(`/account/employers/${id}`, {
                        method: 'DELETE',
                        useWpNonce: true,
                    });
                    btn.closest('.employer-card')?.remove();
                } catch (err) {
                    alert(err.message);
                }
            });
        }

        document.querySelectorAll('[data-delete-emp]').forEach(bindDeleteEmp);
    }

    document.addEventListener('DOMContentLoaded', function () {
        initAuthModal();
        initAnketsPage();
        initCreatePage();
        initFillPage();
        initAccountPage();
    });
})();
