# Ginger Spark Frontend

Ứng dụng giao diện độc lập dùng Next.js App Router, React 19, React Three Fiber, GSAP và Zustand.

```text
frontend/
├── app/          # routes và global styles
├── components/   # UI, 3D, giỏ hàng, checkout, admin và các section
├── data/         # catalog dùng để render giao diện
├── features/     # logic domain phía client
├── lib/          # auth, pricing, validation và format
├── public/       # ảnh tĩnh đã tối ưu
├── stores/       # Zustand stores
├── tests/        # Vitest unit tests
└── types/        # TypeScript contracts
```

Từ thư mục gốc dự án:

```bash
npm install
cp frontend/.env.example frontend/.env.local
npm run dev:frontend
```

Frontend chạy tại `http://localhost:3000`. Next chuyển tiếp `/api/*` tới `API_INTERNAL_URL`; mặc định là `http://127.0.0.1:5001`. Trên Docker Compose có thể dùng `API_INTERNAL_URL=http://backend:5001`.

Production build xuất artifact standalone trong `.next/standalone`. Đặt `NEXT_PUBLIC_SITE_URL=https://healthy.rindishop.com.vn` ngay từ lúc build để canonical URL, Open Graph, robots và sitemap dùng đúng tên miền.

```bash
npm run typecheck:frontend
npm run lint:frontend
npm run test:frontend
npm run build:frontend
```
