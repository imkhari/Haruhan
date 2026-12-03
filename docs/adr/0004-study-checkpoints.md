# ADR 0004: Điểm tiếp tục học và trạng thái đã xem ngữ pháp

- Trạng thái: triển khai local theo yêu cầu người dùng, 2026-12-03; chưa deploy.
- Giữ kiến trúc Online-first của ADR 0002 và hạ tầng Free của ADR 0003.

## Dữ liệu độc lập

Migration `004_study_checkpoints.sql` thêm `study_checkpoints` và `grammar_views`, đều tham chiếu user với ON DELETE CASCADE. Không sửa migration 001–003 và không backfill lịch sử chưa từng ghi. Tiến độ hoàn thành và trạng thái thuộc từ hiện có giữ nguyên.

Checkpoint có module (`hangeul`/`textbook`), ID bài, schemaVersion 1, mode, intent (`studying`/`completed`) và tối đa bảy vị trí theo mode. Mỗi vị trí có itemId ổn định, ordinal để dự phòng, seed xáo trộn, hướng thẻ và bộ lọc khi thích hợp. Không nhận URL, user_id, timestamp client, đáp án đang gõ hoặc một khối React state tùy ý. Zod kiểm tra request ở API và response ở HTTP client; server kiểm tra quan hệ bài–mục và giới hạn ordinal.

- Checkpoint chỉ cho biết vị trí/configuration, không chứng minh đã học/thuộc/hoàn thành các mode có vị trí mặc định.
- `grammar_views` là xác nhận đã xem, không phải thành thạo ngữ pháp.
- Hoàn thành bài giáo trình vẫn là tự xác nhận của người học, không yêu cầu thuộc 100% hoặc đạt mọi mode.
- Intent completed chỉ chọn gợi ý bài tiếp theo. Chủ động quay lại thao tác học sẽ lưu intent studying mà không xóa completion hoặc đổi completed_at.

## Thứ tự, xung đột và mất response

Server cấp updated_at, revision theo checkpoint và activity_order từ sequence. Thẻ Trang chủ ưu tiên bản được server ghi gần nhất, không dùng đồng hồ client để suy đoán thứ tự ngoài đời giữa các thiết bị. Mỗi checkpoint có CAS trên revision, ghi trong transaction khóa user để tuần tự hóa cả hai lần insert đầu. Mutation UUID lặp của bản hiện tại trả lại cùng bản, không tăng revision/thời gian. Replay cũ sau một bản khác bị từ chối bởi CAS.

Writer thuần trong @haru/learning tuần tự hóa/coalesce các vị trí đang chờ của cùng bài, tồn tại trong bộ nhớ provider theo phiên và qua điều hướng. Ghi lỗi dừng writer; học tiếp chỉ cập nhật đề xuất trong bộ nhớ, không tự retry hoặc lưu offline. Nút thử lại đọc server trước: cùng mutation thì đối chiếu bản đã commit; revision khác cần chọn tải vị trí mới hoặc chủ động lưu đề xuất hiện tại. CAS vẫn kiểm tra lại nếu có cạnh tranh tiếp.

Không cam kết flush khi tắt app. Pending hoặc lỗi chưa được server xác nhận không được gọi là đã đồng bộ. Đổi user/token tạo scope mới, dừng đề xuất chưa gửi và bỏ phản hồi UI cũ; HTTP client của scope giữ token đã chụp, không gửi đề xuất cũ bằng token người dùng mới. Phản hồi 401 được đối chiếu token trước khi đăng xuất.

## Khôi phục và nội dung

Dùng ID để tìm lại trước; ordinal chỉ chọn mục hợp lệ gần nhất khi ID đã mất. Deck được tạo lại từ catalog + seed + bộ lọc. Bộ lọc `unknown` gồm cả từ chưa đánh dấu và từ Chưa thuộc. Nếu rỗng thì trở về tất cả từ và giải thích. Flashcard luôn quay về mặt trước. Ngữ pháp trở lại mẫu đã chọn. Luyện tập trở lại câu hiện tại chưa chấm: điểm phiên và đáp án gõ không khôi phục sau đóng màn/app; UI ghi rõ giới hạn. Trong cùng lượt mở màn, chuyển mode giữ câu trả lời/phản hồi trong bộ nhớ.

Hangeul lưu chữ hoặc vùng quiz, không thay cơ chế nộp đủ mới chấm và lưu hoàn thành. Không tự phát audio khi khôi phục. Bảng chữ cái/thư viện ngữ pháp chỉ để tra cứu không tự cập nhật điểm học.

API production chỉ chấp nhận bài published; local/test có fixture tương ứng. Checkpoint không mở đường tới nội dung bị ẩn. Đọc latest dùng index user/activity, giới hạn 64 candidate metadata để bỏ bản không còn hợp lệ; danh sách tối đa 256 checkpoint, không tải toàn bộ từ hoặc lịch sử đáp án cho thẻ Trang chủ.

## Hệ quả

Cần chạy migration trước khi bật bản mới; UI cũ có thể chạy cùng schema mới. Không rollback bằng cách xóa bảng dữ liệu học. Không đổi provider, không thêm dịch vụ hoặc phí. Chưa thêm lịch sử attempt/điểm, bookmark hoặc offline sync. Xác minh native trên thiết bị thật là bước QA riêng.
