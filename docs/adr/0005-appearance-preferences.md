# ADR 0005: Cài đặt giao diện dùng chung

- Ngày: 2026-12-03
- Trạng thái: Chấp thuận theo yêu cầu người dùng bổ sung theme, font và màu nhấn cho Web/Expo.

## Quyết định

Mở rộng learning_preferences bằng migration005 với theme (light/dark/system), accent_color (cyan/blue/green/purple/pink/orange/red), interface_font (noto/itim/baloo). Defaults giữ giao diện hiện tại. Không đổi ID hoặc các bảng tiến độ. PostgreSQL tiếp tục là nguồn lưu duy nhất theo user_id; không thêm kho cài đặt local. Các trường mới optional ở input TypeScript để tương thích client cũ; chuẩn hóa response thiếu trường về mặc định. API PUT thiếu trường mới giữ giá trị đã lưu, có CHECK và Zod enum; giá trị sai bị từ chối.

Palette thuần tại @haru/learning. Web áp dụng CSS variables/data attributes; Expo đọc qua hook useUi để theme cập nhật các screen và Stack mà không remount phiên học. Chế độ system chỉ lưu lựa chọn system, mỗi thiết bị giải quyết màu theo hệ điều hành của chính nó. Lựa chọn chỉ áp dụng khi Lưu thành công, giữ draft khi lỗi. Màu ngữ nghĩa lỗi/thành công giữ riêng với accent.

Itim và Baloo 2 được đóng gói tự host cho Web (Fontsource), native TTF từ kho Google Fonts kèm giấy phép OFL. Chữ Hàn Web giữ Noto Sans KR, native dùng fallback hệ thống khi font Việt không có glyph. Không có API font/voice trả phí và không thay audio Yuna.

## Vận hành

Chạy migration005 trước API mới. Preview local đã áp dụng; không migrate/deploy staging tự động. Rollback UI/API không xóa các cột mới; client cũ vẫn dùng được. Trước deploy staging phải sao lưu và xác minh restore theo runbook hiện có.

## Mở rộng bảng màu theo phản hồi UI

Palette còn sinh paper, grid, decoration và sáu sắc độ bìa sách từ accent đã chọn. Web dùng CSS variables, Expo dùng cùng tokens cho nền và bìa. Nền ngoài Web chế độ sáng vẫn trắng; chỉ giấy và các surface liên quan có tint. Không đổi schema/payload. Giữ màu ngữ nghĩa lỗi/thành công độc lập.
