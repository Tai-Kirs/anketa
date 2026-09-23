import AnketCard from '../components/AnketCard';
import IconInput from '../components/IconInput';
import Filter from '../components/Filter';
import './ListOfAnketsPage.css';
import search from '../assets/icons/search.svg'

function ListOfAnketsPage() {

    const ankets = [
        {
            id: 1,
            anketName: 'Анкета розовых овечек',
            anketStatus: 'Опубликовано',
            answerQuantity: '12',
            changeDate: '11.09.2026'
        },
        {
            id: 2,
            anketName: 'Анкета подпольных розовых овечек',
            anketStatus: 'Опубликовано',
            answerQuantity: '8',
            changeDate: '6.09.2026'
        },
        {
            id: 3,
            anketName: 'Анкета пострадавших от домашнего насилия розовых овечек',
            anketStatus: 'Опубликовано',
            answerQuantity: '10',
            changeDate: '16.08.2026'
        }
    ];

    return(
        <>
            <div className="text-container">
                <h1 className="main-text">Список анкетов</h1>
                <span className="pre-main-text">
                Выберите анкету из списка ниже для просмотра результатов
                </span>
            </div>
            <div className='main-container'>
                <div className="buttons-container">
                    <IconInput className='search'
                        icon={search}
                        position='right'
                        placeholder='Поиск'
                    />
                    <div className="filter-container">
                        <Filter />
                    </div>
                </div>
                {ankets.map((anket) => (
                <AnketCard
                    key={anket.id}
                    {...anket}
                    // onCardClick={() => setSelectedanket(anket)}
                    // onMenuClick={() => console.log('Меню для:', anket.anketName)}
                />
                ))}                                  
            </div>                  
        </>
    );
}

export default ListOfAnketsPage