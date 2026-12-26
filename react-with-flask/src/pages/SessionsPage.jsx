import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router";
import ListTable from "../components/ListTable";

const PAGE_SIZE = 100;

export default function SessionsPage() {
  const [sessions, setSessions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [sessionCount, setSessionCount] = useState(1);
  const [searchParams, setSearchParams] = useSearchParams();
  
  if (searchParams && searchParams.get("page") && currentPage != searchParams.get("page")) {
    setCurrentPage(parseInt(searchParams.get("page")));
  }

  useEffect(() => {
    fetch(`/api/session?${searchParams}`).then(res => res.json()).then(data => {
      setSessions(data);
    });
  }, [currentPage]);

  useEffect(() => {
    fetch(`/api/session/count`).then(res => res.json()).then(data => {
      setSessionCount(parseInt(data));
    });
  }, []);

  const updateCurrentPage = (page) => {
    setSearchParams(`?${new URLSearchParams({ page: page })}`)
  }

  let totalPages = 0;
  if (sessionCount) {
    totalPages = Math.ceil(sessionCount / PAGE_SIZE);
  }

  if (sessions.length > 0) {
    const newSessions = sessions.map((s,i) => {
      let sessObj = {"id" : {
          "value" : s.id,
          "link" : "/session/" + s.id
      }};
      Object.entries(s).forEach(([k, v], j) => {
        if (k.includes("percent")) {
          sessObj[k] = (v * 100).toFixed(2).toString() + "%"
        } else if (k != "id") {
          sessObj[k] = v
        }
      });
      return sessObj;
    });

    return (
      <>
        <h2>Sessions</h2>
        <hr/>
        <ListTable data={newSessions} currentPage={currentPage} totalPages={totalPages} onPageChange={updateCurrentPage}/>
      </>
    )
  } else {
    return (
        <p>Loading SessionsPage</p>
    )
  }
}