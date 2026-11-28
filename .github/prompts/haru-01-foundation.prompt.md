---
description: Khởi tạo Next.js, app shell responsive, ranh giới kiến trúc và CI cho Haru.
---

# P01 — Nền tảng

Đọc [AGENTS.md](../../AGENTS.md), [kiến trúc](../../docs/architecture.md), [ADR stack](../../docs/adr/0001-web-stack.md), [UI/UX](../../docs/ux.md) và [kiểm thử](../../docs/quality.md). Kiểm tra các quyết định P00 có ảnh hưởng trực tiếp đến giai đoạn này.

Khởi tạo Next.js App Router, TypeScript strict, Tailwind và pnpm trong repo hiện tại, giữ bộ docs và prompt. Chốt Node LTS, manager, lockfile và lệnh dev/build. Tạo app shell, tokens, route trang chủ/lộ trình/màn bài với scaffold có trạng thái rõ, app metadata và trang 404. Tạo ranh giới import, thiết lập Vitest và GitHub Actions theo ma trận. Cập nhật README với lệnh thực tế.

Chạy install, lint, typecheck, unit test và build. Mở route trên mobile/desktop. Bàn giao kết quả, sai lệch và trạng thái P01. P02 bổ sung nội dung học.
