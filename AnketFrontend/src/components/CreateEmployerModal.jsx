import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../AuthContext';
import { getUserIdFromToken } from "../utils/getUserIdFromToken";
import './CreateEmployerModal.css';
import x from '../assets/icons/x.svg';

function CreateEmployerModal({ isOpen, onClose, onEmployerCreated }) {
    const { user } = useAuth();
    const [apiError, setApiError] = useState(null);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isValid, isSubmitting }
    } = useForm({
        mode: 'onChange',
        defaultValues: {
            name: '',
            email: ''
        }
    });

    useEffect(() => {
        if (isOpen) {
            const originalStyle = window.getComputedStyle(document.body).overflow;
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = originalStyle;
            };
        }
    }, [isOpen]);

    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    const onSubmit = async (data) => {
        setApiError(null);

        const headId = user?.id || getUserIdFromToken();

        if (!headId) {
            setApiError('Не удалось определить текущего пользователя');
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/users/employer', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                },
                body: JSON.stringify({
                    name: data.name,
                    email: data.email,
                    head_id: headId
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            const result = await response.json();
            console.log('Сотрудник создан:', result);

            reset();
            onEmployerCreated?.();
            onClose();

        } catch (error) {
            console.error('Ошибка создания сотрудника:', error);
            setApiError(error.message || 'Не удалось добавить сотрудника. Проверьте данные и попробуйте снова.');
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="create-employer-container" onClick={(e) => e.stopPropagation()}>
                <div className='create-employer-content'>
                    <h1 className='create-employer-title'>Новый сотрудник</h1>
                    <img className='exit-icon' src={x} onClick={onClose} alt="Закрыть" />

                    <form className='create-employer-form' onSubmit={handleSubmit(onSubmit)}>
                        <div className='create-employer-fields'>
                            <div className='create-employer-field-container'>
                                <input
                                    className='create-employer-field'
                                    placeholder='ФИО'
                                    {...register('name', {
                                        required: 'Обязательное поле',
                                        pattern: {
                                            value: /^[a-zA-Zа-яА-ЯёЁ\s\-]+$/,
                                            message: 'Только буквы, пробелы и дефисы'
                                        },
                                        onChange: (e) => {
                                            e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                        }
                                    })}
                                />
                                {errors.name && <span className="error-field">{errors.name.message}</span>}
                            </div>

                            <div className='create-employer-field-container'>
                                <input
                                    className='create-employer-field'
                                    type='email'
                                    placeholder='Электронная почта'
                                    {...register('email', {
                                        required: 'Обязательное поле',
                                        pattern: {
                                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                            message: 'Некорректный адрес почты'
                                        }
                                    })}
                                />
                                {errors.email && <span className="error-field">{errors.email.message}</span>}
                            </div>
                        </div>

                        {apiError && (
                            <div className="api-error-message">
                                {apiError}
                            </div>
                        )}

                        <button
                            type="submit"
                            className='create-employer-button'
                            disabled={!isValid || isSubmitting}
                        >
                            {isSubmitting ? 'Добавление...' : 'Добавить'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default CreateEmployerModal;