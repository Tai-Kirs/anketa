import { useAuth } from '../AuthContext';

function AuthRequired({ title, subtitle, message }) {
    const { isLoading, openAuth } = useAuth();

    return (
        <>
            <div className="page-head-border">
                <h1 className="page-title">{title}</h1>
                {subtitle && <span className="page-subtitle">{subtitle}</span>}
            </div>
            <div className="page-body empty-center">
                {isLoading ? (
                    <p className="empty-state">Проверка входа...</p>
                ) : (
                    <>
                        <p className="empty-state">
                            {message || 'Вы не вошли в профиль. Войдите или зарегистрируйтесь, чтобы продолжить.'}
                        </p>
                        <div className="account-cta">
                            <button
                                type="button"
                                className="primary-pill-btn"
                                onClick={() => openAuth('login')}
                            >
                                Войти
                            </button>
                            <button
                                type="button"
                                className="secondary-pill-btn"
                                onClick={() => openAuth('register')}
                            >
                                Регистрация
                            </button>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}

export default AuthRequired;
