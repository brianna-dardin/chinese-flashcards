import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import CreateSession from "../forms/CreateSession";
import Flashcard from "../forms/Flashcard";
import Alert from 'react-bootstrap/Alert';

export default function PlayFlashcardsPage() {
    const [showForm, setShowForm] = useState(true);
    const [session, setSession] = useState();
    const [flashcards, setFlashcards] = useState([]);
    const [cardsToDisplay, setCardsToDisplay] = useState([]);
    const [currentCard, setCurrentCard] = useState();
    const [refreshNum, setRefreshNum] = useState(0);
    const [showError, setShowError] = useState(false);
    const [errorMsg, setErrorMsg] = useState();

    useEffect(() => {
        if (currentCard) {
            setShowForm(false);
        }
    }, [currentCard]);

    let navigate = useNavigate();

    const randomize = (cardList) => {
        let currentIndex = cardList.length;
        let card;
        let randomIndex;

        while (currentIndex > 0) {
            randomIndex = Math.floor(Math.random() * currentIndex);
            currentIndex -= 1;

            card = cardList[currentIndex];
            cardList[currentIndex] = cardList[randomIndex];
            cardList[randomIndex] = card;
        }

        return cardList;
    };

    const handleSubmit = (sessionId) => {
        try {
            fetch(`/api/session/${sessionId}`).then(res => res.json()).then(data => {
                setSession(data[0]);
            });

            // Setting page = 0 retrieves all flashcards
            fetch(`/api/session/${sessionId}/flashcards/0`).then(res => res.json()).then(data => {
                let newList = []
                data.forEach((f, j) => {
                    newList.push(f);
                });
                newList = randomize(newList);
                setFlashcards(newList);
                setCardsToDisplay(newList);
                setCurrentCard(newList[0]);
            });
        } catch (error) {
            setErrorMsg(error);
            setShowError(true);
        }
    };

    const handleCorrect = () => {
        let newFlashcards = flashcards.map((f,i) => {
            if (f.id == currentCard.id) {
                let newLevel = Number(f.original_level) + 1;
                if (f.number_incorrect > 0) {
                    newLevel = 2;
                } else if (f.original_level == "8") {
                    newLevel = 8;
                }
                const newCard = structuredClone(f);
                newCard.new_level = newLevel.toString();
                return newCard;
            }
            return f;
        })
        setFlashcards(newFlashcards);

        if (cardsToDisplay.length > 1) {
            let newList = []
            cardsToDisplay.forEach((f, i) => {
                if (f.id != currentCard.id) {
                    newList.push(f);
                }
            });
            setCardsToDisplay(newList);
            setCurrentCard(newList[0]);

            const newNum = refreshNum + 1;
            setRefreshNum(newNum);
        } else {
            try {
                fetch(`/api/session/${session.id}/edit`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(newFlashcards)
                }).then(res => res.json()).then(data => {
                    navigate(`/session/${session.id}`);
                });
            } catch (error) {
                setErrorMsg(error);
                setShowError(true);
            }
        }
    }

    const handleIncorrect = () => {
        let newFlashcards = flashcards.map((f,i) => {
            if (f.id == currentCard.id) {
                const newCard = structuredClone(f);
                newCard.number_incorrect++;
                return newCard;
            }
            return f;
        })
        setFlashcards(newFlashcards);

        let newList = []
        cardsToDisplay.forEach((f, j) => {
            if (f.id != currentCard.id) {
                newList.push(f);
            }
        });
        newList.push(currentCard);
        setCardsToDisplay(newList);
        setCurrentCard(newList[0]);

        const newNum = refreshNum + 1;
        setRefreshNum(newNum);
    }

    const alert = (
        <Alert show={showError} variant="danger" onClose={() => setShowError(false)} dismissible>
            <Alert.Heading>Error</Alert.Heading>
            <p>
                {errorMsg}
            </p>
        </Alert>
    )

    if (showForm) {
        return (
            <>
                {alert}
                <CreateSession onSubmit={handleSubmit}/>
            </>
        )
    } else if (currentCard) {
        return (
            <>
                {alert}
                <Flashcard card={currentCard} refreshNum={refreshNum} onCorrect={handleCorrect} onIncorrect={handleIncorrect}/>
            </>
        )
    } else {
        return (
            <>
                {alert}
                <div>Loading...</div>
            </>
        )
    }
}