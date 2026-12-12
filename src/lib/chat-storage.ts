// Conversa do Atlas salva na conta (sem conta, só nesta aba) (uma conversa só, até 120 mensagens).
import { STORAGE_KEYS } from "./storage";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  parts: { type: "text"; text: string }[];
  /** opções clicáveis que o Atlas oferece (ex.: quando a pergunta é ambígua) */
  opcoes?: string[];
  /** texto pronto que a pessoa pode copiar com um botão (ex.: pedido para uma IA) */
  copiar?: string;
}

export const CHAT_KEY = STORAGE_KEYS.chat;
const MAX_MENSAGENS = 120;

export function readChat(storage: Pick<Storage, "getItem">): ChatMessage[] {
  try {
    const raw: unknown = JSON.parse(storage.getItem(CHAT_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((m: unknown): ChatMessage[] => {
      if (
        !m ||
        typeof m !== "object" ||
        !("id" in m) ||
        typeof m.id !== "string" ||
        !("role" in m) ||
        (m.role !== "user" && m.role !== "assistant") ||
        !("parts" in m) ||
        !Array.isArray(m.parts)
      )
        return [];
      const text = m.parts
        .flatMap((p: unknown): string[] =>
          p &&
          typeof p === "object" &&
          "type" in p &&
          p.type === "text" &&
          "text" in p &&
          typeof p.text === "string"
            ? [p.text]
            : [],
        )
        .join("\n");
      const opcoes =
        "opcoes" in m && Array.isArray(m.opcoes)
          ? m.opcoes.filter((o: unknown): o is string => typeof o === "string").slice(0, 6)
          : undefined;
      const copiar =
        "copiar" in m && typeof m.copiar === "string" ? m.copiar.slice(0, 8000) : undefined;
      return text
        ? [
            {
              id: m.id,
              role: m.role,
              parts: [{ type: "text", text }],
              ...(opcoes ? { opcoes } : {}),
              ...(copiar ? { copiar } : {}),
            },
          ]
        : [];
    });
  } catch {
    return [];
  }
}

export function saveChat(storage: Pick<Storage, "setItem">, messages: ChatMessage[]) {
  storage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-MAX_MENSAGENS)));
}

export function clearChat(storage: Pick<Storage, "removeItem">) {
  storage.removeItem(CHAT_KEY);
}

export function messageText(message: ChatMessage) {
  return message.parts.map((part) => part.text).join("\n");
}
