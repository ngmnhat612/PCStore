# Hướng dẫn CD (GitHub Actions + GHCR + self-hosted runner)

## Luồng
```
push main → backend-ci + frontend-ci → build-push (GHCR, tag = commit SHA)
          → deploy (self-hosted runner) → docker compose pull/up → smoke test /api/health
          → lỗi thì rollback về tag trước (lưu ở ~/pcstore-deploy/.current_tag)
```

## Thiết lập một lần

1. **Runner**: repo → Settings → Actions → Runners → *New self-hosted runner*, làm theo hướng dẫn.
   - Nên chạy runner trong **Linux hoặc WSL2 (Ubuntu)** có Docker (Docker Desktop bật WSL integration),
     vì job deploy viết bằng bash.
   - Nếu chạy trực tiếp trên Windows: `shell: bash` có thể trỏ vào bash của WSL thay vì Git Bash → dễ lỗi.
2. **Secrets** (Settings → Secrets and variables → Actions):
   - Bắt buộc: `JWT_SECRET`, `JWT_REFRESH_SECRET` (chuỗi ngẫu nhiên dài, ví dụ `openssl rand -hex 32`)
   - Tuỳ chọn: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
3. **Cổng 80** trên máy deploy phải trống (nginx publish `80:80`).
4. Lần deploy đầu tiên xong, nạp dữ liệu mẫu **một lần** (lệnh này XOÁ dữ liệu cũ):
   ```bash
   cd ~/pcstore-deploy
   export IMAGE_OWNER=<owner-viet-thuong> IMAGE_TAG=$(cat .current_tag)
   docker compose -p pcstore -f docker-compose.prod.yml --profile seed run --rm seed
   ```
5. Mở http://localhost để kiểm tra.

## Lưu ý bảo mật
- Chỉ job `deploy` chạy trên self-hosted runner, và chỉ khi `push` lên `main`.
  Không cho `pull_request` từ fork chạy trên runner của bạn.
- Không commit `.env`; mọi secret nằm trong GitHub Secrets.

## Demo rollback cho báo cáo
Push một commit làm `/api/health` trả lỗi → smoke test đỏ, pipeline tự chạy lại tag cũ.
