#!/bin/bash

# Backend Validation Tests for Phase 2
# Run from onboarding-backend directory: ./test-validation.sh

API_URL="http://localhost:5000"
AUTH_TOKEN=""

echo "🧪 Starting Phase 2 Backend Validation Tests..."
echo ""

# Test 1: Register with invalid input (should return validation error)
echo "Test 1: Register with missing required fields"
curl -s -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}' | jq .

echo ""
echo "Test 2: Register with weak password"
curl -s -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email":"newuser@example.com",
    "password":"weak",
    "firstName":"John",
    "lastName":"Doe"
  }' | jq .

echo ""
echo "Test 3: Register with valid input"
REGISTER_RESPONSE=$(curl -s -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email":"validuser'$(date +%s)'@example.com",
    "password":"ValidPass123!",
    "firstName":"John",
    "lastName":"Doe"
  }')
echo "$REGISTER_RESPONSE" | jq .

echo ""
echo "Test 4: Verify response format is consistent { success, message, data }"
SUCCESS=$(echo "$REGISTER_RESPONSE" | jq '.success')
MESSAGE=$(echo "$REGISTER_RESPONSE" | jq '.message')
DATA=$(echo "$REGISTER_RESPONSE" | jq '.data')

if [ "$SUCCESS" = "true" ] && [ ! -z "$MESSAGE" ] && [ ! -z "$DATA" ]; then
  echo "✅ Response format is correct"
else
  echo "❌ Response format is incorrect"
fi

echo ""
echo "Test 5: Test AI endpoint rate limiting (if authenticated)"
echo "⏭️  Skipping - requires valid auth token"

echo ""
echo "Test 6: Test error doesn't expose internal details"
curl -s -X POST "$API_URL/ai/review" \
  -H "Content-Type: application/json" \
  -d '{}' | jq .

if ! curl -s -X POST "$API_URL/ai/review" \
  -H "Content-Type: application/json" \
  -d '{}' | jq . | grep -q "error\|Error\|errno\|code"; then
  echo "✅ Error response doesn't leak internal details"
else
  echo "⚠️  Error might contain internal details - verify manually"
fi

echo ""
echo "Test 7: Test 404 returns JSON not HTML"
NOTFOUND=$(curl -s -X GET "$API_URL/non-existent-endpoint")
if echo "$NOTFOUND" | jq . > /dev/null 2>&1; then
  echo "✅ 404 returns JSON"
else
  echo "❌ 404 doesn't return JSON"
  echo "$NOTFOUND"
fi

echo ""
echo "✨ Validation tests complete!"
