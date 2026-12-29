import React, { useState } from "react";
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';

export default function Flashcard(props) {
    if (props.card) {
        const [showFront, setShowFront] = useState(true);
        const [prevNum, setPrevNum] = useState(props.refreshNum);

        if (props.refreshNum !== prevNum) {
            setPrevNum(props.refreshNum);
            setShowFront(true);
        }

        const frontClicked = (e) => {
            e.preventDefault();
            setShowFront(false);
        };

        const gotCorrect = (e) => {
            e.preventDefault();
            props.onCorrect();
        };

        const gotIncorrect = (e) => {
            e.preventDefault();
            props.onIncorrect();
        };

        const characters = props.card.traditional ? props.card.characters + " | " + props.card.traditional : props.card.characters;

        if (showFront) {
            return (
                <Card onClick={frontClicked} className="text-center w-75 mx-auto">
                    <Card.Body>
                        <h2>{characters}</h2>
                    </Card.Body>
                </Card>
            )
        } else {
            return (
                <Card className="text-center w-75 mx-auto">
                    <Card.Body>
                        <h2>{characters}</h2>
                        <h4>{props.card.pinyin}</h4>
                        <h4>{props.card.english}</h4>
                        <audio controls="controls" src={props.card.sound_url}></audio>
                    </Card.Body>
                    <Card.Footer className="text-lg">
                        <Button variant="success" onClick={gotCorrect} className="float-start btn-lg">I got this correct</Button>
                        <Button variant="danger" onClick={gotIncorrect} className="float-end btn-lg">I got this wrong</Button>
                    </Card.Footer>
                </Card>
            )
        }
    } else {
        return (
            <p>Loading Flashcard</p>
        )
    }
}