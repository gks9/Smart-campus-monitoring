#!/bin/bash
echo "🚀 Starting Smart Campus Monitoring System..."
echo

cd "$(dirname "$0")/.."

echo "📋 Checking Docker..."
if ! docker info >/dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop."
    exit 1
fi

echo "🔨 Building and starting services..."
docker-compose up -d --build

echo "⏳ Waiting for services to initialize..."
sleep 30

echo "📊 Checking service status..."
docker-compose ps

echo
echo "✅ System Started Successfully!"
echo
echo "🌐 Access Points:"
echo "├─ Dashboard:     http://localhost:8080"
echo "├─ Node-RED:      http://localhost:1880"
echo "├─ InfluxDB:      http://localhost:8086"
echo "└─ Grafana:       http://localhost:3000"
echo
echo "🔐 Credentials:"
echo "├─ InfluxDB: admin/campus123"
echo "└─ Grafana:  admin/admin"
echo

# Open dashboard in browser
read -p "Open dashboard in browser? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    open http://localhost:8080
    open http://localhost:1880
fi
