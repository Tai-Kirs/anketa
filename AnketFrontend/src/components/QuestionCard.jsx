import { useState, useRef } from 'react'
import menu from '../assets/icons/menu.svg'
import points from '../assets/icons/points.svg'
import plus from '../assets/icons/plus.svg'
import './QuestionCard.css'

function QuestionCard() {
    const [isPointStatus, setPointStatus] = useState(false);
    const [answers, setAnswers] = useState([
        {id: 1, text: ''}
    ])

    const pointsInputRef = useRef(null);

    const changePointStatusHandle = () => {
        setPointStatus(!isPointStatus);
    }

    const addAnswer = () => {
        const newAnswer = {id: Date.now(), text: ''};

        setAnswers([...answers, newAnswer]);
    }

    const removeAnswer = (id) => {
        setAnswers(answers.filter(a => a.id !== id));
    }

    const updateAnswerText = (id, newText) => {
        setAnswers(answers.map(a => 
            a.id === id ? { ...a, text: newText } : a
        ));
    };

    const handleSuffixClick = () => {
        pointsInputRef.current?.focus();
    };

    return(
        <div className='question-card'>
            <div className='question-header'>
                <div className='question-left-section'>

                </div>
                <img src={menu}/>
            </div>
            <div className='question-body'>
                <div className='question-container'>
                    <span className='question-title'>Вопрос</span>
                    <div className='inputs-container'>
                        <input className='text-input'
                            placeholder='Введите текст вопроса'/>
                    </div>
                </div>
                <div className='question-container'>
                    <span className='question-title'>Ответы</span>
                    <div className='answers-body'>
                        <div className='top-container'>
                            <button 
                                className='points-button'
                                style={{backgroundColor: isPointStatus ? 'var(--acsent-color-20)' : 'transparent'}}
                                onClick={() => changePointStatusHandle()}>
                                <img src={points}/>
                                <span className='points-text'>Баллы</span>
                            </button>
                        </div>
                        <div className='bottom-container'>
                            {answers.map((answer) => (
                                <div className='answer'>
                                    <input 
                                        className='text-input'
                                        placeholder='Выберите вариант ответа'
                                        value={answer.text}
                                        onChange={(e) => updateAnswerText(answer.id, e.target.value)}
                                    />
                                    {isPointStatus && (
                                        <div 
                                            className='input-with-suffix answer-point-wrapper'
                                            onClick={handleSuffixClick}
                                        >
                                            <input 
                                                ref={pointsInputRef}
                                                className='answer-point'
                                                type='number'
                                                placeholder='0'
                                            />
                                            <span className='input-suffix'>баллов</span>
                                        </div>
                                    )}
                                    <div className='answer-buttons'>
                                        <img />
                                    </div>
                                </div>
                            ))}
                            <button className='add-answer-button' onClick={() => addAnswer()}>
                                <img src={plus}/>
                                <span className='add-answer-text'>Добавить вариант</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default QuestionCard