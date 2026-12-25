#!/bin/bash
# ─── Deploy healthy.rindishop.com.vn ───
# Chạy trên VPS tại root dự án: bash deploy.sh

set -euo pipefail

APP_DIR="/www/wwwroot/web-rindishop/healthy.rindishop.com.vn"

echo "═══════════════════════════════════════════"
echo "  Deploy: healthy.rindishop.com.vn"
echo "═══════════════════════════════════════════"

# 1. Di chuyển vào thư mục dự án và kiểm tra cấu hình sớm
cd "$APP_DIR"
echo "📁 Thư mục: $APP_DIR"

if [ ! -f "backend/.env" ]; then
    echo "❌ Thiếu backend/.env. Tạo từ backend/.env.example và điền cấu hình production trước khi deploy."
    exit 1
fi
if [ ! -f "frontend/.env" ]; then
    echo "❌ Thiếu frontend/.env. Tạo từ frontend/.env.example trước khi build."
    exit 1
fi

# 2. Cài dependencies và build backend
echo ""
echo "📦 Cài đặt backend dependencies..."
cd backend
npm ci
chmod -R +x node_modules/.bin
echo "🔧 Build backend..."
npm run build
cd ..

# 3. Cài dependencies và build frontend (Next.js)
echo ""
echo "📦 Cài đặt frontend dependencies..."
cd frontend
npm ci
chmod -R +x node_modules/.bin
echo "🔧 Build frontend..."
npm run build
cd ..

# 4. Khởi động hoặc reload PM2 từ thư mục gốc (ecosystem.config.cjs)
echo ""
echo "🚀 Khởi động/reload PM2..."
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save

# 6. Kiểm tra health
echo ""
echo "🏥 Kiểm tra health..."
sleep 3
curl -sf http://127.0.0.1:5001/api/health && echo "" || echo "⚠️  Backend chưa sẵn sàng"
curl -sf -o /dev/null -w "Frontend status: %{http_code}\n" http://127.0.0.1:3001 || echo "⚠️  Frontend chưa sẵn sàng"

echo ""
echo "✅ Deploy healthy.rindishop.com.vn hoàn tất!"
echo "   Backend:  http://127.0.0.1:5001"
echo "   Frontend: http://127.0.0.1:3001"
echo "═══════════════════════════════════════════"
