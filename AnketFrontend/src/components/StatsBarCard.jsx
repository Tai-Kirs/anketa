import { useState } from 'react';
import { formatPercent } from '../utils/analytics';

function StatsBarCard({ question }) {
    const [tooltip, setTooltip] = useState(null);
    const { title, options = [] } = question || {};

    if (!question) return null;

    const showTooltip = (event, option) => {
        const estimatedWidth = 220;
        const pad = 14;
        let x = event.clientX + pad;
        let y = event.clientY - 64;

        if (x + estimatedWidth > window.innerWidth - 10) {
            x = event.clientX - estimatedWidth - pad;
        }
        if (y < 10) {
            y = event.clientY + pad;
        }

        setTooltip({
            name: option.name,
            count: option.count,
            percent: option.percent,
            x: Math.max(10, x),
            y
        });
    };

    return (
        <article className="ac-stats-card">
            <div className="ac-stats-card-head">
                <h3 className="ac-stats-title">{title}</h3>
                {question.isScore && question.avgScore !== null && (
                    <span className="ac-score-badge">Средний балл: {question.avgScore}</span>
                )}
            </div>

            <div className="ac-bar-track">
                {options.filter((option) => option.count > 0).map((option) => (
                    <div
                        className="ac-bar-seg"
                        key={option.name}
                        style={{ width: `${option.percent}%`, backgroundColor: option.color }}
                        onMouseEnter={(e) => showTooltip(e, option)}
                        onMouseMove={(e) => showTooltip(e, option)}
                        onMouseLeave={() => setTooltip(null)}
                    />
                ))}
            </div>

            <div className="ac-answers-grid">
                {options.map((option) => (
                    <div className="ac-variant" key={option.name}>
                        <div className="ac-color-circle">
                            <div className="ac-color-dot" style={{ backgroundColor: option.color }} />
                        </div>
                        <span className="ac-variant-name">
                            {option.name}
                            {question.isScore && option.score !== null && (
                                <small className="ac-variant-score"> ({option.score} б.)</small>
                            )}
                        </span>
                        <span className="ac-variant-meta">
                            {option.count} ({formatPercent(option.percent)}%)
                        </span>
                    </div>
                ))}
            </div>

            {tooltip && (
                <div className="ac-tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
                    <strong>{tooltip.name}</strong>
                    <br />
                    Ответов: <strong>{tooltip.count}</strong> ({formatPercent(tooltip.percent)}%)
                </div>
            )}
        </article>
    );
}

export default StatsBarCard;
