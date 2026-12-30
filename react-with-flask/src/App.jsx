import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router";
import HomePage from "./pages/HomePage";
import TermsPage from "./pages/TermsPage";
import SessionsPage from "./pages/SessionsPage";
import PlayFlashcardsPage from "./pages/PlayFlashcardsPage";
import AnalysisPage from "./pages/AnalysisPage";
import SessionView from "./views/SessionView";
import TermView from "./views/TermView";
import CreateTerm from "./forms/CreateTerm";
import './App.css'

const root = document.getElementById("root");

ReactDOM.createRoot(root).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/sessions" element={<SessionsPage />} />
      <Route path="/session/:sessionId" element={<SessionView />} />
      <Route path="/term/:termId" element={<TermView />} />
      <Route path="/play" element={<PlayFlashcardsPage />} />
      <Route path="/term/new" element={<CreateTerm />} />
      <Route path="/analysis" element={<AnalysisPage />} />
    </Routes>
  </BrowserRouter>,
);