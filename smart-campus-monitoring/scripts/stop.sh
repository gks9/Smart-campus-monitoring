#!/bin/bash
echo "🛑 Stopping Smart Campus Monitoring System..."
cd "$(dirname "$0")/.."
docker-compose down
echo "✅ System stopped successfully!"
