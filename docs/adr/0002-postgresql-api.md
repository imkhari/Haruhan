# ADR 0002: Chuyển sang kiến trúc Online-first với Backend API riêng & PostgreSQL thuần

- **Trạng thái:** Chấp thuận
- **Ngày:** 2026-11-29
- **Thay thế phần lưu trữ của:** [ADR 0001](0001-web-stack.md)

## Bối cảnh

Phiên bản trước dùng Supabase kèm lưu trữ offline cục bộ (`IndexedDB` trên Web và `expo-sqlite` trên Mobile) và gói `@haru/account`. Dự án quyết định dừng hoàn toàn chuỗi P04/P05 cũ và chuyển sang mô hình **Online-first với PostgreSQL thuần làm nguồn chân lý duy nhất**, không đồng bộ hai chiều với cơ sở dữ liệu cục bộ.

## Quyết định

1. **Backend API riêng (`apps/api`):**
   - Dùng Node.js + TypeScript strict, Fastify (`@fastify/cors`), driver `pg` thuần với truy vấn tham số hóa (parameterized queries) và Zod validation tại toàn bộ ranh giới request/param.
   - Quản lý schema bằng SQL migration idempotent (`apps/api/migrations/*.sql`) qua lệnh `pnpm db:migrate` và bảng `schema_migrations`.
2. **Lược đồ PostgreSQL (`001_initial.sql`):**
   - `users` và `sessions`: hỗ trợ đăng ký/đăng nhập email + mật khẩu băm `scrypt` (`crypto.timingSafeEqual`) và phiên khách ẩn danh (`POST /auth/guest`) cấp token server được băm HMAC-SHA256 bằng `AUTH_SECRET`.
   - `lesson_progress`: khóa chính `(user_id, lesson_id)`, ghi bằng `INSERT ... ON CONFLICT (user_id, lesson_id) DO NOTHING` trong transaction PostgreSQL để luôn giữ lần hoàn thành đầu tiên.
   - `learning_preferences`: khóa chính `user_id`, lưu `show_romanization`, `audio_speed`, `text_scale`, `updated_at`.
3. **Biến môi trường & Bảo mật:**
   - `DATABASE_URL`, `AUTH_SECRET`, `PORT` chỉ đặt ở server (`apps/api`); tuyệt đối không lộ sang `apps/web` hoặc `apps/mobile`.
   - Client chỉ giữ session token opaque (`localStorage` trên web, `expo-secure-store` trên mobile) để xác thực Bearer; không lưu tiến độ hay cài đặt học tập ở DB cục bộ.
4. **Xử lý lỗi & Ngoại tuyến:**
   - Khi API hoặc PostgreSQL không khả dụng, UI Web và Mobile hiển thị thông báo rõ ràng kèm nút **Thử lại** thay vì âm thầm ghi dữ liệu giả ở thiết bị.

## Giả định có thể đảo ngược

- Client tự khởi tạo phiên khách từ server (`POST /auth/guest`) khi truy cập lần đầu để người học có thể học ngay, và cho phép nâng cấp phiên khách thành tài khoản (`POST /auth/register`) giữ nguyên toàn bộ `lesson_progress` và `learning_preferences`. Quyết định này có thể đảo ngược nếu sau này bắt buộc đăng nhập trước khi vào bài học.
