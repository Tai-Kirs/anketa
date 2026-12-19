import './AnketCard.css';
import menu from '../assets/icons/menu.svg';

function AnketCard({ 
    Name, 
    Status, 
    CountOfAnswers, 
    DateLastUpdate,
    onMenuClick,
    onCardClick 
}) {
    const handleMenuClick = (e) => {
        e.stopPropagation(); 
        onMenuClick?.();
    };

    return (
        <div className="anket-container" onClick={onCardClick}>
            <div className="top-container">
                <span className="anket-title">{Name}</span>
                <div className="right-section">
                    <div className="status">{Status}</div>
                    <img 
                        className="menu" 
                        src={menu} 
                        alt="Меню анкеты" 
                        onClick={handleMenuClick} 
                    />
                </div>
            </div>
            <div className="bottom-container">
                <div className="info-container">
                    <div className="info-title">Количество ответов</div>
                    <div className="info-text">{CountOfAnswers}</div>
                </div>
                <div className="info-container date">
                    <div className="info-title">Дата последнего изменения</div>
                    <div className="info-text">{DateLastUpdate}</div>
                </div>
            </div>
        </div>
    );
}

export default AnketCard;