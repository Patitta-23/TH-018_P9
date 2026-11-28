#!/usr/bin/env python3
"""
Queue Service — smoke test
Runs against the live Cloud Run URL passed as argv[1].

Checks:
  1. GET /api/health  → 200 {"status":"ok"}
  2. GET /api/ready   → 200 {"status":"ready"}  (DB connected)
  3. GET /            → 200 HTML (React app served)
  4. (Optional) POST /api/auth/login  → 200 (if SMOKE_EMAIL + SMOKE_PASSWORD set)
"""
import os, sys, urllib.request, urllib.error, json

def get(url, label):
    try:
        with urllib.request.urlopen(url, timeout=15) as r:
            body = r.read().decode()
            assert r.status == 200, f"status {r.status}"
            print(f"  ✅  {label}: {r.status}")
            return body
    except Exception as e:
        print(f"  ❌  {label}: {e}", file=sys.stderr)
        sys.exit(1)

def post_json(url, label, payload):
    data = json.dumps(payload).encode()
    req  = urllib.request.Request(url, data=data,
           headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            body = r.read().decode()
            assert r.status == 200, f"status {r.status}"
            print(f"  ✅  {label}: {r.status}")
    except Exception as e:
        print(f"  ❌  {label}: {e}", file=sys.stderr)
        sys.exit(1)

if len(sys.argv) < 2:
    print("Usage: smoke_test.py <SERVICE_URL>", file=sys.stderr); sys.exit(1)

base = sys.argv[1].rstrip("/")
print(f"\nSmoke-testing {base}\n")

get(f"{base}/api/health", "health")
get(f"{base}/api/ready",  "readiness+DB")
get(f"{base}/",           "HTML root")

email    = os.environ.get("SMOKE_EMAIL",    "")
password = os.environ.get("SMOKE_PASSWORD", "")
if email and password:
    post_json(f"{base}/api/auth/login", "login", {"email": email, "password": password})
else:
    print("  ⏭   Login smoke-test skipped (SMOKE_EMAIL / SMOKE_PASSWORD not set)")

print("\nAll smoke tests passed. ✅\n")
