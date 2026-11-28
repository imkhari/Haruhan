# Kiểm thử và nghiệm thu

## Lệnh dự kiến từ P01

Tạo script workspace cho `pnpm lint`, `pnpm typecheck`, `pnpm test` và `pnpm build` cho web. Ghi lệnh chạy Expo cho iOS/Android, kiểm tra Expo SDK và chạy Supabase local. Commit lockfile và khai báo Node/pnpm. GitHub Actions cài frozen lockfile, chạy lint, typecheck cả workspace, Vitest cho lõi và production build web. Thêm smoke check native theo hạ tầng sẵn có và ghi kết quả simulator/emulator riêng. Bổ sung Playwright từ P03 với browser dependencies và báo cáo khi lỗi.

| Giai đoạn | Kiểm tra nghiệm thu |
| --- | --- |
| P01 | Cài từ checkout sạch, build web, khởi động Expo và định tuyến ba màn trên cả hai app. Kiểm tra import boundaries và Supabase local. Ghi rõ kết quả trên từng nền tảng. |
| P02 | Schema từ chối ID/slug trùng, đáp án lỗi, credit vắng. Hai client chỉ đóng gói nội dung published. Kiểm tra mở bài, thiếu audio, lỗi phát, chuyển màn và tương tác truy cập. |
| P03 | Unit cho quiz, catalog rỗng, bài đã gỡ và bài tiếp theo. Kiểm tra lưu lặp và lỗi lưu với hai adapter. Playwright kiểm tra học → quiz → hoàn thành → reload → tiếp tục. Chạy cùng kịch bản native trên iOS và Android, gồm đóng rồi mở lại. |
| P04 nếu thực hiện | Kiểm thử RLS với khách và hai tài khoản. Kiểm tra luồng đăng nhập từng nền tảng, retry import, đổi tài khoản, đăng xuất và đồng bộ giữa web/native. |
| P05 | Kiểm tra web production/HTTPS và URL trực tiếp. Kiểm tra build native trên iPhone/Android thật. Nếu PWA được duyệt, kiểm tra manifest, cache public, fallback và cập nhật. |

## Thiết bị và UI

- Web kiểm tra Chromium và WebKit ở 360, 768 và 1440 CSS px. Chạy axe cho màn chính và kiểm tra thủ công focus, tên truy cập, tương phản và thao tác bàn phím theo mục tiêu WCAG 2.2 AA. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- Native kiểm tra trên iOS và Android, gồm VoiceOver/TalkBack, safe area, cỡ chữ hệ thống, quay lại, audio và persistence khi khởi động lại.
- Trước phát hành, phân biệt rõ kết quả trên máy thật với giả lập. Che thông tin tài khoản và loại dữ liệu thử khỏi môi trường phát hành.
