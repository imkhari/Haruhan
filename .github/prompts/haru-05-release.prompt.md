---
description: Hoàn thiện PWA và kiểm chứng Haru trên trình duyệt và thiết bị trước phát hành.
---

# P05 — PWA và phát hành

Đọc [AGENTS.md](../../AGENTS.md), [ma trận](../../docs/quality.md), D05 trong [lộ trình](../../docs/roadmap.md) và [kiến trúc](../../docs/architecture.md). Dùng [skill responsive](../skills/haru-responsive-qa/SKILL.md).

Thêm manifest, icons, service worker và fallback offline theo phạm vi đã duyệt. Chỉ cache tài nguyên công khai đã chọn, kiểm tra bản cập nhật và việc dọn cache cũ. Kiểm tra bản build production trên môi trường HTTPS đã được chỉ định. Viết quy trình preview, cấu hình biến môi trường, đối chiếu nội dung đã duyệt và rollback.

Chạy toàn bộ suite có sẵn và kiểm tra thiết bị thật theo ma trận. Ghi bằng chứng cài đặt, điểm giới hạn theo thiết bị, kết quả offline và rollback đã kiểm chứng. Báo các mục còn mở cùng đường dẫn bản preview nếu có. Phát hành production khi có đích và quyền triển khai.
