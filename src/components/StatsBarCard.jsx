import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import './StatsBarCard.css'
const COLORS = {
    friends: '#DF5F5F',
    internet: '#AFD8F8',
    worker: '#F5CC4A',
    event: '#57B157'
};

const TITLES = {
    friends: 'Сказали соседи/друзья',
    internet: 'Из интернета',
    worker: 'Позвонил/приходил работник',
    event: 'На массовом мероприятии'
}

function StatsBarCard({title, data}) {
    const stats = data[0];
    
    // Считаем общую сумму
    const total = stats.friends + stats.internet + stats.worker + stats.event;
    
    // Нормализуем данные в проценты
    const normalizedData = [{
        name: stats.name,
        friends: (stats.friends / total) * 100,
        internet: (stats.internet / total) * 100,
        worker: (stats.worker / total) * 100,
        event: (stats.event / total) * 100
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
                                contentStyle={{ display: 'none'}}
                            />
                            <Bar dataKey="friends" stackId="a" fill={COLORS.friends} radius={[10, 0, 0, 10]} />
                            <Bar dataKey="internet" stackId="a" fill={COLORS.internet} />
                            <Bar dataKey="worker" stackId="a" fill={COLORS.worker}/>
                            <Bar dataKey="event" stackId="a" fill={COLORS.event} radius={[0, 10, 10, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <div className='answers-container'>
                    <div className='var-container'>
                        <div className='variant'>
                            <div className='color-circle'>
                                <div className='color' style={{backgroundColor: COLORS.friends}} />
                            </div>
                            <span>{TITLES.friends}</span>
                            <span>{stats.friends}</span>
                        </div>
                        <div className='variant'>
                            <div className='color-circle'>
                                <div className='color' style={{backgroundColor: COLORS.internet}} />
                            </div>
                            <span>{TITLES.internet}</span>
                            <span>{stats.internet}</span>
                        </div>
                    </div>
                    <div className='var-container'>
                        <div className='variant'>
                            <div className='color-circle'>
                                <div className='color' style={{backgroundColor: COLORS.worker}} />
                            </div>
                            <span>{TITLES.worker}</span>
                            <span>{stats.worker}</span>
                        </div>
                        <div className='variant'>
                            <div className='color-circle'>
                                <div className='color' style={{backgroundColor: COLORS.event}} />
                            </div>
                            <span>{TITLES.event}</span>
                            <span>{stats.event}</span>
                        </div>
                    </div>
                </div>
            </div>        
        </div>       
    );
}

export default StatsBarCard;