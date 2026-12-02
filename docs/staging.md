# Staging với ngân sách 0 đồng

Trạng thái: người dùng đã cho phép triển khai Cloudflare Free + Render Free + Neon Free; đã đăng nhập Render/Neon và tạo branch Neon `haru-staging` (schema-only, Free). Đã áp dụng schema tương đương migration 001–003 trong một transaction qua SQL Editor của branch staging và ghi nhận vào schema_migrations. API chưa deploy; cấu hình Render Free đã chuẩn bị. Không thêm thẻ thanh toán, nâng cấp gói hoặc bật tự động tính phí. Nếu dịch vụ yêu cầu trả phí hoặc không xác minh được cơ chế ngăn phí, dừng tại bước đó.

## Web Cloudflare Free

Build từ thư mục gốc với `VITE_API_URL=https://<api-staging>` rồi `pnpm build`. Giá trị này công khai và chỉ chứa URL API, không chứa khóa. Static hosting không có Vite proxy `/api`; phải chỉ định URL API hoạt động thật. Cấu hình Worker chỉ phục vụ tài nguyên tĩnh ở `deploy/wrangler.web.jsonc`, hỗ trợ deep link. Chưa thêm lệnh tự động deploy hoặc dependency Wrangler trước khi chốt môi trường Cloudflare. Dùng subdomain miễn phí workers.dev; không mua domain.

Sau build chạy `node scripts/check-cloudflare-web.mjs` để kiểm tra giới hạn 20.000 file và 25 MiB mỗi file của Cloudflare Free. Lệnh này chỉ kiểm tra, không deploy. Không bật Workers Paid, R2, dịch vụ có thanh toán theo mức dùng hoặc overage. Khi đạt giới hạn, chấp nhận dịch vụ ngừng phục vụ thay vì tự nâng cấp.

## API và PostgreSQL

Giữ Fastify + PostgreSQL theo ADR 0002. API chưa chuyển sang Workers. Backend có thể chạy local trong khi chuẩn bị; local không phải staging online. Chỉ chọn backend/database Free sau khi xác minh tài khoản không thể phát sinh phí vượt hạn mức. Render Free có cold start, giới hạn giờ và điều kiện băng thông; database Render Free hết hạn nên không dùng làm kho dữ liệu lâu dài. Neon project Haru đang Free; branch staging riêng `haru-staging` đã tạo. Xem ADR 0003.

Biến API: `NODE_ENV=production`, `DATABASE_URL`, `AUTH_SECRET` ngẫu nhiên tối thiểu 32 ký tự, `CORS_ORIGINS=https://<web-staging>`, `PORT` do host cung cấp. Không commit giá trị thật. Production từ chối origin HTTP, wildcard, đường dẫn và secret mẫu.

Chạy `pnpm db:migrate` một lần ở bước release trước khi khởi động instance; migration có advisory lock và transaction từng file. API không tự migration khi khởi động. Lệnh chạy hiện tại: `pnpm --filter @haru/api start` (tsx và các workspace packages phải hiện diện trong image/runtime). Không dùng riêng thư mục `dist` như artifact chạy độc lập khi chưa đóng gói các import và tài nguyên catalog.

`GET /live` kiểm tra tiến trình, `GET /health` kiểm tra kết nối PostgreSQL; health lỗi trả 503. Pool giới hạn 5 kết nối, thời gian chờ kết nối 10 giây.

## Email và release

Email hỗ trợ do chủ dự án cung cấp: letuankhai.hk@gmail.com. Email này chưa được dùng làm danh tính gửi thư tự động. Chưa cấu hình nhà cung cấp email hoặc gửi thư thật. Luồng quên mật khẩu, xóa tài khoản, sao lưu/khôi phục, giám sát và kiểm thử release vẫn đang thực hiện. Không coi cấu hình hosting là bản hoàn chỉnh sẵn sàng phát hành.

## Render và Neon

Cấu hình API tại `deploy/render.staging.yaml`. Trong dashboard nhập đúng build/start command và giữ gói Free, auto-deploy Off. Chưa có migration tự động ở startup: chạy `pnpm db:migrate` từ máy local với DATABASE_URL của database staging mới (lấy trong dashboard, không gửi vào chat), rồi kiểm tra `/health` trước khi build Web. Không dùng database local hay production có sẵn để thử.

Neon project `Haru` dùng Free, PostgreSQL 18, branch riêng `haru-staging`, database `neondb`; không nhập dữ liệu người dùng local. Chỉ sử dụng connection string có TLS, đặt bằng secret phía server; không commit.

Rollback API chọn deployment trước trong Render; rollback Web chọn version trước trong Cloudflare. Không tự rollback schema phá hủy dữ liệu; sao lưu trước migration và khôi phục vào database khác để xác minh trước khi đổi kết nối.
