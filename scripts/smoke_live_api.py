"""Live HTTP smoke test against a running FastAPI server (Stage 1)."""
import argparse
import sys
import uuid

import cv2
import httpx
import numpy as np


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:8000")
    args = parser.parse_args()
    base = args.base_url.rstrip("/")

    email = f"smoke_{uuid.uuid4().hex[:8]}@sitetwin.local"
    pw = "SmokePass1"
    results: list[tuple[str, str, str]] = []

    with httpx.Client(base_url=base, timeout=30.0) as client:
        h = client.get("/health")
        results.append(("Health", f"GET /health -> {h.status_code}", "PASS" if h.status_code == 200 else "FAIL"))

        unauth = client.get("/api/v1/projects")
        results.append(("Protected Route", f"GET /projects unauth -> {unauth.status_code}", "PASS" if unauth.status_code == 401 else "FAIL"))

        reg = client.post("/api/v1/auth/register", json={"email": email, "password": pw, "full_name": "Smoke Tester"})
        wrong = client.post("/api/v1/auth/login", json={"email": email, "password": "WrongPassword1"})
        login = client.post("/api/v1/auth/login", json={"email": email, "password": pw})
        token = login.json().get("access_token", "") if login.status_code == 200 else ""
        headers = {"Authorization": f"Bearer {token}"}
        results.append(("Auth Flow", f"reg={reg.status_code}, wrong={wrong.status_code}, login={login.status_code}", "PASS" if reg.status_code == 201 and wrong.status_code == 401 and login.status_code == 200 else "FAIL"))

        proj = client.post("/api/v1/projects", headers=headers, json={"name": "Smoke Tower", "location": "Pune"})
        pid = proj.json()["id"]
        empty_sum = client.get(f"/api/v1/projects/{pid}/summary", headers=headers)
        results.append(("Empty Dashboard", f"findings={empty_sum.json()['findings_count']}, prog={empty_sum.json()['avg_task_progress']}", "PASS" if empty_sum.json()["findings_count"] == 0 else "FAIL"))

        plan = client.post(f"/api/v1/planner?project_id={pid}", headers=headers, json={"area_sqft": 1000, "floors": 1, "quality_tier": "standard", "building_type": "residential"})
        results.append(("Planner", f"status={plan.status_code}, cost={plan.json().get('estimated_cost_inr')}", "PASS" if plan.status_code == 200 else "FAIL"))

        val_ok = client.post(f"/api/v1/valuation?project_id={pid}", headers=headers, json={"location": "Pune", "area_sqft": 1000, "age_years": 0})
        val_miss = client.post(f"/api/v1/valuation?project_id={pid}", headers=headers, json={"location": "Atlantis", "area_sqft": 1000, "age_years": 0})
        results.append(("Valuation", f"Pune={val_ok.json().get('status')}, Atlantis={val_miss.json().get('status')}", "PASS" if val_ok.json().get("status") == "ESTIMATED" and val_miss.json().get("status") == "INSUFFICIENT_DATA" else "FAIL"))

        locs = client.get("/api/v1/locations/search?q=Pun", headers=headers)
        results.append(("Location Search", f"status={locs.status_code}, count={len(locs.json()) if locs.status_code == 200 else 0}", "PASS" if locs.status_code == 200 and len(locs.json()) >= 1 else "FAIL"))

        weather = client.post(f"/api/v1/weather?project_id={pid}", headers=headers, json={"location": "Pune", "activity": "concrete_pour"})
        results.append(("Weather", f"status={weather.status_code}, decision={weather.json().get('decision')}", "PASS" if weather.status_code == 200 else "FAIL"))

        img = np.full((160, 160, 3), 220, dtype=np.uint8)
        cv2.line(img, (20, 80), (140, 85), (15, 15, 15), thickness=3)
        _, png = cv2.imencode(".png", img)

        crack = client.post(f"/api/v1/crack?project_id={pid}", headers=headers, files={"file": ("wall.png", png.tobytes(), "image/png")})
        results.append(("Crack CV", f"status={crack.status_code}, regions={crack.json().get('region_count')}", "PASS" if crack.status_code == 200 else "FAIL"))

        safety = client.post(f"/api/v1/safety?project_id={pid}", headers=headers, files={"file": ("site.png", png.tobytes(), "image/png")})
        s_body = safety.json()
        s_info = s_body.get("error_code") or s_body.get("detail") or s_body.get("image_clarity")
        results.append(("Safety AI", f"status={safety.status_code}, info={s_info}", "PASS" if safety.status_code == 200 else "CHECK"))

        daily = client.post(f"/api/v1/daily-assistant?project_id={pid}", headers=headers, json={"tasks": [{"id": "T1", "name": "Pour", "depends_on": [], "required_resources": {"workers": 6}}], "completed_ids": [], "available_resources": {"workers": 4}, "include_ai_summary": True})
        results.append(("Daily Ops", f"status={daily.status_code}, blocked={daily.json().get('blocked_tasks')}", "PASS" if daily.status_code == 200 else "FAIL"))

        chat = client.post(f"/api/v1/chat?project_id={pid}", headers=headers, json={"message": "What is M20 concrete curing?", "history": []})
        c_body = chat.json()
        results.append(("Chatbot", f"status={chat.status_code}, prov={c_body.get('finding', {}).get('provenance')}, msg={c_body.get('reply', '')[:60]}", "PASS" if chat.status_code == 200 and c_body.get("finding", {}).get("provenance") == "AI_PREDICTED" else "CHECK"))

        pop_sum = client.get(f"/api/v1/projects/{pid}/summary", headers=headers)
        logout = client.post("/api/v1/auth/logout")
        results.append(("Summary + Logout", f"findings={pop_sum.json()['findings_count']}, logout={logout.status_code}", "PASS" if pop_sum.json()["findings_count"] > 0 and logout.status_code == 200 else "FAIL"))

    print("| Step | Actual | Status |")
    print("|---|---|---|")
    for name, actual, status in results:
        print(f"| {name} | {actual} | {status} |")
    if any(s == "FAIL" for _, _, s in results):
        sys.exit(1)


if __name__ == "__main__":
    main()
