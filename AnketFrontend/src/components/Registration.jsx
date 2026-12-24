import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { useAuth } from '../AuthContext';
import eyeClosed from '../assets/icons/eye closed.svg';
import eyeOpen from '../assets/icons/eye open.svg';
import x from '../assets/icons/x.svg';

function Registration({ isOpen, onClose, initialMode = 'login' }) {
    const navigate = useNavigate();
    const { setSession } = useAuth();

    const [mode, setMode] = useState(initialMode);
    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
    const [loginError, setLoginError] = useState(null);
    const [registerError, setRegisterError] = useState(null);

    const {
        register: registerLogin,
        handleSubmit: handleLoginSubmit,
        reset: resetLogin,
        formState: { errors: loginErrors, isSubmitting: isLoginSubmitting }
    } = useForm({
        mode: 'onChange',
        defaultValues: { email: '', password: '' }
    });

    const {
        register: registerUser,
        handleSubmit: handleRegisterSubmit,
        watch,
        reset: resetRegister,
        formState: { errors, isSubmitting }
    } = useForm({
        mode: 'onChange',
        defaultValues: {
            name: '',
            email: '',
            password: '',
            confirmPassword: '',
            personalData: false
        }
    });

    const password = watch('password');

    useEffect(() => {
        if (isOpen) {
            setMode(initialMode);
            setLoginError(null);
            setRegisterError(null);
            setShowLoginPassword(false);
            setShowPassword(false);
            setShowPasswordConfirm(false);
        }
    }, [isOpen, initialMode]);

    useEffect(() => {
        if (isOpen) {
            const originalStyle = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = originalStyle;
            };
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    const switchMode = (nextMode) => {
        setMode(nextMode);
        setLoginError(null);
        setRegisterError(null);
    };

    const onLogin = async (data) => {
        setLoginError(null);

        try {
            const response = await fetch('http://localhost:5000/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: data.email.trim(),
                    password: data.password
                })
            });

            if (!response.ok) {
                throw new Error('Неверная электронная почта или пароль');
            }

            const result = await response.json();
            setSession(result.access_token, result.refresh_token);
            const decoded = jwtDecode(result.access_token);

            resetLogin();
            onClose();
            navigate(`/account/${decoded.userId}`);
        } catch (error) {
            console.error('Ошибка входа:', error);
            setLoginError(error.message || 'Не удалось войти. Попробуйте ещё раз.');
        }
    };

    const onRegister = async (data) => {
        setRegisterError(null);

        try {
            const response = await fetch('http://localhost:5000/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: data.name.trim(),
                    email: data.email.trim(),
                    password: data.password
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            const result = await response.json();
            setSession(result.access_token, result.refresh_token);
            resetRegister();
            onClose();
            navigate(`/account/${result.id}`);
        } catch (error) {
            console.error('Ошибка регистрации:', error);
            setRegisterError(error.message || 'Не удалось зарегистрироваться. Проверьте данные и попробуйте снова.');
        }
    };

    if (!isOpen) return null;

    const isLogin = mode === 'login';

    return (
        <div className="modal-overlay" onClick={onClose} role="presentation">
            <div
                className="reg-container"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="auth-modal-title"
            >
                <div className="reg-content">
                    <h2 className="reg-title" id="auth-modal-title">{isLogin ? 'Вход' : 'Регистрация'}</h2>
                    <img className="exit-icon" src={x} onClick={onClose} alt="Закрыть" />

                    <div className="auth-switcher" role="tablist" aria-label="Вход или регистрация">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={isLogin}
                            className={`auth-switch-btn ${isLogin ? 'is-active' : ''}`}
                            onClick={() => switchMode('login')}
                        >
                            Вход
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={!isLogin}
                            className={`auth-switch-btn ${!isLogin ? 'is-active' : ''}`}
                            onClick={() => switchMode('register')}
                        >
                            Регистрация
                        </button>
                    </div>

                    {isLogin ? (
                        <form className="reg-form" onSubmit={handleLoginSubmit(onLogin)} noValidate>
                            <div className="reg-fields">
                                <div className="reg-field-container">
                                    <input
                                        className="reg-field"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="Электронная почта"
                                        {...registerLogin('email', {
                                            required: 'Введите электронную почту',
                                            pattern: {
                                                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                                message: 'Некорректный адрес почты'
                                            }
                                        })}
                                    />
                                    {loginErrors.email && <span className="error-field">{loginErrors.email.message}</span>}
                                </div>

                                <div className="reg-field-container">
                                    <div className="icon-input-wrap">
                                        <input
                                            className="reg-field"
                                            type={showLoginPassword ? 'text' : 'password'}
                                            autoComplete="current-password"
                                            placeholder="Пароль"
                                            {...registerLogin('password', { required: 'Введите пароль' })}
                                        />
                                        <button
                                            type="button"
                                            className="toggle-pass-btn"
                                            onClick={() => setShowLoginPassword((visible) => !visible)}
                                            aria-label={showLoginPassword ? 'Скрыть пароль' : 'Показать пароль'}
                                        >
                                            <img src={showLoginPassword ? eyeOpen : eyeClosed} alt="" />
                                        </button>
                                    </div>
                                    {loginErrors.password && <span className="error-field">{loginErrors.password.message}</span>}
                                </div>
                            </div>

                            {loginError && <div className="api-error-message">{loginError}</div>}

                            <button
                                type="submit"
                                className="reg-button"
                                disabled={isLoginSubmitting}
                            >
                                {isLoginSubmitting ? 'Вход...' : 'Войти'}
                            </button>
                        </form>
                    ) : (
                        <form className="reg-form" onSubmit={handleRegisterSubmit(onRegister)} noValidate>
                            <div className="reg-fields">
                                <div className="reg-field-container">
                                    <input
                                        className="reg-field"
                                        placeholder="ФИО"
                                        autoComplete="name"
                                        {...registerUser('name', {
                                            required: 'Обязательное поле'
                                        })}
                                    />
                                    {errors.name && <span className="error-field">{errors.name.message}</span>}
                                </div>

                                <div className="reg-field-container">
                                    <input
                                        className="reg-field"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="Электронная почта"
                                        {...registerUser('email', {
                                            required: 'Обязательное поле',
                                            pattern: {
                                                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                                message: 'Некорректный адрес почты'
                                            }
                                        })}
                                    />
                                    {errors.email && <span className="error-field">{errors.email.message}</span>}
                                </div>

                                <div className="reg-field-container">
                                    <div className="icon-input-wrap">
                                        <input
                                            className="reg-field"
                                            type={showPassword ? 'text' : 'password'}
                                            autoComplete="new-password"
                                            placeholder="Пароль (от 8 символов)"
                                            {...registerUser('password', {
                                                required: 'Обязательное поле',
                                                minLength: { value: 8, message: 'Минимум 8 символов' }
                                            })}
                                        />
                                        <button
                                            type="button"
                                            className="toggle-pass-btn"
                                            onClick={() => setShowPassword((visible) => !visible)}
                                            aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                                        >
                                            <img src={showPassword ? eyeOpen : eyeClosed} alt="" />
                                        </button>
                                    </div>
                                    {errors.password && <span className="error-field">{errors.password.message}</span>}
                                </div>

                                <div className="reg-field-container">
                                    <div className="icon-input-wrap">
                                        <input
                                            className="reg-field"
                                            type={showPasswordConfirm ? 'text' : 'password'}
                                            autoComplete="new-password"
                                            placeholder="Повторите пароль"
                                            {...registerUser('confirmPassword', {
                                                required: 'Обязательное поле',
                                                validate: (value) => value === password || 'Пароли не совпадают'
                                            })}
                                        />
                                        <button
                                            type="button"
                                            className="toggle-pass-btn"
                                            onClick={() => setShowPasswordConfirm((visible) => !visible)}
                                            aria-label={showPasswordConfirm ? 'Скрыть пароль' : 'Показать пароль'}
                                        >
                                            <img src={showPasswordConfirm ? eyeOpen : eyeClosed} alt="" />
                                        </button>
                                    </div>
                                    {errors.confirmPassword && <span className="error-field">{errors.confirmPassword.message}</span>}
                                </div>
                            </div>

                            <label className="checkbox-label">
                                <input
                                    type="checkbox"
                                    {...registerUser('personalData', {
                                        validate: (value) => value === true || 'Необходимо согласие на обработку данных'
                                    })}
                                />
                                <span>Согласен на обработку персональных данных</span>
                            </label>
                            {errors.personalData && <span className="error-field">{errors.personalData.message}</span>}

                            {registerError && <div className="api-error-message">{registerError}</div>}

                            <button
                                type="submit"
                                className="reg-button"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? 'Регистрация...' : 'Зарегистрироваться'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Registration;
