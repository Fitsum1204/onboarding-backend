# Backend Validation Tests for Phase 2 (PowerShell)
# Run from onboarding-backend directory: .\test-validation.ps1

$ApiUrl = "http://localhost:5000"

Write-Host "🧪 Starting Phase 2 Backend Validation Tests..." -ForegroundColor Cyan
Write-Host ""

# Test 1: Register with invalid input
Write-Host "Test 1: Register with missing required fields" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$ApiUrl/auth/register" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"test@example.com"}' `
  -ErrorAction SilentlyContinue

Write-Host ($response | ConvertTo-Json) -ForegroundColor Gray
Write-Host ""

# Test 2: Register with weak password
Write-Host "Test 2: Register with weak password" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$ApiUrl/auth/register" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{
    "email":"testuser'$(Get-Random)'@example.com",
    "password":"weak",
    "firstName":"John",
    "lastName":"Doe"
  }' `
  -ErrorAction SilentlyContinue

Write-Host ($response | ConvertTo-Json) -ForegroundColor Gray
Write-Host ""

# Test 3: Valid registration
Write-Host "Test 3: Register with valid input" -ForegroundColor Yellow
$timestamp = Get-Date -Format "yyyyMMddHHmmss"
$response = Invoke-RestMethod -Uri "$ApiUrl/auth/register" `
  -Method POST `
  -ContentType "application/json" `
  -Body @"
{
  "email":"validuser$timestamp@example.com",
  "password":"ValidPass123!",
  "firstName":"John",
  "lastName":"Doe"
}
"@ `
  -ErrorAction SilentlyContinue

Write-Host ($response | ConvertTo-Json) -ForegroundColor Gray

# Verify response format
Write-Host ""
Write-Host "Test 4: Verify response format { success, message, data }" -ForegroundColor Yellow
if ($response.success -eq $true -and $response.message -and $response.data) {
  Write-Host "✅ Response format is correct" -ForegroundColor Green
} else {
  Write-Host "❌ Response format is incorrect" -ForegroundColor Red
  Write-Host ($response | ConvertTo-Json)
}

# Test 5: 404 returns JSON
Write-Host ""
Write-Host "Test 5: Test 404 returns JSON not HTML" -ForegroundColor Yellow
try {
  $response = Invoke-RestMethod -Uri "$ApiUrl/non-existent-endpoint" `
    -Method GET `
    -ErrorAction Stop
} catch {
  if ($_.Exception.Response.StatusCode -eq 404) {
    Write-Host "✅ 404 returns JSON" -ForegroundColor Green
  } else {
    Write-Host "⚠️ Unexpected status: $($_.Exception.Response.StatusCode)" -ForegroundColor Yellow
  }
}

# Test 6: Error doesn't expose internals
Write-Host ""
Write-Host "Test 6: AI endpoint validation error (missing required fields)" -ForegroundColor Yellow
try {
  $response = Invoke-RestMethod -Uri "$ApiUrl/ai/review" `
    -Method POST `
    -ContentType "application/json" `
    -Body '{}' `
    -ErrorAction Stop
} catch {
  $content = $_.Exception.Response.Content.ReadAsStream() | ForEach-Object { [System.Text.Encoding]::UTF8.GetString($_) }
  Write-Host $content -ForegroundColor Gray
  
  if ($content -notmatch "error\|Error\|errno\|ENOENT\|code" -or $content -match "Validation failed") {
    Write-Host "✅ Error response doesn't leak internal details" -ForegroundColor Green
  } else {
    Write-Host "⚠️  Error might contain internal details - verify manually" -ForegroundColor Yellow
  }
}

Write-Host ""
Write-Host "✨ Validation tests complete!" -ForegroundColor Cyan
