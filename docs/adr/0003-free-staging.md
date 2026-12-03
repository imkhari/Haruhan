# ADR 0003: Staging không phát sinh chi phí

- Trạng thái: Chấp thuận hướng triển khai bởi người dùng, 2026-12-03; đã triển khai và kiểm tra Web/API/database online ngày 2026-12-03; xem docs/staging.md.

## Quyết định

Web dùng Cloudflare Workers Static Assets Free với workers.dev; API giữ Fastify trên Render Free; dữ liệu học dùng PostgreSQL Neon Free. Không chuyển sang D1, không đổi hợp đồng lưu trữ trong ADR 0002. Quyết định cập nhật lựa chọn trước đó giữ backend local sau khi người dùng yêu cầu triển khai bộ ba dịch vụ miễn phí.

Không nhập thẻ, không nâng cấp plan, không mua domain; xác minh từng tài khoản chỉ có Free trước khi tạo tài nguyên. Render phải không có payment method để khi vượt bandwidth/build quota dịch vụ bị dừng thay vì tính phí. Neon phải giữ Free; nếu không xác minh được gói và giới hạn thì chưa tạo database.

## Triển khai

`deploy/render.staging.yaml` là cấu hình có thể review: một API Free, không disk/worker/database Render, không auto-deploy; repo phải chứa các thay đổi được triển khai. Migration chạy riêng lên database staging mới trước khi đưa API phục vụ; không dùng pre-deploy job có phí trên Render Free. Không chạy migration từ mọi instance API.

Web build với URL API thật bằng `VITE_API_URL`; CORS chỉ cho phép origin Cloudflare của Haru. URL API là thông tin công khai, database URL và AUTH_SECRET chỉ ở backend.

## Hệ quả

Chấp nhận API cold start, database tự ngủ, giới hạn tài nguyên và gián đoạn khi hết quota. Staging không có SLA. Dùng subdomain miễn phí thay vì domain mua mới. Thư reset mật khẩu và các gate release khác cần được xác minh riêng; deploy không đồng nghĩa sẵn sàng phát hành công khai.
