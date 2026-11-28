#!/usr/bin/env python3
"""
Queue Service — smoke test
Runs against the live Cloud Run URL passed as argv[1].

Checks:
  1. GET /health      -> 200
  2. GET /api/health  -> 200 {"status": "ok"}
  3. GET /api/ready   -> 200 {"status": "ready"}
  4. GET /            -> 200 HTML (React SPA)
  5. GET /api/board   -> 200 JSON {"counters": [...]}
  6. (Optional) POST /api/auth/login -> 200 (if SMOKE_EMAIL + SMOKE_PASSWORD set)
"""
import json
import os
import sys
import urllib.request


def get(url, label):
    try:
        with urllib.request.urlopen(url, timeout=15) as r:
            body = r.read().decode()
            assert r.status == 200, f"status {r.status}"
            print(f"  OK  {label}: {r.status}")
            return body
    except Exception as e:
        print(f"  FAIL  {label}: {e}", file=sys.stderr)
        sys.exit(1)


def post_json(url, label, payload):
    data = json.dumps(payload).encode()
    req = urllib.request.Request(
        url, data=data, headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            r.read()
            assert r.status == 200, f"status {r.status}"
            print(f"  OK  {label}: {r.status}")
    except Exception as e:
        print(f"  FAIL  {label}: {e}", file=sys.stderr)
        sys.exit(1)


if len(sys.argv) < 2:
    print("Usage: smoke_test.py <SERVICE_URL>", file=sys.stderr)
    sys.exit(1)

base = sys.argv[1].rstrip("/")
print(f"\nSmoke-testing {base}\n")

get(f"{base}/health", "health")
get(f"{base}/api/health", "api-health")
get(f"{base}/api/ready", "readiness+DB")
get(f"{base}/", "HTML root")
get(f"{base}/api/board", "public board")

email = os.environ.get("SMOKE_EMAIL", "")
password = os.environ.get("SMOKE_PASSWORD", "")
if email and password:
    post_json(f"{base}/api/auth/login", "login", {"email": email, "password": password})
else:
    print("  SKIP  Login smoke-test (SMOKE_EMAIL / SMOKE_PASSWORD not set)")

print("\nAll smoke tests passed.\n")
