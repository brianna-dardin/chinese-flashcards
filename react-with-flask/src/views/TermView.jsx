import React, { useState, useEffect } from "react";
import { useParams } from "react-router";
import Table from 'react-bootstrap/Table';
import ListTable from "../components/ListTable";
import TermLevelChangeChart from "../graphs/TermLevelChangeChart";

const PAGE_SIZE = 10;

export default function TermView() {
    let params = useParams();
    const [term, setTerm] = useState();
    const [flashcards, setFlashcards] = useState();
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        fetch(`/api/term/${params.termId}`).then(res => res.json()).then(data => {
            setTerm(data[0]);
        });
    }, [params]);

    useEffect(() => {
        fetch(`/api/term/${params.termId}/flashcards/${currentPage}`).then(res => res.json()).then(data => {
            setFlashcards(data);
        });
    }, [params, currentPage]);

    const updateCurrentPage = (page) => {
        setCurrentPage(page);
    }

    if (term && flashcards) {
        let totalPages = 0;
        if (term.total_cards) {
            totalPages = Math.ceil(term.total_cards / PAGE_SIZE);
        }

        const createdDateObj = new Date(term.created_date);
        const createdDate = createdDateObj.toDateString() + " " + createdDateObj.toLocaleTimeString();

        const levelDate = term.level_updated_date ? new Date(term.level_updated_date).toDateString() : "";
        const firstDate = term.first_session_date ? new Date(term.first_session_date).toDateString() : "";
        const lastDate = term.last_session_date ? new Date(term.last_session_date).toDateString() : "";

        const isActive = term.active ? "✅" : "❌";
        const characters = term.traditional ? term.characters + " | " + term.traditional : term.characters;

        const newFlashcards = flashcards.map((f,i) => {
            return {
                "Session Id" : {
                    "value" : f.session_id,
                    "link" : "/session/" + f.session_id
                },
                "Completed Date" : new Date(f.completed_date).toDateString(),
                "New Level" : f.original_level + " → " + f.new_level,
                "# Times Incorrect" : f.number_incorrect
            }
        })
        
        let flashcardSection = <div className="text-center">This term has not yet appeared in a flashcard session!</div>;
        if (flashcards.length > 0) {
            flashcardSection = <>
                <h4>Level Change Over Time</h4>
                <TermLevelChangeChart termId={term.id}/>
                <hr/>
                <h4>All Flashcards</h4>
                <ListTable data={newFlashcards} currentPage={currentPage} totalPages={totalPages} onPageChange={updateCurrentPage}/>
            </>
        }

        return (
            <>
                <h4>Term ID: {term.id}</h4>
                <hr/>
                <div className="text-center">
                    <h2>{characters}</h2>
                    <h4>{term.pinyin}</h4>
                    <h4>{term.english}</h4>
                    <audio controls="controls" src={term.sound_url}></audio>
                </div>
                <hr/>
                <Table responsive className="table-borderless table-sm w-75 mx-auto">
                    <tbody>
                        <tr>
                            <td><strong>Created Date:</strong> {createdDate}</td>
                            <td><strong>Level Updated:</strong> {levelDate}</td>
                        </tr>
                        <tr>
                            <td><strong>Current Level:</strong> {term.current_level}</td>
                            <td><strong>Previous Level:</strong> {term.previous_level}</td>
                        </tr>
                        <tr>
                            <td><strong>Available for future sessions?</strong> {isActive}</td>
                            <td><strong>Total Number of Cards:</strong> {term.total_cards}</td>
                        </tr>
                        <tr>
                            <td><strong>First Session:</strong> {firstDate}</td>
                            <td><strong>Last Session:</strong> {lastDate}</td>
                        </tr>
                        <tr>
                            <td><strong>Number of Times Correct:</strong> {term.total_correct}</td>
                            <td><strong>Percentage Correct:</strong> {(term.percent_correct * 100).toFixed(2)}%</td>
                        </tr>
                        <tr>
                            <td><strong>Number of Times Incorrect:</strong> {term.total_incorrect}</td>
                            <td><strong>Percentage Incorrect:</strong> {(term.percent_incorrect * 100).toFixed(2)}%</td>
                        </tr>
                    </tbody>
                </Table>
                <hr/>
                {flashcardSection}
            </>
        )
    } else {
        return (
            <p>Loading TermView</p>
        )
    }
}