---
description: Bổ sung quiz, IndexedDB, luồng tiếp tục học và kiểm thử nghiệm thu MVP.
---

# P03 — Luyện tập và tiến độ

Đọc [AGENTS.md](../../AGENTS.md), [tiêu chí MVP](../../docs/product.md), [kiến trúc](../../docs/architecture.md) và [kiểm thử](../../docs/quality.md). Dùng [skill tính năng](../skills/haru-clean-feature/SKILL.md) và [skill responsive](../skills/haru-responsive-qa/SKILL.md).

Xây quiz nhận diện cùng giải thích, retry và use case chấm. Khi đạt, lưu tiến độ khách bằng IndexedDB. Dùng transaction để ghi lặp an toàn. Khi lưu lỗi, cho thử lại và giữ phản hồi quiz. Dùng tiến độ đã lưu trên trang chủ và lộ trình để hiển thị đúng CTA sau tải lại.

Chạy unit và E2E trong ma trận, gồm trường hợp nộp lặp, bài đã gỡ khỏi catalog và luồng mobile. Đối chiếu MVP-01–05, ghi các mục chưa xác minh. Nếu P04 được ưu tiên, dùng prompt đồng bộ. Nếu P04 được hoãn, chuyển P05 sau khi MVP đủ điều kiện.
