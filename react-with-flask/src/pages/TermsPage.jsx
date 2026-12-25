import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router";
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import ListTable from "../components/ListTable";

const PAGE_SIZE = 100;

export default function TermsPage() {
  const [terms, setTerms] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [termCount, setTermCount] = useState(1);
  const [searchParams, setSearchParams] = useSearchParams();

  if (searchParams && searchParams.get("page") && currentPage != searchParams.get("page")) {
    setCurrentPage(parseInt(searchParams.get("page")));
  }

  useEffect(() => {
    fetch(`/api/term?${searchParams}`).then(res => res.json()).then(data => {
      setTerms(data);
    });
  }, [currentPage]);

  useEffect(() => {
    fetch(`/api/term/count`).then(res => res.json()).then(data => {
      setTermCount(parseInt(data));
    });
  }, []);

  const updateCurrentPage = (page) => {
    setSearchParams(`?${new URLSearchParams({ page: page })}`);
  }
  
  let totalPages = 0;
  if (termCount) {
    totalPages = Math.ceil(termCount / PAGE_SIZE);
  }

  if (terms.length > 0) {
    const newTerms = terms.map((t,i) => {
      let termObj = {"id" : {
          "value" : t.id,
          "link" : "/term/" + t.id
      }};
      Object.entries(t).forEach(([k, v], j) => {
        if (k != "id" && k != "sound_url") {
          termObj[k] = v
        }
      });
      return termObj;
    });

    return (
      <>
        <Container fluid>
          <Row>
            <Col><h3>Terms</h3></Col>
          </Row>
        </Container>
        <hr/>
        <ListTable data={newTerms} currentPage={currentPage} totalPages={totalPages} onPageChange={updateCurrentPage}/>
      </>
    )
  } else {
    <p>Loading TermsPage</p>
  }
}