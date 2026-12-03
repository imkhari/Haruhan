<div align="center">

<img src="apps/web/public/haru-logo.png" alt="Logo Haru" width="112" height="112">

# Haru · 하루
**Learn Korean. Every day.**

Học tiếng Hàn từng ngày, bắt đầu từ bảng chữ cái Hangeul.<br>
Ứng dụng tiếng Việt dành cho người mới học trên Web, iOS và Android.

[Dùng thử Web · Staging](https://haru-staging-web.letuankhai-hk.workers.dev) · [Chạy trên máy](#chạy-trên-máy) · [Kiến trúc](#kiến-trúc) · [Kiểm thử](#kiểm-thử) · [Lộ trình phát triển](docs/roadmap.md)

</div>

![Trang chủ Haru trên staging với nền giấy kẻ ô và kệ sáu quyển giáo trình](artifacts/readme/haru-home-staging.png)

*Giao diện Web staging ngày 03/12/2026, chế độ sáng và màu nhấn cyan.*

## Dùng thử trực tuyến

**[Mở Haru staging](https://haru-staging-web.letuankhai-hk.workers.dev)** — bản thử nghiệm đang phát triển, có thể học bằng phiên khách; hiện không yêu cầu đăng nhập trong các màn học.

Web chạy trên Cloudflare Free, API trên Render Free và PostgreSQL trên Neon Free. API có thể cần khoảng 50 giây hoặc lâu hơn để khởi động sau thời gian không sử dụng. Đây chưa phải bản phát hành chính thức; Expo hiện chưa có bản phân phối trên App Store/Google Play. [Trạng thái triển khai](docs/staging.md) · [Kết quả kiểm tra staging](docs/release-validation.md)

## Học với Haru

- **Lộ trình Hangeul** gồm bảy bài tiếng Việt, từ nguyên âm và phụ âm đến ghép âm tiết, patchim và quy tắc phát âm.
- **Bảng chữ cái tương tác** cho phép khám phá 21 nguyên âm và 19 phụ âm đầu, xem ví dụ ghép chữ và nghe các mẫu có bản ghi.
- **Giáo trình & Ngữ pháp (`/textbook`, `/grammar`)** có 45 bài đã xuất bản trong Quyển 1–3: học từ vựng bằng flashcard, trắc nghiệm, gõ Hangul, luyện nghe; xem cấu trúc ngữ pháp, ví dụ và đưa từ vào ôn tập. Quyển 4–6 mới có khung, chưa mở nội dung. Các phần nghe, nói, đọc, viết và văn hóa của sách chưa được số hóa đầy đủ.
- **Tra từ điển (bản local)** tích hợp Từ điển tiếng Hàn cơ bản của Viện Quốc ngữ Hàn Quốc: nhập từ tiếng Hàn, xem nghĩa tiếng Việt, từ loại, phát âm bằng chữ và cấp độ nguồn. Cần cấu hình `KRDICT_API_KEY` riêng phía API; chưa deploy lên staging. [Phạm vi và kiểm tra](docs/dictionary-release.md).
- **Từ vựng TOPIK I & Ôn tập** giúp học từ vựng theo chủ đề (`Chào hỏi`, `Số đếm`, `Đời sống`) có phát âm và ôn tập ngắt quãng (`1 / 3 / 7 / 14 ngày`) lưu trực tiếp trên PostgreSQL.
- **Luyện tập và theo dõi tiến độ** qua quiz có giải thích từng câu. Bạn có thể học bằng phiên khách rồi nâng cấp lên tài khoản email để đồng bộ giữa các thiết bị. Các luồng đổi mật khẩu, đăng xuất thiết bị khác và xóa tài khoản có xác nhận đã được kiểm tra trên staging; khôi phục mật khẩu qua email chưa khả dụng; xem [bàn giao tài khoản](docs/account-release.md).
- **Cài đặt học tập** cho phép đổi tốc độ phát, ẩn phiên âm Latin, tăng cỡ chữ Hàn, chọn Sáng/Tối/Theo hệ thống, bảy màu nhấn và Noto Sans/Itim/Baloo 2. Theme, font và màu nhấn có trên Web/Expo; khách lưu cài đặt trên thiết bị, thành viên đồng bộ qua API. Migration `005` đã được áp dụng trên staging.

### Nội dung đã xuất bản

Số liệu từ catalog hiện tại; “mục từ” là mục theo bài, không phải số từ duy nhất giữa các bài.

| Giáo trình | Bài học | Mục từ | Mẫu ngữ pháp |
| --- | ---: | ---: | ---: |
| Quyển 1 · Sơ cấp 1 | 15 | 362 | 53 |
| Quyển 2 · Sơ cấp 2 | 15 | 756 | 47 |
| Quyển 3 · Trung cấp 1 | 15 | 955 | 49 |
| Quyển 4–6 | Đang chuẩn bị | — | — |

Ngoài giáo trình có bảy bài Hangeul và 18 mục từ TOPIK I theo chủ đề. Audio chủ yếu dùng macOS Yuna (`.m4a`), kèm ba bản ghi CC BY-SA 4.0 cho `각`, `간`, `좋다`. [Lộ trình phát triển](docs/roadmap.md) · [Ghi công và giới hạn phân phối audio](packages/content/audio/README.md)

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
| [`packages/content`](packages/content) | Catalog Hangeul, từ vựng TOPIK I, giáo trình Quyển 1–3, asset phát âm và bộ sinh nội dung |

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

## Tiếp tục học

Ứng dụng hỗ trợ điểm tiếp tục theo bài/phần/mục, bộ lọc và xáo trộn thẻ, trạng thái đã xem ngữ pháp trong bố cục hai tab hiện có. Vị trí học/checkpoint lưu qua API; giao diện tiến độ và tiếp tục học của tài khoản được giữ lại để hoàn thiện sau giai đoạn phát triển bằng khách. [Hợp đồng lưu vị trí](docs/adr/0004-study-checkpoints.md) · [Bàn giao và kiểm thử](docs/study-flow-release.md). Đã triển khai lên staging ngày 2026-12-03 sau khi sao lưu/khôi phục Neon và áp dụng migration 004; xem [kết quả xác minh](docs/release-validation.md).

## Triển khai staging

Hướng dẫn và trạng thái triển khai với ngân sách 0 đồng: [docs/staging.md](docs/staging.md). Đã có [Web staging](https://haru-staging-web.letuankhai-hk.workers.dev) nối API Render và PostgreSQL Neon Free. Render có cold start; các gate release còn lại được ghi trong tài liệu staging.
