import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import AnketCard from '../components/AnketCard';
import IconInput from '../components/IconInput';
import Filter from '../components/Filter';
import './ListOfAnketsPage.css';
import search from '../assets/icons/search.svg';

function ListOfAnketsPage() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [ankets, setAnkets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchAnkets = () => {
        setLoading(true);

        fetch('http://localhost:5000/anket/all', {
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
        fetchAnkets();
    }, [user]);

    const handleCardClick = (anketId) => {
        navigate(`/anket/${anketId}`);
    };

    const handleMenuClick = (anketId) => {
        console.log('Меню для анкеты:', anketId);
    };

    return (
        <>
            <div className="text-container">
                <h1 className="main-text">Список анкет</h1>
                <span className="pre-main-text">
                    Выберите анкету из списка ниже для просмотра результатов
                </span>
            </div>
            <div className='main-container'>
                <div className="buttons-container">
                    <IconInput
                        className='search'
                        icon={search}
                        position='right'
                        placeholder='Поиск'
                    />
                    <div className="filter-container">
                        <Filter />
                    </div>
                </div>

                {loading && <div className="load-state">Загрузка анкет...</div>}

                {error && (
                    <div className="load-state">
                        <p>Не удалось загрузить анкеты</p>
                        <button type="button" onClick={fetchAnkets}>Попробовать снова</button>
                    </div>
                )}

                {!loading && !error && ankets.length === 0 && (
                    <div className="load-state">Анкеты не найдены</div>
                )}

                {!loading && !error && ankets.map(anket => (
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