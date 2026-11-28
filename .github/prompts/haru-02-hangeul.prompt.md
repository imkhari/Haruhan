---
description: Xây màn học Hangeul với nội dung được kiểm tra, ký tự, phát âm và lộ trình trên web và mobile.
---

# P02 — Học Hangeul

Đọc [AGENTS.md](../../AGENTS.md), [hợp đồng nội dung](../../docs/content.md), [kiến trúc](../../docs/architecture.md) và [UI/UX](../../docs/ux.md). Dùng [skill nội dung](../skills/haru-hangeul-content/SKILL.md).

Triển khai schema và đầu ra catalog published dùng chung trong packages/content, sắp thứ tự và truy xuất theo slug. Mỗi app nối adapter của mình với cùng schema. Dựng màn Hangeul với mục tiêu, ký tự, giải thích, nút nghe và trạng thái lỗi/fallback trên cả hai app. Dùng API audio browser và Expo Audio theo nền tảng. Thêm nội dung được phân công và ghi credit. Dùng fixture riêng để kiểm tra trong lúc chờ duyệt. Công khai bài sau khi xác nhận nội dung và quyền audio.

Kiểm tra schema với dữ liệu sai, deep link và 404, bàn phím và focus trên web, trình đọc màn hình trên native và audio khi chọn liên tiếp hoặc rời màn. Báo rõ tình trạng duyệt và liên kết P03.
