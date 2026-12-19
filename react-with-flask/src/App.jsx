import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router";
import HomePage from "./pages/HomePage";
import TermsPage from "./pages/TermsPage";
import SessionsPage from "./pages/SessionsPage";
import './App.css'

const root = document.getElementById("root");

ReactDOM.createRoot(root).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/sessions" element={<SessionsPage />} />
    </Routes>
  </BrowserRouter>,
);