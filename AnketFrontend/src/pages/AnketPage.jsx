import { useParams } from "react-router-dom";
import DateRangePickerWrapper from '../components/DateRangePickerWrapper';
import excel from '../assets/icons/excel.svg';
import './AnketPage.css';
import StatsChart from "../components/StatsChart";
import StatsBarCard from "../components/StatsBarCard";

function AnketPage() {
    const { id } = useParams();

    const handleDateChange = (range) => {
        console.log('Выбранный диапазон:', range);
    };

    const anketsData = [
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

    const answersTitles = [
        "Как Вы узнали / узнаёте о Центре, оказываемых им услугах? (отметьте ВСЕ ВОЗМОЖНЫЕ варианты)",
        "Как вы узнали о розовых овечках? (отметьте ВСЕ ВОЗМОЖНЫЕ варианты)"
    ];

    const answersData = [
        { name: 'Вопрос 1', friends: 120, internet: 35, worker: 15, event: 10 },
        { name: 'Вопрос 2', friends: 80, internet: 60, worker: 25, event: 20 }
    ];
    
    const anket = anketsData.find(a => a.id === Number(id));

    return(
        <>
            <div className="text-container">
                <h1 className="main-text">Просмотр результатов</h1>
                <span className="pre-main-text">
                    Выберите диапазон дат для просмотра результатов анкетирования и просмотрите статистику в виде диаграмм, либо экспортируйте в Excel для детального анализа
                </span>
            </div>
            <div className="main-container">
                <div className="top-container">
                    <span className="input-title">Статистика по: <b>{anket.anketName}</b></span>
                    <div className="input-container">
                        <DateRangePickerWrapper onDateChange={handleDateChange} />
                        <div className="buttons-container">
                            <button className="diagram-button">Диаграммы</button>
                            <button className="fz-button">442-ФЗ</button>
                            <button className="excel-export-button">
                                <img className="excel-icon" src={excel} />
                                <span>Экспорт в Excel</span>
                            </button>
                        </div>
                    </div>
                </div>
                <div className="stats-container">
                    <div className="stats-chart-container">
                        <h1 className="stats-title">Статистика ответов</h1>
                        <StatsChart />
                    </div>
                    <div className="bars-container">
                        {answersTitles.map((title, index) => (
                        <StatsBarCard
                            key={index}
                            title={title}
                            data={[answersData[index]]}
                        />
                        ))}    
                    </div>            
                </div>
            </div>
        </>
    )
}

export default AnketPage