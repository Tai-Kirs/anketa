import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../AuthContext';
import x from '../assets/icons/x.svg';

function CreateEmployerModal({ isOpen, onClose, onEmployerCreated }) {
    const { user } = useAuth();
    const [apiError, setApiError] = useState(null);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting }
    } = useForm({
        mode: 'onChange',
        defaultValues: {
            name: '',
            email: ''
        }
    });

    useEffect(() => {
        if (isOpen) {
            const originalStyle = document.body.style.overflow;
            setApiError(null);
            reset({ name: '', email: '' });
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = originalStyle;
            };
        }
        return undefined;
    }, [isOpen, reset]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    const onSubmit = async (data) => {
        setApiError(null);

        if (!user?.id) {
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
                    name: data.name.trim(),
                    email: data.email.trim(),
                    head_id: user.id
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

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
        <div className="modal-overlay" onClick={onClose} role="presentation">
            <div
                className="reg-container"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="employer-modal-title"
            >
                <div className="reg-content">
                    <h2 className="reg-title" id="employer-modal-title">Новый сотрудник</h2>
                    <img className="exit-icon" src={x} onClick={onClose} alt="Закрыть" />

                    <form className="reg-form" onSubmit={handleSubmit(onSubmit)} noValidate>
                        <div className="reg-fields">
                            <div className="reg-field-container">
                                <input
                                    className="reg-field"
                                    placeholder="ФИО"
                                    aria-label="ФИО"
                                    {...register('name', {
                                        required: 'Обязательное поле'
                                    })}
                                />
                                {errors.name && <span className="error-field">{errors.name.message}</span>}
                            </div>

                            <div className="reg-field-container">
                                <input
                                    className="reg-field"
                                    type="email"
                                    placeholder="Электронная почта"
                                    aria-label="Электронная почта"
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

                        {apiError && <div className="api-error-message">{apiError}</div>}

                        <button
                            type="submit"
                            className="reg-button"
                            disabled={isSubmitting}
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
