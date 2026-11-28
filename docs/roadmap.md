# Lộ trình triển khai và bàn giao

Mỗi prompt có mục tiêu, việc cần thực hiện và tiêu chí bàn giao. Dùng theo thứ tự. Giai đoạn có điều kiện được bỏ qua khi người dùng xác nhận ưu tiên khác. Ghi lý do vào cột trạng thái để phiên sau hiểu. P00 là bước chốt đề xuất với người dùng. Trạng thái hiện tại của toàn bộ app là chuẩn bị triển khai.

| Giai đoạn | Đầu ra | Trạng thái | Prompt |
| --- | --- | --- | --- |
| P00 | Chốt đối tượng, nội dung, thiết bị mục tiêu và phạm vi MVP | Chờ xác nhận | [P00 Khởi động](../.github/prompts/haru-00-kickoff.prompt.md) |
| P01 | Repo chạy local, CI nền, app shell responsive | Chưa triển khai | [P01 Nền tảng](../.github/prompts/haru-01-foundation.prompt.md) |
| P02 | Catalog, màn học Hangeul và phát âm | Chưa triển khai | [P02 Hangeul](../.github/prompts/haru-02-hangeul.prompt.md) |
| P03 | Quiz, lưu tiến độ khách và nghiệm thu MVP | Chưa triển khai | [P03 Luyện tập](../.github/prompts/haru-03-practice.prompt.md) |
| P04 | Tài khoản và đồng bộ tiến độ | Có điều kiện | [P04 Đồng bộ](../.github/prompts/haru-04-sync.prompt.md) |
| P05 | PWA, kiểm thử thiết bị và chuẩn bị phát hành | Chưa triển khai | [P05 Phát hành](../.github/prompts/haru-05-release.prompt.md) |

## Quyết định mở

| Mã | Cần chốt | Mặc định đề xuất | Khi cần câu trả lời |
| --- | --- | --- | --- |
| D01 | Đối tượng và mục tiêu bản đầu | Người Việt mới học, tập trung Hangeul | P00 |
| D02 | Nội dung đầu tiên, quyền sử dụng audio và người duyệt | Nội dung do Haru soạn; phát audio đã được duyệt quyền | Phạm vi ở P00, xác nhận trước xuất bản P02 |
| D03 | Phạm vi đa nền tảng | Web responsive, PWA ở P05; app store cần quyết định riêng | P00 |
| D04 | Tài khoản, đăng nhập và cách mang dữ liệu khách sang tài khoản | Học ngay, lưu theo trình duyệt; đồng bộ tùy nhu cầu | Nhu cầu ở P00, chi tiết trước P04 |
| D05 | Hosting, ngân sách, tên miền và phạm vi offline | Preview Vercel; cache tài nguyên public đã chọn | Trước P05 |

Khi đã có câu trả lời, ghi lựa chọn và ngày xác nhận vào bảng hoặc ADR liên quan. Nếu quyết định chưa tới hạn, tiếp tục phần có thể làm độc lập. Khi bàn giao, bổ sung cho giai đoạn một dòng gồm tóm tắt file thay đổi hoặc link PR, lệnh đã chạy, thiết bị đã kiểm tra, việc còn lại và giai đoạn được đề xuất tiếp theo.

## Skills theo đầu việc

| Khi làm việc | Mở skill |
| --- | --- |
| Thêm hoặc sửa route, use case, port hoặc adapter | [haru-clean-feature](../.github/skills/haru-clean-feature/SKILL.md) |
| Soạn, duyệt hoặc tích hợp dữ liệu bài, câu hỏi hoặc audio | [haru-hangeul-content](../.github/skills/haru-hangeul-content/SKILL.md) |
| Kiểm tra UI responsive, a11y và luồng học | [haru-responsive-qa](../.github/skills/haru-responsive-qa/SKILL.md) |

GitHub Copilot nhận diện các skill trong `.github/skills` trên bề mặt có hỗ trợ. Với Codex và agent khác, yêu cầu mở file skill được liên kết ở trên nếu môi trường không tự nạp thư mục GitHub. [Cấu hình skills trong GitHub Copilot](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills)
