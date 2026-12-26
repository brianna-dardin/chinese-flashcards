import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router";
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import Form from 'react-bootstrap/Form';
import FloatingLabel from 'react-bootstrap/FloatingLabel';
import ListTable from "../components/ListTable";

const PAGE_SIZE = 100;

export default function TermsPage() {
  const [terms, setTerms] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [termCount, setTermCount] = useState(1);
  const [searchTerm, setSearchTerm] = useState();
  const [searchParams, setSearchParams] = useSearchParams();

  if (searchParams) {
    if (searchParams.get("page") && currentPage != searchParams.get("page")) {
      setCurrentPage(parseInt(searchParams.get("page")));
    }

    if (searchParams.get("q") && searchTerm != searchParams.get("q")) {
      setSearchTerm(searchParams.get("q"));
    } else if (searchTerm && !searchParams.get("q")) {
      setSearchTerm("");
    }
  }

  useEffect(() => {
    fetch(`/api/term?${searchParams}`).then(res => res.json()).then(data => {
      setTerms(data);
    });
  }, [currentPage, searchTerm]);

  useEffect(() => {
    fetch(`/api/term/count?${searchParams}`).then(res => res.json()).then(data => {
      setTermCount(parseInt(data));
    });
  }, [searchTerm]);

  const updateCurrentPage = (page) => {
    let newParams = { page: page };
    if (searchParams && searchParams.get("q")) {
      newParams.q = searchParams.get("q");
    }
    setSearchParams(`?${new URLSearchParams(newParams)}`);
  }

  const handleKeyUp = (e) => {
    e.preventDefault();
    const isEnterKey = e.keyCode === 13;
    if (isEnterKey) {
      const newSearchTerm = e.target.value;
      if (newSearchTerm) {
        let newParams = { q: newSearchTerm };
        if (searchParams && searchParams.get("page")) {
          newParams.page = 1;
        }
        setSearchParams(`?${new URLSearchParams(newParams)}`);
      } else { // search is cleared so reset
        let newParams = {};
        if (searchParams && searchParams.get("page")) {
          newParams.page = 1;
        }
        setSearchParams(`?${new URLSearchParams(newParams)}`);
      }
    }
  };
  
  let totalPages = 0;
  if (termCount) {
    totalPages = Math.ceil(termCount / PAGE_SIZE);
  }

  let tableComp = <div>No terms matching your search were found</div>
  if (terms.length > 0) {
    const newTerms = terms.map((t,i) => {
      let termObj = {"id" : {
          "value" : t.id,
          "link" : "/term/" + t.id
      }};
      const cols_to_skip = ["id","sound_url","total_correct","total_incorrect"]
      Object.entries(t).forEach(([k, v], j) => {
        if (k.includes("percent")) {
          termObj[k] = (v * 100).toFixed(2).toString() + "%"
        } else if (!cols_to_skip.includes(k)) {
          termObj[k] = v
        }
      });
      return termObj;
    });
    tableComp = <ListTable data={newTerms} currentPage={currentPage} totalPages={totalPages} onPageChange={updateCurrentPage}/>
  }

  return (
    <>
      <Container fluid>
        <Row>
          <Col><h2>Terms</h2></Col>
          <Col>
            <FloatingLabel controlId="floatingSearch" label="Press enter to search" className="float-end w-75 h-75">
              <Form.Control 
                    type="text"
                    onKeyUp={handleKeyUp}
                    placeholder="..." />
            </FloatingLabel>
          </Col>
        </Row>
      </Container>
      <hr/>
      {tableComp}
    </>
  )
}