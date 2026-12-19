import { useState, useEffect } from 'react';
import AnketCard from '../components/AnketCard';
import IconInput from '../components/IconInput';
import Filter from '../components/Filter';
import './ListOfAnketsPage.css';
import search from '../assets/icons/search.svg';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function ListOfAnketsPage() {
    const navigate = useNavigate();
    const [ankets, setAnkets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Загрузка анкет при монтировании компонента
    useEffect(() => {
        const fetchAnkets = async () => {
            try {
                setLoading(true);
                // Используем GET запрос для получения данных
                const response = await axios.get('https://localhost:7252/anket/all');
                setAnkets(response.data);
                setError(null);
            } catch (err) {
                console.error('Ошибка при загрузке:', err);
                setError('Не удалось загрузить анкеты');
            } finally {
                setLoading(false);
            }
        };

        fetchAnkets();
    }, []);

    const handleCardClick = (anketId) => {
        navigate(`/anket/${anketId}`);
    };

    if (loading) {
        return <div className="loading">Загрузка...</div>;
    }

    if (error) {
        return <div className="error">{error}</div>;
    }

    return (
        <>
            <div className="text-container">
                <h1 className="main-text">Список анкетов</h1>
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
                {ankets.length === 0 ? (
                    <p>Анкеты не найдены</p>
                ) : (
                    ankets.map((anket) => (
                        <AnketCard
                            key={anket.id}
                            {...anket}
                            onCardClick={() => handleCardClick(anket.id)}
                        />
                    ))
                )}                                  
            </div>                  
        </>
    );
}

export default ListOfAnketsPage;