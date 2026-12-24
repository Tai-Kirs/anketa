import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AnketCard from '../components/AnketCard';
import Filter from '../components/Filter';
import AuthRequired from '../components/AuthRequired';
import search from '../assets/icons/search.svg';
import { useSeo } from '../utils/seo';
import { useAuth } from '../AuthContext';

const mapAnket = (anket) => ({
    id: anket.id,
    Name: anket.name,
    Status: anket.status,
    CountOfAnswers: anket.countOfAnswers,
    DateLastUpdate: anket.dateLastUpdate
});

function ListOfAnketsPage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    useSeo({
        title: 'Список анкет',
        description: 'Список анкет: поиск, сортировка и просмотр результатов опросов.',
        path: '/ankets'
    });

    const [ankets, setAnkets] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('newest');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchAnkets = useCallback(async () => {
        if (!user?.id) return;

        setLoading(true);
        setError(null);

        try {
            const response = await fetch(`http://localhost:5000/anket/user/${user.id}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                }
            });

            if (!response.ok) {
                throw new Error('Ошибка сервера: ' + response.status + ' ' + response.statusText);
            }

            const data = await response.json();
            setAnkets(data.map(mapAnket));
        } catch (err) {
            console.error('Ошибка загрузки анкет:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        if (user?.id) {
            fetchAnkets();
        }
    }, [user?.id, fetchAnkets]);

    const filteredAnkets = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();
        const filtered = query
            ? ankets.filter((anket) => String(anket.Name ?? '').toLowerCase().includes(query))
            : [...ankets];

        filtered.sort((a, b) => {
            const dateA = String(a.DateLastUpdate ?? '');
            const dateB = String(b.DateLastUpdate ?? '');

            if (sortBy === 'oldest') {
                return dateA.localeCompare(dateB) || (a.id - b.id);
            }
            if (sortBy === 'alpha') {
                return String(a.Name ?? '').localeCompare(String(b.Name ?? ''), 'ru', { sensitivity: 'base' });
            }
            if (sortBy === 'status') {
                return String(a.Status ?? '').localeCompare(String(b.Status ?? ''))
                    || dateB.localeCompare(dateA);
            }
            return dateB.localeCompare(dateA) || (b.id - a.id);
        });

        return filtered;
    }, [ankets, searchQuery, sortBy]);

    const handleCardClick = (anketId) => {
        navigate(`/anket/${anketId}`);
    };

    const handleStatusChange = async (anketId, nextStatus) => {
        try {
            const response = await fetch(`http://localhost:5000/anket/${anketId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                },
                body: JSON.stringify({ status: nextStatus })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            const updated = await response.json();
            setAnkets((current) => current.map((anket) => (
                anket.id === anketId
                    ? { ...anket, ...mapAnket(updated) }
                    : anket
            )));
        } catch (err) {
            console.error('Ошибка изменения статуса анкеты:', err);
            alert(err.message || 'Не удалось изменить статус анкеты');
        }
    };

    const handleDelete = async (anketId) => {
        if (!window.confirm('Удалить анкету и все её ответы?')) return;

        try {
            const response = await fetch(`http://localhost:5000/anket/${anketId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            setAnkets((current) => current.filter((anket) => anket.id !== anketId));
        } catch (err) {
            console.error('Ошибка удаления анкеты:', err);
            alert(err.message || 'Не удалось удалить анкету');
        }
    };

    if (!user) {
        return (
            <AuthRequired
                title="Список анкет"
                subtitle="Войдите или зарегистрируйтесь, чтобы просматривать анкеты и результаты опросов"
                message="Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы увидеть список анкет."
            />
        );
    }

    return (
        <>
            <div className="flex flex-col items-start gap-2 border-b border-ink/30 px-[3.75rem] py-[2.25rem] max-[900px]:px-5">
                <h1 className="m-0 font-golos text-[2rem] font-bold leading-[normal] text-ink">Список анкет</h1>
                <span className="max-w-[900px] text-[1.2rem] text-ink/70">
                    Выберите анкету из списка ниже для просмотра результатов
                </span>
            </div>

            <div className="flex flex-col gap-8 px-[3.75rem] pb-[6rem] pt-[2.25rem] max-[900px]:px-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="relative flex w-full max-w-[420px] items-center">
                        <input
                            type="text"
                            className="w-full rounded-[32px] border border-ink/30 bg-white py-[0.65rem] pl-[1.15rem] pr-[2.75rem] text-[1.1rem] text-ink"
                            placeholder="Поиск"
                            aria-label="Поиск анкет"
                            autoComplete="off"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <img className="pointer-events-none absolute right-3.5 h-5 w-5" src={search} alt="Поиск" />
                    </div>

                    <Filter selected={sortBy} onChange={setSortBy} />
                </div>

                <div className="flex flex-col gap-6">
                    {loading && <div className="py-8 text-[1.15rem] text-ink/50">Загрузка анкет...</div>}

                    {!loading && error && (
                        <div className="flex flex-col items-center gap-4 text-center">
                            <p className="py-8 text-[1.15rem] text-ink/50">Не удалось загрузить анкеты</p>
                            <p className="error-field">{error}</p>
                            <button
                                type="button"
                                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-accent px-7 py-[0.7rem] text-[1.1rem] text-paper transition-opacity hover:opacity-90"
                                onClick={fetchAnkets}
                            >
                                Попробовать снова
                            </button>
                        </div>
                    )}

                    {!loading && !error && filteredAnkets.length === 0 && (
                        <div className="py-8 text-[1.15rem] text-ink/50">
                            {searchQuery.trim()
                                ? 'Ничего не найдено'
                                : 'Анкеты не найдены. Создайте первую анкету кнопкой «+» в шапке.'}
                        </div>
                    )}

                    {!loading && !error && filteredAnkets.map((anket) => (
                        <AnketCard
                            key={anket.id}
                            {...anket}
                            onCardClick={() => handleCardClick(anket.id)}
                            onStatusChange={(nextStatus) => handleStatusChange(anket.id, nextStatus)}
                            onDelete={() => handleDelete(anket.id)}
                        />
                    ))}
                </div>
            </div>
        </>
    );
}

export default ListOfAnketsPage;
