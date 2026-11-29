# Việc tiếp theo sau P05

| Ưu tiên | Việc cần làm | Còn thiếu | Khi nào coi là xong |
| --- | --- | --- | --- |
| P0 | Duyệt và phát hành bài Hangeul đầu tiên | Người duyệt chuyên môn, xác nhận audio được dùng. Hiện có bản ghi cho 아. Ba âm còn lại có thể hiển thị trạng thái thiếu bản ghi. | Có ít nhất một bài published. Deep link, quiz và tiến độ chạy trên bản phát hành. |
| P0 | Nghiệm thu P04 trên Supabase staging | Dự án staging, cấu hình SMTP/OTP, Google provider và danh sách redirect. | Migration áp dụng, Google và OTP chạy đầu cuối, thử hai tài khoản và đồng bộ web–mobile đạt. |
| P0 | Tạo bản mobile để thử nội bộ | Dự án Expo/EAS, ID ứng dụng, quyền ký Android/iOS và thiết bị iOS được đăng ký khi dùng Ad Hoc. | Có APK và bản iOS cài được, lưu link và commit tương ứng. |
| P0 | Nghiệm thu trên máy thật | iPhone, Android và bản staging có nội dung. | Kiểm tra audio, Google callback, VoiceOver/TalkBack, quiz, phục hồi phiên và tiến độ sau khi mở lại. |
| P0 khi lên cửa hàng | Quyền riêng tư và xóa tài khoản | Luồng yêu cầu xóa trong app và trang web cho Google Play, thông tin quyền riêng tư, đối chiếu điều kiện phương thức đăng nhập tương đương với Google trên iOS. | Nghiệm thu xóa tài khoản và dữ liệu liên quan. Đối chiếu [Apple App Review](https://developer.apple.com/app-store/review/guidelines/) và [Google Play User Data](https://support.google.com/googleplay/android-developer/answer/10144311). |
| P1 | Chốt phát hành và thao tác rollback | Host/tên miền public, kênh phân phối, icon/ảnh cửa hàng và cách hỗ trợ người dùng. | Có bản được duyệt, có người phụ trách và phục hồi được bản web ổn định. |
| P1 | Bổ sung nội dung Hangeul | Bản ghi đã xác minh cho 어, 오, 우 và nội dung nguyên âm/phụ âm tiếp theo. | Bài mới có nguồn, audio có ghi công, kiểm thử quiz và thứ tự lộ trình. |
| P2 | Xem xét PWA và học ngoại tuyến | Quyết định có cần cài web và phạm vi tài nguyên offline. | Nếu chọn làm, xác minh install, cache public, cập nhật và hành vi offline trên trình duyệt mục tiêu. |

P0 là việc chặn nghiệm thu hoặc phát hành. P1 chuẩn bị vận hành và mở rộng bài. P2 thực hiện khi nhu cầu đã rõ. Xem [quy trình P05](release.md).
