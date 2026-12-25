import React, { useState } from "react";
import { useNavigate } from "react-router";
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Alert from 'react-bootstrap/Alert';

export default function CreateTerm() {
    const [pinyin, setPinYin] = useState();
    const [characters, setCharacters] = useState();
    const [traditional, setTraditional] = useState();
    const [english, setEnglish] = useState();
    const [showError, setShowError] = useState(false);
    const [errorMsg, setErrorMsg] = useState();

    let navigate = useNavigate();

    const onPinyinChange = (e) => {
        e.preventDefault();
        setPinYin(e.target.value);
    };

    const onCharacterChange = (e) => {
        e.preventDefault();
        setCharacters(e.target.value);
    };

    const onTraditionalChange = (e) => {
        e.preventDefault();
        setTraditional(e.target.value);
    };

    const onEnglishChange = (e) => {
        e.preventDefault();
        setEnglish(e.target.value);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!pinyin || !characters || !english) {
            setErrorMsg("Missing required data, please try again.");
            setShowError(true);
        } else {
            const payload = {
                "pinyin" : pinyin,
                "characters" : characters,
                "traditional" : traditional,
                "english" : english
            }
            try {
                fetch(`/api/term/new`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload)
                }).then(res => res.json()).then(data => {
                    navigate(`/term/${data.id}`);
                });
            } catch (error) {
                setErrorMsg(error);
                setShowError(true);
            }
        }
    }
    
    return (
        <>
            <h3 className="text-center">Create New Term</h3>
            <Alert show={showError} variant="danger" onClose={() => setShowError(false)} dismissible>
                <Alert.Heading>Error</Alert.Heading>
                <p>
                    {errorMsg}
                </p>
            </Alert>
            <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                    <Form.Label>Pinyin</Form.Label>
                    <Form.Control 
                        required
                        type="text"
                        onChange={onPinyinChange}
                        placeholder="..." />
                </Form.Group>
                <Form.Group className="mb-3">
                    <Form.Label>Simplified Characters</Form.Label>
                    <Form.Control 
                        required
                        type="text"
                        onChange={onCharacterChange}
                        placeholder="..." />
                </Form.Group>
                <Form.Group className="mb-3">
                    <Form.Label>Traditional Characters</Form.Label>
                    <Form.Control 
                        type="text"
                        onChange={onTraditionalChange}
                        placeholder="..." />
                </Form.Group>
                <Form.Group className="mb-3">
                    <Form.Label>English</Form.Label>
                    <Form.Control 
                        required
                        type="text"
                        onChange={onEnglishChange}
                        placeholder="..." />
                </Form.Group>
                <Button type="submit">Create Term</Button>
            </Form>
        </>
    )
}