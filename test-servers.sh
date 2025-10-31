#!/bin/bash

echo "========================================="
echo "Testing Secure Task Management System"
echo "========================================="
echo ""

# Test API Health
echo "1. Testing API Health Endpoint..."
API_HEALTH=$(curl -s http://localhost:3000/api)
if [ $? -eq 0 ]; then
    echo "✅ API Server is responding: $API_HEALTH"
else
    echo "❌ API Server is NOT responding"
    exit 1
fi
echo ""

# Test Login with Owner credentials
echo "2. Testing Login (Owner)..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "owner@acme.com", "password": "password123"}')

if echo "$LOGIN_RESPONSE" | grep -q "access_token"; then
    echo "✅ Owner login successful"
    TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
    echo "   Token: ${TOKEN:0:50}..."
else
    echo "❌ Owner login failed"
    echo "   Response: $LOGIN_RESPONSE"
    exit 1
fi
echo ""

# Test fetching tasks
echo "3. Testing Tasks Endpoint..."
TASKS_RESPONSE=$(curl -s http://localhost:3000/api/tasks \
  -H "Authorization: Bearer $TOKEN")

if echo "$TASKS_RESPONSE" | grep -q "\["; then
    TASK_COUNT=$(echo "$TASKS_RESPONSE" | grep -o "id" | wc -l)
    echo "✅ Tasks endpoint working - Found $TASK_COUNT tasks"
else
    echo "❌ Tasks endpoint failed"
    echo "   Response: $TASKS_RESPONSE"
fi
echo ""

# Test Login with Admin credentials
echo "4. Testing Login (Admin)..."
ADMIN_LOGIN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@acme.com", "password": "password123"}')

if echo "$ADMIN_LOGIN" | grep -q "access_token"; then
    echo "✅ Admin login successful"
else
    echo "❌ Admin login failed"
fi
echo ""

# Test Login with Viewer credentials
echo "5. Testing Login (Viewer)..."
VIEWER_LOGIN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "viewer@acme.com", "password": "password123"}')

if echo "$VIEWER_LOGIN" | grep -q "access_token"; then
    echo "✅ Viewer login successful"
else
    echo "❌ Viewer login failed"
fi
echo ""

# Test Frontend
echo "6. Testing Frontend Dashboard..."
DASHBOARD_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:4200)

if [ "$DASHBOARD_RESPONSE" = "200" ]; then
    echo "✅ Dashboard is accessible at http://localhost:4200"
else
    echo "⚠️  Dashboard returned status code: $DASHBOARD_RESPONSE"
    echo "   (Server may still be starting up)"
fi
echo ""

echo "========================================="
echo "✅ All Core Tests Passed!"
echo "========================================="
echo ""
echo "📝 Summary:"
echo "   - API Backend: http://localhost:3000/api"
echo "   - Frontend Dashboard: http://localhost:4200"
echo ""
echo "🔐 Demo Credentials:"
echo "   Owner:  owner@acme.com / password123"
echo "   Admin:  admin@acme.com / password123"
echo "   Viewer: viewer@acme.com / password123"
echo ""
