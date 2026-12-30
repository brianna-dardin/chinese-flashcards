import React, { useState, useEffect } from "react";
import { CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';

export default function IncorrectTimeChart() {
    const [data, setData] = useState();

    useEffect(() => {
        fetch(`/api/session/incorrect`).then(res => res.json()).then(data => {
            setData(data);
        });
    }, []);

    if (data) {
        const justIncorrect = data.map((x,i) => {
            return x.percent_incorrect;
        })
        const maxDomain = parseInt((Math.ceil(Math.max(...justIncorrect) / 5) * 5));

        return (
            <>
                <LineChart
                    style={{ width: '100%', aspectRatio: 1.5, maxHeight: '50vh' }} //1.618
                    responsive
                    data={data}
                >
                    <CartesianGrid strokeDasharray="5 5" />
                    <Line type="monotone" dataKey="percent_incorrect" strokeWidth={2} name="Percent Incorrect" />
                    <XAxis dataKey="month_year" />
                    <YAxis 
                        width="auto" 
                        label={{ value: 'Percent Incorrect', position: 'insideLeft', angle: -90 }}
                        domain={[0, maxDomain]} />
                    <Legend />
                    <Tooltip />
                </LineChart>
            </>
            
        )
    } else {
        return (
            <div>Loading IncorrectTimeChart</div>
        )
    }
}