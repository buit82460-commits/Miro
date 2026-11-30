# Track C - Rejected-candidate justification (DEERFLOW FINAL CLOSEOUT)

- Snapshot: `C:\Miro\repos\deer-flow @ 5f513a64`. Pham vi: chi cac cap KHONG reuse code truc tiep (REFERENCE_ONLY 12 + PROCESS_ISOLATION 6 phan + FE restyle + ADAPTER/COMPOSITION phai viet moi). Moi muc co ly do ky thuat/nghiep vu cu the.
- Nguyen tac: khong loai chi vi "chua thu import" - Track C da thu import that: bulk **811/847 harness modules OK** trong venv-df; `deerflow_extension_api` 0.2.13 import OK.

## 1. REFERENCE_ONLY (12) - khong reuse code, chi tham khao thiet ke/test/contract

| Cap | Ten | Ly do cu the (ky thuat/nghiep vu) |
|---|---|---|
| DF-CAP-0037 | Operator tooling + migrations + eval | Nghiep vu: script van hanh noi bo cua DF repo (`backend/scripts/*`), gan repo-path + Gateway dev; Miro co G-catalog + runbook rieng. Chi tham khao mau record/replay/fencing. Evidence: `backend/scripts/` (WS11/WS29). |
| DF-CAP-0038 | Deploy surfaces | Ky thuat: compose/Helm/provisioner/nginx gan topo DF (Gateway 8001/FE 3000/provisioner 8002); Miro local-first, khong co provisioner/K8s. Chi tham khao health-probe + multi-worker. |
| DF-CAP-0039 | Contracts as tests | Nghiep vu: JSON contract (`contracts/`) phuc vu verify DF; cai reuse duoc la *phuong phap* (contract-test), khong phai noi dung contract (run_event_stream, v.v. la cua DF). Miro co `docs/verify/` rieng. |
| DF-CAP-0050 | Test suites inventory | Ky thuat: day la muc kiem ke suite (DOC_ONLY), khong phai component chay. Chi dung de doi chieu chien luoc test (offline/blocking-io/live/e2e markers). |
| DF-CAP-0075 | Runtime verifier evidence (WS18) | Ky thuat: day la bien ban BLOCKED (thieu env), khong phai san pham. Khong co gi de reuse. |
| DF-CAP-0092 | Helm/provisioner deploy | Nhu 0038: chart `deploy/helm/deer-flow` + provisioner khong ton tai trong topo Miro. Chi tham khao cau truc chart neu sau nay Miro can Helm. |
| DF-CAP-0093 | Eval/benchmark methodology | Nghiep vu: benchmark harness cua DF (`backend/scripts/benchmark/`); Miro co verify-threads loop rieng. Chi tham khao phuong phap do checkpoint/stream. |
| DF-CAP-0094 | Operator record/replay/fencing scripts | Nghiep vu: script van hanh DF (`record_gateway.py`...); Miro co runbook + G-catalog rieng. Chi tham khao y tuong record/replay de debug. |
| DF-CAP-0105 | Alembic env app-tables ownership | Ky thuat: `persistence/migrations/env.py` import that bai trong venv (`alembic.context` khong co `config` ngoai lenh alembic) + gan DF app-tables. Miro co journal/stores rieng (T-01/T-02/T-08). Chi tham khao ownership phan tach app-tables. |
| DF-CAP-0120 | Shared platform remainder (utils/...) | Ky thuat: aggregate "phan con lai" cua WS30D - tap hop utils roi rac, khong co ranh gioi API on dinh; import rieng le tung util duoc nhung khong nen coi la "component reuse". Danh REFERENCE de tranh hieu lam "reuse ca 0120". Cac util cu the muon dung phai tach thanh PACKAGE_EXTRACTION rieng. |
| DF-CAP-0123 | Migrations catalog + wizard + operator scripts + skill-test suites | Hon hop inventory (67 migration files DOC list + wizard + scripts + suites): migration gan schema DF, khong ap dung cho Miro stores. Chi tham khao data-repair pattern (xem 0173). |
| DF-CAP-0173 | Migration data-repair set | Ky thuat: cac migration `0004*` sua du lieu gan schema DF (threads_meta, v.v.). Miro schema khac. Chi tham khao ky thuat repair (backfill/idempotent repair) khi viet migration Miro. |

## 2. PROCESS_ISOLATION_REQUIRED (6) - bat buoc boundary, khong in-process

