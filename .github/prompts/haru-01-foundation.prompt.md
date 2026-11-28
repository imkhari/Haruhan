---
description: Khởi tạo workspace React web, Expo mobile, Supabase local và CI cho Haru.
---

# P01 — Nền tảng

Đọc [AGENTS.md](../../AGENTS.md), [kiến trúc](../../docs/architecture.md), [ADR stack](../../docs/adr/0001-web-stack.md), [UI/UX](../../docs/ux.md) và [kiểm thử](../../docs/quality.md).

Trong repo hiện tại, tạo pnpm workspace giữ bộ docs và prompt. Tạo `apps/web` với React, Vite, React Router, Tailwind và `apps/mobile` với React Native, Expo, Expo Router. Dùng TypeScript strict. Khóa Node, pnpm, Expo SDK và phiên bản React tương thích. Tạo package `learning` với một export thuần được cả hai app dùng để xác minh bundling và ranh giới import. Khung trang chủ, lộ trình và bài học có trạng thái mẫu rõ ràng, đường lui khi không tìm thấy bài, tokens và accessibility cơ bản.

Khởi tạo Supabase local và hướng dẫn migration, env mẫu cho từng client và cấu hình bỏ qua env thật. Lõi học và app shell chạy được trước khi có cloud credentials. Dùng Vitest và GitHub Actions theo ma trận. Cập nhật README bằng lệnh chạy thực tế.

Từ checkout sạch, kiểm tra install, lint, typecheck, unit, build web, khởi động Supabase local và Expo trên nền tảng có công cụ. Ghi bằng chứng riêng cho web, iOS, Android và phần thiếu môi trường. P02 bổ sung nội dung học.
