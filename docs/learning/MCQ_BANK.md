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

*(Answers: Q6=B, Q7=A, Q8=B, Q9=C, Q10=B — Sneha scored 5/5 on 2026-12-02.)*


---

## Milestone 3 Questions (Deterministic Engines, API Testing, Data Honesty)

**Q11.** Why should `TestClient(app)` be used inside a `with TestClient(app) as client:` block when testing endpoints that depend on database initialization?  
A) It increases HTTP timeout limits  
B) The `with` block triggers FastAPI's `lifespan` startup/shutdown events (such as `init_db()`)  
C) Without `with`, `TestClient` cannot send `POST` requests  
D) It automatically deletes the database before every assertion  

**Q12.** Why does Pydantic's `Field(gt=0, allow_inf_nan=False)` reject `float("nan")` and `float("inf")`?  
A) Python cannot add floats to ints  
B) Standard JSON does not allow `NaN`/`Infinity`, and `float("inf") > 0` evaluates to `True`  
C) FastAPI converts `NaN` to `0` automatically  
D) Pydantic converts `inf` to a string  

**Q13.** In Python, what does `isinstance(True, int)` evaluate to?  
A) `False`  
B) `TypeError`  
C) `True`, because `bool` subclasses `int`  
D) `None`  

**Q14.** In SiteTwin's Property Valuation module, what should happen when a user queries a city that has no row in `valuation_rates`?  
A) Return a hardcoded national average  
B) Call Gemini to guess the city's property price  
C) Return `status="INSUFFICIENT_DATA"` with `Provenance.UNCERTAIN` and `mid_value=None`  
D) Return HTTP `200` with `0.0` INR  

**Q15.** Why is it bad practice to duplicate a helper like `_num(...)` in multiple service files?  
A) Python raises an `ImportError` if two files have functions with the same name  
B) It violates DRY: bug fixes or YAML format changes have to be updated in multiple places, risking drift  
C) FastAPI refuses to start with duplicate private function names  
D) `pytest` skips files that share helper names  

*(Answers: Q11=B, Q12=B, Q13=C, Q14=C, Q15=B — Sneha scored 5/5 on 2026-12-02.)*


---

## Milestone 4 Questions (External APIs, Boundary Testing, Timezones)

**Q16.** Why do we pass `timezone=GMT` when querying Open-Meteo for construction site weather?  
A) Open-Meteo only supports India if GMT is passed  
B) Comparing a GMT/UTC observation timestamp against `datetime.now(timezone.utc)` prevents local timezone skew when computing `age_minutes`  
C) GMT makes wind speeds higher  
D) It disables HTTPS  

**Q17.** In boundary-value testing for `max_wind_kmh_caution = 25.0` and `max_wind_kmh_nogo = 40.0`, which set of test values best verifies the boundaries?  
A) `0, 100`  
B) `24.9, 25.0, 39.9, 40.0`  
C) `10, 20, 30`  
D) `-5, 0`  

**Q18.** Which HTTP status code is most appropriate when an upstream weather API times out before responding?  
A) `200 OK`  
B) `422 Unprocessable Entity`  
C) `504 Gateway Timeout`  
D) `201 Created`  

**Q19.** Notice in `test_weather_api.py` we mocked `httpx.get`. Why must mocked provider tests be labelled separately from live provider checks?  
A) Mocked tests prove your logic and error handling work against simulated payloads, not that the live third-party server is currently reachable  
B) Pytest cannot run live HTTP tests  
C) Mocked tests never run assertions  
D) FastAPI blocks mocked responses  

**Q20.** What happens in `weather_rules.py` if both a `CAUTION` rule (high temp) and a `NO-GO` rule (extreme wind) trigger at the same time?  
A) `CAUTION` overrides `NO-GO`  
B) `NO-GO` overrides `CAUTION`, and both reasons are returned  
C) The function raises `ValueError`  
D) It returns `GO`  

*(Answers: Q16=B, Q17=B, Q18=C, Q19=A, Q20=B — Sneha scored 5/5 on 2026-12-02.)*


---

