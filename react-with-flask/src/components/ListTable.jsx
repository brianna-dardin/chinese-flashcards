import React, { useState, useEffect } from "react";
import Table from 'react-bootstrap/Table';
import PaginationComponent from "../components/Pagination";

export default function ListTable(props) {
    useEffect(() => {
        console.log("Change in child detected, rendering new data");
    }, [props]);

    if (props.data.length > 0) {
        const pagination = <PaginationComponent currentPage={props.currentPage} totalPages={props.totalPages} onPageChange={props.onPageChange}/>
        return (
            <>
                {pagination}
                <Table striped bordered hover responsive>
                    <thead>
                        <tr>
                        {Object.keys(props.data[0]).map((c,i) => {
                            return (
                                <th key={`${i}-headers`}>{c}</th>
                            )
                        })}
                        </tr>
                    </thead>
                    <tbody>
                        {props.data.map((d,i) => {
                            return (
                                <tr key={`${i}-rows`}>
                                {Object.entries(d).map(([k, v], j) => {
                                    if (v && Object.keys(v).includes("link")) {
                                        return (
                                            <td key={`${i}-${j}-cells`}><a href={v.link}>{v.value}</a></td>
                                        )
                                    } else {
                                        return (
                                            <td key={`${i}-${j}-cells`}>{v}</td>
                                        )
                                    }
                                })}
                                </tr>
                            )
                        })}
                    </tbody>
                </Table>
                <br/>
                {pagination}
            </>
        )
    } else {
        return (
            <p>Loading ListTable</p>
        )
    }
}