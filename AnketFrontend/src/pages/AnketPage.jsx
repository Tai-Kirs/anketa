import { useParams } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import DateRangePickerWrapper from '../components/DateRangePickerWrapper';
import excel from '../assets/icons/excel.svg';
import StatsChart from "../components/StatsChart";
import StatsBarCard from "../components/StatsBarCard";

function AnketPage() {
    const { id } = useParams();

    const [anket, setAnket] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!id) return;

        setLoading(true);
        setError(null);

        fetch(`http://localhost:5000/anket/${id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        })
            .then(response => {
                if (!response.ok) {
                    if (response.status === 404) throw new Error('Анкета не найдена');
                    throw new Error(`Ошибка сервера: ${response.status}`);
                }
                return response.json();
            })
            .then(data => setAnket(data))
            .catch(err => {
                console.error('Ошибка загрузки анкеты:', err);
                setError(err.message);
            })
            .finally(() => setLoading(false));
    }, [id]);

    const handleDateChange = (range) => {
        console.log('Выбранный диапазон:', range);
    };

    const questionsStats = useMemo(() => {
        if (!anket?.answers) return [];

        const questionMap = new Map();

        anket.answers.forEach(filledAnket => {
            filledAnket.filledQuestions.forEach(fq => {
                if (!questionMap.has(fq.name)) {
                    questionMap.set(fq.name, {});
                }
                const stats = questionMap.get(fq.name);
                fq.answers.forEach(answer => {
                    stats[answer] = (stats[answer] || 0) + 1;
                });
            });
        });

        return Array.from(questionMap.entries()).map(([title, counts]) => ({
            title,
            data: [{ name: title, ...counts }]
        }));
    }, [anket]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                Загрузка анкеты...
            </div>
        );
    }

    if (error || !anket) {
        return (
            <div className="flex flex-col items-center justify-center h-screen gap-4">
                <p className="text-xl">Не удалось загрузить анкету</p>
                <p className="text-red-500">{error}</p>
            </div>
        );
    }

    return (
        <>
            <div className="border-b border-black-30 px-[3.75rem] py-[2.5rem] flex flex-col items-start gap-2">
                <h1 className="text-3xl font-bold m-0">Просмотр результатов</h1>
                <span className="text-xl">
                    Выберите диапазон дат для просмотра результатов анкетирования и просмотрите статистику в виде диаграмм, либо экспортируйте в Excel для детального анализа
                </span>
            </div>

            <div className="flex flex-col gap-8 px-[3.75rem] py-[2.5rem] pb-[10rem]">
                <div className="flex flex-col gap-6">
                    <span className="text-[1.625rem] text-black-100">
                        Статистика по: <b>{anket.name}</b>
                    </span>

                    <div className="flex flex-row gap-4 items-center">
                        <DateRangePickerWrapper onDateChange={handleDateChange} />

                        <div className="flex flex-row justify-start gap-2">
                            <button 
                                className="bg-[var(--acsent-color-100)] text-[var(--white-color-100)] py-2 px-4 border-2 border-[var(--acsent-color-100)] rounded-full text-xl hover:opacity-90 transition-opacity"
                            >
                                Диаграммы
                            </button>
                            {/* <button className="bg-acsent-10 text-black-100 py-2 px-4 border-2 border-acsent-100 rounded-full text-xl">
                                442-ФЗ
                            </button>
                            <button className="flex items-center gap-2 bg-black-5 text-black-100 py-2 px-4 pl-3 rounded-full text-xl">
                                <img className="w-5 h-5" src={excel} alt="Excel" />
                                <span>Экспорт в Excel</span>
                            </button> */}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-10">
                    <div className="flex flex-col gap-6">
                        <h1 className="text-[1.625rem] text-black-100 font-normal">
                            Статистика ответов
                        </h1>
                        <StatsChart answers={anket.answers || []} />
                    </div>

                    {/* Bars */}
                    <div className="flex flex-col gap-7">
                        {questionsStats.map((q, index) => (
                            <StatsBarCard
                                key={index}
                                title={q.title}
                                data={q.data}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}

export default AnketPage;