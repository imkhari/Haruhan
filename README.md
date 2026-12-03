<div align="center">

# Haru · 하루

**Learn Korean. Every day.**

Học tiếng Hàn từng ngày, bắt đầu từ bảng chữ cái Hangeul.<br>
Ứng dụng tiếng Việt dành cho người mới học trên Web, iOS và Android.

[Chạy trên máy](#chạy-trên-máy) · [Kiến trúc](#kiến-trúc) · [Kiểm thử](#kiểm-thử) · [Lộ trình phát triển](docs/roadmap.md)

</div>

![Trang chủ Haru trên Web với thẻ bài kế tiếp, thanh tiến độ và các chặng học](artifacts/haru-cyan/haru-web-preview.png)

*Trang chủ trong bản xem trước giao diện cyan của Haru.*

## Học với Haru

- **Lộ trình Hangeul** gồm bảy bài tiếng Việt, từ nguyên âm và phụ âm đến ghép âm tiết, patchim và quy tắc phát âm.
- **Bảng chữ cái tương tác** cho phép khám phá 21 nguyên âm và 19 phụ âm đầu, xem ví dụ ghép chữ và nghe các mẫu có bản ghi.
- **Giáo trình Sơ cấp & Ngữ pháp (`/textbook`, `/grammar`)** gồm 6 khung quyển trình độ, với 15 bài Quyển 1 (`362` mục từ, `53` mẫu ngữ pháp) và đầy đủ từ vựng cơ bản, từ mới cuối bài, ngữ pháp cho 15 bài Quyển 2 (`756` mục từ, `47` mẫu ngữ pháp kèm audio Yuna và ví dụ ngữ cảnh): flashcard lật thẻ (`Đã thuộc` / `Chưa thuộc`), trắc nghiệm, gõ Hangul, luyện nghe, công thức ngữ pháp và nút đồng bộ cả bài sang `/review`. Từ vựng và ngữ pháp dựa trên nội dung từ vựng - ngữ pháp của sách; các phần nghe, nói, đọc, viết và văn hóa của sách chưa được số hóa đầy đủ.
- **Từ vựng TOPIK I & Ôn tập** giúp học từ vựng theo chủ đề (`Chào hỏi`, `Số đếm`, `Đời sống`) có phát âm và ôn tập ngắt quãng (`1 / 3 / 7 / 14 ngày`) lưu trực tiếp trên PostgreSQL.
- **Luyện tập và theo dõi tiến độ** qua quiz có giải thích từng câu. Bạn có thể học bằng phiên khách rồi nâng cấp lên tài khoản email để đồng bộ giữa các thiết bị. Bản local bổ sung đổi mật khẩu, đăng xuất các thiết bị khác và xóa tài khoản có xác nhận; xem [bàn giao tài khoản](docs/account-release.md).
- **Cài đặt học tập** cho phép đổi tốc độ phát, ẩn phiên âm Latin, tăng cỡ chữ Hàn, chọn Sáng/Tối/Theo hệ thống, bảy màu nhấn và Noto Sans/Itim/Baloo 2. Các lựa chọn giao diện mới có trên preview local và cần migration 005 trước khi triển khai staging.

**Trạng thái dự án** · Bảy bài Hangeul, 18 từ vựng TOPIK I, 15 bài Quyển 1 và 15 bài Quyển 2 giáo trình *Tiếng Hàn tổng hợp* đã ở trạng thái `published` cho bản trên máy (đồng bộ audio bằng giọng macOS `Yuna .m4a`, kèm 3 bản ghi CC BY-SA 4.0 cho `각`, `간`, `좋다`). [Lộ trình và các mốc duyệt](docs/roadmap.md) · [Ghi công audio](packages/content/audio/README.md)

## Chạy trên máy

**Cần có** Node.js theo [.nvmrc](.nvmrc), pnpm 11.25.0 và một cơ sở dữ liệu PostgreSQL. Workflow CI dùng PostgreSQL 16.

### 1. Cài phụ thuộc và bật API

Tạo một database trống, chẳng hạn `haru`, rồi chạy từ thư mục gốc của repo.

```bash
pnpm install --frozen-lockfile
cp apps/api/.env.example apps/api/.env
```

Trong `apps/api/.env`, đặt `DATABASE_URL` trỏ đến database đã tạo và thay `AUTH_SECRET` mẫu bằng chuỗi ngẫu nhiên. Có thể tạo chuỗi bằng `openssl rand -hex 32`. Hai biến này chỉ dùng phía API.

```bash
pnpm db:migrate
pnpm dev:api
```

API mặc định chạy ở cổng `3001`. Mở terminal khác và kiểm tra kết nối PostgreSQL.

```bash
curl -fsS http://127.0.0.1:3001/health
```

### 2. Mở Web hoặc Expo

| Nền tảng | Lệnh | Điểm vào |
| --- | --- | --- |
| Web | `pnpm dev:web` | [localhost:5173](http://localhost:5173) |
| Expo Go | `pnpm dev:mobile` | Quét mã QR trong terminal |
| Android Emulator | `pnpm android` | API ở `http://10.0.2.2:3001` |
| iOS Simulator trên macOS | `pnpm ios` | API ở `http://127.0.0.1:3001` |

Web chuyển tiếp `/api/*` tới API cục bộ qua Vite. Trên điện thoại thật, đặt `EXPO_PUBLIC_API_URL` trong `apps/mobile/.env` thành địa chỉ LAN của máy phát triển, ví dụ `http://192.168.1.20:3001`. Điện thoại cần truy cập được máy phát triển qua mạng. [Cấu hình Web](apps/web/.env.example) · [Cấu hình Expo](apps/mobile/.env.example)

Từ Trang chủ, mở **Bắt đầu học**, hoặc vào thẳng [Lộ trình](http://localhost:5173/learn) và [Bảng chữ cái](http://localhost:5173/alphabet).

## Kiến trúc

```text
Web / Expo ── HTTP (@haru/api-client) ── Fastify API ── PostgreSQL
    │
    ├── @haru/learning   Nghiệp vụ học, quiz, từ vựng, ôn tập và tiến độ
    └── @haru/content    Catalog Hangeul, từ vựng TOPIK I, schema và audio
```

| Thư mục | Vai trò và công nghệ |
| --- | --- |
| [`apps/web`](apps/web) | Giao diện responsive với React, Vite, React Router và Tailwind CSS |
| [`apps/mobile`](apps/mobile) | Ứng dụng React Native dùng Expo SDK 58 và Expo Router |
| [`apps/api`](apps/api) | API Fastify với Zod, rate limit `/auth/*`, phiên người học và migration PostgreSQL |
| [`packages/api-client`](packages/api-client) | HTTP client dùng chung nối các cổng `@haru/learning` với `apps/api` |
| [`packages/learning`](packages/learning) | Logic học và các cổng lưu trữ viết bằng TypeScript thuần |
| [`packages/content`](packages/content) | Catalog Hangeul, từ vựng TOPIK I, giáo trình Sơ cấp 1–2, asset phát âm và bộ sinh nội dung |

Web và Expo dùng chung nghiệp vụ học. API lưu tiến độ và cài đặt theo tài khoản hoặc phiên khách trong PostgreSQL. [Kiến trúc chi tiết](docs/architecture.md) · [Quyết định dùng PostgreSQL](docs/adr/0002-postgresql-api.md)

## Kiểm thử

```bash
pnpm content:build
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium webkit
pnpm test:e2e
pnpm check:expo
EXPO_OFFLINE=1 pnpm build:mobile
```

Vitest và Playwright dùng PostgreSQL cho các kịch bản tích hợp. Bộ test có thể tự khởi tạo PostgreSQL tạm khi tìm thấy binary cục bộ. Bạn cũng có thể đặt `HARU_TEST_DATABASE_URL` trỏ tới một database riêng dành cho kiểm thử. Playwright chạy trên Chromium và WebKit, kiểm tra responsive, luồng học và khả năng tiếp cận với axe. [Ma trận chất lượng](docs/quality.md) · [Workflow CI](.github/workflows/ci.yml)

## Đóng góp

- [Hướng dẫn làm việc với Haru](AGENTS.md) trình bày các quy ước trong repo.
- [Đặc tả sản phẩm](docs/product.md) và [UI/UX](docs/ux.md) mô tả luồng học và tiêu chí giao diện.
- [Hợp đồng nội dung](docs/content.md) ghi cách biên soạn, kiểm tra schema, ghi công audio và duyệt bài.

## Tiếp tục học (bản local)

Bản local bổ sung điểm tiếp tục theo bài/phần/mục, bộ lọc và xáo trộn thẻ, trạng thái đã xem ngữ pháp trong bố cục hai tab hiện có. Cần migration 004 trước khi chạy API mới. [Hợp đồng lưu vị trí](docs/adr/0004-study-checkpoints.md) · [Bàn giao và kiểm thử](docs/study-flow-release.md). Đã triển khai lên staging ngày 2026-12-03 sau khi sao lưu/khôi phục Neon và áp dụng migration 004; xem [kết quả xác minh](docs/release-validation.md).

## Chuẩn bị staging

Hướng dẫn và trạng thái triển khai với ngân sách 0 đồng: [docs/staging.md](docs/staging.md). Đã có [Web staging](https://haru-staging-web.letuankhai-hk.workers.dev) nối API Render và PostgreSQL Neon Free. Render có cold start; các gate release còn lại được ghi trong tài liệu staging.
