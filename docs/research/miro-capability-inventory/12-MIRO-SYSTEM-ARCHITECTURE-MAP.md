# 12 — MIRO System Architecture Map

```
FE Next.js (hybrid) ──BFF /api/* (be-proxy, fail-closed 503)──▶ BE FastAPI duy nhất (miro.main:app)
                                                                       │
               ┌───────────────┬──────────────┬──────────────┬──────────┴──────────┬──────────────┐
         tasks/service   browser/gateway   research/svc   studio/handlers   publishing   scheduling/connections
         (dispatcher,    (READ eye, WRITE   (6 ops, Null/  (8-step dub,     (journal,     (day-plan,
          steps, stop,   gate, lease,       MediaIntel)    34 routers)      guard,        verify,
          events)        Bridge CDP/ext)                                    reconcile)     revoke)
               │               │                │                │                  │               │
               └───────┬───────┴────────┬───────┴────────┬───────┴─────────┬────────┴───────┬───────┘
                       ▼                ▼                ▼                 ▼                ▼
              SQLite tasks.db    Chrome P20 (CDP +   MediaIntel       Studio var/     Threads pubs/
              + events journal   Bridge :18767)      (rea-video,      studio root     day-plan JSON/
                                + eye rea-eye       ephemeral)        + ffmpeg        connections JSON
                                + lease SQLite
```

- Entry: `miro.main:app` (`main.py:67`), alias `create_app`; 12 routers B0 (`main.py:150-161`); state trên `app.state`; lifespan sweep/close.
- **Reconciliation (không đổi B0):** B1 13 routers (`main.py:172-184`, +library read-only 7 GET) · B2 13 routers (`main.py:151-163`, +library full 15 ops) · B3 14 routers (`main.py:100-101,109-120`, +conversations/settings, không library). Chi tiết endpoints: 04-§bổ sung.
- Trust boundary: Gateway (REA-MẮT) + media_intel (REA-MEDIA) + generation DENY + secret-reject; credential-ref-only; redacted status.
- Ngoại vi: Chrome Profile 20, Bridge extension, agent-desktop CLI, `C:/dubtool` (TTS/voices/Youtube token), yt-dlp/ffmpeg/whisper/NLLB/Demucs (cài ngoài), KHÔNG cloud/microservices/worker riêng.
