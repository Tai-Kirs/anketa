import { useState, useRef, useEffect } from 'react';
import arr from '../assets/icons/arr-down.svg';

const SORT_OPTIONS = [
    { id: 'newest', label: 'Новые' },
    { id: 'oldest', label: 'Старые' },
    { id: 'alpha', label: 'По алфавиту' },
    { id: 'status', label: 'По статусу' }
];

function Filter({ selected = 'newest', onChange }) {
    const [isOpen, setIsOpen] = useState(false);
    const filterRef = useRef(null);

    const selectedOption = SORT_OPTIONS.find((option) => option.id === selected) || SORT_OPTIONS[0];

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (value) => {
        onChange?.(value);
        setIsOpen(false);
    };

    return (
        <div className="relative inline-block" ref={filterRef}>
            <button
                type="button"
                className="flex cursor-pointer appearance-none items-center gap-2 rounded-[20px] border border-ink/30 bg-paper py-[0.45rem] pl-[1.1rem] pr-[0.85rem] text-[1.1rem] text-ink/70 transition-colors duration-200 hover:border-accent"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                onClick={() => setIsOpen((open) => !open)}
            >
                <span>{selectedOption.label}</span>
                <img
                    src={arr}
                    className={`w-[18px] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    alt=""
                />
            </button>

            {isOpen && (
                <div
                    className="absolute right-0 top-[calc(100%+8px)] z-[100] min-w-[190px] overflow-hidden rounded-[20px] border border-ink/30 bg-white shadow-[0_8px_24px_rgba(15,4,57,0.14)]"
                    role="listbox"
                    aria-label="Сортировка анкет"
                >
                    {SORT_OPTIONS.map((option) => (
                        <div
                            key={option.id}
                            role="option"
                            aria-selected={selected === option.id}
                            tabIndex={0}
                            className={`cursor-pointer px-4 py-[0.65rem] text-[1rem] transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                                selected === option.id
                                    ? 'bg-accent-600 font-medium text-white hover:bg-ink/50'
                                    : 'hover:bg-ink/5'
                            }`}
                            onClick={() => handleSelect(option.id)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleSelect(option.id);
                                }
                            }}
                        >
                            {option.label}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Filter;
