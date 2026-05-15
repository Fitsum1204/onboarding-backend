# Backend Testing & Validation Guide

## Overview

This guide provides step-by-step validation for the production-hardened backend.

## 1. Environment Configuration

Set these env vars in `.env` for testing:

```bash
# Server
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# Database
DATABASE_URL=postgresql://...

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:3001

# Rate Limiting
REQUEST_SIZE_LIMIT=1mb
AUTH_RATE_LIMIT_MAX=20

# AI Rate Limiting (per user, per window)
AI_REVIEW_CODE_LIMIT=10
AI_REVIEW_CODE_WINDOW=60

AI_LEARNING_PATH_LIMIT=5
AI_LEARNING_PATH_WINDOW=60

AI_ASK_LIMIT=20
AI_ASK_WINDOW=60

AI_EXERCISE_LIMIT=10
AI_EXERCISE_WINDOW=60

AI_CUSTOM_TRACK_LIMIT=2
AI_CUSTOM_TRACK_WINDOW=1440

# Auth
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
TOTP_ISSUER=intern-onboarding

# Google OAuth
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret

# OpenAI
OPENAI_API_KEY=your-key
OPENAI_MODEL=gpt-4o-mini

# Email
SMTP_HOST=...
SMTP_PORT=...
SMTP_USER=...
SMTP_PASS=...
FROM_EMAIL=...
```

## 2. Request Validation Testing

### Test Auth Register with Invalid Input

```bash
# Missing required fields
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com"
  }'

# Expected 400 response:
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "path": "password",
      "message": "String must contain at least 8 characters"
    }
  ]
}
```

### Test Auth Register with Valid Input

```bash
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123!",
    "firstName": "John",
    "lastName": "Doe"
  }'

# Expected 201 response:
{
  "success": true,
  "message": "User registered successfully. Please check your email...",
  "data": {
    "user": { ... }
  }
}
```

### Test AI Endpoint Request Validation

```bash
# Missing required field
curl -X POST http://localhost:5000/ai/review \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}'

# Expected 400 validation error
```

## 3. Rate Limiting Testing

### Test AI Endpoint Rate Limiting

```bash
# Send 11 code review requests (limit is 10/hour)
for i in {1..11}; do
  curl -X POST http://localhost:5000/ai/review \
    -H "Authorization: Bearer YOUR_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "code": "const x = 1;",
      "language": "javascript"
    }'
  echo "Request $i"
  sleep 1
done

# 11th request should return 429:
{
  "success": false,
  "message": "Too many code review requests. Please try again later."
}
```

### Test Auth Rate Limiting

```bash
# Send 21 login attempts (limit is 20/15min)
for i in {1..21}; do
  curl -X POST http://localhost:5000/auth/login \
    -H "Content-Type: application/json" \
    -d '{
      "email": "test@example.com",
      "password": "wrong"
    }'
  echo "Request $i"
  sleep 1
done

# 21st request should return 429
```

### Test Admin Bypass

Admins should bypass rate limits:

```bash
# Send 21+ requests with admin token
# Should succeed without 429 response
```

## 4. Response Format Validation

All success responses should follow:

```json
{
  "success": true,
  "message": "Description",
  "data": { /* actual data */ }
}
```

All error responses should follow:

```json
{
  "success": false,
  "message": "Human-readable error"
}
```

Validation errors should include details:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "path": "field_name", "message": "Error description" }
  ]
}
```

## 5. Error Message Security

### Verify No Internal Details Leak

Test these endpoints and verify error.message does NOT appear:

```bash
# Trigger database error
curl -X POST http://localhost:5000/submission \
  -H "Authorization: Bearer VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "taskId": "invalid-uuid",
    "githubUrl": "..."
  }'

# Response should be:
{
  "success": false,
  "message": "Failed to submit task"
}

# NOT:
{
  "success": false,
  "message": "invalid input syntax for type uuid"
}
```

## 6. CORS Testing

Valid origin request:

```bash
curl -H "Origin: http://localhost:3000" \
  http://localhost:5000/ai/review \
  -H "Access-Control-Request-Method: POST"

# Should include: Access-Control-Allow-Origin: http://localhost:3000
```

Invalid origin request:

```bash
curl -H "Origin: http://evil.com" \
  http://localhost:5000/ai/review \
  -H "Access-Control-Request-Method: POST"

# Should NOT include Access-Control-Allow-Origin header
```

## 7. Request Size Limit Testing

```bash
# Create 2MB payload
python3 -c "
import json
data = {'code': 'x' * 2000000}
print(json.dumps(data))
" | curl -X POST http://localhost:5000/ai/review \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d @-

# Should return 413 Payload Too Large
```

## 8. Validation Schema Checklist

- [ ] Auth endpoints validate: email format, password strength (8-128 chars, uppercase, lowercase, number, symbol)
- [ ] AI endpoints validate: code length (max 20000), language, topic, difficulty
- [ ] Submission endpoints validate: GitHub URL format, taskId UUID format
- [ ] All endpoints reject undefined/null required fields
- [ ] All endpoints return 400 with validation details

## 9. Load Testing

Use artillery or k6 to test:

```bash
# artillery quick --count 100 --num 10 http://localhost:5000/health
```

Expected results:
- No 500 errors
- Rate limits triggered appropriately
- CORS headers present on all responses
- Response times < 500ms for simple endpoints

## 10. Security Testing Checklist

- [ ] Passwords not returned in responses
- [ ] Tokens not logged to console
- [ ] Error messages don't expose database schema
- [ ] HTTP headers secured (helmet middleware)
- [ ] CORS properly restricted
- [ ] Rate limits enforced
- [ ] Request validation prevents SQL injection/XSS
- [ ] 404 returns JSON, not HTML
- [ ] Unhandled errors return generic message
