import { Link, useParams } from 'react-router-dom';
import { useState, useEffect, useMemo } from 'react';
import DateRangePickerWrapper from '../components/DateRangePickerWrapper';
import StatsChart from '../components/StatsChart';
import StatsBarCard from '../components/StatsBarCard';
import AuthRequired from '../components/AuthRequired';
import { useSeo } from '../utils/seo';
import { useAuth } from '../AuthContext';
import {
    buildCsv,
    buildQuestionStats,
    collectQuestions,
    filterAnswersByRange,
    formatPercent,
    getOverallScore
} from '../utils/analytics';

const DEFAULT_RANGE = { from: '', to: '', label: 'За всё время', preset: 'all' };

function AnketPage() {
    const { id } = useParams();
    const { user } = useAuth();

    const [anket, setAnket] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [dateRange, setDateRange] = useState(DEFAULT_RANGE);
    const [activeTab, setActiveTab] = useState('charts');

    useSeo({
        title: anket ? `Результаты: ${anket.name}` : 'Просмотр результатов',
        description: anket
            ? `Статистика анкеты «${anket.name}»: диаграммы, баллы, фильтр по датам и экспорт в Excel.`
            : 'Просмотр результатов анкетирования в диаграммах и сводной таблице.',
        path: id ? `/anket/${id}` : '/ankets'
    });

    useEffect(() => {
        if (!id || !user?.id) return undefined;

        let ignore = false;
        setLoading(true);
        setError(null);
        setDateRange(DEFAULT_RANGE);
        setActiveTab('charts');

        fetch(`http://localhost:5000/anket/${id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        })
            .then((response) => {
                if (!response.ok) {
                    if (response.status === 404) throw new Error('Анкета не найдена');
                    throw new Error(`Ошибка сервера: ${response.status}`);
                }
                return response.json();
            })
            .then((data) => {
                if (!ignore) setAnket(data);
            })
            .catch((err) => {
                console.error('Ошибка загрузки анкеты:', err);
                if (!ignore) setError(err.message);
            })
            .finally(() => {
                if (!ignore) setLoading(false);
            });

        return () => {
            ignore = true;
        };
    }, [id, user?.id]);

    const allAnswers = useMemo(() => anket?.answers ?? [], [anket]);
    const allQuestions = useMemo(
        () => collectQuestions(allAnswers, anket?.questions),
        [allAnswers, anket?.questions]
    );

    const filteredAnswers = useMemo(
        () => filterAnswersByRange(allAnswers, dateRange),
        [allAnswers, dateRange]
    );

    const questionStats = useMemo(
        () => buildQuestionStats(allQuestions, filteredAnswers),
        [allQuestions, filteredAnswers]
    );

    const uniqueDays = useMemo(
        () => new Set(
            filteredAnswers
                .map((answer) => String(answer.createdAt ?? '').slice(0, 10))
                .filter(Boolean)
        ).size,
        [filteredAnswers]
    );

    const overallScore = useMemo(
        () => getOverallScore(filteredAnswers, anket?.questions),
        [filteredAnswers, anket?.questions]
    );

    const handleExport = () => {
        const csv = buildCsv(allQuestions, filteredAnswers);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `anketa-${id}-answers.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    const kpis = [
        { label: 'Всего ответов', value: filteredAnswers.length },
        { label: 'Вопросов в анкете', value: allQuestions.length },
        { label: 'Дней с ответами', value: uniqueDays }
    ];

    if (overallScore.hasScores && overallScore.avgScore !== null) {
        kpis.push({
            label: 'Средний балл',
            value: overallScore.maxPossibleScore > 0
                ? `${overallScore.avgScore} / ${overallScore.maxPossibleScore}`
                : overallScore.avgScore
        });
    }

    if (!user) {
        return (
            <AuthRequired
                title="Просмотр результатов"
                subtitle="Войдите или зарегистрируйтесь, чтобы просматривать результаты анкет"
                message="Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы увидеть результаты анкеты."
            />
        );
    }

    return (
        <>
            <div className="page-head-border">
                <div className="head-back-row">
                    <Link to="/ankets" className="back-link">← К списку анкет</Link>
                </div>
                <h1 className="page-title">Просмотр результатов</h1>
                <span className="page-subtitle">
                    Выберите диапазон дат для просмотра результатов анкетирования и изучите статистику
                    в виде диаграмм, либо экспортируйте в Excel для детального анализа
                </span>
            </div>

            <div className="page-body">
                {loading && <div className="empty-state">Загрузка анкеты...</div>}

                {!loading && (error || !anket) && (
                    <div className="empty-center">
                        <p className="empty-state">Не удалось загрузить анкету</p>
                        <p className="error-field">{error}</p>
                        <Link className="primary-pill-btn" to="/ankets">К списку анкет</Link>
                    </div>
                )}

                {!loading && !error && anket && (
                    <div className="ac-root">
                        <div className="ac-toolbar-head">
                            <div className="ac-subtitle-row">
                                <span className="ac-subtitle">
                                    Статистика по: <strong>{anket.name}</strong>
                                </span>
                                <Link className="ac-fill-link" to={`/anket/${id}/fill`}>
                                    Пройти анкету →
                                </Link>
                            </div>

                            <div className="ac-controls">
                                <DateRangePickerWrapper value={dateRange} onChange={setDateRange} />

                                <div className="ac-tabs">
                                    <div
                                        className="flex flex-wrap items-center gap-[0.6rem]"
                                        role="tablist"
                                        aria-label="Разделы статистики"
                                    >
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={activeTab === 'charts'}
                                            className={`ac-pill ${activeTab === 'charts' ? 'is-active' : ''}`}
                                            onClick={() => setActiveTab('charts')}
                                        >
                                            Диаграммы
                                        </button>
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={activeTab === 'summary'}
                                            className={`ac-pill ${activeTab === 'summary' ? 'is-active' : ''}`}
                                            onClick={() => setActiveTab('summary')}
                                        >
                                            Сводка и баллы
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        className="ac-pill ac-pill-export"
                                        onClick={handleExport}
                                    >
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                            <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
                                        </svg>
                                        <span>Экспорт в Excel</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="ac-kpi-grid">
                            {kpis.map((kpi) => (
                                <div className="ac-kpi-card" key={kpi.label}>
                                    <span className="ac-kpi-label">{kpi.label}</span>
                                    <strong className="ac-kpi-value">{kpi.value}</strong>
                                </div>
                            ))}
                        </div>

                        {activeTab === 'charts' && (
                            <div className="ac-panel">
                                <div className="ac-line-section">
                                    <h2 className="ac-section-title">Статистика ответов</h2>
                                    <div className="ac-line-wrap">
                                        <StatsChart answers={filteredAnswers} dateRange={dateRange} />
                                    </div>
                                </div>

                                <div className="ac-bars-list">
                                    {questionStats.length === 0 ? (
                                        <div className="ac-empty-box">В анкете пока нет вопросов с ответами</div>
                                    ) : (
                                        questionStats.map((question) => (
                                            <StatsBarCard key={question.title} question={question} />
                                        ))
                                    )}
                                </div>
                            </div>
                        )}

                        {activeTab === 'summary' && (
                            <div className="ac-panel">
                                <div className="ac-summary-table-wrap">
                                    <h2 className="ac-section-title" style={{ marginBottom: '1rem' }}>
                                        Сводная таблица и баллы
                                    </h2>
                                    <table className="ac-summary-table">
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
                                        <tbody>
                                            {questionStats.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6}>Нет данных</td>
                                                </tr>
                                            ) : (
                                                questionStats.map((question, index) => {
                                                    const topOption = [...question.options].sort((a, b) => b.count - a.count)[0];
                                                    return (
                                                        <tr key={question.title}>
                                                            <td>{index + 1}</td>
                                                            <td><strong>{question.title}</strong></td>
                                                            <td>{question.type === 1 ? 'Несколько' : question.type === 0 ? 'Один' : '—'}</td>
                                                            <td>{question.responses}</td>
                                                            <td>
                                                                {topOption
                                                                    ? `${topOption.name} (${formatPercent(topOption.percent)}%)`
                                                                    : '—'}
                                                            </td>
                                                            <td>
                                                                {question.isScore && question.avgScore !== null
                                                                    ? <strong>{question.avgScore}</strong>
                                                                    : '—'}
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

export default AnketPage;
