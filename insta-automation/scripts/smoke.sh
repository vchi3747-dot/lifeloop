#!/usr/bin/env bash
# End-to-end smoke test for the Insta Automation worker.
# Usage: start `npx wrangler dev --port 8787` first, then: bash scripts/smoke.sh
# Requires: curl, node (for HMAC signatures).
set -u
BASE="${SMOKE_BASE:-http://127.0.0.1:8787}"
JAR=$(mktemp)
PASS=0
FAIL=0

check() { # check <desc> <expected> <actual>
  if [ "$2" = "$3" ]; then
    PASS=$((PASS + 1))
    echo "PASS: $1 ($3)"
  else
    FAIL=$((FAIL + 1))
    echo "FAIL: $1 — expected [$2] got [$3]"
  fi
}

sig() { # sig <payload> -> sha256 hex hmac with test-app-secret
  node -e "const c=require('crypto');process.stdout.write(c.createHmac('sha256','test-app-secret').update(process.argv[1]).digest('hex'))" "$1"
}

grab() { # grab <desc> <grep-pattern> <body>
  if echo "$3" | grep -q "$2"; then
    PASS=$((PASS + 1))
    echo "PASS: $1"
  else
    FAIL=$((FAIL + 1))
    echo "FAIL: $1 (pattern [$2] not in: $3)"
  fi
}

# Wait for readiness
code=000
for _ in $(seq 1 40); do
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 "$BASE/api/me" 2>/dev/null || echo 000)
  [ "$code" != "000" ] && break
  sleep 1
done
if [ "$code" = "000" ]; then
  echo "Server not reachable at $BASE — start it with: npx wrangler dev --port 8787"
  exit 1
fi

# --- Auth ---
check "unauthenticated /api/me" 401 "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/me")"
check "login wrong password" 401 \
  "$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{"password":"nope"}' "$BASE/api/login")"
check "login correct password" 200 \
  "$(curl -s -c "$JAR" -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{"password":"change-me-admin"}' "$BASE/api/login")"
check "authenticated /api/me" 200 "$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' "$BASE/api/me")"
ME=$(curl -s -b "$JAR" "$BASE/api/me")
grab "me reports admin subject" '"subject":"admin"' "$ME"

# --- Instagram OAuth (Phase 1: routes + state validation, no real IG calls) ---
check "auth start redirects" 302 \
  "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/auth/instagram")"
check "callback without params redirects" 302 \
  "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/auth/callback")"
CB=$(curl -s -o /dev/null -w '%{redirect_url}' "$BASE/auth/callback")
grab "callback reports missing_params" "auth_error=missing_params" "$CB"
check "forged user session rejected" 401 \
  "$(curl -s -o /dev/null -w '%{http_code}' -H "Cookie: ig_admin_session=9999999999999.u1.deadbeef" "$BASE/api/rules")"

# --- Webhook verification handshake ---
check "verify wrong token" 403 \
  "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1158201444")"
check "save settings" 200 \
  "$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' -X PUT -H 'Content-Type: application/json' \
    -d '{"verify_token":"test-verify","app_secret":"test-app-secret","ig_user_id":"17841400000000000"}' "$BASE/api/settings")"
check "verify correct token echoes challenge" "1158201444" \
  "$(curl -s "$BASE/webhook?hub.mode=subscribe&hub.verify_token=test-verify&hub.challenge=1158201444")"
check "unsigned webhook POST rejected" 403 \
  "$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{"object":"instagram","entry":[]}' "$BASE/webhook")"

# --- Rules CRUD ---
check "create comment_reply rule" 201 \
  "$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' \
    -d '{"name":"Auto thanks","type":"comment_reply","match_mode":"any","keywords":["nice","love it"],"response":"Thanks for the comment!","priority":50}' "$BASE/api/rules")"
check "create dm_reply rule" 201 \
  "$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' \
    -d '{"name":"Pricing answers","type":"dm_reply","match_mode":"any","keywords":["price","pricing"],"response":"Our pricing: example.com/pricing","priority":60}' "$BASE/api/rules")"
check "create moderation rule" 201 \
  "$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' \
    -d '{"name":"Block spam words","type":"moderation","match_mode":"any","keywords":["buy followers","free crypto"],"mod_action":"hide","priority":10}' "$BASE/api/rules")"
check "invalid rule rejected" 400 \
  "$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' \
    -d '{"name":"","type":"nope"}' "$BASE/api/rules")"

# --- Simulator (always dry-run) ---
R1=$(curl -s -b "$JAR" -X POST -H 'Content-Type: application/json' \
  -d '{"kind":"comment","text":"this is nice!","username":"fan_1"}' "$BASE/api/simulate")
echo "simulate match: $R1"
grab "simulate matched comment -> dry_run" '"status":"dry_run"' "$R1"
grab "simulate hit correct rule" "Auto thanks" "$R1"

