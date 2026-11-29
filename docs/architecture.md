# Kiến trúc Haru

## Cấu trúc monorepo

```text
apps/api/                # Backend Node/TypeScript + PostgreSQL thuần (Fastify, pg, Zod)
  migrations/            # SQL migrations idempotent cho PostgreSQL
apps/web/                # Web React + Vite + React Router + Tailwind CSS
apps/mobile/             # App Expo + React Native + Expo Router (iOS/Android)
packages/learning/       # Domain + Application use cases thuần TypeScript
packages/content/        # Nội dung Hangeul, Zod schema, asset audio và bundler
e2e/                     # Kiểm thử Playwright end-to-end với PostgreSQL thật
docs/                    # Tài liệu sản phẩm, UX, ADR, chất lượng và lộ trình
```

## Phân tách lớp (Clean Architecture)

- **`packages/learning`**: chứa hoàn toàn domain (`hangeul`, `practice`, `preferences`) và application use cases (`createLessonCatalog`, `createGetLearningPath`, `createSubmitLessonQuiz`, `createGetLearningPreferences`, `createUpdateLearningPreferences`) cùng các port `ProgressRepository` và `PreferencesRepository`. Gói này không nhập React, React Native, `fetch` hay driver PostgreSQL.
- **`apps/api`**: ranh giới backend duy nhất nói chuyện với PostgreSQL bằng `pg` parameterized queries. Thực thi xác thực Bearer session, cô lập dữ liệu theo `user_id` từ server, và khóa ghi lặp bài học bằng `INSERT ... ON CONFLICT (user_id, lesson_id) DO NOTHING` trong transaction PostgreSQL.
- **`apps/web` và `apps/mobile`**: tại composition root (`SessionProvider` → `PreferencesProvider` → `LearningProvider`), hai app nối `ProgressRepository` và `PreferencesRepository` tới adapter HTTP gọi `apps/api`. Dữ liệu học tập luôn đọc/ghi trực tiếp qua API tới PostgreSQL.

## Phiên học và tài khoản

- Lần truy cập đầu tiên chưa có token, client gọi `POST /auth/guest` để server tạo user khách + bản ghi `learning_preferences` mặc định + session token HMAC trong PostgreSQL.
- Khi người học đăng ký (`POST /auth/register`) trong khi đang giữ phiên khách hợp lệ, server nâng cấp chính `user_id` đó thành tài khoản email/mật khẩu (băm `scrypt`) và giữ nguyên toàn bộ tiến độ lẫn cài đặt.
- Đổi phiên (`login`, `logout`, `register`) tạo lại khóa phiên giao diện (`key={sessionKey}`) để ngăn rò rỉ dữ liệu bộ nhớ giữa User A và User B.
- Mất kết nối API/PostgreSQL không bao giờ ghi âm thầm vào IndexedDB hay SQLite; giao diện luôn hiện thông báo lỗi kèm nút **Thử lại**.
