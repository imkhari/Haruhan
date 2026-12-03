# Staging với ngân sách 0 đồng

Trạng thái đã xác minh ngày 2026-12-03: Web Cloudflare Free, API Render Free và PostgreSQL Neon Free đã chạy online. Không thêm thẻ, nâng cấp gói hoặc bật tính phí vượt hạn mức.

- Web: https://haru-staging-web.letuankhai-hk.workers.dev
- API: https://haru-staging-api.onrender.com (`/health`, `/live`)
- Mã triển khai: `ca014ef` trên nhánh `dev`; Render deployment `dep-dc8lfmmtlv9c73d9vo7g`, Cloudflare version `5cfd3e20-3a62-4d31-a281-92e686d566ac`.
- Database: project Haru, branch `haru-staging` riêng (schema-only lúc tạo), PostgreSQL 18, database `neondb`. Đã áp dụng schema tương đương migration 001–003 trong một transaction qua SQL Editor và ghi nhận vào `schema_migrations`; sau backup/restore đã áp dụng migration 004. Không nhập dữ liệu local.
- Render: service `haru-staging-api`, Node 22.23.3, Free, không có thẻ; auto-deploy Off. DATABASE_URL và AUTH_SECRET chỉ đặt trong environment server.

Nếu dịch vụ yêu cầu trả phí, dừng tại bước đó. Khi hết quota, chấp nhận tạm ngừng dịch vụ; không tự nâng cấp.

## Web Cloudflare Free

Build từ thư mục gốc với `VITE_API_URL=https://haru-staging-api.onrender.com pnpm build`. Giá trị này công khai và chỉ chứa URL API, không chứa khóa. Static hosting không có Vite proxy `/api`; phải chỉ định URL API hoạt động thật. Cấu hình Worker chỉ phục vụ tài nguyên tĩnh ở `deploy/wrangler.web.jsonc`, hỗ trợ deep link. Deploy thủ công bằng `pnpm dlx wrangler@4.170.0 deploy --config deploy/wrangler.web.jsonc`; không tự deploy khi push. Wrangler đăng nhập OAuth với phạm vi account:read, user:read, workers_scripts:write và offline_access đã được người dùng xác nhận, không có billing:write. Dashboard upload chỉ nhận 1.000 file nên phải dùng CLI cho 2.336 asset (22,8 MiB). Dùng subdomain miễn phí workers.dev; không mua domain.

Sau build chạy `node scripts/check-cloudflare-web.mjs` để kiểm tra giới hạn 20.000 file và 25 MiB mỗi file của Cloudflare Free. Lệnh này chỉ kiểm tra, không deploy. Không bật Workers Paid, R2, dịch vụ có thanh toán theo mức dùng hoặc overage. Khi đạt giới hạn, chấp nhận dịch vụ ngừng phục vụ thay vì tự nâng cấp.

## API và PostgreSQL

Giữ Fastify + PostgreSQL theo ADR 0002. API vẫn chạy Fastify trên Render, kết nối Neon bằng TLS. Hai dịch vụ đã được xác minh gói Free trước khi tạo tài nguyên. Render Free có cold start, giới hạn giờ và điều kiện băng thông; database Render Free hết hạn nên không dùng làm kho dữ liệu lâu dài. Neon project Haru đang Free; branch staging riêng `haru-staging` đã tạo. Xem ADR 0003.

Biến API: `NODE_ENV=production`, `DATABASE_URL`, `AUTH_SECRET` ngẫu nhiên tối thiểu 32 ký tự, `CORS_ORIGINS=https://haru-staging-web.letuankhai-hk.workers.dev`, `PORT` do host cung cấp. Không commit giá trị thật. Production từ chối origin HTTP, wildcard, đường dẫn và secret mẫu.

Chạy `pnpm db:migrate` một lần ở bước release trước khi khởi động instance; migration có advisory lock và transaction từng file. API không tự migration khi khởi động. Lệnh chạy hiện tại: `pnpm --filter @haru/api start` (tsx và các workspace packages phải hiện diện trong image/runtime). Không dùng riêng thư mục `dist` như artifact chạy độc lập khi chưa đóng gói các import và tài nguyên catalog.

`GET /live` kiểm tra tiến trình, `GET /health` kiểm tra kết nối PostgreSQL; health lỗi trả 503. Pool giới hạn 5 kết nối, thời gian chờ kết nối 10 giây.

## Email và release

