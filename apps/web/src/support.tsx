import { Link } from 'react-router'

export function SupportPage() {
  return (
    <section className="page-content" aria-labelledby="support-heading">
      <h1 id="support-heading">Hỗ trợ Haru</h1>
      <p>Bạn có thể gửi câu hỏi hoặc báo lỗi tới <a href="mailto:letuankhai.hk@gmail.com">letuankhai.hk@gmail.com</a>.</p>
      <p>Khi báo lỗi, hãy mô tả thao tác đang thực hiện, tên bài học và thiết bị bạn sử dụng. Không gửi mật khẩu hoặc mã đăng nhập.</p>
      <p>Nếu chưa lưu được tiến độ, hãy kiểm tra kết nối rồi dùng nút Thử lại trên màn hình đang học.</p>
      <Link className="button" to="/account">Mở tài khoản</Link>
    </section>
  )
}
