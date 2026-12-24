import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../AuthContext';
import EmployerCard from '../components/EmployerCard';
import CreateEmployerModal from '../components/CreateEmployerModal';
import AuthRequired from '../components/AuthRequired';
import pen from '../assets/icons/pen.svg';
import plus from '../assets/icons/plus.svg';
import { useSeo } from '../utils/seo';

function AccountPage() {
    const { user, isLoading: isAuthLoading, logout, openAuth } = useAuth();
    useSeo({
        title: 'Личный кабинет',
        description: 'Управление профилем, сотрудниками и анкетами в личном кабинете сервиса «Анкета».',
        path: '/account',
        robots: 'noindex, nofollow'
    });

    const [account, setAccount] = useState({ name: '', email: '', employers: [], ankets: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isOpen, setIsOpen] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting }
    } = useForm({
        defaultValues: { name: '', email: '' }
    });

    useEffect(() => {
        if (account.name || account.email) {
            reset({ name: account.name, email: account.email });
        }
    }, [account.name, account.email, reset]);

    const fetchAccount = useCallback(async (userId) => {
        if (!userId) {
            setLoading(false);
            setError('Не удалось определить пользователя. Войдите в систему заново.');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const response = await fetch(`http://localhost:5000/users/account/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                }
            });

            if (!response.ok) {
                throw new Error(`Ошибка сервера: ${response.status}`);
            }

            const data = await response.json();
            setAccount({
                name: data.name,
                email: data.email,
                employers: data.employers || [],
                ankets: data.ankets || []
            });
        } catch (err) {
            console.error('Ошибка загрузки профиля:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isAuthLoading) return;
        if (user?.id) {
            fetchAccount(user.id);
        } else {
            setLoading(false);
        }
    }, [user?.id, isAuthLoading, fetchAccount]);

    const onSubmit = async (data) => {
        if (!user?.id) return;

        setSaveError(null);
        setIsSaving(true);

        try {
            const response = await fetch(`http://localhost:5000/users/update/${user.id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: data.name.trim(),
                    email: data.email.trim()
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            const updatedData = await response.json();
            const nextAccount = {
                ...account,
                name: updatedData.name || data.name,
                email: updatedData.email || data.email
            };

            setAccount(nextAccount);
            reset({ name: nextAccount.name, email: nextAccount.email });
            setIsEditing(false);
        } catch (err) {
            console.error('Ошибка при сохранении:', err);
            setSaveError(err.message || 'Не удалось сохранить изменения');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteEmployer = async (employerId) => {
        if (!window.confirm('Удалить сотрудника?')) return;

        try {
            const response = await fetch(`http://localhost:5000/users/employer/${employerId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            setAccount((current) => ({
                ...current,
                employers: current.employers.filter((employer) => employer.id !== employerId)
            }));
        } catch (err) {
            console.error('Ошибка удаления сотрудника:', err);
            alert(err.message || 'Не удалось удалить сотрудника');
        }
    };

    if (!user) {
        return (
            <AuthRequired
                title="Личный кабинет"
                subtitle="Войдите или зарегистрируйтесь, чтобы управлять профилем, сотрудниками и анкетами"
                message="Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы открыть личный кабинет."
            />
        );
    }

    return (
        <>
            <div className="account-header">
                <div className="account-name-section">
                    <Link className="go-back-button" to="/ankets">← Назад</Link>
                    <div className={`name-section${isEditing ? ' editing' : ''}`}>
                        {isEditing ? (
                            <>
                                <input
                                    className="edit-input account-name-input"
                                    placeholder="Имя"
                                    aria-label="Имя"
                                    {...register('name', {
                                        required: 'Имя обязательно для заполнения'
                                    })}
                                />
                                {errors.name && <span className="error-field">{errors.name.message}</span>}

                                <input
                                    className="edit-input account-email-input"
                                    type="email"
                                    placeholder="Электронная почта"
                                    aria-label="Электронная почта"
                                    {...register('email', {
                                        required: 'Почта обязательна для заполнения',
                                        pattern: {
                                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                            message: 'Некорректный адрес почты'
                                        }
                                    })}
                                />
                                {errors.email && <span className="error-field">{errors.email.message}</span>}

                                {saveError && <span className="error-field">{saveError}</span>}
                            </>
                        ) : (
                            <>
                                <h1 className="name">{account.name}</h1>
                                <span className="email">{account.email}</span>
                            </>
                        )}
                    </div>
                </div>

                <div className="account-actions">
                    <button
                        type="button"
                        className="change-button"
                        onClick={isEditing ? handleSubmit(onSubmit) : () => {
                            setSaveError(null);
                            setIsEditing(true);
                        }}
                        disabled={isSaving || isSubmitting}
                        title={isEditing ? 'Сохранить изменения' : 'Редактировать профиль'}
                    >
                        <img src={pen} alt="" />
                        <span>
                            {isSaving || isSubmitting
                                ? 'Сохранение...'
                                : isEditing
                                    ? 'Сохранить'
                                    : 'Редактировать'}
                        </span>
                    </button>
                    <button type="button" className="logout-button" onClick={logout}>
                        Выйти
                    </button>
                </div>
            </div>

            <div className="account-main-container">
                {loading && <div className="empty-state">Загрузка профиля...</div>}

                {!loading && error && (
                    <div className="empty-center">
                        <p className="empty-state">Не удалось загрузить профиль</p>
                        <p className="error-field">{error}</p>
                        <button
                            type="button"
                            className="primary-pill-btn"
                            onClick={() => fetchAccount(user.id)}
                        >
                            Попробовать снова
                        </button>
                    </div>
                )}

                {!loading && !error && (
                    <div className="lists-container">
                        <section className="employers-container">
                            <h2 className="employers-title">Сотрудники</h2>
                            <div className="employers-list">
                                {account.employers.length === 0 ? (
                                    <p className="empty-list">Сотрудники не добавлены</p>
                                ) : (
                                    account.employers.map((employer) => (
                                        <EmployerCard
                                            key={employer.id}
                                            {...employer}
                                            onDelete={() => handleDeleteEmployer(employer.id)}
                                        />
                                    ))
                                )}
                            </div>
                            <button
                                type="button"
                                className="create-employer-button"
                                onClick={() => setIsOpen(true)}
                            >
                                <img src={plus} alt="" />
                                <span>Добавить сотрудника</span>
                            </button>
                        </section>

                        <section className="ankets-container">
                            <h2 className="ankets-title">Анкеты</h2>
                            <div className="ankets-list">
                                {account.ankets.length === 0 ? (
                                    <p className="empty-list">Анкеты не найдены</p>
                                ) : (
                                    account.ankets.map((anket) => (
                                        <Link key={anket.id} className="anket-element" to={`/anket/${anket.id}`}>
                                            <span>{anket.name}</span>
                                            <span className="anket-element-arrow">→</span>
                                        </Link>
                                    ))
                                )}
                            </div>
                        </section>
                    </div>
                )}
            </div>

            <CreateEmployerModal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                onEmployerCreated={() => fetchAccount(user.id)}
            />
        </>
    );
}

export default AccountPage;
