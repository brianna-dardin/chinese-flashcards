import React, { useState, useEffect } from "react";
import Table from 'react-bootstrap/Table';

export default function Home() {
    const [data, setData] = useState();
    const [termCount, setTermCount] = useState(0);
    const [sessionCount, setSessionCount] = useState(0);

    useEffect(() => {
        fetch(`/api/term/levels`).then(res => res.json()).then(data => {
            setData(data);
        });
    }, []);

    useEffect(() => {
        fetch(`/api/term/count`).then(res => res.json()).then(data => {
          setTermCount(parseInt(data));
        });
    }, []);

    useEffect(() => {
        fetch(`/api/session/count`).then(res => res.json()).then(data => {
          setSessionCount(parseInt(data));
        });
    }, []);

    if (data) {
        const lastSession = new Date(data.last_session_date).toDateString();
        const lastTermObj = new Date(data.last_term_date);
        const lastTerm = lastTermObj.toDateString() + " " + lastTermObj.toLocaleTimeString();

        let cells = []
        let currentCells = []
        Object.entries(data.active_levels).forEach(([level, amount],i) => {
            currentCells.push(<td key={`${i}-cells`} className="w-50"><strong>Level {level}:</strong> {amount.toLocaleString()}</td>)
            if (currentCells.length == 2 || i == (Object.keys(data.active_levels).length - 1)) {
                cells.push(currentCells);
                currentCells = [];
            }
        });

        const rows = cells.map((row, i) => {
            return (
                <tr key={`${i}-rows`}>
                    {row}
                </tr>
            )
        });

        return (
            <>
                <h4>Last Session</h4>
                <hr/>
                <Table responsive className="table-borderless table-sm w-75">
                    <tbody>
                        <tr>
                            <td className="w-50"><strong>Last Session:</strong> {lastSession}</td>
                            <td className="w-50"><strong>Next Level:</strong> {data.next_session_level}</td>
                        </tr>
                    </tbody>
                </Table>
                <h4>Term Data</h4>
                <hr/>
                <Table responsive className="table-borderless table-sm w-75">
                    <tbody>
                        <tr>
                            <td className="w-50"><strong>Last Term Created:</strong> {lastTerm}</td>
                            <td className="w-50"><strong>Inactive Terms:</strong> {data.inactive_terms.toLocaleString()}</td>
                        </tr>
                    </tbody>
                </Table>
                <h4>Level Data</h4>
                <hr/>
                <Table responsive className="table-borderless table-sm w-75">
                    <tbody>
                        {rows}
                    </tbody>
                </Table>
                <h4>Totals</h4>
                <hr/>
                <Table responsive className="table-borderless table-sm w-75">
                    <tbody>
                        <tr>
                            <td className="w-50"><strong>Total Terms:</strong> {termCount.toLocaleString()}</td>
                            <td className="w-50"><strong>Total Sessions:</strong> {sessionCount.toLocaleString()}</td>
                        </tr>
                    </tbody>
                </Table>
            </>
        )
    } else {
        return (
            <div>Loading HomePage</div>
        )
    }
}