## Milestone 5 Questions (OpenCV, Image Security, Multimodal AI)

**Q21.** Why does `validate_and_decode_image` check magic bytes (`\x89PNG...`, `\xff\xd8\xff`) instead of `filename.endswith(".png")`?  
A) Magic bytes compress images automatically  
B) Filenames can be spoofed by renaming any file to `.png`; leading header bytes verify actual image format  
C) FastAPI strips file extensions  
D) OpenCV only accepts uppercase extensions  

**Q22.** In `detect_cracks`, why do we apply `cv2.dilate` to Canny edges before `cv2.findContours`?  
A) To change BGR to RGB  
B) To connect slightly broken 1-pixel edge segments into measurable contours  
C) To blur the original image  
D) To shrink the image resolution  

**Q23.** Why do we draw green rectangles on `image_bgr.copy()` instead of directly on `image_bgr`?  
A) `cv2.rectangle` crashes on the original array  
B) To avoid mutating the caller's input image in place  
C) Copying converts `uint8` to `float32`  
D) OpenCV requires two copies to encode PNG  

**Q24.** In `safety_service.py`, what happens if Gemini marks `image_clarity="unclear"`?  
A) The API returns `200` with `Provenance.OBSERVED`  
B) The API deletes the image from memory without returning anything  
C) Findings are marked `Provenance.UNCERTAIN` with an `UNCLEAR_IMAGE` warning  
D) The system automatically retries 10 times  

**Q25.** Why do we pass `forbid_calculated_numbers=True` to `verify_ai_finding` in Safety Check?  
A) So Gemini cannot sneak fabricated repair prices or material quantities into safety claims  
B) Because Pydantic forbids integers inside `Finding`  
C) To delete all numbers from the database  
D) To convert INR to USD  

*(Answers: Q21=B, Q22=B, Q23=B, Q24=C, Q25=A — Sneha scored 5/5 on 2026-12-02.)*


---

## Milestone 6 Questions (Daily Assistant, Chatbot, Graceful Degradation)

**Q26.** In `daily_service.py`, why must Gemini only *summarize* `analysis` after `analyze_daily_plan(...)` finishes, rather than computing task readiness itself?  
A) Gemini cannot read JSON  
B) Deterministic code guarantees repeatable dependency & shortage counts, while AI provides plain-language synthesis  
C) FastAPI forbids calling Gemini before SQLite  
D) Python cannot loop over dicts  

**Q27.** In `trim_chat_history(history, max_turns=2)`, why do we slice `cleaned[-(max_turns * 2):]`?  
A) Each turn consists of 2 messages (user + assistant), so slicing the tail keeps the most recent turns in chronological order  
B) Python lists are 2-indexed  
C) Gemini deletes the first 2 characters  
D) It doubles the token limit  

**Q28.** Why does SiteTwin's Chatbot explicitly state *"no RAG document retrieval"* in its UI and disclaimer?  
A) RAG is illegal in Python  
B) Engineering honesty: never claim retrieval-augmented grounding unless a real document retriever exists  
C) Streamlit disables RAG automatically  
D) Pydantic rejects RAG strings  

**Q29.** What is "graceful degradation" in `run_daily_assistant` and `run_chat`?  
A) Silently returning `0` for all shortages  
B) Catching upstream AI failures and returning a clear `UNCERTAIN` fallback/warning instead of crashing the app  
C) Deleting failed requests from logs  
D) Retrying forever in an infinite loop  

**Q30.** Why should `GEMINI_API_KEY` live in `.env` (and be read via `Settings`), never in `frontend/views/chat_view.py`?  
A) Streamlit cannot import `os`  
B) Secrets must stay out of UI code and Git, and only the FastAPI backend needs the key to call Gemini  
C) `.env` encrypts strings automatically  
D) FastAPI blocks frontend requests with keys  

*(Answers: Q26=B, Q27=A, Q28=B, Q29=B, Q30=B — Sneha scored 5/5 on 2026-12-02.)*


---

## Milestones 7 & 8 Questions (Testing, Benchmarking, Git, Security)