| Cap | Ly do |
|---|---|
| DF-CAP-0052/0053/0054 (AIO lifecycle/exec/backends) | (a) Ky thuat: `deerflow.community.aio_sandbox.*` import FAIL trong venv (`No module named 'agent_sandbox'` - dep ngoai chua cai). (b) Nghiep vu/an toan: day la duong exec **untrusted code** (build/run trong sandbox) - luat Miro D-10/B-04 yeu cau allowlist + lease + ownership; in-process exec vi pham. Reuse = chay trong container/subprocess DF qua `get_sandbox_provider()` + policy, Miro chi giu lease/policy. |
| DF-CAP-0055 (providers pool: e2b/boxlite/boxd...) | (a) `e2b*` FAIL (`No module named 'e2b'`), `browserless` FAIL (`bs4`), chi `boxlite`/`boxd` OK - ma tran phu thuoc vendor SDK. (b) Cung la untrusted-exec boundary. Boxd/boxlite (import OK) co the COMPOSITION sau khi co SDK; e2b/aio giu ISOLATED cho den khi dep du. |
| DF-CAP-0147 (AIO network proxy) | Gan voi 0052-0054: proxy policy cho sandbox network - chi co y nghia trong sandbox boundary. Tach ra in-process mat hieu luc bao ve. |
| DF-CAP-0149 (AIO ownership lease) | Nhu tren: ownership/lease cua sandbox lifecycle (`ownership/` FAIL cung `agent_sandbox`). Reuse qua provider interface, khong copy. |

Ghi chu: `deerflow.sandbox.local` + `sandbox_provider/lease/middleware` (DF-CAP-0051/0056/0146) import OK va duoc xep DIRECT/EMBEDDED - chi *policy/interface/lease* duoc reuse in-process; *backend exec* van isolated. Day la phan tach dung theo thiet ke DF (interface vs backend).

## 3. Frontend (24 FE_CANDIDATE) - khong phai reject, nhung khong "import chay ngay"

- Tat ca FE DF-CAP (0024/0025/0034/0069/0070/0087/0104/0121/0122/0157-0171) la Next.js + ai-elements; Miro co Tactile DS bat buoc (`docs/foundation/DESIGN_SYSTEM.md`, luat cung UI). Bat buoc restyle/ports sang token/component Miro; khong duoc mang nguyen styling DF.
- Runtime FE DF chua verify day du (WS32 chi sample 7 cases PASS; full 385 tests mo). Nen FE reuse la "pattern + logic port", khong phai binary dep.
- Rieng DF-CAP-0160 (branch-tree), 0166 (browser live-view), 0167 (sidecar): Miro tuong ung la absent/mock (F-09/F-07) - gia tri lon nhat, nhung cung can viet moi nhieu nhat (khong co BE Miro san).

## 4. ADAPTER/COMPOSITION phai viet moi (khong phai reject - ghi ro de tranh hieu lam)

- **Gateway/routers/channels/auth (0015/0016/0017/0076/0077/0078/0114/0115/0116/0117/0142/0143/0144/0145)**: `app.*` khong import ngoai backend tree theo thiet ke DF (Gateway coupling) - da xac minh (ModuleNotFoundError `app` trong venv la dung thiet ke, khong phai loi). Miro co Gateway/runbook/adapter-per-platform rieng + luat REA-mat (moi browser WRITE qua `miro/browser/gateway.py`). Nen viet thin adapter; khong mount router DF vao Miro.
- **Browser automation truc tiep (0014)**: DF `browser_automation/session+egress` import OK, nhung automation truc tiep xung dot luat REA-mat Miro. Chi reuse delegated-fetch/search providers dang sau Miro eye (COMPOSITION), automation flow la REFERENCE.
- **Community search/fetch providers (0045/0066/0119, 1 phan)**: nhieu provider FAIL thieu vendor SDK (`bs4`, `tavily`, `exa_py`, `firecrawl`) - COMPOSITION tung provider khi co key/SDK + quota/guard; khong phai loi product DF.
- **Skills content (0046/0071)**: 23 public SKILL.md la noi dung DF; Miro F-14 dang mock. Reuse = pipeline/discovery (EMBEDDED 0022/0113), khong phai copy toan bo skill DF (nghiep vu khac).
- **TUI (0033/0155)**: `tui.app/render/widgets.composer` FAIL (`rich`/`textual` chua cai) + Miro khong co TUI workbench. Neu can, PACKAGE_EXTRACTION `view_state.py` (0155) thay vi ca TUI.

## 5. Khong co NOT_APPLICABLE/UNVERIFIED/BLOCKED ton dong

- Sau vong import 2 (bulk 811/847 + sigcheck 35 + extension-api plugins OK), toan bo 173 caps da co verdict cu the; 0 UNVERIFIED, 0 BLOCKED (BLOCKED duy nhat cua Atlas la WS18-runtime, khong phai component).
- Khong dung NOT_APPLICABLE vi moi cap deu co anh xa Miro (cot "Miro tuong ung" trong matrix) - ke ca muc inventory cung co gia tri tham khao (REFERENCE_ONLY) thay vi "khong lien quan".
