import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import './Header.css'
import { NavLink } from 'react-router-dom'
import logo from '../assets/icons/logo.svg'
import plus from '../assets/icons/plus.svg'
import user from '../assets/icons/user.svg'
import Registration from './Registration'

function Header() {
    const [isRegistartionOpen, setIsRegistartionOpen] = useState(false);
    const navigate = useNavigate();

    return(
        <div className="header">
            <div className="left-section">
                <img className="logo" src={logo} />
                <div className="nav-links">
                    <NavLink to="/" className="link-ankets" end>
                        Список анкет
                    </NavLink>
                </div>
            </div>
            <div className="right-section">
                <button className="anket-button" onClick={() => navigate("/anket/create")}>
                    <img className="anket-image" src={plus} />
                </button>
                <button className="auth-button" onClick={() => setIsRegistartionOpen(true)}>
                    <img className="auth-image" src={user} />
                    <span className="auth-text">Вход</span>
                </button>
            </div>

            <Registration
                isOpen={isRegistartionOpen}
                onClose={() => setIsRegistartionOpen(false)}
            />
        </div>
    )
}

export default Header