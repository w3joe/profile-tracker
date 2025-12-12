#!/bin/bash

# Load environment variables from .env and start Netlify Dev
# This script ensures Supabase credentials are properly loaded

echo "🚀 Starting Profile Tracker with Netlify Dev..."
echo "📝 Loading environment variables from .env file..."

# Export environment variables from .env file
export $(grep -v '^#' .env | xargs)

# Start Netlify Dev
npx netlify dev

