import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import menu from '../assets/icons/menu.svg';

const STATUS_LABELS = {
    PUBLISH: 'Опубликована',
    UNPUBLISH: 'Черновик'
};

const formatDate = (value) => {
    if (!value) return '—';
    const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return match ? `${match[3]}.${match[2]}.${match[1]}` : String(value);
};

function AnketCard({
    id,
    Name,
    Status,
    CountOfAnswers = 0,
    DateLastUpdate,
    onCardClick,
    onStatusChange,
    onDelete
}) {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!isMenuOpen) return undefined;

        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsMenuOpen(false);
            }
        };
        const handleEscape = (event) => {
            if (event.key === 'Escape') setIsMenuOpen(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isMenuOpen]);

    const statusLabel = STATUS_LABELS[Status] || Status;
    const statusClass = Status === 'PUBLISH' ? 'status-published' : 'status-draft';

    const handleCardKeyDown = (event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onCardClick?.();
        }
    };

    return (
        <article
            className="anket-container"
            onClick={onCardClick}
            onKeyDown={handleCardKeyDown}
            tabIndex={0}
            role="link"
            aria-label={`${Name} — открыть результаты`}
        >
            <div className="top-container">
                <span className="anket-title">{Name}</span>
                <div className="right-section">
                    <div className={`status ${statusClass}`}>{statusLabel}</div>
                    <div className="card-menu-wrap" ref={menuRef}>
                        <button
                            type="button"
                            className="card-menu-btn"
                            aria-label="Меню анкеты"
                            aria-haspopup="menu"
                            aria-expanded={isMenuOpen}
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsMenuOpen((open) => !open);
                            }}
                        >
                            <img className="menu" src={menu} alt="Меню" />
                        </button>
                        {isMenuOpen && (
                            <div className="card-menu-dropdown" role="menu">
                                <Link
                                    to={`/anket/${id}`}
                                    role="menuitem"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setIsMenuOpen(false);
                                    }}
                                >
                                    Графики и результаты
                                </Link>
                                {Status === 'PUBLISH' && (
                                    <Link
                                        to={`/anket/${id}/fill`}
                                        role="menuitem"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setIsMenuOpen(false);
                                        }}
                                    >
                                        Пройти анкету
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setIsMenuOpen(false);
                                        onStatusChange?.(Status === 'PUBLISH' ? 'UNPUBLISH' : 'PUBLISH');
                                    }}
                                >
                                    {Status === 'PUBLISH' ? 'В черновик' : 'Опубликовать'}
                                </button>
                                <button
                                    type="button"
                                    role="menuitem"
                                    className="danger-item"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setIsMenuOpen(false);
                                        onDelete?.();
                                    }}
                                >
                                    Удалить
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="bottom-container">
                <div className="info-container">
                    <div className="info-title">Количество ответов</div>
                    <div className="info-text">{CountOfAnswers}</div>
                </div>
                <div className="info-container date">
                    <div className="info-title">Дата последнего изменения</div>
                    <div className="info-text">{formatDate(DateLastUpdate)}</div>
                </div>
            </div>
        </article>
    );
}

export default AnketCard;
