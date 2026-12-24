import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AuthRequired from '../components/AuthRequired';
import { useSeo } from '../utils/seo';
import { useAuth } from '../AuthContext';

function AnketFillPage() {
    const { id } = useParams();
    const { user } = useAuth();

    const [anket, setAnket] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [answers, setAnswers] = useState({});
    const [submitError, setSubmitError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [result, setResult] = useState(null);

    useSeo({
        title: anket ? `Прохождение: ${anket.name}` : 'Прохождение анкеты',
        description: anket
            ? `Ответьте на вопросы анкеты «${anket.name}» онлайн.`
            : 'Публичная форма прохождения анкеты.',
        path: `/anket/${id}/fill`,
        robots: !user || (anket && anket.status !== 'PUBLISH') ? 'noindex, nofollow' : 'index, follow'
    });

    useEffect(() => {
        if (!id || !user?.id) return undefined;

        let ignore = false;
        setLoading(true);
        setError(null);
        setResult(null);
        setSubmitError(null);
        setAnswers({});

        fetch(`http://localhost:5000/anket/${id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        })
            .then((response) => {
                if (!response.ok) {
                    if (response.status === 404) throw new Error('Анкета не найдена');
                    throw new Error(`Ошибка сервера: ${response.status}`);
                }
                return response.json();
            })
            .then((data) => {
                if (!ignore) setAnket(data);
            })
            .catch((err) => {
                console.error('Ошибка загрузки анкеты:', err);
                if (!ignore) setError(err.message);
            })
            .finally(() => {
                if (!ignore) setLoading(false);
            });

        return () => {
            ignore = true;
        };
    }, [id, user?.id]);

    const questions = anket?.questions || [];
    const isPublished = anket?.status === 'PUBLISH';

    const selectOption = (question, optionId, checked) => {
        setSubmitError(null);

        if (question.type === 1) {
            setAnswers((current) => {
                const selected = current[question.id] || [];
                return {
                    ...current,
                    [question.id]: checked
                        ? [...selected, optionId]
                        : selected.filter((value) => value !== optionId)
                };
            });
            return;
        }

        setAnswers((current) => ({
            ...current,
            [question.id]: [optionId]
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSubmitError(null);

        const missing = questions.find(
            (question) => question.isRequired && !(answers[question.id]?.length)
        );
        if (missing) {
            setSubmitError(`Пожалуйста, ответьте на обязательный вопрос: «${missing.name}»`);
            return;
        }

        setIsSubmitting(true);
        try {
            const payload = Object.fromEntries(
                questions.map((question) => [question.id, answers[question.id] || []])
            );

            const response = await fetch(`http://localhost:5000/anket/${id}/submit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                },
                body: JSON.stringify({ answers: payload })
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.message || `Ошибка сервера: ${response.status}`);
            }

            setResult(data);
        } catch (err) {
            console.error('Ошибка отправки ответов:', err);
            setSubmitError(err.message || 'Не удалось отправить ответы');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!user) {
        return (
            <AuthRequired
                title="Прохождение анкеты"
                subtitle="Войдите или зарегистрируйтесь, чтобы пройти анкету и сохранить ответы"
                message="Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы перейти к вопросам анкеты."
            />
        );
    }

    const title = !loading && (!anket || error)
        ? 'Анкета не найдена'
        : loading
            ? 'Загрузка анкеты...'
            : anket.name;

    let subtitle = '';
    if (!loading && (!anket || error)) {
        subtitle = 'Проверьте ссылку на анкету.';
    } else if (!loading && anket && !isPublished) {
        subtitle = 'Эта анкета находится в черновике и пока недоступна для заполнения.';
    } else if (!loading) {
        subtitle = 'Пожалуйста, ответьте на вопросы ниже и нажмите «Отправить ответы».';
    }

    return (
        <>
            <div className="page-head-border">
                <div className="head-back-row">
                    <Link to="/ankets" className="back-link">← К списку анкет</Link>
                    {anket && (
                        <Link to={`/anket/${id}`} className="back-link">Графики и результаты →</Link>
                    )}
                </div>
                <h1 className="page-title">{title}</h1>
                {subtitle && <span className="page-subtitle">{subtitle}</span>}
            </div>

            <div className="page-body fill-page-body">
                {loading && <div className="empty-state">Загрузка анкеты...</div>}

                {!loading && error && <p className="error-field">{error}</p>}

                {!loading && anket && isPublished && (
                    <>
                        {!result && (
                            <form className="fill-form" onSubmit={handleSubmit} noValidate>
                                {questions.map((question, index) => {
                                    const isMulti = question.type === 1;
                                    const selected = answers[question.id] || [];

                                    return (
                                        <div className="fill-question-card" key={question.id}>
                                            <div className="fill-q-head">
                                                <span className="fill-q-num">Вопрос {index + 1}</span>
                                                <span className="fill-q-type">
                                                    {isMulti ? 'Несколько вариантов' : 'Один вариант'}
                                                </span>
                                            </div>
                                            <h2 className="fill-q-title">
                                                {question.name}
                                                {question.isRequired && <span className="req-star">*</span>}
                                            </h2>
                                            <div className="fill-options">
                                                {(question.answers || []).map((option) => (
                                                    <label className="fill-option" key={option.id}>
                                                        <input
                                                            type={isMulti ? 'checkbox' : 'radio'}
                                                            name={`q_${question.id}`}
                                                            value={option.id}
                                                            checked={selected.includes(option.id)}
                                                            onChange={(e) => selectOption(
                                                                question,
                                                                option.id,
                                                                e.target.checked
                                                            )}
                                                        />
                                                        <span>{option.name}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}

                                {submitError && <div className="api-error-message">{submitError}</div>}

                                <div className="fill-actions">
                                    <button
                                        type="submit"
                                        className="publish-button"
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? 'Отправка...' : 'Отправить ответы'}
                                    </button>
                                </div>
                            </form>
                        )}

                        {result && (
                            <div className="fill-success">
                                <h2>Спасибо за участие!</h2>
                                <p>{result.message || 'Ваши ответы успешно сохранены.'}</p>
                                {result.totalScore > 0 && (
                                    <p className="score-result">Набранные баллы: {result.totalScore}</p>
                                )}
                                <div className="fill-success-links">
                                    <Link className="primary-pill-btn" to={`/anket/${id}`}>
                                        Посмотреть графики результатов
                                    </Link>
                                    <Link className="secondary-pill-btn" to="/ankets">
                                        К списку анкет
                                    </Link>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}

export default AnketFillPage;
