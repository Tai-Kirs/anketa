import { useState } from 'react'
import one from '../assets/icons/one-var.svg'
import many from '../assets/icons/many-var.svg'
import plus from '../assets/icons/plus.svg'
import './AnketCreatePage.css'
import QuestionCard from '../components/QuestionCard';

function AnketCreatePage() {
    const [questions, setQuestions] = useState([
        {image: one, question: "Вопрос 1"},
        {image: many, question: "Вопрос 2"},
    ]);


    const addQuestion = () => {
        const newQuestion = {image: one, question: `Вопрос ${questions.length + 1}`};

        setQuestions([...questions, newQuestion]);
    };

    return(
        <>
            <div className="text-container">
                <h1 className="main-text">Создание анкеты</h1>
                <span className="pre-main-text">
                    Выберите диапазон дат для просмотра результатов анкетирования и просмотрите статистику в виде диаграмм, либо экспортируйте в Excel для детального анализа.
                </span>
            </div>
            <div className="main-container create-anket">
                <div className="content-container">
                    <h1 className="content-title">Содержание</h1>
                    <div className="content-object-container">
                        {questions.map((value, index) => (
                            <div className='content' key={index}>
                                <img className='content-image' src={value.image} />
                                <span>{value.question}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className='questions-container'>
                    {questions.map((value, index) => (
                        <QuestionCard />
                    ))}
                    <div className='button-container'>
                        <button className='add-question-button' onClick={() => addQuestion()}>
                            <img src={plus}/>
                            <span>Добавить вопрос</span>
                        </button>
                    </div>
                    
                </div>
            </div>
        </>
    )
}

export default AnketCreatePage