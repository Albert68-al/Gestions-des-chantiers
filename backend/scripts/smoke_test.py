"""Simple smoke test for register/login endpoints.
This script expects the backend to be running at http://127.0.0.1:8000
It performs: register -> token -> users/me
"""
import requests
import uuid
import sys

BASE = "http://127.0.0.1:8000"

email = f"smoke_{uuid.uuid4().hex[:6]}@example.com"
password = "Sm0keTest!"

print(f"Registering {email}...")
resp = requests.post(f"{BASE}/register", json={"email": email, "nom": "Smoke Test", "password": password, "role": "ouvrier"})
if resp.status_code != 200:
    print("[FAIL] Register failed:", resp.status_code, resp.text)
    sys.exit(2)
print("[OK] Registered")

print("Logging in...")
login = requests.post(f"{BASE}/token", data={"username": email, "password": password})
if login.status_code != 200:
    print("[FAIL] Login failed:", login.status_code, login.text)
    sys.exit(3)

token = login.json().get("access_token")
if not token:
    print("[FAIL] No token returned")
    sys.exit(4)
print("[OK] Login successful, token obtained")

print("Checking /users/me...")
headers = {"Authorization": f"Bearer {token}"}
me = requests.get(f"{BASE}/users/me", headers=headers)
if me.status_code != 200:
    print("[FAIL] /users/me failed:", me.status_code, me.text)
    sys.exit(5)
print("[OK] /users/me returned:", me.json())
print("Smoke test passed")
