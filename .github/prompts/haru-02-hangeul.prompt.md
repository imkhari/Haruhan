---
description: Xây màn học Hangeul với nội dung được kiểm tra, ký tự, phát âm và lộ trình.
---

# P02 — Học Hangeul

Đọc [AGENTS.md](../../AGENTS.md), [hợp đồng nội dung](../../docs/content.md), [kiến trúc](../../docs/architecture.md) và [UI/UX](../../docs/ux.md). Dùng [skill nội dung](../skills/haru-hangeul-content/SKILL.md).

Triển khai schema và adapter nội dung, lọc published, sắp thứ tự và truy xuất theo slug. Dựng màn Hangeul với mục tiêu, ký tự, giải thích, nút nghe và trạng thái lỗi/fallback. Thêm nội dung được phân công và ghi credit. Dùng fixture riêng để kiểm tra trong lúc chờ duyệt. Công khai bài sau khi xác nhận nội dung và quyền audio.

Kiểm tra schema với dữ liệu sai, deep link và 404, keyboard/focus và audio trên lần chọn liên tiếp. Báo rõ tình trạng duyệt và liên kết P03.
