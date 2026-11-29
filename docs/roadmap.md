# Lộ trình triển khai và bàn giao

| Giai đoạn | Đầu ra | Trạng thái | Prompt |
| --- | --- | --- | --- |
| P00 | Phạm vi MVP, stack web/mobile/backend và quyết định theo mốc | Hoàn tất phần lập kế hoạch ngày 29/11/2026 | [P00 Khởi động](../.github/prompts/haru-00-kickoff.prompt.md) |
| P01 | pnpm workspace, khung React web và Expo iOS/Android, Supabase local, CI nền | Đã triển khai, còn kiểm tra iOS Simulator và Docker | [P01 Nền tảng](../.github/prompts/haru-01-foundation.prompt.md) |
| P02 | Catalog dùng chung, màn học Hangeul và phát âm trên hai app | Đã triển khai, bài đầu chờ duyệt | [P02 Hangeul](../.github/prompts/haru-02-hangeul.prompt.md) |
| P03 | Quiz, lưu tiến độ khách và nghiệm thu MVP trên web/iOS/Android | Đã triển khai với bản xem trước; còn kiểm tra iOS Simulator, VoiceOver/TalkBack và thiết bị thật | [P03 Luyện tập](../.github/prompts/haru-03-practice.prompt.md) |
| P04 | Supabase Auth và đồng bộ tiến độ giữa web/mobile | Đã triển khai local; còn nghiệm thu Google và iOS | [P04 Đồng bộ](../.github/prompts/haru-04-sync.prompt.md) |
| P05 | Preview web, build thử nghiệm iOS/Android và kiểm tra thiết bị thật | Preview riêng tư và cấu hình build đã có. Chờ staging, ký iOS và kiểm thử máy thật. | [P05 Phát hành](../.github/prompts/haru-05-release.prompt.md) |

## Kết quả P00

- **Người dùng xác nhận:** React JS cho web, React Native cho mobile, PostgreSQL và Supabase. Việc chọn backend được giao cho agent.
- **Quyết định kỹ thuật:** Vite + React Router cho web, Expo + Expo Router cho mobile, pnpm workspace và Supabase làm backend. [ADR stack](adr/0001-web-stack.md)
- **Giả định cho triển khai:** Người Việt mới học, bài đầu nhận diện ㅏ, ㅓ, ㅗ, ㅜ, phiên học ngắn, học ngay với tiến độ theo thiết bị. Luồng MVP có trên web responsive, iOS và Android. Chi tiết trong [đặc tả](product.md) và [ma trận nghiệm thu](quality.md).
- **Bàn giao:** Đã cập nhật đặc tả, kiến trúc, tiêu chí nghiệm thu và prompt. P01 bắt đầu từ hai app shell, cấu hình Supabase local và một lõi dùng chung. Trạng thái này là kết quả lập kế hoạch. Kiểm tra build và thiết bị thuộc P01 trở đi.

## Kết quả P01