**Q31.** Why do we report **median** latency instead of **mean** latency across 5 runs when benchmarking endpoints?  
A) Python has no `mean` function  
B) Median resists distortion from a single cold-start or OS scheduling spike  
C) Mean always returns an integer  
D) Median multiplies latency by 5  

**Q32.** Which HTTP status code does `validate_and_decode_image` raise when an uploaded file exceeds `max_image_bytes`?  
A) `200 OK`  
B) `404 Not Found`  
C) `413 Payload Too Large` (Content Too Large)  
D) `500 Internal Server Error`  

**Q33.** Why did `python scripts/benchmark_endpoints.py` initially raise `ModuleNotFoundError: No module named 'backend'` until `sys.path.insert` was added?  
A) Running `python scripts/file.py` puts `scripts/` on `sys.path` instead of the project root  
B) `scripts/` cannot import `time`  
C) FastAPI blocks scripts  
D) `pytest.ini` deleted `backend`  

**Q34.** Before zipping the project for SkillWallet submission, which files must be excluded from the ZIP and Git?  
A) `README.md` and `config/assumptions.yaml`  
B) `.env` (real API keys), local runtime `.db` files, `.venv/`, and `__pycache__/`  
C) `tests/` and `docs/`  
D) `requirements.txt` and `.env.example`  

**Q35.** Why should you test Google Drive documentation and demo-video links in a **logged-out / Incognito browser** before submitting?  
A) Incognito compresses video files  
B) To verify sharing is set to *"Anyone with the link: Viewer"* so evaluators aren't blocked by an access-denied screen  
C) SmartBridge deletes links opened while signed in  
D) Google Drive disables PDFs in normal tabs  

*(Answers: Q31=B, Q32=C, Q33=A, Q34=B, Q35=B — Sneha scored 5/5 on 2026-12-02. Total across all quizzes: 35/35.)*


---

## Upgrade Questions (Auth Security, React Architecture, De-Hardcoding)

**Q36.** Why does `verify_password` and JWT signature validation use `hmac.compare_digest(a, b)` instead of `a == b`?  
A) `==` does not work on strings in Python 3.11  
B) `==` short-circuits on the first mismatching byte, creating a timing side-channel; `hmac.compare_digest` runs in constant time  
C) `hmac.compare_digest` hashes the input automatically  
D) `==` raises `ValueError` on hex strings  

**Q37.** Why does SiteTwin store JWT access tokens in JavaScript memory (`inMemoryToken`) and refresh tokens in `httpOnly` cookies?  
A) `localStorage` is readable by XSS scripts; in-memory access tokens + `httpOnly` refresh cookies resist XSS token theft while supporting session restore on `F5`  
B) Browsers delete `localStorage` every 15 minutes  
C) `httpOnly` cookies allow JavaScript to edit them easily  
D) React state cannot store strings  

**Q38.** Why did `POST /api/v1/auth/register` hard-assign `role="site_manager"` instead of reading `role` from the request body?  
A) SQLite only stores one string per table  
B) To prevent mass-assignment privilege escalation where a user registers themselves as `"admin"`  
C) FastAPI forbids `role` fields in Pydantic models  
D) `site_manager` cannot log in without it  

**Q39.** In `App.tsx`, why do we use `let active = true` with `return () => { active = false }` inside `useEffect`?  
A) To force an infinite re-render loop  
B) To prevent stale async responses from updating state after the component unmounts or re-runs in StrictMode  
C) Because Vite disables promises without it  
D) To clear browser cookies on every render  

**Q40.** Why does SiteTwin serve dropdown options (`quality_tiers`, `weather_activities`, `valuation_locations`) from `/api/v1/meta/options`?  
A) React `<select>` tags cannot render static strings  
B) Single source of truth: updating `config/assumptions.yaml` or SQLite rates updates the UI without editing or hardcoding frontend code  
C) It speeds up `npm run build` by 10x  
D) Pydantic rejects static HTML options  

*(Answers: Q36=B, Q37=A, Q38=B, Q39=B, Q40=B — Sneha scored 5/5 on 2026-12-03. Grand total across all quizzes: 40/40.)*
