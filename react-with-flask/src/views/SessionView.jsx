import React, { useState, useEffect } from "react";
import { useParams } from "react-router";
import Table from 'react-bootstrap/Table';
import ListTable from "../components/ListTable";

const PAGE_SIZE = 10;

export default function SessionView() {
    let params = useParams();
    const [session, setSession] = useState();
    const [flashcards, setFlashcards] = useState();
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        fetch(`/api/session/${params.sessionId}`).then(res => res.json()).then(data => {
            setSession(data[0]);
        });
    }, [params]);

    useEffect(() => {
        fetch(`/api/session/${params.sessionId}/flashcards/${currentPage}`).then(res => res.json()).then(data => {
            setFlashcards(data);
        });
    }, [params, currentPage]);

    console.log(session);
    console.log(flashcards);

    const updateCurrentPage = (page) => {
        setCurrentPage(page);
    }

    if (session && flashcards) {
        let totalPages = 0;
        if (session.total_cards) {
            totalPages = Math.ceil(session.total_cards / PAGE_SIZE);
        }

        const completedDate = new Date(session.completed_date);

        const newFlashcards = flashcards.map((f,i) => {
            return {
                "Term Id" : {
                    "value" : f.term_id,
                    "link" : "/term/" + f.term_id
                },
                "English" : f.english,
                "Pin Yin" : f.pinyin,
                "Characters": f.characters,
                "Traditional" : f.traditional,
                "New Level" : f.original_level + " → " + f.new_level,
                "# Times Incorrect" : f.number_incorrect
            }
        })

        return (
            <>
                <h2 className="text-center">Session ID: {session.id}</h2>
                <hr/>
                <Table responsive className="table-borderless table-sm w-75 mx-auto">
                    <tbody>
                        <tr>
                            <td><strong>Session Number:</strong> {session.session_number}</td>
                            <td><strong>Completed Date:</strong> {completedDate.toDateString()}</td>
                        </tr>
                        <tr>
                            <td><strong>Total Number of Cards:</strong> {session.total_cards}</td>
                            <td><strong>Levels Included:</strong> {session.levels}</td>
                        </tr>
                        <tr>
                            <td><strong>Number of Times Correct:</strong> {session.total_correct}</td>
                            <td><strong>Percentage Correct:</strong> {session.percent_correct * 100}%</td>
                        </tr>
                        <tr>
                            <td><strong>Number of Times Incorrect:</strong> {session.total_incorrect}</td>
                            <td><strong>Percentage Incorrect:</strong> {session.percent_incorrect * 100}%</td>
                        </tr>
                    </tbody>
                </Table>
                <hr/>
                <ListTable data={newFlashcards} currentPage={currentPage} totalPages={totalPages} onPageChange={updateCurrentPage}/>
            </>
        )
    } else {
        return (
            <p>Loading SessionView</p>
        )
    }
}