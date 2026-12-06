"""Slice 05 P0 ΓÇö ConversationManager: turn lifecycle + persistence.

Quy tac cung (spec ┬º27 P0):
- Khong hardcode loi chao, khong tu tao task cho moi message.
- Khong goi TaskService o P0 (link task chi qua link_task khi P2+ can).
- Fake Provider khong xuat hien o day (chi cho tests).
"""
from __future__ import annotations

from .store import ConversationStore

VALID_ROLES = frozenset({"user", "assistant", "tool"})

TERMINAL_TURNS = frozenset({"done", "failed", "cancelled"})


class ConversationError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


class ConversationManager:
    def __init__(self, store: ConversationStore):
        self._store = store

    # -- conversations ----------------------------------------------------
    def create(self, title: str = "", account_id: str = "") -> dict:
        return self._store.create_conversation(title=title[:200],
                                              account_id=account_id[:200])

    def list(self, limit: int = 20) -> list[dict]:
        return self._store.list_conversations(limit)

    def history(self, conv_id: str, limit: int = 200) -> dict:
        conv = self._store.get_conversation(conv_id)
        if conv is None:
            raise ConversationError("CONVERSATION_NOT_FOUND",
                                    f"Conversation '{conv_id}' khong ton tai.")
        return {"conversation": conv,
                "messages": self._store.messages_of(conv_id, limit),
                "turns": self._store.turns_of(conv_id)}

    # -- turns / messages ---------------------------------------------------
    def post_message(self, conv_id: str, body: str,
                     account_id: str = "", task_ref: str = "") -> dict:
        conv = self._store.get_conversation(conv_id)
        if conv is None:
            raise ConversationError("CONVERSATION_NOT_FOUND",
                                    f"Conversation '{conv_id}' khong ton tai.")
        text = (body or "").strip()
        if not text:
            raise ConversationError("EMPTY_MESSAGE", "Message khong duoc de trong.")
        if len(text) > 8000:
            raise ConversationError("MESSAGE_TOO_LONG",
                                    "Message vuot qua 8000 ky tu.")
        turn = self._store.create_turn(conv_id, status="assisting")
        msg = self._store.add_message(conv_id, turn["id"], "user", text,
                                      task_id=task_ref[:100])
        return {"message_id": msg["id"], "turn_id": turn["id"],
                "deduped": msg["deduped"]}

    def follow_up(self, conv_id: str, body: str, ref_turn_id: str) -> dict:
        ref = self._store.get_turn(ref_turn_id)
        if ref is None or ref["conversation_id"] != conv_id:
            raise ConversationError("REF_TURN_NOT_FOUND",
                                    f"Turn tham chieu '{ref_turn_id}' khong"
                                    f" thuoc conversation '{conv_id}'.")
        out = self.post_message(conv_id, body)
        out["ref_turn_id"] = ref_turn_id
        return out

    def get_turn(self, conv_id: str, turn_id: str) -> dict:
        turn = self._store.get_turn(turn_id)
        if turn is None or turn["conversation_id"] != conv_id:
            raise ConversationError("TURN_NOT_FOUND",
                                    f"Turn '{turn_id}' khong thuoc"
                                    f" conversation '{conv_id}'.")
        return {"turn_id": turn["id"], "status": turn["status"],
                "budget": turn["budget_json"], "synthesis": turn["synthesis_json"],
                "task_ids": self._store.tasks_of_turn(turn_id),
                "created_at": turn["created_at"],
                "updated_at": turn["updated_at"]}

    def stop_turn(self, conv_id: str, turn_id: str) -> dict:
        turn = self._store.get_turn(turn_id)
        if turn is None or turn["conversation_id"] != conv_id:
            raise ConversationError("TURN_NOT_FOUND",
                                    f"Turn '{turn_id}' khong thuoc"
                                    f" conversation '{conv_id}'.")
        if turn["status"] in TERMINAL_TURNS:
            return self.get_turn(conv_id, turn_id)
        self._store.set_turn_status(turn_id, "cancelled")
        return self.get_turn(conv_id, turn_id)

    def stop_all(self, conv_id: str) -> dict:
        """Dung turn dang active cua conversation (can confirm chong bam nham ΓÇö ┬º26)."""
        conv = self._store.get_conversation(conv_id)
        if conv is None:
            raise ConversationError("CONVERSATION_NOT_FOUND",
                                    f"Conversation '{conv_id}' khong ton tai.")
        stopped: list[str] = []
        for t in self._store.turns_of(conv_id):
            if t["status"] not in TERMINAL_TURNS:
                self._store.set_turn_status(t["id"], "cancelled")
                stopped.append(t["id"])
        return {"conversation_id": conv_id, "stopped_turns": stopped}
