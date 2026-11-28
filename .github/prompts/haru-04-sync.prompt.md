---
description: Thêm đăng nhập và đồng bộ tiến độ web/native với Supabase khi phạm vi đã được duyệt.
---

# P04 — Tài khoản và đồng bộ

Đọc [AGENTS.md](../../AGENTS.md), [kiến trúc](../../docs/architecture.md), D04 trong [lộ trình](../../docs/roadmap.md) và [ma trận kiểm thử](../../docs/quality.md).

Xác minh yêu cầu đồng bộ và phương thức đăng nhập đã chốt. Nếu thiếu quyết định ảnh hưởng dữ liệu trên thiết bị dùng chung, hỏi trước khi thay đổi luồng. Triển khai Supabase Auth cho hai client, xử lý redirect theo từng nền tảng, migration có unique key và RLS, adapter dùng danh tính của người đăng nhập và RPC import khách theo quy tắc hợp nhất. Giữ dữ liệu tài khoản tách khỏi chế độ khách. Thử trong môi trường local hoặc staging được chỉ định.

Kiểm tra khách, hai tài khoản khác nhau, retry, đổi tài khoản và đồng bộ qua web, iOS, Android. Cập nhật cấu hình mẫu với tên biến thay cho secret, ghi migration và các tình huống khôi phục. Cập nhật trạng thái trước P05.
