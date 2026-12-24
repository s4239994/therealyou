# Connects TheRealYOU's login emails to a Gmail account (via a Gmail app password).
# Run from the project folder:
#   powershell -ExecutionPolicy Bypass -File scripts\setup-email.ps1
# The app password is read from your clipboard (no pasting into a hidden prompt), sent to
# Supabase, and then wiped from the clipboard. It is never saved to disk.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

Write-Host "TheRealYOU - email setup" -ForegroundColor Magenta
Write-Host "App passwords: https://myaccount.google.com/apppasswords"
Write-Host ""

$user = (Read-Host "Gmail address that sends the login emails").Trim()
if ($user -notmatch '^[^@\s]+@[^@\s]+$') { Write-Host "That doesn't look like an email address." -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host "Now COPY the 16-letter app password from Google's page (select it, Ctrl+C)."
Read-Host "Then press Enter here" | Out-Null

$raw = (Get-Clipboard -Raw)
if ($null -eq $raw) { $raw = '' }
$pass = ($raw -replace '[^A-Za-z]', '')
if ($pass.Length -ne 16) {
  Write-Host "Your clipboard has $($pass.Length) letters, but app passwords have 16. Copy the whole password and run this again." -ForegroundColor Red
  exit 1
}
Set-Clipboard -Value ' '   # wipe the password from the clipboard
Write-Host "Got it (16 letters). Clipboard cleared." -ForegroundColor Green

$env:SMTP_USER = $user
$env:SMTP_PASS = $pass
Write-Host "Pushing email settings to Supabase..."
supabase config push --yes | Out-Null
if ($LASTEXITCODE -ne 0) { Write-Host "Supabase config push failed. Run 'supabase login' and try again." -ForegroundColor Red; exit 1 }
Remove-Item Env:SMTP_PASS
Write-Host "OK - Supabase now sends login emails from $user" -ForegroundColor Green

# Send a real test login link to the sending account.
$envFile = Get-Content .env.local
$url = ($envFile | Where-Object { $_ -like 'VITE_SUPABASE_URL=*' }) -replace '^VITE_SUPABASE_URL=', ''
$key = ($envFile | Where-Object { $_ -like 'VITE_SUPABASE_ANON_KEY=*' }) -replace '^VITE_SUPABASE_ANON_KEY=', ''
try {
  Invoke-RestMethod -Method Post -Uri "$url/auth/v1/otp" -Headers @{ apikey = $key } -ContentType 'application/json' `
    -Body (@{ email = $user; create_user = $true } | ConvertTo-Json) | Out-Null
  Write-Host "OK - Test login email sent to $user. Check that inbox (and spam)." -ForegroundColor Green
} catch {
  Write-Host "Supabase couldn't send the test email: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host "Usually this means the app password is wrong. Make a new one and run this again."
  exit 1
}
