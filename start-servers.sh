#!/bin/bash

echo "================================================"
echo "  Starting Secure Task Management System"
echo "================================================"
echo ""
echo "This script will start both backend and frontend servers"
echo ""

# Kill any existing processes on the ports
echo "🧹 Cleaning up existing processes..."
lsof -ti:3000 | xargs kill -9 2>/dev/null || true
lsof -ti:4200 | xargs kill -9 2>/dev/null || true
sleep 2

# Start API server
echo ""
echo "🚀 Starting Backend API on port 3000..."
cd "$(dirname "$0")"
NX_DAEMON=false nx serve api --prod > api-server.log 2>&1 &
API_PID=$!
echo "   API Server PID: $API_PID"
echo "   Logs: api-server.log"

# Wait for API to start
echo "   Waiting for API to start..."
for i in {1..30}; do
    if curl -s http://localhost:3000/api > /dev/null 2>&1; then
        echo "   ✅ API Server is running at http://localhost:3000/api"
        break
    fi
    sleep 1
    if [ $i -eq 30 ]; then
        echo "   ❌ API Server failed to start within 30 seconds"
        echo "   Check api-server.log for details"
        exit 1
    fi
done

# Start Dashboard
echo ""
echo "🚀 Starting Frontend Dashboard on port 4200..."
nx serve dashboard > dashboard-server.log 2>&1 &
DASHBOARD_PID=$!
echo "   Dashboard Server PID: $DASHBOARD_PID"
echo "   Logs: dashboard-server.log"

# Wait for Dashboard to start
echo "   Waiting for Dashboard to start..."
for i in {1..60}; do
    if curl -s http://localhost:4200 > /dev/null 2>&1; then
        echo "   ✅ Dashboard is running at http://localhost:4200"
        break
    fi
    sleep 1
    if [ $i -eq 60 ]; then
        echo "   ⚠️  Dashboard taking longer than expected"
        echo "   Check dashboard-server.log for details"
    fi
done

echo ""
echo "================================================"
echo "  ✅ SERVERS ARE RUNNING"
echo "================================================"
echo ""
echo "📝 Access the application:"
echo "   🔗 Frontend: http://localhost:4200"
echo "   🔗 Backend API: http://localhost:3000/api"
echo ""
echo "🔐 Demo Credentials:"
echo "   Owner:  owner@acme.com / password123"
echo "   Admin:  admin@acme.com / password123"
echo "   Viewer: viewer@acme.com / password123"
echo ""
echo "📊 Server Process IDs:"
echo "   API: $API_PID"
echo "   Dashboard: $DASHBOARD_PID"
echo ""
echo "To stop servers:"
echo "   kill $API_PID $DASHBOARD_PID"
echo ""
echo "Or use: pkill -f 'nx serve'"
echo ""
echo "Logs are being written to:"
echo "   - api-server.log"
echo "   - dashboard-server.log"
echo ""
