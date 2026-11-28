# Haru

**Learn Korean. Every day.**

Haru là web app học tiếng Hàn hướng tới người Việt. Mục tiêu bản đầu là giúp người mới học một bài Hangeul ngắn, nghe chữ, tự kiểm tra và quay lại đúng bài đang học.

Thư mục hiện chứa tài liệu chuẩn bị triển khai. Trạng thái từng giai đoạn và các quyết định còn mở nằm trong [lộ trình](docs/roadmap.md).

## Bắt đầu

1. Đọc [AGENTS.md](AGENTS.md) để biết agent cần đọc gì và xử lý quyết định chưa rõ thế nào.
2. Xem [đặc tả sản phẩm](docs/product.md), [hướng UI/UX](docs/ux.md) và [kiến trúc](docs/architecture.md).
3. Chọn đúng một prompt trong [lộ trình triển khai](docs/roadmap.md). Với Codex hoặc công cụ chat khác, yêu cầu agent đọc trực tiếp file prompt. Với GitHub Copilot trên bề mặt có hỗ trợ prompt files, chọn prompt tương ứng trong chat. [Tài liệu GitHub Copilot](https://docs.github.com/en/copilot/reference/customization-cheat-sheet)
4. Kiểm tra kết quả theo [ma trận kiểm thử](docs/quality.md) và cập nhật trạng thái lộ trình sau mỗi giai đoạn.

## Stack đề xuất

- Next.js App Router, React và TypeScript strict cho một codebase responsive trên điện thoại, tablet và desktop. Bổ sung PWA sau khi luồng học đã ổn định. [Next.js App Router](https://nextjs.org/docs/app) · [Hướng dẫn PWA](https://nextjs.org/docs/app/guides/progressive-web-apps)
- Tailwind CSS và CSS custom properties cho layout và design tokens. Nội dung Hangeul có schema kiểm tra khi build. MVP lưu tiến độ khách trong IndexedDB.
- Supabase Auth và PostgreSQL với RLS khi cần lưu tiến độ theo tài khoản. Vitest, Playwright, axe và GitHub Actions cho kiểm thử và CI. Vercel là lựa chọn hosting đề xuất. [Supabase với Next.js](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

Xem lý do chọn và điều kiện xem xét lại trong [ADR stack](docs/adr/0001-web-stack.md).
