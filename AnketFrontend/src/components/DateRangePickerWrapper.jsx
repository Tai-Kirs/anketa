import { useState, useRef, useEffect } from 'react';
import { formatRuDate } from '../utils/analytics';

const toIso = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const PRESETS = [
    { id: 'all', label: 'Всё время', rangeLabel: 'За всё время' },
    { id: 'today', label: 'Сегодня' },
    { id: 'yesterday', label: 'Вчера' },
    { id: 'week', label: 'Эта неделя' },
    { id: 'last_week', label: 'Прошлая неделя' },
    { id: 'month', label: 'Этот месяц' },
    { id: 'last_month', label: 'Прошлый месяц' }
];

const getPresetRange = (preset) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const shift = (offset) => {
        const copy = new Date(today);
        copy.setDate(copy.getDate() + offset);
        return copy;
    };
    const dayOfWeek = (today.getDay() + 6) % 7;

    switch (preset) {
        case 'today':
            return { from: toIso(today), to: toIso(today), label: 'Сегодня', preset: 'today' };
        case 'yesterday':
            return { from: toIso(shift(-1)), to: toIso(shift(-1)), label: 'Вчера', preset: 'yesterday' };
        case 'week':
            return { from: toIso(shift(-dayOfWeek)), to: toIso(today), label: 'Эта неделя', preset: 'week' };
        case 'last_week':
            return {
                from: toIso(shift(-dayOfWeek - 7)),
                to: toIso(shift(-dayOfWeek - 1)),
                label: 'Прошлая неделя',
                preset: 'last_week'
            };
        case 'month':
            return {
                from: toIso(new Date(today.getFullYear(), today.getMonth(), 1)),
                to: toIso(today),
                label: 'Этот месяц',
                preset: 'month'
            };
        case 'last_month':
            return {
                from: toIso(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
                to: toIso(new Date(today.getFullYear(), today.getMonth(), 0)),
                label: 'Прошлый месяц',
                preset: 'last_month'
            };
        case 'all':
        default:
            return { from: '', to: '', label: 'За всё время', preset: 'all' };
    }
};

function DateRangePickerWrapper({ value, onChange }) {
    const [isOpen, setIsOpen] = useState(false);
    const [fromInput, setFromInput] = useState(value?.from || '');
    const [toInput, setToInput] = useState(value?.to || '');
    const wrapperRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            setFromInput(value?.from || '');
            setToInput(value?.to || '');
        }
    }, [isOpen, value?.from, value?.to]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        const handleEscape = (event) => {
            if (event.key === 'Escape') setIsOpen(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen]);

    const selectPreset = (preset) => {
        onChange?.(getPresetRange(preset));
        setIsOpen(false);
    };

    const applyCustomRange = () => {
        let from = fromInput;
        let to = toInput;
        if (from && to && from > to) {
            [from, to] = [to, from];
        }

        onChange?.({
            from,
            to,
            label: from || to
                ? `${from ? formatRuDate(from) : '…'} — ${to ? formatRuDate(to) : '…'}`
                : 'За всё время',
            preset: null
        });
        setIsOpen(false);
    };

    return (
        <div className="ac-date-picker" ref={wrapperRef}>
            <button
                type="button"
                className="ac-date-trigger"
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                onClick={() => setIsOpen((open) => !open)}
            >
                <span>{value?.label || 'За всё время'}</span>
                <span className="ac-arrow" aria-hidden="true">▾</span>
            </button>

            {isOpen && (
                <div className="ac-date-popup" role="dialog" aria-label="Выбор периода">
                    <div className="ac-date-presets">
                        {PRESETS.map((preset) => (
                            <button
                                type="button"
                                key={preset.id}
                                className={value?.preset === preset.id ? 'is-active' : ''}
                                onClick={() => selectPreset(preset.id)}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                    <div className="ac-date-custom">
                        <label>
                            <span>С</span>
                            <input
                                type="date"
                                value={fromInput}
                                max={toInput || undefined}
                                onChange={(e) => setFromInput(e.target.value)}
                            />
                        </label>
                        <label>
                            <span>По</span>
                            <input
                                type="date"
                                value={toInput}
                                min={fromInput || undefined}
                                onChange={(e) => setToInput(e.target.value)}
                            />
                        </label>
                        <button type="button" className="ac-btn-apply" onClick={applyCustomRange}>
                            Применить
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DateRangePickerWrapper;
