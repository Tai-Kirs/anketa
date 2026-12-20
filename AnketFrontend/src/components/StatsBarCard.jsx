import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import './StatsBarCard.css';

// Палитра цветов для ответов (циклически)
const PALETTE = [
    '#DF5F5F', '#AFD8F8', '#F5CC4A', '#57B157',
    '#B19CD9', '#FFB347', '#77DD77', '#FF6961',
    '#84B6F4', '#FDFD96', '#C3B1E1', '#F49AC2'
];

function StatsBarCard({ title, data }) {
    const stats = data[0];
    if (!stats) return null;

    const answerKeys = Object.keys(stats).filter(k => k !== 'name');

    const total = answerKeys.reduce((sum, key) => sum + (stats[key] || 0), 0);

    const normalizedData = [{
        name: stats.name,
        ...Object.fromEntries(
            answerKeys.map(key => [key, total > 0 ? (stats[key] / total) * 100 : 0])
        )
    }];

    return (
        <div className='stats-card'>
            <h1 className='stats-title'>{title}</h1>
            <div className='bar-container'>
                <div style={{ width: '100%', height: 60 }}>
                    <ResponsiveContainer>
                        <BarChart
                            layout="vertical"
                            data={normalizedData}
                            margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                            barSize={48}
                        >
                            <XAxis type="number" hide />
                            <YAxis type="category" hide />
                            <Tooltip
                                cursor={{ fill: 'transparent' }}
                                contentStyle={{ display: 'none' }}
                            />
                            {answerKeys.map((key, index) => (
                                <Bar
                                    key={key}
                                    dataKey={key}
                                    stackId="a"
                                    fill={PALETTE[index % PALETTE.length]}
                                    radius={
                                        index === 0 ? [10, 0, 0, 10] :
                                        index === answerKeys.length - 1 ? [0, 10, 10, 0] :
                                        [0, 0, 0, 0]
                                    }
                                />
                            ))}
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className='answers-container'>
                    <div className='var-container'>
                        {answerKeys.slice(0, Math.ceil(answerKeys.length / 2)).map((key, index) => (
                            <div className='variant' key={key}>
                                <div className='color-circle'>
                                    <div
                                        className='color'
                                        style={{ backgroundColor: PALETTE[index % PALETTE.length] }}
                                    />
                                </div>
                                <span>{key}</span>
                                <span>{stats[key]}</span>
                            </div>
                        ))}
                    </div>
                    <div className='var-container'>
                        {answerKeys.slice(Math.ceil(answerKeys.length / 2)).map((key, index) => (
                            <div className='variant' key={key}>
                                <div className='color-circle'>
                                    <div
                                        className='color'
                                        style={{
                                            backgroundColor: PALETTE[
                                                (index + Math.ceil(answerKeys.length / 2)) % PALETTE.length
                                            ]
                                        }}
                                    />
                                </div>
                                <span>{key}</span>
                                <span>{stats[key]}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default StatsBarCard;