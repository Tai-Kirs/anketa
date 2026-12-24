import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import one from '../assets/icons/one-var.svg';
import many from '../assets/icons/many-var.svg';
import plus from '../assets/icons/plus.svg';
import check from '../assets/icons/check.svg';
import QuestionCard from '../components/QuestionCard';
import AuthRequired from '../components/AuthRequired';
import { useSeo } from '../utils/seo';

const TYPE_ICONS = {
    0: one,
    1: many,
};

const emptyAnswer = () => ({ name: '', score: 0 });

const emptyQuestion = () => ({
    name: '',
    isRequired: false,
    isScore: false,
    type: 0,
    answers: [emptyAnswer(), emptyAnswer()]
});

function AnketCreatePage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [submitError, setSubmitError] = useState(null);

    useSeo({
        title: 'Создание анкеты',
        description: 'Конструктор анкет: добавляйте вопросы, варианты ответов, баллы и публикуйте опрос.',
        path: '/anket/create'
    });

    const {
        register,
        control,
        handleSubmit,
        watch,
        formState: { errors, isSubmitting }
    } = useForm({
        mode: 'onChange',
        defaultValues: {
            name: 'Новая анкета',
            questions: [emptyQuestion()]
        }
    });

    const { fields: questions, append: addQuestion, remove: removeQuestion } = useFieldArray({
        control,
        name: 'questions'
    });

    const watchedQuestions = watch('questions') || [];

    const saveAnket = async (data, status) => {
        setSubmitError(null);

        if (!user?.id) {
            setSubmitError('Войдите в систему, чтобы создать анкету');
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/anket', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                },
                body: JSON.stringify({
                    ...data,
                    status,
                    userId: user.id
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            const result = await response.json();
            navigate(result.id ? `/anket/${result.id}` : '/ankets');
        } catch (error) {
            console.error('Ошибка создания анкеты:', error);
            setSubmitError(error.message || 'Не удалось создать анкету');
        }
    };

    const onSubmit = handleSubmit((data) => saveAnket(data, 'PUBLISH'));
    const onSaveDraft = handleSubmit((data) => saveAnket(data, 'UNPUBLISH'));

    const addQuestionHandler = () => {
        addQuestion(emptyQuestion());
    };

    if (!user) {
        return (
            <AuthRequired
                title="Создание анкеты"
                subtitle="Войдите или зарегистрируйтесь, чтобы создавать анкеты и сохранять их в профиле"
                message="Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы перейти к конструктору анкет."
            />
        );
    }

    return (
        <form onSubmit={onSubmit} noValidate>
            <h1 className="sr-only">Создание новой анкеты</h1>
            <div className="anketa-header-container">
                <div className="name-container">
                    <input
                        className="anketa-name"
                        placeholder="Название анкеты"
                        aria-label="Название анкеты"
                        {...register('name', { required: 'Введите название анкеты' })}
                    />
                    {errors.name && <span className="error-field">{errors.name.message}</span>}
                </div>
                <div className="create-header-actions">
                    <button
                        type="button"
                        className="draft-button"
                        disabled={isSubmitting}
                        onClick={onSaveDraft}
                    >
                        {isSubmitting ? 'Сохранение...' : 'В черновик'}
                    </button>
                    <button
                        type="submit"
                        className="publish-button"
                        disabled={isSubmitting}
                    >
                        <img className="publish-button-icon" src={check} alt="Опубликовать" />
                        <span>{isSubmitting ? 'Сохранение...' : 'Опубликовать'}</span>
                    </button>
                </div>
            </div>
            <div className="main-container create-anket">
                <aside className="content-container">
                    <h2 className="content-title">Содержание</h2>
                    <div className="content-object-container">
                        {questions.map((question, index) => (
                            <a
                                className="content-toc-item"
                                href={`#q-card-${index}`}
                                key={question.id}
                                onClick={(e) => {
                                    e.preventDefault();
                                    document.getElementById(`q-card-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }}
                            >
                                <img
                                    src={TYPE_ICONS[watchedQuestions[index]?.type] || one}
                                    alt=""
                                />
                                <span>{`Вопрос ${index + 1}`}</span>
                            </a>
                        ))}
                    </div>
                </aside>
                <div className="questions-container">
                    <div className="questions-list">
                        {questions.map((question, index) => (
                            <QuestionCard
                                key={question.id}
                                id={`q-card-${index}`}
                                control={control}
                                register={register}
                                index={index}
                                watch={watch}
                                errors={errors}
                                canRemove={questions.length > 1}
                                onRemove={() => removeQuestion(index)}
                            />
                        ))}
                    </div>
                    <div className="button-container">
                        <button
                            type="button"
                            className="add-question-button"
                            onClick={addQuestionHandler}
                        >
                            <img src={plus} alt="Добавить" />
                            <span>Добавить вопрос</span>
                        </button>
                    </div>
                    {submitError && <div className="api-error-message">{submitError}</div>}
                </div>
            </div>
        </form>
    );
}

export default AnketCreatePage;
