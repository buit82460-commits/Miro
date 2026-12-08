"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

export function AiAssistantView() {
  const qc = useQueryClient();
  const cfg = useQuery({ queryKey: ["hedra", "ai"], queryFn: () => HedraService.getAiConfig() });
  const [products, setProducts] = useState("");
  const [comment, setComment] = useState("");
  const [chatOut, setChatOut] = useState<unknown>(null);
  const save = useMutation({ mutationFn: () => HedraService.putAiConfig({ products }), onSuccess: () => qc.invalidateQueries({ queryKey: ["hedra", "ai"] }) });
  const c = (cfg.data ?? {}) as { shop_info?: string; products?: string; prompts?: { cmt: string; ibx: string } };
  return (
    <div style={{ padding: 24, display: "grid", gap: 16 }}>
      <TactilePageHeader topic="ai-workspace" moduleColor="mint" title="Trợ lý AI" subtitle="Chăm sóc khách: trả lời bình luận giấu giá + tin nhắn riêng kéo vào Hộp thư." />
      <section style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16 }}>
        <h3>Thông tin shop / Bảng sản phẩm</h3>
        <textarea value={products} onChange={(e) => setProducts(e.target.value)} rows={4} style={{ width: "100%" }} placeholder={c.products || "Nhập danh mục, chính sách, FAQ…"} />
        <TactileButton onClick={() => save.mutate()}>Lưu cấu hình</TactileButton>
      </section>
      <section style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16 }}>
        <h3>Chat thử (offline, không gửi thật)</h3>
        <input placeholder="Bình luận của khách…" value={comment} onChange={(e) => setComment(e.target.value)} style={{ width: "100%", marginBottom: 8 }} />
        <TactileButton onClick={() => HedraService.testChat({ comment }).then(setChatOut)} disabled={!comment}>Chạy thử</TactileButton>
        {chatOut ? <pre style={{ fontSize: 12 }}>{JSON.stringify(chatOut, null, 2)}</pre> : null}
      </section>
    </div>
  );
}