R2=$(curl -s -b "$JAR" -X POST -H 'Content-Type: application/json' \
  -d '{"kind":"comment","text":"hello there","username":"fan_2"}' "$BASE/api/simulate")
echo "simulate unmatched: $R2"
grab "non-matching comment -> unmatched" '"status":"unmatched"' "$R2"

R3=$(curl -s -b "$JAR" -X POST -H 'Content-Type: application/json' \
  -d '{"kind":"message","text":"what is the price?","username":"user_x"}' "$BASE/api/simulate")
echo "simulate dm: $R3"
grab "dm rule matched -> send_dm" "send_dm" "$R3"

R4=$(curl -s -b "$JAR" -X POST -H 'Content-Type: application/json' \
  -d '{"kind":"comment","text":"free crypto airdrop","username":"spammer"}' "$BASE/api/simulate")
echo "simulate moderation: $R4"
grab "moderation rule -> hide" '"action":"hide"' "$R4"

# --- Signed webhook deliveries (unique IDs per run so the suite is re-runnable) ---
RUN_ID="$(date +%s)-$$"
PAYLOAD="{\"object\":\"instagram\",\"entry\":[{\"id\":\"17841400000000000\",\"time\":1770000000000,\"changes\":[{\"field\":\"comments\",\"value\":{\"comment_id\":\"smoke-$RUN_ID\",\"from\":{\"id\":\"42\",\"username\":\"meta_tester\"},\"text\":\"love it\",\"media\":{\"id\":\"555\"}}}]}]}"
SIG=$(sig "$PAYLOAD")
W1=$(curl -s -X POST -H 'Content-Type: application/json' -H "X-Hub-Signature-256: sha256=$SIG" -d "$PAYLOAD" "$BASE/webhook")
echo "signed webhook: $W1"
grab "signed webhook accepted" '"received":1' "$W1"
grab "webhook comment matched rule" "Auto thanks" "$W1"

W2=$(curl -s -X POST -H 'Content-Type: application/json' -H "X-Hub-Signature-256: sha256=$SIG" -d "$PAYLOAD" "$BASE/webhook")
echo "redelivery: $W2"
grab "duplicate delivery guarded" '"duplicate":true' "$W2"

MPAYLOAD="{\"object\":\"instagram\",\"entry\":[{\"id\":\"IGID\",\"time\":1770000000000,\"messaging\":[{\"sender\":{\"id\":\"SID123\"},\"recipient\":{\"id\":\"IGID\"},\"timestamp\":1770000000000,\"message\":{\"mid\":\"mid-smoke-$RUN_ID\",\"text\":\"pricing please\"}}]}]}"
MSIG=$(sig "$MPAYLOAD")
W3=$(curl -s -X POST -H 'Content-Type: application/json' -H "X-Hub-Signature-256: sha256=$MSIG" -d "$MPAYLOAD" "$BASE/webhook")
echo "signed message webhook: $W3"
grab "inbound DM matched dm rule" "send_dm" "$W3"

EPAYLOAD="{\"object\":\"instagram\",\"entry\":[{\"id\":\"IGID\",\"time\":1770000000000,\"messaging\":[{\"sender\":{\"id\":\"IGID\"},\"recipient\":{\"id\":\"SID\"},\"timestamp\":1770000000000,\"message\":{\"mid\":\"mid-echo-$RUN_ID\",\"text\":\"hi\",\"is_echo\":true}}]}]}"
ESIG=$(sig "$EPAYLOAD")
W4=$(curl -s -X POST -H 'Content-Type: application/json' -H "X-Hub-Signature-256: sha256=$ESIG" -d "$EPAYLOAD" "$BASE/webhook")
echo "echo webhook: $W4"
grab "echo message ignored" '"status":"ignored"' "$W4"

# --- Event log ---
check "events log returns rows" 200 "$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' "$BASE/api/events?limit=50")"
EV=$(curl -s -b "$JAR" "$BASE/api/events?limit=50")
grab "comment events stored" '"kind":"comment"' "$EV"
grab "message events stored" '"kind":"message"' "$EV"

# --- SPA / assets ---
check "SPA root serves" "200" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/")"
CT=$(curl -s -o /dev/null -w '%{content_type}' "$BASE/")
case "$CT" in
  text/html*) PASS=$((PASS + 1)); echo "PASS: root content-type html" ;;
  *) FAIL=$((FAIL + 1)); echo "FAIL: root content-type [$CT]" ;;
esac
check "SPA fallback route" "200" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/some/deep/route")"
ASSET=$(curl -s "$BASE/" | grep -oE '/assets/index-[^"]+\.js' | head -1)
if [ -n "$ASSET" ]; then
  check "asset js served" "200" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE$ASSET")"
else
  FAIL=$((FAIL + 1))
  echo "FAIL: no asset reference in index.html"
fi

echo
echo "==============================="
echo "RESULT: $PASS passed, $FAIL failed"
echo "==============================="
rm -f "$JAR"
[ "$FAIL" -eq 0 ]
