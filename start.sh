#!/bin/bash

echo ""
echo "╔═══════════════════════════════════════╗"
echo "║     Aon GPT Portable Server           ║"
echo "╚═══════════════════════════════════════╝"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found!"
    echo ""
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js detected: $(node --version)"
echo "🚀 Starting Aon GPT..."
echo ""

node server.js
