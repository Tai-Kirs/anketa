import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../AuthContext.jsx'
import './Header.css'
import { NavLink } from 'react-router-dom'
import logo from '../assets/icons/logo.svg'
import plus from '../assets/icons/plus.svg'
import userIcon from '../assets/icons/user.svg'
import Registration from './Registration'

function Header() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [isRegistartionOpen, setIsRegistartionOpen] = useState(false);

    return(
        <div className="header">
            <div className="left-section">
                <img className="logo" src={logo} />
                <div className="nav-links">
                    <NavLink to="/ankets" className="link-ankets" end>
                        Список анкет
                    </NavLink>
                </div>
            </div>
            <div className="right-section">
                <button className="anket-button" onClick={() => navigate("/anket/create")}>
                    <img className="anket-image" src={plus} />
                </button>
                
                {user ? (
                    <button className="auth-button" onClick={() => navigate(`/account/${user?.id}`)}>
                        <img className="auth-image" src={userIcon} />
                        <span className="auth-text">
                            Профиль
                        </span>
                    </button>
                ) : (
                    <button className="auth-button" onClick={() => setIsRegistartionOpen(true)}>
                        <img className="auth-image" src={userIcon} />
                        <span className="auth-text">Вход</span>
                    </button>
                )}

            </div>

            <Registration
                isOpen={isRegistartionOpen}
                onClose={() => setIsRegistartionOpen(false)}
            />
        </div>
    )
}

export default Header