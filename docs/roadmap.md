# Lộ trình Haru và quyết định mở

## Kiến trúc hiện hành

Từ ngày 2026-11-29, Haru dừng hoàn toàn chuỗi P04/P05 cũ (Supabase, IndexedDB offline-local và `expo-sqlite`) và chuyển sang mô hình **Online-first với Backend API riêng (`apps/api`) và PostgreSQL thuần**.

## Trạng thái các bước

| Giai đoạn | Phạm vi | Trạng thái |
|---|---|---|
| Bước 1 | Backend API (`apps/api`) + PostgreSQL thuần (`users`, `sessions`, `lesson_progress`, `learning_preferences`), dọn gói cũ và dựng App Shell mới + Study-first Dashboard cho Web/Mobile | Hoàn thành |
| Bước 2 | Bảy nhóm nhập môn Hangeul, bảng chữ cái tương tác trên Web/Expo và duyệt nội dung, audio (D01/D02) | Đã duyệt xuất bản 7/7 bài (Tuan Khai · 2026-11-29); 40 chữ cái Hangeul và âm tiết CV đồng bộ bằng macOS Yuna (.m4a), 3 mẫu patchim/quy tắc (`각`, `간`, `좋다`) giữ bản ghi CC BY-SA 4.0 |
| Bước 3 | Mở rộng `Từ vựng TOPIK I` (`/vocab` với 18 từ & phát âm) và `Ôn tập` (`/review` SRS) trên PostgreSQL qua `@haru/api-client` | Hoàn thành và đã xuất bản 18/18 từ vựng |
| Bước 4 | Giáo trình `Tiếng Hàn tổng hợp` (`/textbook/:volume`, `/textbook/:volume/:unitSlug` kèm Flashcard, Trắc nghiệm, Gõ từ, Luyện nghe, đồng bộ `★ Thêm cả bài vào ôn tập`) và `Ngữ pháp` (`/grammar`) với Bài 1–3 Sơ cấp 1 (36 từ, 6 điểm ngữ pháp) | Đã hoàn thiện Quyển 1 Bài 1–3 + `/grammar` trên Web, Mobile và PostgreSQL (`003_textbook_and_grammar.sql`) |
| Bước 5 | Mở rộng các bài còn lại của Quyển 1–6, bổ sung `Tra từ điển` (`/dictionary`) và thay bộ âm thanh cục bộ macOS Yuna bằng bản thu/Cloud TTS chính thức trước phát hành công khai | Kế hoạch |

## Bảng quyết định mở và giả định

| Mã | Nội dung | Hiện trạng / Giả định | Thời điểm chốt |
|---|---|---|---|
| D01 | Duyệt nội dung, bảng chữ cái và ví dụ cho các bài Hangeul và từ vựng TOPIK I (`status: "published"`) | Đã duyệt 7/7 bài Hangeul và 18/18 từ vựng (`reviewer: "Tuan Khai (Haru Team)"`, `reviewedOn: "2026-11-29"`). Test production trống vẫn dùng fixture `--e2e-published` | Đã chốt cho MVP |
| D02 | Nguồn audio phát âm chính thức và ghi công tác giả/giấy phép | Toàn bộ 40 chữ cái Hangeul, các âm tiết CV tương ứng và 18 từ vựng TOPIK I đồng bộ dùng 1 giọng macOS `Yuna (ko_KR)` (39 + 18 tệp `.m4a`); 3 mẫu `각`, `간`, `좋다` giữ bản ghi CC BY-SA 4.0 của HappyMidnight (`ko-gak.mp3`, `ko-gan.mp3`, `ko-jota.mp3`). Khi bật Google Cloud Billing hoặc thu âm riêng, chạy `synthesize-hangeul.mjs` / `synthesize-vocab.mjs` để thay trước khi phân phối công khai | Tạm chốt đồng nhất macOS Yuna cho MVP nội bộ; chốt nguồn thương mại trước khi phát hành store |
| D06 (Giả định) | Cho phép học thử bằng **guest session trên server (`POST /auth/guest`)** rồi nâng cấp lên tài khoản email/mật khẩu (`POST /auth/register`) | Người mới học được ngay không vấp tường đăng nhập; khi nâng cấp giữ nguyên tiến độ/cài đặt cùng `user_id` trong PostgreSQL. Có thể đảo ngược nếu đổi sang bắt buộc đăng nhập trước | Khi rà soát luồng onboarding |

## Bảng skill sử dụng

| Công việc | Skill |
|---|---|
| Domain, port/adapter, ranh giới Clean Architecture | `.github/skills/haru-clean-feature/SKILL.md` |
| Nội dung Hangeul, fixture preview/published và audio | `.github/skills/haru-hangeul-content/SKILL.md` |
| Web responsive, Playwright và WCAG 2.2 AA | `.github/skills/haru-responsive-qa/SKILL.md` |
