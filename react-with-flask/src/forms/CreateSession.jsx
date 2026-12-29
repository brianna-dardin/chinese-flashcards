import React, { useState, useEffect } from "react";
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Alert from 'react-bootstrap/Alert';

export default function CreateSession(props) {
    const [levels, setLevels] = useState();
    const [newLevel, setNewLevel] = useState();
    const [newCardNumber, setNewCardNumber] = useState(0);
    const [showError, setShowError] = useState(false);
    const [errorMsg, setErrorMsg] = useState();

    useEffect(() => {
        fetch(`/api/session/levels`).then(res => res.json()).then(data => {
            setLevels(data);
        });
    }, []);

    if (levels) {
        const onLevelChange = (e) => {
            e.preventDefault();
            setNewLevel(e.target.value);
        };

        const onNumberChange = (e) => {
            e.preventDefault();
            setNewCardNumber(e.target.value);
        };

        const handleSubmit = (e) => {
            e.preventDefault();
            if (!newLevel || !newCardNumber) {
                setErrorMsg("Missing required data, please try again.");
                setShowError(true);
            } else if (newCardNumber < 1) {
                setErrorMsg("Number of cards drawn must be greater than zero.");
                setShowError(true);
            } else {
                const payload = {
                    "level_drawn" : newLevel,
                    "number_new_cards" : newCardNumber
                };
                try {
                    fetch(`/api/session/new`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify(payload)
                    }).then(res => res.json()).then(data => {
                        props.onSubmit(data.session_id);
                    });
                } catch (error) {
                    setErrorMsg(error);
                    setShowError(true);
                }
            }
        };

        const optionList = ["1", "8"];
        const levelOptions = optionList.map((o,i) => {
            return (
                <option key={`${i}-options`} value={o}>{o}</option>
            )
        });

        const levelText = Object.entries(levels).map(([level, amount], i) => {
            return (
                <div key={`${i}-levels`}>Number of level {level} cards available for this session: {amount}</div>
            )
        });

        return (
            <>
                <h3 className="text-center">Start New Flashcard Session</h3>
                <Alert show={showError} variant="danger" onClose={() => setShowError(false)} dismissible>
                    <Alert.Heading>Error</Alert.Heading>
                    <p>
                        {errorMsg}
                    </p>
                </Alert>
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                        <Form.Label>Select card level to draw from</Form.Label>
                        <Form.Select
                            required
                            onChange={onLevelChange}>
                        <option key='blankChoice' hidden value>--Select--</option>
                        {levelOptions}
                        </Form.Select>
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label>How many new cards?</Form.Label>
                        <Form.Control 
                            required
                            type="number" 
                            step="1" 
                            onChange={onNumberChange}
                            placeholder="..." />
                    </Form.Group>
                    <Button type="submit">Start Session</Button>
                </Form>
                <br/>{levelText}
            </>
        )
    } else {
        return (
            <p>Loading CreateSession</p>
        )
    }
}