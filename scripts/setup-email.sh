#!/usr/bin/env bash
# Connects TheRealYOU's login emails to a Gmail account (via a Gmail app password).
# Run from anywhere:  bash scripts/setup-email.sh
# Your password is typed into this terminal only. It is sent to Supabase and never saved to disk.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "TheRealYOU · email setup"
echo "You need a Gmail app password: https://myaccount.google.com/apppasswords"
echo
read -r -p "Gmail address that sends the login emails: " SMTP_USER
read -r -s -p "16-character app password (hidden as you type): " SMTP_PASS
echo
# App passwords are 16 letters. Google shows them with spaces, and Windows pastes can add
# invisible characters (\r, tabs, non-breaking spaces), so keep letters only.
SMTP_PASS=$(printf '%s' "$SMTP_PASS" | tr -cd 'A-Za-z')
SMTP_USER=$(printf '%s' "$SMTP_USER" | tr -d '[:space:]')

if [[ ! "$SMTP_USER" =~ ^[^@[:space:]]+@[^@[:space:]]+$ ]]; then
  echo "That doesn't look like an email address." >&2
  exit 1
fi
if [[ ${#SMTP_PASS} -ne 16 ]]; then
  echo "App passwords are 16 letters (you typed ${#SMTP_PASS}). Make one at the link above." >&2
  exit 1
fi

export SMTP_USER SMTP_PASS
echo "Pushing email settings to Supabase…"
supabase config push --yes >/dev/null
echo "✓ Supabase now sends login emails from $SMTP_USER"

# Send a real test login link to the sending account.
URL=$(grep '^VITE_SUPABASE_URL=' .env.local | cut -d= -f2-)
KEY=$(grep '^VITE_SUPABASE_ANON_KEY=' .env.local | cut -d= -f2-)
STATUS=$(curl -s -o /tmp/therealyou-otp.json -w '%{http_code}' -X POST "$URL/auth/v1/otp" \
  -H "apikey: $KEY" -H "Content-Type: application/json" \
  -d "{\"email\":\"$SMTP_USER\",\"create_user\":true}")
if [[ "$STATUS" == "200" ]]; then
  echo "✓ Test login email sent to $SMTP_USER. Check that inbox (and spam)."
else
  echo "✗ Supabase couldn't send the test email (HTTP $STATUS):"
  cat /tmp/therealyou-otp.json; echo
  echo "Usually this means the app password is wrong. Run this script again."
  exit 1
fi
