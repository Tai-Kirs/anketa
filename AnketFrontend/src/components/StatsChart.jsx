import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const data = [
    { name: '01.09', answers: 4 },
    { name: '02.09', answers: 7 },
    { name: '03.09', answers: 3 },
    { name: '04.09', answers: 4 },
    { name: '05.09', answers: 7 },
    { name: '06.09', answers: 3 },
    { name: '07.09', answers: 4 },
    { name: '08.09', answers: 7 },
    { name: '09.09', answers: 3 },
    { name: '10.09', answers: 4 },
    { name: '11.09', answers: 7 },
    { name: '12.09', answers: 12 },
    { name: '13.09', answers: 4 },
    { name: '14.09', answers: 7 },
    { name: '15.09', answers: 3 },
    { name: '16.09', answers: 4 },
    { name: '17.09', answers: 7 },
    { name: '18.10', answers: 3 },
    { name: '19.10', answers: 4 },
    { name: '20.10', answers: 7 },
    { name: '21.10', answers: 3 },
    { name: '22.10', answers: 16 },
    { name: '23.10', answers: 7 },
    { name: '24.10', answers: 14 },    
];

function StatsChart() {
    return (
        <div style={{ width: '100%', height: 400 }}>
            <ResponsiveContainer>
                <LineChart data={data}>
                    <CartesianGrid strokeX="var(--black-color-5)" vertical={false}/>
                    <XAxis 
                        dataKey="name"
                        interval="equidistantPreserveStart"
                        stroke="var(--black-color-50)"
                        tick={{fill: 'var(--black-color-100)', fontSize: '0.875rem'}}
                        dy={8}
                        />
                    <YAxis
                        tick={{fill: 'var(--black-color-100)', fontSize: '0.875rem'}} 
                        stroke="var(--black-color-50)"
                        dx={-4} />
                    <Tooltip 
                        contentStyle={{ backgroundColor: 'var(--white-color-100)', borderRadius: '16px', border: 'none', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}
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

export default StatsChart