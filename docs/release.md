# P05 — Chuẩn bị phát hành Haru

## Web

Chạy `pnpm install --frozen-lockfile` rồi `pnpm build` từ gốc repo. Đầu ra nằm trong `apps/web/dist`. Build chỉ dùng bài có trạng thái `published`. Khi chưa có bài đã duyệt, lộ trình hiện thông báo đang chuẩn bị.

Bản build tạo trang vào trực tiếp cho `/learn`, `/account` và từng slug đã xuất bản. Cấu hình host để URL sạch phục vụ file index của thư mục và dùng `404.html` cho URL không tồn tại, hoặc bật SPA fallback tới `/index.html`. Asset thiếu cần trả lỗi. Kiểm tra mở trực tiếp và tải lại các URL, asset CSS/JS, điều hướng và màn lỗi, kể cả khi catalog rỗng.

[Preview P05](https://haruhan-p05-preview.caringoffer4096.chatgpt.site) dùng Codex Sites ở chế độ riêng tư và yêu cầu đăng nhập ChatGPT của chủ dự án. Khi dựng preview từ source repository của Sites, đặt đầu ra `apps/web/dist` vào thư mục `dist` ở gốc checkout Sites, sau đó đóng gói theo [manifest](../.openai/hosting.json). Trang web vẫn có thể dựng trên một host khác từ cùng output.

## Build mobile nội bộ

Cấu hình [profile preview](../apps/mobile/eas.json) để tạo APK Android và bản iOS phân phối nội bộ. Từ `apps/mobile`, dùng `eas build --profile preview --platform android` hoặc `eas build --profile preview --platform ios` sau khi đã liên kết app với dự án Expo/EAS. Hook EAS sinh catalog sau khi cài workspace. Chọn package Android và bundle identifier iOS trước build đầu tiên, rồi khai báo `HARU_ANDROID_PACKAGE` và `HARU_IOS_BUNDLE_ID` trong môi trường build. Giữ các ID ổn định sau khi tạo app trên cửa hàng.

Để phân phối iOS Ad Hoc, cần tài khoản Apple Developer, signing/provisioning và thiết bị đã đăng ký. Android cần signing cho bản dùng ngoài thử nghiệm local. Ghi lại commit SHA, version, link APK/IPA và thiết bị đã thử. Expo export kiểm tra bundle JS và asset trước khi tạo bản cài. [Phân phối nội bộ qua EAS](https://docs.expo.dev/tutorial/eas/internal-distribution-builds/)

## Staging và nghiệm thu

1. Duyệt ít nhất một bài Hangeul và audio sử dụng. Build lại và kiểm tra đường dẫn thật, phát âm, quiz, lưu và tải lại tiến độ.
2. Tạo hoặc chọn Supabase staging, áp dụng migration trong `supabase/migrations`, cấu hình OTP/SMTP, Google và redirect. Điền biến client lúc build theo [P04](account-sync.md). Kiểm tra tài khoản A, tài khoản B, đăng xuất, nhập theo xác nhận và phục hồi trên thiết bị khác.
3. Thử web trên Safari iPhone và Chrome Android. Với bản cài, kiểm tra Google callback, OTP, điều hướng trở lại, audio, phông chữ, VoiceOver/TalkBack và tiến độ sau khi đóng/mở lại. Ghi rõ phiên bản OS và thiết bị. [Ma trận kiểm thử](quality.md)
4. Sau khi nghiệm thu, xác nhận host/tên miền và kênh phát hành. Chọn PWA riêng nếu cần cài web hoặc học ngoại tuyến.

## Khôi phục

- **Web:** giữ artifact và SHA của bản đang chạy khi phát hành. Nếu có lỗi, triển khai lại bản đã nghiệm thu trước đó từ lịch sử host, kiểm tra trang chủ, deep link và trạng thái catalog.
- **Mobile:** tạm dừng rollout hoặc phát hành build sửa tạo từ commit ổn định với build number/version code mới. Giữ ID ứng dụng và cấu hình tương thích để dữ liệu cục bộ tiếp tục đọc được.
- **Supabase:** trước khi áp dụng migration cloud, xác nhận bản sao lưu và điểm khôi phục theo môi trường. Nếu lỗi chức năng đăng nhập hoặc đồng bộ, triển khai lại client ở chế độ khách hoặc sửa tiến bằng migration tương thích. Giữ bảng tiến độ để khôi phục khi bật lại.
