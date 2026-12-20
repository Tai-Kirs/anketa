import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import AnketCard from '../components/AnketCard';
import IconInput from '../components/IconInput';
import Filter from '../components/Filter';
import search from '../assets/icons/search.svg';

function ListOfAnketsPage() {
    const { user, isLoading: isAuthLoading } = useAuth();
    const navigate = useNavigate();

    const [ankets, setAnkets] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchAnkets = () => {
        if (!user?.id) return;

        setLoading(true);
        setError(null);

        fetch(`http://localhost:5000/anket/user/${user.id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Ошибка сервера: ' + response.status + ' ' + response.statusText);
                }
                return response.json();
            })
            .then(data => {
                const mappedData = data.map(anket => ({
                    id: anket.id,
                    Name: anket.name,
                    Status: anket.status,
                    CountOfAnswers: anket.countOfAnswers,
                    DateLastUpdate: anket.dateLastUpdate,
                }));
                setAnkets(mappedData);
                setError(null);
            })
            .catch(err => {
                console.error('Ошибка загрузки анкет:', err);
                setError(err.message);
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        if (user?.id) {
            fetchAnkets();
        }
    }, [user?.id]);

    // ✅ Фильтрация по названию (регистронезависимая, частичное совпадение)
    const filteredAnkets = useMemo(() => {
        if (!searchQuery.trim()) return ankets;

        const query = searchQuery.toLowerCase().trim();
        return ankets.filter(anket =>
            anket.Name.toLowerCase().includes(query)
        );
    }, [ankets, searchQuery]);

    const handleCardClick = (anketId) => {
        navigate(`/anket/${anketId}`);
    };

    const handleMenuClick = (anketId) => {
        console.log('Меню для анкеты:', anketId);
    };

    if (isAuthLoading) {
        return <div className="flex items-center justify-center h-screen">Загрузка...</div>;
    }

    return (
        <>
            <div className="border-b border-black-30 px-[3.75rem] py-[2.5rem] flex flex-col items-start gap-2">
                <h1 className="text-3xl font-bold m-0">Список анкет</h1>
                <span className="text-xl">
                    Выберите анкету из списка ниже для просмотра результатов
                </span>
            </div>

            <div className="flex flex-col gap-8 px-[3.75rem] py-[2.5rem] pb-[10rem]">
                <div className="flex justify-between items-center w-full">
                    <IconInput
                        className="border border-black-30"
                        icon={search}
                        position='right'
                        placeholder='Поиск'
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <div className="flex items-center justify-end">
                        <Filter />
                    </div>
                </div>

                {loading && (
                    <div className="flex items-center justify-center py-8">
                        Загрузка анкет...
                    </div>
                )}

                {error && (
                    <div className="flex flex-col items-center justify-center gap-4 py-8">
                        <p>Не удалось загрузить анкеты</p>
                        <button 
                            type="button" 
                            onClick={fetchAnkets}
                            className="px-4 py-2 bg-acsent-100 text-white rounded-lg hover:opacity-90 transition-opacity"
                        >
                            Попробовать снова
                        </button>
                    </div>
                )}

                {!loading && !error && filteredAnkets.length === 0 && (
                    <div className="flex items-center justify-center py-8 text-gray-500">
                        {searchQuery ? 'Ничего не найдено' : 'Анкеты не найдены'}
                    </div>
                )}

                {!loading && !error && filteredAnkets.map(anket => (
                    <AnketCard
                        key={anket.id}
                        {...anket}
                        onCardClick={() => handleCardClick(anket.id)}
                        onMenuClick={() => handleMenuClick(anket.id)}
                    />
                ))}
            </div>
        </>
    );
}

export default ListOfAnketsPage;