Email hỗ trợ do chủ dự án cung cấp: letuankhai.hk@gmail.com. Email này chưa được dùng làm danh tính gửi thư tự động. Chưa cấu hình nhà cung cấp email hoặc gửi thư thật. Quên mật khẩu qua email và giám sát vẫn còn mở. Đổi mật khẩu, thu hồi phiên, xóa tài khoản và sao lưu/khôi phục đã được kiểm chứng; xem release-validation.md về phạm vi kiểm thử. Không coi cấu hình hosting là bản hoàn chỉnh sẵn sàng phát hành.

## Render và Neon

Cấu hình API tại `deploy/render.staging.yaml`. Trong dashboard nhập đúng build/start command và giữ gói Free, auto-deploy Off. Chưa có migration tự động ở startup: chạy `pnpm db:migrate` từ máy local với DATABASE_URL của database staging mới (lấy trong dashboard, không gửi vào chat), rồi kiểm tra `/health` trước khi build Web. Không dùng database local hay production có sẵn để thử.

Neon project `Haru` dùng Free, PostgreSQL 18, branch riêng `haru-staging`, database `neondb`; không nhập dữ liệu người dùng local. Chỉ sử dụng connection string có TLS, đặt bằng secret phía server; không commit.

Rollback API chọn deployment trước trong Render; rollback Web chọn version trước trong Cloudflare. Không tự rollback schema phá hủy dữ liệu; sao lưu trước migration và khôi phục vào database khác để xác minh trước khi đổi kết nối.

## Bằng chứng kiểm tra

- Local: lint, typecheck, 58/58 Vitest (có PostgreSQL), build API và build Web đạt. Máy local Node 24.22.3 có cảnh báo engine; Render dùng Node 22.23.3 theo repo. Test support Playwright đạt trên Chromium và WebKit. Chưa chạy lại toàn bộ E2E/Expo trong lượt deploy này.
- API online: health/live, origin CORS, tạo hai phiên khách thử nghiệm, lưu/đọc lại tiến độ và cài đặt, cô lập dữ liệu giữa các phiên, đăng xuất đạt. Token thử nghiệm không ghi vào repo/log.
- Web online: tạo guest, mở bài Nguyên âm cơ bản, thử nút audio, quiz sai → retry → 3/3 → lưu hoàn thành; reload deep link vẫn nhận hoàn thành. Lộ trình hiển thị 1/7 (14%) và bài kế tiếp. Ẩn phiên âm + tốc độ 0.8x được giữ qua reload. Có dữ liệu khách thử nghiệm trên staging.
- Audio đã đóng gói và nút phát hoạt động không hiện lỗi trong lượt thử; chưa thay thế kiểm tra nghe trên từng thiết bị hoặc toàn bộ catalog.

Bước tiếp theo: hoàn thiện các gate release trong phần Email và release, kiểm tra đầy đủ theo `docs/quality.md`, rồi mới đánh giá phát hành chính thức. Staging này độc lập với API/database local và có cold start Render khoảng 50 giây hoặc hơn sau thời gian không dùng.


## Cập nhật chuẩn bị release ngày 2026-12-03

- Nhánh dev đã push tới ca014ef (gồm0f654c5 về tài khoản). API/Web đã deploy thành công từ ca014ef, kiểm tra tài khoản staging đạt và tài khoản thử đã xóa.
- Đã backup Neon thật vào file local quyền600, khôi phục nguyên archive trên PostgreSQL18.7 riêng, đối chiếu hash/số hàng tất cả bảng và thử004 trên bản khôi phục thành công. Sau đó đã áp dụng migration004 lên staging. Dữ liệu/schema001–003 giữ nguyên.
- Đã thêm công cụ/runbook sao lưu, kiểm thử mất mạng giữ câu trả lời. Điện thoại thật được bỏ qua theo yêu cầu chủ dự án vì thiết bị hỏng.
- Build Web với API staging đạt giới hạn Cloudflare Free. Đã deploy Web sau khi API Live; kiểm tra UI online giữ bố cục cũ và có trạng thái lưu vị trí học. Theo dõi kết quả tại [release-validation.md](release-validation.md).
- Có sự cố Render đưa connection string vào AX output dù ô đang che; file secret tạm đã được xóa, không đưa secret vào repo. Cần thay database credential trước khi nhận dữ liệu thật.


## Cập nhật phiên khách và giao diện

Đã deploy `b0e3699` lên API Render Free (`dep-dc8p46etlv9c73djotcg`) và Web Cloudflare (`c4ed8948-0030-4725-a548-87d646304d4b`). Migration005 được backup/restore kiểm chứng rồi mới áp dụng. API smoke và UI online Chromium/WebKit đạt; chi tiết tại release-validation.md. Không bật yêu cầu đăng nhập trong màn học. Tài khoản/guest API và dữ liệu đã có giữ nguyên. Không phát hành binary Expo trong lượt deploy Web/API này.
