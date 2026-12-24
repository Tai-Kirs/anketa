import {
    Area,
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
import { useMemo } from 'react';
import { buildTimeline, formatRuDate } from '../utils/analytics';

const ACCENT = '#866EE8';

function ChartTooltip({ active, payload }) {
    if (!active || !payload?.length) return null;

    const point = payload[0].payload;
    return (
        <div className="chart-tooltip">
            <strong>{formatRuDate(point.date)}</strong>
            <br />
            Ответов: <strong>{point.answers}</strong>
        </div>
    );
}

function StatsChart({ answers = [], dateRange = {} }) {
    const { from = '', to = '' } = dateRange || {};
    const data = useMemo(
        () => buildTimeline(answers, { from, to }),
        [answers, from, to]
    );

    if (data.length === 0) {
        return (
            <div className="ac-empty-box">Нет данных для отображения за выбранный период</div>
        );
    }

    const maxAnswers = Math.max(...data.map((point) => point.answers), 1);
    const yMax = Math.max(1, Math.ceil(maxAnswers * 1.15));
    const tickCount = Math.min(5, Math.max(2, yMax));
    const yTicks = Array.from(
        new Set(Array.from({ length: tickCount + 1 }, (_, index) => Math.round((yMax * index) / tickCount)))
    );

    return (
        <div className="stats-chart-canvas">
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data} margin={{ top: 12, right: 18, left: -6, bottom: 2 }}>
                    <defs>
                        <linearGradient id="answersAreaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={ACCENT} stopOpacity={0.22} />
                            <stop offset="100%" stopColor={ACCENT} stopOpacity={0.01} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="rgba(15, 4, 57, 0.08)" />
                    <XAxis
                        dataKey="label"
                        interval="preserveStartEnd"
                        minTickGap={28}
                        tickLine={false}
                        axisLine={{ stroke: 'rgba(15, 4, 57, 0.3)' }}
                        tick={{ fill: 'rgba(15, 4, 57, 0.7)', fontSize: 12 }}
                        dy={8}
                    />
                    <YAxis
                        allowDecimals={false}
                        domain={[0, yMax]}
                        ticks={yTicks}
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: 'rgba(15, 4, 57, 0.6)', fontSize: 12 }}
                        width={44}
                    />
                    <Tooltip
                        content={<ChartTooltip />}
                        cursor={{ stroke: 'rgba(15, 4, 57, 0.14)', strokeWidth: 1 }}
                        wrapperStyle={{ outline: 'none', zIndex: 20 }}
                    />
                    <Area
                        type="linear"
                        dataKey="answers"
                        stroke="none"
                        fill="url(#answersAreaGradient)"
                        dot={false}
                        activeDot={false}
                        tooltipType="none"
                        isAnimationActive={false}
                    />
                    <Line
                        type="linear"
                        dataKey="answers"
                        stroke={ACCENT}
                        strokeWidth={3}
                        dot={{ r: 4.5, fill: '#fff', stroke: ACCENT, strokeWidth: 3 }}
                        activeDot={{ r: 7, fill: '#fff', stroke: ACCENT, strokeWidth: 3 }}
                        isAnimationActive={false}
                    />
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}

export default StatsChart;
