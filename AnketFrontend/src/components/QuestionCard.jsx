import { useFieldArray, Controller } from 'react-hook-form'
import { useRef, useEffect, useState } from 'react'
import menu from '../assets/icons/menu.svg'
import points from '../assets/icons/points.svg'
import plus from '../assets/icons/plus.svg'
import x from '../assets/icons/x.svg'
import one from '../assets/icons/one-var.svg'
import many from '../assets/icons/many-var.svg'
import Checkbox from './Checkbox';
import './QuestionCard.css'

const QUESTION_TYPES = [
    { id: 'single',   label: 'Один вариант',       icon: one,  code: 0 },
    { id: 'multiple', label: 'Несколько вариантов', icon: many, code: 1 },
]

function QuestionCard({ control, register, index, setValue, watch, errors }) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    const { fields: answers, append: addAnswer, remove: removeAnswer } = useFieldArray({
        control,
        name: `questions.${index}.answers`
    });

    const currentTypeCode = watch(`questions.${index}.type`);
    const isScore = watch(`questions.${index}.isScore`);

    const currentType = QUESTION_TYPES.find(t => t.code === currentTypeCode) || QUESTION_TYPES[0];

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsDropdownOpen(false);
            }
        };
        if (isDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isDropdownOpen]);

    const handleTypeSelect = (typeCode) => {
        setValue(`questions.${index}.type`, typeCode);
        setIsDropdownOpen(false);
    };

    return (
        <div className='question-card'>
            <div className='question-header'>
                <div className='question-left-section' ref={dropdownRef}>
                    <button
                        className='type-dropdown-trigger'
                        type='button'
                        onClick={() => setIsDropdownOpen(prev => !prev)}
                    >
                        <span className='type-icon'>
                            <img src={currentType.icon} alt={currentType.label} />
                        </span>
                        <span className='type-label'>{currentType.label}</span>
                        <span className={`dropdown-arrow ${isDropdownOpen ? 'open' : ''}`}>▾</span>
                    </button>

                    {isDropdownOpen && (
                        <div className='type-dropdown-menu'>
                            {QUESTION_TYPES.map((t) => (
                                <button
                                    key={t.id}
                                    type='button'
                                    className={`type-dropdown-item ${t.code === currentTypeCode ? 'active' : ''}`}
                                    onClick={() => handleTypeSelect(t.code)}
                                >
                                    <span className='type-icon'>
                                        <img src={t.icon} alt={t.label} />
                                    </span>
                                    <span className='type-label'>{t.label}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <img className='menu-icon' src={menu} alt='Меню' />
            </div>

            <div className='question-body'>
                <div className='question-container'>
                    <div className='question-title-row'>
                        <span className='question-title'>Вопрос</span>
                    </div>
                    <div className='inputs-container'>
                        <input
                            className='text-input'
                            placeholder='Введите текст вопроса'
                            {...register(`questions.${index}.name`, {
                                required: 'Введите текст вопроса'
                            })}
                        />
                        {errors?.questions?.[index]?.name && (
                            <span className="error-field">{errors.questions[index].name.message}</span>
                        )}

                        <input type='hidden' {...register(`questions.${index}.type`)} />

                        <Controller
                            control={control}
                            name={`questions.${index}.isRequired`}
                            render={({ field }) => (
                                <Checkbox labelClassName='required-checkbox-label'
                                    id={`required-${index}`}
                                    label="Обязательный"
                                    checked={field.value}
                                    onChange={field.onChange}
                                />
                            )}
                        />
                    </div>
                </div>

                <div className='question-container'>
                    <span className='question-title'>Ответы</span>
                    <div className='answers-body'>
                        <div className='top-container'>
                            <button
                                type='button'
                                className='points-button'
                                style={{ backgroundColor: isScore ? 'var(--acsent-color-20)' : 'transparent' }}
                                onClick={() => setValue(`questions.${index}.isScore`, !isScore)}
                            >
                                <img src={points} alt='Баллы' />
                                <span className='points-text'>Баллы</span>
                            </button>
                            <input type='hidden' {...register(`questions.${index}.isScore`)} />
                        </div>
                        <div className='bottom-container'>
                            {answers.map((answer, answerIndex) => (
                                <div className="field-container">
                                    <div className='answer-container' key={answer.id}>
                                        <input
                                            className='text-input'
                                            placeholder='Выберите вариант ответа'
                                            {...register(`questions.${index}.answers.${answerIndex}.name`, {
                                                required: 'Введите вариант ответа'
                                            })}
                                        />


                                        {isScore && (
                                            <div className='input-with-suffix answer-point-wrapper'>
                                                <input
                                                    className='answer-point'
                                                    type='text'
                                                    placeholder='0'
                                                    maxLength={2}
                                                    {...register(`questions.${index}.answers.${answerIndex}.score`, {
                                                        required: 'Введите балл',
                                                        pattern: {
                                                            value: /^\d{1,2}$/,
                                                            message: 'Только цифры, максимум 2 символа'
                                                        },
                                                        onChange: (e) => {
                                                            e.target.value = e.target.value.replace(/\D/g, '').slice(0, 2);
                                                        }
                                                    })}
                                                />
                                                <span className='input-suffix'>баллов</span>
                                            </div>
                                        )}

                                        <div className='answer-buttons'>
                                            <img className='delete-answer-icon'
                                                src={x}
                                                alt='Удалить'
                                                onClick={() => removeAnswer(answerIndex)}
                                            />
                                        </div>
                                    </div>
                                    <div className="error-container">
                                        {errors?.questions?.[index]?.answers?.[answerIndex]?.name && (
                                            <span className="error-field">
                                                {errors.questions[index].answers[answerIndex].name.message}
                                            </span>
                                        )}
                                        {isScore && errors?.questions?.[index]?.answers?.[answerIndex]?.score && (
                                            <span className="error-field">
                                                {errors.questions[index].answers[answerIndex].score.message}
                                            </span>
                                        )}
                                    </div>
                                </div> 
                            ))}
                            <button
                                type='button'
                                className='add-answer-button'
                                onClick={() => addAnswer({ name: '', score: 0 })}
                            >
                                <img src={plus} alt='Добавить' />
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