---
description: Chuẩn bị phát hành web, iOS và Android, đánh giá PWA nếu được duyệt.
---

# P05 — Chuẩn bị phát hành

Đọc [AGENTS.md](../../AGENTS.md), [ma trận](../../docs/quality.md), D05 trong [lộ trình](../../docs/roadmap.md) và [kiến trúc](../../docs/architecture.md). Dùng [skill responsive](../skills/haru-responsive-qa/SKILL.md).

Tạo preview web HTTPS theo host được chọn. Kiểm tra fallback SPA, URL bài mở trực tiếp và hành vi khi không tìm thấy bài. Tạo build iOS và Android cho thử nghiệm nội bộ theo tài khoản và môi trường được chỉ định. Viết quy trình cấu hình môi trường, phát hành và khôi phục khi bản có lỗi. Nếu PWA được duyệt, thêm manifest, icons, cache tài nguyên public đã chọn và fallback offline, rồi kiểm tra cập nhật.

Chạy suite và nghiệm thu trên thiết bị thật. Ghi bằng chứng riêng cho web/iOS/Android, giới hạn, bản preview và build thử nghiệm. Phát hành production hoặc gửi lên cửa hàng khi có đích và quyền triển khai.
