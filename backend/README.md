# Rindi Healthy Backend

Express API dùng TypeScript, Zod và MongoDB Node.js driver chính thức. Runtime
local kết nối trực tiếp `127.0.0.1:27017/healthy`; MongoDB Compass dùng cùng
connection string để xem dữ liệu.

## Chạy

```bash
npm run mongo:check
npm run db:local:setup
npm run dev:backend
```

- `GET /api/health`: liveness
- `GET /api/ready`: ping MongoDB, trả `503` khi database chưa sẵn sàng
- `POST /api/admin/uploads/product-image`: tải ảnh sản phẩm tối đa theo
  `UPLOAD_MAX_BYTES`

## Data model

- `User`: hồ sơ và address embedded trong một document.
- `Order`: items, totals, trạng thái đơn/thanh toán embedded trong một
  document; order code và idempotency key có unique index.
- `Product`, `Ingredient`, `Recipe`, `DiscountCode`, `Review`: các
  collection catalog độc lập.
- Validators và indexes được quản lý bởi `database/provision.ts`.

Các thao tác cập nhật hồ sơ và đơn hàng là single-document atomic, tương thích
MongoDB standalone. Không cần Prisma, SQL migration hay MongoDB replica set.

## Lệnh

```bash
npm run db:provision
npm run db:seed
npm run db:validate
npm run db:migrate:local
npm run test:mongodb
npm run typecheck
npm run lint
```

Integration test mặc định dùng
`mongodb://127.0.0.1:27017/healthy_test?directConnection=true` và có guard bắt
buộc hậu tố `_test` trước khi xóa dữ liệu.

Không commit `.env`. Session cookie là HttpOnly; API không trả token đăng nhập
trong JSON. Phone và email được bảo vệ bằng unique indexes ở MongoDB.
