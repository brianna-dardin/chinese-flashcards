import React from "react";
import IncorrectTimeChart from "../graphs/IncorrectTimeChart";

export default function AnalysisPage() {
    return (
        <>
            <h3>Percent Incorrect Over Time</h3>
            <hr/>
            <IncorrectTimeChart/>
        </>
    )
}