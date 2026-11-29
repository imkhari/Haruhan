# ADR 0001: Stack web, mobile và phân ranh giới ứng dụng Haru

- **Trạng thái:** Đã cập nhật (mục Backend & Lưu trữ được thay thế bởi [ADR 0002](0002-postgresql-api.md))
- **Ngày:** 2026-11-29

## Bối cảnh

Haru cần chạy mượt trên trình duyệt desktop/mobile và ứng dụng native iOS/Android bằng tiếng Việt, giữ logic học tiếng Hàn dùng chung và nhất quán hành vi trên mọi nền tảng.

## Quyết định

| Thành phần | Lựa chọn |
|---|---|
| Web responsive | React, Vite, React Router, Tailwind CSS (`apps/web`) |
| Mobile native | React Native, Expo, Expo Router (`apps/mobile`) |
| Nghiệp vụ học & Port dùng chung | Package TypeScript `@haru/learning` độc lập hoàn toàn với UI và lưu trữ |
| Nội dung & Asset Hangeul | Package `@haru/content` kiểm tra schema bằng Zod và tạo bundle tĩnh |
| Backend & Dữ liệu | Chuyển sang `apps/api` (Node.js/TypeScript + PostgreSQL thuần); xem [ADR 0002](0002-postgresql-api.md). Không dùng Supabase, IndexedDB hoặc `expo-sqlite`. |

## Hệ quả

- Hai app Web và Mobile giữ nguyên quy tắc phụ thuộc một chiều vào `@haru/learning` và `@haru/content`.
- Mọi thao tác tiến độ và cài đặt học tập đi qua port `ProgressRepository` và `PreferencesRepository`, nối tại composition root của từng app tới Backend API qua HTTP.
