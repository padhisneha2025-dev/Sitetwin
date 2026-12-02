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
