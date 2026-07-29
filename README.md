# GINGER SPARK

Website thương mại điện tử ginger shot tiếng Việt, xây bằng Next.js App Router,
TypeScript strict, Tailwind CSS, React Three Fiber, GSAP, Zustand, React Hook
Form, Zod, Prisma và PostgreSQL.

## Điểm nổi bật

- Hero chai 3D procedural với bốn giai đoạn cuộn, parallax, fallback CSS và
  chế độ giảm chuyển động.
- Phòng pha 5 bước: chọn nền, chỉnh vị, thêm nguyên liệu, chọn gói/lịch giao và
  cá nhân hóa nhãn.
- Quiz 3 câu đề xuất nhanh công thức.
- Giỏ hàng lưu bằng `localStorage`, đổi số lượng, mã `GINGER10`, phí giao hàng
  và gói định kỳ giảm 8%.
- Checkout có validation ở client/server, chống double-submit và server tính
  lại toàn bộ giá.
- API sản phẩm, nguyên liệu, giá, giảm giá, tạo đơn và tra cứu đơn.
- Prisma schema PostgreSQL đầy đủ, seed 5 sản phẩm, 5 nguyên liệu, 5 công thức,
  5 đánh giá và mã ưu đãi.
- Adapter mock cho COD/chuyển khoản, email xác nhận và object storage.

## Chạy nhanh

Yêu cầu Node.js 22.13 trở lên.

```bash
npm install
cp .env.example .env
npm run dev
```

Website chạy tại `http://localhost:3000`.

Luồng demo không cần dịch vụ bên ngoài: catalog dùng repository dữ liệu mẫu và
đơn hàng dùng repository bộ nhớ, đồng thời được lưu cục bộ ở trình duyệt để
trang xác nhận vẫn hiển thị sau điều hướng.

## PostgreSQL và Prisma

Khởi tạo database PostgreSQL, sửa `DATABASE_URL` trong `.env`, sau đó:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

`PrismaOrderRepository` minh họa transaction duy nhất tạo Order, OrderItem và
Payment. Có thể chuyển dependency injection từ `DemoOrderRepository` sang
repository Prisma mà không thay đổi component React hoặc business logic giá.

## Kiểm tra chất lượng

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Các test bao phủ tính giá, giảm giá, checkout validation, mã đơn, recipe
snapshot và thao tác giỏ hàng.

## Kiến trúc

- `app/`: route, page và route handler.
- `components/`: UI, 3D, cart, checkout, customizer và section.
- `data/`: nguồn dữ liệu mẫu duy nhất.
- `features/`: domain function thuần cho cart/order.
- `lib/`: pricing, validation, HTTP response và utility.
- `server/repositories`: data-access interface và adapter.
- `server/services`: business workflow độc lập React.
- `server/adapters`: payment, email và object storage mock.
- `stores/`: Zustand state cục bộ có persist.
- `prisma/`: schema, migration và seed.

Tiền được lưu và tính bằng số nguyên theo đơn vị đồng; component giao diện không
truy cập Prisma trực tiếp và server không tin tổng tiền gửi từ client.
