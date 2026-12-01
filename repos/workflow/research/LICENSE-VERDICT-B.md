# License Verdict — 3 workflow repos (phục vụ reuse vào Miro)

Commit đã pin và xác minh bằng `git rev-parse HEAD` (khớp 100% yêu cầu):
- beatdesign: `174e652451a3533c20462acb7380008428670ff6` ✅
- vibe-workflow: `121bde4ef0499ea000be98bdeaf1b244b928a8f3` ✅
- heliosgen: `99dd5b12c05d5e883e03e9c9ea5a8e88120bf273` ✅

## 1. BeatDesign — Apache-2.0 VERIFIED ✅

- Actual LICENSE đã đọc: Apache License 2.0 đầy đủ, Appendix ghi `Copyright 2026 BeatAPI`, đủ 9 sections (grant bản quyền + patent, redistribution, trademark, disclaimer, limitation).
- `package.json`: `"license": "Apache-2.0"`, v0.2.5, `"private": true`. Khớp nhau.
- Nghĩa với Miro: được sao chép/sửa/distribute/Derivative Works **kèm 3 nghĩa vụ**: (a) đính kèm LICENSE Apache-2.0, (b) file sửa phải ghi chú đã thay đổi, (c) giữ copyright/attribution notices. Không được dùng trademark "BeatAPI/BeatDesign" (LICENSE §6 + AGENTS.md). Patent grant đi kèm (có điều khoản chấm dứt nếu kiện patent).
- Dependencies đáng chú ý (`package.json` đã đọc):
  - `mediabunny 1.25.3` — **MPL-2.0** (xác nhận trong `third_party/README.md` + `third_party/mediabunny/LICENSE` được trích dẫn; repo dùng dạng **unmodified npm dependency** → an toàn nếu Miro cũng chỉ dùng npm dep, không sửa/không copy source vào repo; MPL là file-level copyleft).
  - OpenReel (pin `5f3c85e…`, MIT) — theo `third_party/README.md` chỉ dùng terminology/doc shape, không bundle UI. Chưa đọc actual `third_party/openreel/LICENSE` trong phiên này → **REFERENCE ONLY cho đến khi verify**.
  - `@xyflow/react 12.11.2` — license chưa verify từ source trong phiên này (upstream công bố MIT nhưng phải đối chiếu `pnpm-lock.yaml`/node_modules trước khi ship).
  - Không thấy GPL/AGPL trong `dependencies`; `pnpm.overrides` chỉ là pin bảo mật (babel, esbuild, qs, ws, uuid, zod...). Khuyến nghị chạy license scanner trên lockfile khi production hóa.

## 2. vibe-workflow — MIT VERIFIED ✅

- Actual LICENSE đã đọc (21 dòng): MIT License, `Copyright (c) 2024 Vibe Workflow Contributors`, đầy đủ permission + condition + disclaimer.
- Nghĩa vụ duy nhất khi reuse: **giữ copyright notice + permission notice** trong mọi copy/substantial portion.
- Chưa audit dependencies repo này trong phạm vi task (chỉ verify license root theo yêu cầu).

## 3. HeliosGen — ⚠️ KHAI MIT NHƯNG KHÔNG CÓ LICENSE FILE (NOT VERIFIED)

- `package.json`: `private: true`, **không có trường `license`**.
- Tìm toàn repo (`Get-ChildItem -Recurse -Include LICENSE*`): **không có file LICENSE nào**.
- `README.md` dòng 296–298 chỉ ghi 2 chữ `# 📄 License / MIT License`, không có copyright holder, không có permission text, không có điều khoản.
- Verdict pháp lý: **"MIT License" 2 chữ trong README KHÔNG tạo thành giấy phép MIT hợp lệ** (thiếu grant + condition + disclaimer, không rõ licensor). Mọi code trong HeliosGen ở trạng thái **all-rights-reserved mặc định** cho đến khi repo bổ sung LICENSE đầy đủ.
- Khuyến nghị cho Miro: **REFERENCE ONLY / NOT SUITABLE để copy code** — chỉ học ý tưởng kiến trúc (infinite canvas + pipelines) rồi tự implement; không copy file nào sang Miro nếu không muốn rủi ro bản quyền. Nếu cần reuse thật: liên hệ upstream bổ sung LICENSE, hoặc thay bằng nguồn khác có license rõ.

## 4. Bảng phân loại module → Miro

| Module / nguồn | Phân loại | Cơ sở |
|---|---|---|
| BeatDesign command kernel (`core/commands/*`), canvas→editor handoff, asset boundary, organization | **ADAPT WITH ATTRIBUTION** (Apache-2.0) | License verified; kèm LICENSE + ghi file sửa + giữ attribution; gỡ brand BeatAPI |
| BeatDesign React Flow nodes/preview/group | **ADAPT WITH ATTRIBUTION** | Như trên; verify thêm license `@xyflow/react` trước khi ship |
| BeatDesign provider interface (`base-adapter`, `generation-providers/contracts`, `registry`) | **ADAPT WITH ATTRIBUTION** (chỉ interface) | `beatapi-adapter.ts` (upstream + catalog BeatAPI) là **REFERENCE ONLY** — Miro không trỏ sang BeatAPI |
| `mock-adapter.ts`, test patterns | **DIRECT CODE REUSE** (với attribution) | Test double + test structure, ít rủi ro |
| mediabunny (npm dep) | **DIRECT** dạng dependency, **không fork/sửa source** | MPL-2.0 file-level copyleft; giữ nguyên dep |
| OpenReel content | **REFERENCE ONLY** đến khi đọc actual `third_party/openreel/LICENSE` | Mới đọc mô tả trong README |
| Skill definitions BeatDesign (catalog đang rỗng) | **NOT SUITABLE** | Chưa có Skill nào pass evaluation (docs/MCP.md) |
| HeliosGen mọi code | **NOT SUITABLE / REFERENCE ONLY** | Không có LICENSE file hợp lệ |
| vibe-workflow code (MIT) | **ADAPT WITH ATTRIBUTION** được phép về mặt license | Giữ MIT notice; phạm vi research sâu nằm ngoài task này |

## 5. Lưu ý attribution khi reuse vào Miro

- Apache-2.0 (BeatDesign): tạo `THIRD_PARTY_NOTICES.md` (hoặc tương đương) trong Miro ghi: tên module, nguồn BeatDesign + commit `174e652…`, © 2026 BeatAPI, link Apache-2.0; đính kèm bản LICENSE; mỗi file port ghi header "Adapted from BeatDesign (Apache-2.0), modified for Miro".
- MIT (vibe-workflow nếu reuse): giữ nguyên `Copyright (c) 2024 Vibe Workflow Contributors` + permission notice trong file/bản phân phối.
- MPL-2.0 (mediabunny): dùng qua npm, không sửa; nếu sau này fork/sửa file MPL thì phải công bố file sửa theo MPL.
- Không mặc định "public repo = được copy": HeliosGen là ví dụ — thiếu LICENSE thì không reuse code.
