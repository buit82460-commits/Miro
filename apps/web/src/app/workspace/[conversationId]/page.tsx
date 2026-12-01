"use client";

import { useParams } from "next/navigation";
import { AiWorkspacePage } from "@/features/ai-workspace/AiWorkspacePage";

export default function AiWorkspaceConversationRoute() {
  const params = useParams<{ conversationId?: string }>();
  const conversationId =
    typeof params?.conversationId === "string" ? params.conversationId : undefined;

  return <AiWorkspacePage initialConversationId={conversationId} />;
}
