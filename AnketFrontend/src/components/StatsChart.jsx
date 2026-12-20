import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useMemo } from 'react';

function StatsChart({ answers = [] }) {
    const data = useMemo(() => {
        if (!answers.length) return [];

        const dateMap = new Map();

        answers.forEach(filledAnket => {
            const date = filledAnket.createdAt;
            if (!date) return;

            const [year, month, day] = date.split('-');
            const formatted = `${day}.${month}`;

            dateMap.set(formatted, (dateMap.get(formatted) || 0) + 1);
        });

        // Сортируем по дате (месяц → день)
        return Array.from(dateMap.entries())
            .map(([name, count]) => ({ name, answers: count }))
            .sort((a, b) => {
                const [dayA, monthA] = a.name.split('.').map(Number);
                const [dayB, monthB] = b.name.split('.').map(Number);
                if (monthA !== monthB) return monthA - monthB;
                return dayA - dayB;
            });
    }, [answers]);

    if (data.length === 0) {
        return (
            <div style={{ width: '100%', height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ color: 'var(--black-color-50)', fontSize: '1.5rem' }}>Нет данных для отображения</span>
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height: 400 }}>
            <ResponsiveContainer>
                <LineChart data={data}>
                    <CartesianGrid strokeX="var(--black-color-5)" vertical={false} />
                    <XAxis
                        dataKey="name"
                        interval="equidistantPreserveStart"
                        stroke="var(--black-color-50)"
                        tick={{ fill: 'var(--black-color-100)', fontSize: '0.875rem' }}
                        dy={8}
                    />
                    <YAxis
                        tick={{ fill: 'var(--black-color-100)', fontSize: '0.875rem' }}
                        stroke="var(--black-color-50)"
                        dx={-4}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'var(--white-color-100)',
                            borderRadius: '16px',
                            border: 'none',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
                        }}
                    />
                    <Line
                        type="linear"
                        dataKey="answers"
                        stroke="var(--acsent-color-100)"
                        strokeWidth={3}
                        dot={{ r: 4, fill: 'var(--white-color-100)', strokeWidth: 2 }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

export default StatsChart;