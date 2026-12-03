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

## Tài khoản và kết nối (2026-12-03)

- `POST /auth/change-password` xác minh mật khẩu hiện tại, cập nhật scrypt trong transaction và thu hồi các phiên khác; giữ phiên hiện tại và dữ liệu học. Đăng nhập và thao tác bảo mật khóa hàng user để tuần tự hóa thay đổi credentials.
- `POST /auth/logout-others` thu hồi các phiên khác theo user_id xác thực. `POST /auth/delete-account` yêu cầu mật khẩu và chuỗi xác nhận `XÓA`, xóa user cùng dữ liệu phụ thuộc qua khóa ngoại CASCADE trong transaction. Endpoint có rate limit; không nhận user_id từ client.
- Phiên hết hạn/thu hồi chuyển sang đăng xuất, không tự tạo guest. Client lưu dấu `signed_out` trong kho token để giữ lựa chọn qua reload/khởi động lại; đây không phải lưu tiến độ offline.
- HTTP client dùng chung báo request chậm sau 8 giây, timeout 75 giây bao gồm đọc body, dùng AbortController và dọn timer. Không tự retry request ghi. Cài đặt và đáp án giữ trong bộ nhớ giao diện khi mạng lỗi; retry lưu quiz đọc lại tiến độ trước khi ghi để xử lý trường hợp response mất sau commit.
- Khôi phục mật khẩu qua email chưa triển khai vì chưa có domain/dịch vụ gửi. Không có reset token hay đường vòng xác thực.

## Tiếp tục học

Domain types, giải quyết ID/fallback, deck và chọn bài tiếp theo ở `packages/learning/src/domain/study.ts`; writer CAS/coalescing không phụ thuộc UI ở `application/study.ts`. `StudyRepository` được nối bởi `createHttpStudyRepository`. Hai app có StudyProvider trong scope danh tính/token, writer cache trong bộ nhớ qua điều hướng và hook theo dõi thay đổi ngữ nghĩa; không lưu tiến độ vào storage thiết bị.

API tách `apps/api/src/study-routes.ts` với `/study/resume`, `/study/checkpoints`, `/study/checkpoints/:module/:lessonId` và `/study/grammar/:unitId/:pointId`. Migration 004 tạo hai bảng mới cùng index/sequence. Đọc/ghi luôn theo user_id server, payload bounded/strict, item thuộc đúng bài, CAS và UUID idempotency. Xem [ADR 0004](adr/0004-study-checkpoints.md).


## Adapter từ điển

Bản local2026-12-03 tích hợp NIKL Hàn–Việt trên Web/Expo theo ADR0007. Tìm từ mục tiếng Hàn, kết quả theo nguồn, guest dùng được; key chỉ server. Không migration, không lưu tiến độ/lịch sử tra trên thiết bị. Phạm vi, kiểm tra và phần nối tiếp tại [dictionary-release.md](dictionary-release.md), hợp đồng tại [ADR0007](adr/0007-korean-dictionary.md). Chưa deploy staging lượt này.