- **Workspace:** Node 22.23.3, pnpm 11.25.0, React 19.3.0 và Expo SDK 58. Web và mobile dùng chung package `@haru/learning`. Bài mẫu đánh dấu rõ trên cả hai app.
- **Đã kiểm tra:** cài từ bản sạch với frozen lockfile, ESLint, TypeScript strict, 2 unit test, Vite production build, tương thích Expo SDK và xuất bundle iOS/Android. Web đã chạy ba màn, route lỗi và kiểm tra bố cục quanh các độ rộng 360, 768 và 1440 px. Android emulator đã chạy trang chủ, lộ trình, bài mẫu, quay lại và đường dẫn bài lỗi.
- **Supabase local:** bản cấu hình chạy thử với native runtime trong thư mục tạm. PostgreSQL trả phiên bản 17.12 và Auth health trả HTTP 200. Lệnh Docker mặc định chưa chạy được trên máy này vì Docker daemon không sẵn sàng.
- **Còn kiểm tra:** iOS đã xuất bundle. Máy hiện chỉ có Xcode Command Line Tools nên chưa mở iOS Simulator. Kết quả dùng thiết bị thật thuộc giai đoạn phát hành.
- **Bàn giao:** [README](../README.md#chạy-local) có lệnh chạy. P02 thay dữ liệu bài mẫu bằng catalog có schema, duyệt nội dung và bổ sung phát âm.

## Kết quả P02

- **Catalog và UI:** schema kiểm tra nguồn, ID, slug, thứ tự, đáp án và credit. Web và Expo có lộ trình, mở theo slug và chọn ký tự để xem ví dụ, phiên âm và mô tả. Bài đầu có hai câu hỏi dữ liệu cho P03.
- **Audio:** đã tìm và tích hợp âm tiết 아 có ghi công CC BY-SA 4.0 trong bản xem trước. ㅓ có âm thử kỹ thuật, còn ㅗ và ㅜ hiển thị thông báo chưa có bản ghi. Nguồn cho các âm còn thiếu và các điểm cần kiểm tra nằm trong [tài liệu nội dung](content.md).
- **Đã kiểm tra:** lint, typecheck, 9 unit test, build web và bundle iOS/Android. Web đã thử bàn phím, route lỗi, phát bản ghi, chuyển ký tự/rời màn và thông báo audio lỗi. Android emulator đã thử lộ trình, đổi ký tự, phát âm thử và slug sai. Bản production không chứa ID bài draft hoặc hai audio của bản xem trước.
- **Còn kiểm tra:** bài và audio chờ xác nhận duyệt trước khi xuất bản. iOS Simulator, VoiceOver và TalkBack còn cần kiểm tra với môi trường phù hợp.

## Kết quả P03

- **Quiz và tiến độ dùng chung:** bổ sung `evaluateLessonQuiz`, `computeLearningPath`, `createGetLearningPath`, `createSubmitLessonQuiz` và port `ProgressRepository` trong `@haru/learning`. Giao diện web và mobile có quiz nhận diện, kiểm tra chọn đủ đáp án, giải thích tiếng Việt, thử lại, giữ phản hồi và cho thử lưu lại khi lỗi, cập nhật tiến độ và CTA **Bắt đầu học** / **Tiếp tục học** / **Xem lộ trình**.
- **Lưu trữ thiết bị:** adapter web dùng IndexedDB (`haru_learning`) và adapter mobile dùng `expo-sqlite` (`haru_learning.db`) với khóa duy nhất và giao dịch giữ thời điểm hoàn thành đầu tiên khi ghi lặp hoặc đồng thời.
- **Đã kiểm tra:** lint, typecheck, 19 unit test (catalog, quiz, catalog rỗng, bài đã gỡ, bài tiếp theo, ghi lặp/đồng thời và lỗi lưu cho cả IndexedDB và SQLite), Playwright 12 test trên Chromium và WebKit (luồng học → quiz → lỗi lưu/retry → hoàn thành → reload → nộp lại, responsive 360/768/1440 px, thao tác bàn phím, 404 slug, axe WCAG 2.2 AA và build production với catalog kiểm thử riêng), `check:expo`, bundle iOS/Android và Android emulator `Medium_Phone` qua Expo Go (học, quiz sai/làm lại/đúng, về lộ trình `1/1`, nút Back Android, `am force-stop` và mở lại app giữ nguyên tiến độ SQLite).
- **Sửa sau rà soát:** quiz khóa đáp án khi nộp và khóa làm lại khi lưu lại. IndexedDB mở lại được sau lỗi đồng bộ tạm thời. Test production dùng catalog riêng có cả bài published và bài draft. Đã chạy lại lint, typecheck, unit test, Playwright, build web và xuất bundle native sau sửa.
- **Còn kiểm tra:** bài đầu tiên (`nguyen-am-co-ban`) vẫn ở trạng thái `draft` chờ duyệt nội dung và audio ([D01, D02](#quyết-định-cần-xác-nhận-theo-thời-điểm)); iOS Simulator (máy chỉ có Xcode Command Line Tools, chưa có `simctl`), VoiceOver/TalkBack thực tế và kiểm tra trên thiết bị thật.
- **Bàn giao:** MVP-01–05 đạt trên web và Android emulator với bản xem trước. Nếu ưu tiên tài khoản và đồng bộ giữa các thiết bị, tiếp tục [P04](../.github/prompts/haru-04-sync.prompt.md); nếu hoãn P04, chốt duyệt nội dung bài đầu (D01, D02) rồi chuyển sang [P05](../.github/prompts/haru-05-release.prompt.md).

## Kết quả P04

- Đã thêm màn tài khoản web/Expo, email OTP, Google OAuth dùng PKCE, migration RLS và RPC nhập tiến độ khách. Tài khoản và khách dùng các kho dữ liệu riêng. Khi đổi phiên, app tạo lại trạng thái lộ trình và quiz theo tài khoản mới.
- Đã kiểm tra OTP trên web với hai tài khoản, xác nhận hoặc hủy nhập, tải lại và đăng xuất. Android emulator đăng nhập cùng tài khoản, hiển thị tiến độ đã nhập từ web và khôi phục phiên sau khi mở lại app. Test Supabase local xác minh từ chối khách, cô lập tài khoản, nhập lại, giữ thời điểm sớm nhất và rollback payload lỗi.
- Lint, typecheck, 19 unit test, 12 Playwright, build web, kiểm tra dependency Expo và bundle iOS/Android đều đạt. Google đã kiểm tra tạo URL PKCE S256 và hai đường dẫn callback. Luồng Google đầy đủ cần staging có Google provider được cấu hình. Chưa chạy iOS Simulator hoặc migration cloud.
- [Cấu hình local/staging, migration và cách khôi phục](account-sync.md). Tiếp tục [P05](../.github/prompts/haru-05-release.prompt.md) cho nghiệm thu và phát hành.

## Kết quả P05

- **Web:** [preview HTTPS riêng tư](https://haruhan-p05-preview.caringoffer4096.chatgpt.site) đã triển khai trên Sites. Cổng đăng nhập đã xác minh. Kiểm tra nội dung sau đăng nhập còn chờ quyền truy cập. Chromium và WebKit đã mở, tải lại route trực tiếp và thử trang lỗi trên artifact phục vụ tĩnh ở local. Catalog hiện chưa có bài published.
- **Kiểm tra tự động:** lint, typecheck, 19 unit test, 12 Playwright, Expo dependency check, build web và bundle iOS/Android đều đạt.
- **Phát hành:** [quy trình P05](release.md) có cấu hình build nội bộ, điều kiện staging, cách nghiệm thu và rollback. Các việc cần điều kiện bên ngoài và thứ tự thực hiện nằm trong [bảng ưu tiên](next-priorities.md).

## Quyết định cần xác nhận theo thời điểm

| Mã | Cần chốt | Tạm dùng | Hỏi người dùng khi |
| --- | --- | --- | --- |
| D01 | Lộ trình chi tiết và người duyệt chuyên môn tiếng Hàn | Người Việt mới học, lesson fixture nhận diện ㅏ, ㅓ, ㅗ, ㅜ | Khi duyệt và phát hành bài đầu |
| D02 | Nguồn audio và quyền phân phối trên cả web/native | Chỉ phát bản ghi đã duyệt, hiển thị trạng thái thiếu audio | Trước khi thêm audio vào bản phát hành |
| D04 | Phương thức đăng nhập và việc nhập tiến độ khách | Google và email OTP. Chỉ nhập sau xác nhận, giữ bản khách. | Đã xác nhận ngày 29/11/2026 |
| D05 | Hosting, ngân sách, tên miền, tài khoản cửa hàng và phạm vi offline | Preview web và build native nội bộ; đánh giá PWA riêng | Trước P05 |

Ghi lựa chọn và ngày xác nhận vào bảng hoặc ADR liên quan. Khi bàn giao, bổ sung file hoặc link PR, lệnh đã chạy, thiết bị đã kiểm tra, việc còn lại và giai đoạn tiếp theo.

## Skills theo đầu việc

| Khi làm việc | Mở skill |
| --- | --- |
| Thêm hoặc sửa route, use case, port hoặc adapter | [haru-clean-feature](../.github/skills/haru-clean-feature/SKILL.md) |
| Soạn, duyệt hoặc tích hợp bài, câu hỏi hoặc audio | [haru-hangeul-content](../.github/skills/haru-hangeul-content/SKILL.md) |
| Kiểm tra web responsive, app native, a11y và luồng học | [haru-responsive-qa](../.github/skills/haru-responsive-qa/SKILL.md) |

GitHub Copilot nhận diện các skill trong `.github/skills` trên bề mặt có hỗ trợ. Với Codex và agent khác, mở file skill được liên kết ở trên nếu môi trường không tự nạp thư mục GitHub. [Cấu hình skills trong GitHub Copilot](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills)
