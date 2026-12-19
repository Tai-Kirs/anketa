import { useState, useRef, useEffect } from 'react';
import { 
    DateRangePicker,
    defaultStaticRanges,
    defaultInputRanges
 } from 'react-date-range';
import { ru } from 'date-fns/locale';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import down from '../assets/icons/arr-down.svg'
import './DateRangePickerWrapper.css';

const ruStaticRanges = defaultStaticRanges.map(range => {
    const translations = {
        'Today': 'Сегодня',
        'Yesterday': 'Вчера',
        'This Week': 'Эта неделя',
        'Last Week': 'Прошлая неделя',
        'This Month': 'Этот месяц',
        'Last Month': 'Прошлый месяц',
    };
    return {
        ...range,
        label: translations[range.label] || range.label,
    };
});

const ruInputRanges = defaultInputRanges.map(range => {
    const translations = {
        'days up to today': 'Дней до сегодня',
        'days starting today': 'Дней начиная с сегодня',
    };
    return {
        ...range,
        label: translations[range.label] || range.label,
    };
});

function DateRangePickerWrapper({ onDateChange }) {
    const [isOpen, setIsOpen] = useState(false);
    const [dateRange, setDateRange] = useState([
        {
            startDate: new Date(),
            endDate: new Date(),
            key: 'selection'
        }
    ]);
    
    const wrapperRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleSelect = (ranges) => {
        const selection = ranges.selection;

        setDateRange([selection]);

        if (selection.startDate && selection.endDate && selection.startDate !== selection.endDate) {
            setIsOpen(false);
            
            if (onDateChange) {
                onDateChange({
                    startDate: selection.startDate,
                    endDate: selection.endDate
                });
            }
        }
    };

    const formatDate = (date) => {
        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const startDate = dateRange[0].startDate;
    const endDate = dateRange[0].endDate;

    return (
        <div className="date-range-wrapper" ref={wrapperRef}>
            <div 
                className="date-range-input" 
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className="date-text">
                    {formatDate(startDate)} — {formatDate(endDate)}
                </span>
                <img className='calendar-icon' src={down}></img>
            </div>
            
            {isOpen && (
                <div className="date-range-popup">
                    <DateRangePicker
                        ranges={dateRange}
                        onChange={handleSelect}
                        moveRangeOnFirstSelection={false}
                        months={2}
                        direction="horizontal"
                        rangeColors={['var(--acsent-color-100)']}
                        locale={ru}
                        staticRanges={ruStaticRanges}
                        inputRanges={ruInputRanges}
                        showMonthDropdown
                        showYearDropdown
                    />
                </div>
            )}
        </div>
    );
}

export default DateRangePickerWrapper;