import React, { useState, useEffect } from "react";
import { CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';

export default function TermLevelChangeChart(props) {
    const loading = <div>Loading TermLevelChangeChart</div>

    if (props.termId) {
        const [flashcards, setFlashcards] = useState();

        useEffect(() => {
            fetch(`/api/term/${props.termId}/flashcards/0`).then(res => res.json()).then(data => {
                setFlashcards(data);
            });
        }, [props.termId]);

        if (flashcards) {
            const newFlashcards = flashcards.map((f,i) => {
                return {
                    "completed_date" : new Date(f.completed_date).toLocaleDateString(),
                    "new_level" : f.new_level
                }
            })

            return (
                <>
                    <LineChart
                        style={{ width: '100%', aspectRatio: 1.5, maxHeight: '50vh' }} //1.618
                        responsive
                        data={newFlashcards}
                    >
                        <CartesianGrid strokeDasharray="5 5" />
                        <Line type="monotone" dataKey="new_level" strokeWidth={2} name="New Level" />
                        <XAxis dataKey="completed_date" />
                        <YAxis 
                            width="auto" 
                            label={{ value: 'Completed Date', position: 'insideLeft', angle: -90 }} />
                        <Legend />
                        <Tooltip />
                    </LineChart>
                </>
                
            )
        } else {
            return loading
        }
    } else {
        return loading
    }
}