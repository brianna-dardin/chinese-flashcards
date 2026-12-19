import React, { useState, useEffect } from "react";
import ListTable from "../components/ListTable";

const PAGE_SIZE = 100;

export default function TermsPage() {
  const [terms, setTerms] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [termCount, setTermCount] = useState(1);
  
  useEffect(() => {
    fetch(`/api/term/page/${currentPage}`).then(res => res.json()).then(data => {
      setTerms(data);
    });
  }, [currentPage]);

  useEffect(() => {
    fetch(`/api/term/count`).then(res => res.json()).then(data => {
      setTermCount(parseInt(data));
    });
  }, []);

  const updateCurrentPage = (page) => {
    setCurrentPage(page);
  }
  
  let totalPages = 0;
  if (termCount) {
    totalPages = Math.ceil(termCount / PAGE_SIZE);
  }

  if (terms.length > 0) {
    return (
      <ListTable data={terms} currentPage={currentPage} totalPages={totalPages} onPageChange={updateCurrentPage}/>
    )
  } else {
    <p>Loading TermsPage</p>
  }
}