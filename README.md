# Rindi Healthy – Ginger Shot

Ứng dụng bán và tùy biến ginger shot, gồm Next.js 16, Express, TypeScript và
MongoDB. Toàn bộ dữ liệu runtime được lưu tại MongoDB local; MongoDB Compass là
giao diện để xem và quản lý dữ liệu.

```text
healthy.rindishop.com.vn/
├── frontend/          # Next.js UI và API proxy
├── backend/           # Express API, repositories và MongoDB scripts
└── scripts/           # kiểm tra dịch vụ local
```

## Chạy local với MongoDB Compass

Yêu cầu Node.js 22.13+ và MongoDB service đang chạy ở
`127.0.0.1:27017`.

```bash
npm install
npm run install:apps
npm run mongo:check
npm run db:local:setup
npm run dev
```

Backend và frontend dùng `node_modules` riêng để cách cài/deploy từng thư mục
trên VPS không bị npm hoist các executable (`tsc`, `next`) lên thư mục gốc.

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5001`
- MongoDB Compass connection:
  `mongodb://127.0.0.1:27017/healthy?directConnection=true`
- Database hiển thị trong Compass: `healthy`

`npm run dev` nạp `backend/.env.local`; profile này dùng
`DATA_STORE=mongodb`, không còn chạy memory store. Memory repository chỉ còn
được dùng cô lập trong unit test.

## Di chuyển dữ liệu local cũ

Repository có script ETL idempotent để đồng bộ tất cả collection từ instance cũ
`127.0.0.1:27018/healthy` sang Compass/local MongoDB
`127.0.0.1:27017/healthy`:

```bash
npm run db:local:provision
npm run db:local:migrate
npm run db:local:seed
npm run db:validate
```

Script migration chỉ upsert, không xóa target, từ chối ghi sang host/cổng khác
`127.0.0.1:27017`, và đối chiếu số document sau khi chạy.

User lưu address ngay trong document `User`; đơn hàng lưu items, totals và
trạng thái thanh toán ngay trong một document `Order`. Thiết kế này giữ các
thao tác quan trọng atomic trên MongoDB standalone mà không cần replica set.
Các collection quan hệ cũ vẫn được ETL giữ lại để không thất thoát dữ liệu.

## Lệnh database và kiểm tra

```bash
npm run db:provision       # tạo/cập nhật collections, validators và indexes
npm run db:seed            # upsert catalog, review và mã giảm giá mẫu
npm run db:validate        # ping và kiểm tra collection/index bắt buộc
npm run test:mongodb       # integration test trên healthy_test
npm run check              # typecheck, lint, unit tests và build
```

Mongo integration test chỉ được phép xóa database có hậu tố `_test`.
Ảnh sản phẩm tải từ trang quản trị nằm tại `backend/uploads/products` và không
được lưu trong MongoDB.

## Biến môi trường

- Local backend: `backend/.env.local`
- Backend mặc định/start: `backend/.env`
- Frontend: `frontend/.env.local`
- Mẫu an toàn: các file `.env*.example`

Không commit file env thật. `DATABASE_URL` local chuẩn:

```dotenv
DATA_STORE=mongodb
DATABASE_URL="mongodb://127.0.0.1:27017/healthy?directConnection=true"
```
