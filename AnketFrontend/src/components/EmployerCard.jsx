import "./EmployerCard.css";
import menu from '../assets/icons/menu.svg';

function EmployerCard({
    name,
    email,
    answer_quantity
}) {
    return(
        <div className="employer-card">
            <div className="employer-info">
                <span className="name">{name}</span>
                <span className="email">{email}</span>
            </div>
            <div className="right-section-info">
                <div className="answers-info">
                    <span className="answers-text">Собрано ответов:</span> <span className="answer-quantity">{answer_quantity}</span>
                </div>
                <button className="menu">
                    <img src={menu} alt="Menu" />
                </button>
            </div>
        </div>
    )
}

export default EmployerCard;