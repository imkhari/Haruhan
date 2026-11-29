# Lộ trình Haru và quyết định mở

## Kiến trúc hiện hành

Từ ngày 2026-11-29, Haru dừng hoàn toàn chuỗi P04/P05 cũ (Supabase, IndexedDB offline-local và `expo-sqlite`) và chuyển sang mô hình **Online-first với Backend API riêng (`apps/api`) và PostgreSQL thuần**.

## Trạng thái các bước

| Giai đoạn | Phạm vi | Trạng thái |
|---|---|---|
| Bước 1 | Backend API (`apps/api`) + PostgreSQL thuần (`users`, `sessions`, `lesson_progress`, `learning_preferences`), dọn gói cũ và dựng App Shell mới + Study-first Dashboard cho Web/Mobile | Đang hoàn thiện và kiểm chứng |
| Bước 2 | Bảy nhóm nhập môn Hangeul, bảng chữ cái tương tác trên Web/Expo và duyệt nội dung, audio (D01/D02) | Đã có bản xem trước, chờ duyệt phát hành |
| Bước 3 | Mở rộng `Từ vựng TOPIK I` (`/vocab`), `Ngữ pháp` (`/grammar`), `Ôn tập` (`/review`) và `Tra từ điển` (`/dictionary`) trên PostgreSQL | Kế hoạch |

## Bảng quyết định mở và giả định

| Mã | Nội dung | Hiện trạng / Giả định | Thời điểm chốt |
|---|---|---|---|
| D01 | Duyệt nội dung, bảng chữ cái và ví dụ cho các bài Hangeul bản chính thức (`status: "published"`) | Cả bảy bài giữ `draft` trong catalog chính. Test production dùng fixture `e2e-published` | Trước khi mở bản học chính thức |
| D02 | Nguồn audio phát âm chính thức và ghi công tác giả/giấy phép | Sáu bản ghi của HappyMidnight có nguồn CC BY-SA 4.0 đã đối chiếu, với `ko-a.mp3` dùng ở hai bài. `haru-test-tone.wav` là âm thử dành cho fixture. Chờ người duyệt audio trước khi phát hành | Trước khi xuất bản bài |
| D06 (Giả định) | Cho phép học thử bằng **guest session trên server (`POST /auth/guest`)** rồi nâng cấp lên tài khoản email/mật khẩu (`POST /auth/register`) | Người mới học được ngay không vấp tường đăng nhập; khi nâng cấp giữ nguyên tiến độ/cài đặt cùng `user_id` trong PostgreSQL. Có thể đảo ngược nếu đổi sang bắt buộc đăng nhập trước | Khi rà soát luồng onboarding |

## Bảng skill sử dụng

| Công việc | Skill |
|---|---|
| Domain, port/adapter, ranh giới Clean Architecture | `.github/skills/haru-clean-feature/SKILL.md` |
| Nội dung Hangeul, fixture preview/published và audio | `.github/skills/haru-hangeul-content/SKILL.md` |
| Web responsive, Playwright và WCAG 2.2 AA | `.github/skills/haru-responsive-qa/SKILL.md` |
