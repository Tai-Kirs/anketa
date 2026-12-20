import { useFieldArray, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import one from '../assets/icons/one-var.svg'
import many from '../assets/icons/many-var.svg'
import plus from '../assets/icons/plus.svg'
import check from '../assets/icons/check.svg'
import './AnketCreatePage.css'
import QuestionCard from '../components/QuestionCard';

const TYPE_ICONS = {
    0: one,
    1: many,
};

function AnketCreatePage() {
    const navigate = useNavigate();
    const { user } = useAuth();

    const {
        register,
        control,
        handleSubmit,
        setValue,
        watch,
        formState: { errors, isSubmitting, isValid }
    } = useForm({
        mode: 'onChange',
        defaultValues: {
            name: 'Новая анкета',
            questions: [
                {
                    name: '',
                    isRequired: false,
                    isScore: false,
                    type: 0,
                    answers: [{ name: '', score: '' }]
                }
            ]
        }
    });

    const { fields: questions, append: addQuestion } = useFieldArray({
        control,
        name: 'questions'
    });

    const onSubmit = async (data) => {
        try {
            const response = await fetch('http://localhost:5000/anket', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                },
                body: JSON.stringify({
                    ...data,
                    userId: user.id
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            const result = await response.json();
            console.log('Анкета создана:', result);
            navigate('/ankets');

        } catch (error) {
            console.error('Ошибка создания анкеты:', error);
            alert(error.message || 'Не удалось создать анкету');
        }
    };

    const addQuestionHandler = () => {
        addQuestion({
            name: '',
            isRequired: false,
            isScore: false,
            type: 0,
            answers: [{ name: '', score: 0 }]
        });
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <div className="anketa-header-container">
                <div className="name-container">
                    <input
                        className="anketa-name"
                        placeholder="Название анкеты"
                        {...register('name', { required: 'Введите название анкеты' })}
                    />
                    {errors.name && <span className="error-field">{errors.name.message}</span>}
                </div>
                <button 
                    type="submit" 
                    className="publish-button"
                    disabled={!isValid || isSubmitting}
                >
                    <img className="publish-button-icon" src={check} alt="Опубликовать" />
                    {isSubmitting ? 'Публикация...' : 'Опубликовать'}
                </button>
            </div>
            <div className="main-container create-anket">
                <div className="content-container">
                    <h1 className="content-title">Содержание</h1>
                    <div className="content-object-container">
                        {questions.map((_, index) => (
                            <div className='content' key={_.id}>
                                <img
                                    className='content-image'
                                    src={TYPE_ICONS[watch(`questions.${index}.type`)] || one}
                                    alt='type'
                                />
                                <span>
                                    {`Вопрос ${index + 1}`}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className='questions-container'>
                    {questions.map((_, index) => (
                        <QuestionCard
                            key={_.id}
                            control={control}
                            register={register}
                            index={index}
                            setValue={setValue}
                            watch={watch}
                            errors={errors}
                        />
                    ))}
                    <div className='button-container'>
                        <button 
                            type='button'
                            className='add-question-button' 
                            onClick={addQuestionHandler}
                        >
                            <img src={plus} alt='Добавить' />
                            <span>Добавить вопрос</span>
                        </button>
                    </div>
                </div>
            </div>
        </form>
    )
}

export default AnketCreatePage