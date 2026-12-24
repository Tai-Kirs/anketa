import { useAuth } from '../AuthContext.jsx'
import { Link, NavLink } from 'react-router-dom'
import logo from '../assets/icons/logo.svg'
import plus from '../assets/icons/plus.svg'
import userIcon from '../assets/icons/user.svg'

function Header() {
    const { user, openAuth } = useAuth();

    return(
        <header className="header">
            <div className="left-section">
                <Link to="/ankets" className="logo-link" aria-label="На главную">
                    <img className="logo" src={logo} alt="Анкета" />
                </Link>
                <nav className="nav-links" aria-label="Основная навигация">
                    <NavLink to="/ankets" className="link-ankets" end>
                        Список анкет
                    </NavLink>
                </nav>
            </div>
            <div className="right-section">
                <Link className="anket-button" to="/anket/create" title="Создать анкету" aria-label="Создать анкету">
                    <img className="anket-image" src={plus} alt="Создать" />
                </Link>

                {user ? (
                    <Link className="auth-button" to={`/account/${user.id}`}>
                        <img className="auth-image" src={userIcon} alt="Профиль" />
                        <span className="auth-text">Профиль</span>
                    </Link>
                ) : (
                    <button
                        type="button"
                        className="auth-button"
                        onClick={() => openAuth('login')}
                    >
                        <img className="auth-image" src={userIcon} alt="Вход" />
                        <span className="auth-text">Вход</span>
                    </button>
                )}
            </div>
        </header>
    )
}

export default Header
