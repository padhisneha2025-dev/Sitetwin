# SiteTwin — Individual Assessment MCQ Bank (`MCQ_BANK.md`)

Prepared for the SmartBridge 30-mark / 60-minute individual technical MCQ assessment.

---

## Milestone 0 & 1 Questions (Environment, Git, HTTP/REST, FastAPI Basics)

**Q1.** Which file should NEVER be committed to a Git repository in a Python API project?  
A) `.env.example`  
B) `requirements.txt`  
C) `.env`  
D) `config/assumptions.yaml`  

**Q2.** Why do we create a Python virtual environment (`.venv`) instead of installing packages globally?  
A) It speeds up Python execution by 10x  
B) It isolates project dependencies and versions from the global system Python  
C) It automatically compiles Python into C++  
D) It replaces the need for `requirements.txt`  

**Q3.** In FastAPI, which HTTP status code is automatically returned when a Pydantic request model fails field validation (for example, a negative floor area)?  
A) `200 OK`  
B) `404 Not Found`  
C) `422 Unprocessable Entity`  
D) `500 Internal Server Error`  

**Q4.** In Agile / Scrum, what does "Definition of Done (DoD)" mean?  
A) The code compiles on the developer's laptop  
B) A shared checklist of quality, testing, and documentation criteria a feature must meet to be considered complete  
C) Writing the README before writing any tests  
D) Pushing directly to `main` without review  

**Q5.** Why does SiteTwin separate deterministic calculation functions from the Gemini LLM service?  
A) LLMs cannot parse JSON  
B) LLMs are probabilistic and can hallucinate arithmetic or thresholds, whereas code is repeatable and testable  
C) Python cannot call REST APIs  
D) FastAPI blocks LLM imports  

*(Answers: Q1=C, Q2=B, Q3=C, Q4=B, Q5=B — Sneha scored 5/5 on 2026-12-02.)*


---

## Milestone 2 Questions (Pydantic, SQLite, Error Handling, AI Guardrails)

**Q6.** Why do we write `evidence: list[Evidence] = Field(default_factory=list)` instead of `evidence: list[Evidence] = []` in Pydantic?  
A) `= []` causes a syntax error in Python 3.11  
B) `default_factory=list` creates a fresh list per instance instead of risking shared mutable state  
C) `= []` converts the list into a tuple  
D) `default_factory` skips Pydantic validation  

**Q7.** In SQLite on Windows, why do we wrap `get_connection()` in `contextlib.closing(...)`?  
A) `with sqlite3.connect(...)` commits/rolls back transactions but does not close the file handle, which can keep the `.db` file locked  
B) `closing(...)` automatically encrypts the database  
C) `closing(...)` makes `SELECT` queries run in parallel  
D) Without `closing(...)`, SQLite drops all tables on exit  

**Q8.** Why do we pass `?` placeholders (`conn.execute(sql, params)`) instead of Python f-strings in SQL queries?  
A) f-strings do not work inside functions  
B) Parameterized queries prevent SQL injection by separating SQL structure from user data  
C) `?` placeholders automatically index every column  
D) SQLite rejects f-strings with a syntax error  

**Q9.** In SiteTwin's Claim Verifier (`verifier.py`), what happens if an AI-generated `Finding` has an empty `evidence` list (`[]`)?  
A) It is deleted silently  
B) Its provenance is promoted to `OBSERVED`  
C) Its provenance is downgraded to `UNCERTAIN` with a warning  
D) It triggers an automatic database wipe  

**Q10.** Why does `ai_service.generate_structured(...)` accept an optional `client=None` parameter?  
A) So Streamlit can pass its UI state to Gemini  
B) So unit tests can inject a mock/fake client without calling the live Gemini API  
C) Because `google-genai` requires two clients per call  
D) To bypass `.env` validation in production  
