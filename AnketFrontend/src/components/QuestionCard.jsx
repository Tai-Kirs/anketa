import { useFieldArray, Controller } from 'react-hook-form';
import points from '../assets/icons/points.svg';
import plus from '../assets/icons/plus.svg';
import x from '../assets/icons/x.svg';
import one from '../assets/icons/one-var.svg';
import many from '../assets/icons/many-var.svg';

const QUESTION_TYPES = [
    { id: 'single', label: 'Один вариант', icon: one, code: 0 },
    { id: 'multiple', label: 'Несколько вариантов', icon: many, code: 1 },
];

function QuestionCard({ id, control, register, index, watch, errors, canRemove, onRemove }) {
    const { fields: answers, append: addAnswer, remove: removeAnswer } = useFieldArray({
        control,
        name: `questions.${index}.answers`
    });

    const currentTypeCode = Number(watch(`questions.${index}.type`)) || 0;
    const isScore = Boolean(watch(`questions.${index}.isScore`));
    const currentType = QUESTION_TYPES.find((type) => type.code === currentTypeCode) || QUESTION_TYPES[0];

    return (
        <div className="question-card" id={id}>
            <div className="question-header">
                <div className="question-type-select-wrap">
                    <span className="type-icon">
                        <img src={currentType.icon} alt="" />
                    </span>
                    <select
                        className="type-select"
                        aria-label="Тип вопроса"
                        {...register(`questions.${index}.type`, { valueAsNumber: true })}
                    >
                        {QUESTION_TYPES.map((type) => (
                            <option key={type.id} value={type.code}>{type.label}</option>
                        ))}
                    </select>
                </div>
                {canRemove && (
                    <button type="button" className="remove-question-btn" onClick={onRemove}>
                        Удалить вопрос
                    </button>
                )}
            </div>

            <div className="question-body">
                <div className="question-row">
                    <span className="question-title">Вопрос</span>
                    <div className="inputs-container">
                        <input
                            className="text-input"
                            placeholder="Введите текст вопроса"
                            aria-label="Текст вопроса"
                            {...register(`questions.${index}.name`, {
                                required: 'Введите текст вопроса'
                            })}
                        />
                        {errors?.questions?.[index]?.name && (
                            <span className="error-field">{errors.questions[index].name.message}</span>
                        )}

                        <Controller
                            control={control}
                            name={`questions.${index}.isRequired`}
                            render={({ field }) => (
                                <label className="checkbox-label" htmlFor={`required-${index}`}>
                                    <input
                                        type="checkbox"
                                        id={`required-${index}`}
                                        checked={Boolean(field.value)}
                                        onChange={(e) => field.onChange(e.target.checked)}
                                    />
                                    <span>Обязательный</span>
                                </label>
                            )}
                        />
                    </div>
                </div>

                <div className="question-row">
                    <span className="question-title">Ответы</span>
                    <div className="answers-body">
                        <Controller
                            control={control}
                            name={`questions.${index}.isScore`}
                            render={({ field }) => (
                                <button
                                    type="button"
                                    className={`points-button ${field.value ? 'active' : ''}`}
                                    aria-pressed={Boolean(field.value)}
                                    onClick={() => field.onChange(!field.value)}
                                >
                                    <img src={points} alt="" width="18" height="18" />
                                    <span>Баллы</span>
                                </button>
                            )}
                        />

                        {answers.map((answer, answerIndex) => {
                            const answerErrors = errors?.questions?.[index]?.answers?.[answerIndex];

                            return (
                                <div className="answer-group" key={answer.id}>
                                    <div className="answer-row">
                                        <input
                                            className="text-input"
                                            placeholder={`Вариант ответа ${answerIndex + 1}`}
                                            aria-label={`Вариант ответа ${answerIndex + 1}`}
                                            {...register(`questions.${index}.answers.${answerIndex}.name`, {
                                                required: 'Введите вариант ответа'
                                            })}
                                        />

                                        {isScore && (
                                            <div className="score-input-wrap">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="99"
                                                    step="1"
                                                    aria-label={`Баллов за вариант ${answerIndex + 1}`}
                                                    {...register(`questions.${index}.answers.${answerIndex}.score`, {
                                                        required: 'Введите балл',
                                                        valueAsNumber: true,
                                                        min: { value: 0, message: 'От 0 до 99' },
                                                        max: { value: 99, message: 'От 0 до 99' }
                                                    })}
                                                />
                                                <span className="score-suffix">баллов</span>
                                            </div>
                                        )}

                                        {answers.length > 1 && (
                                            <button
                                                type="button"
                                                className="delete-answer-btn"
                                                title="Удалить вариант"
                                                aria-label={`Удалить вариант ${answerIndex + 1}`}
                                                onClick={() => removeAnswer(answerIndex)}
                                            >
                                                <img src={x} alt="Удалить" width="22" height="22" />
                                            </button>
                                        )}
                                    </div>

                                    {(answerErrors?.name || answerErrors?.score) && (
                                        <div className="answer-errors">
                                            {answerErrors?.name && <span className="error-field">{answerErrors.name.message}</span>}
                                            {answerErrors?.score && <span className="error-field">{answerErrors.score.message}</span>}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        <button
                            type="button"
                            className="add-answer-button"
                            onClick={() => addAnswer({ name: '', score: 0 })}
                        >
                            <img src={plus} alt="" width="18" height="18" />
                            <span>Добавить вариант</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default QuestionCard;
