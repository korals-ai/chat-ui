import type { GridApi, GridState } from "ag-grid-community";

import { api } from "@/lib/api";

import { buildGridStateSchema, type TAiColumn } from "./aiToolkit";

/**
 * Ask the same model that powers the provider's chat to translate a natural
 * language grid request into GridState JSON.
 *
 * Korals does not expose a bare completion endpoint: the model is only
 * reachable through a chat turn. This opens a private, throwaway chat, sends a
 * strict JSON-only instruction (schema + current state + columns), polls the
 * turn's events, then deletes the chat. It returns null on any failure so the
 * caller can fall back to the deterministic parser.
 */
export async function interpretWithChatModel(
  gridApi: GridApi,
  prompt: string,
  columns: TAiColumn[],
): Promise<GridState | null> {
  let chatId: string | null = null;
  try {
    const models = await api.listModels();
    const model = models[0]?.id;
    if (!model) return null;

    chatId = `grid-${crypto.randomUUID()}`;
    await api.createChat({
      id: chatId,
      name: "grid-ai",
      model,
      extended_thinking: false,
      memory_enabled: false,
      visibility: "private" as never,
    });

    const schema = buildGridStateSchema(gridApi);
    const instruction = [
      "You translate a user's request about a data grid into AG Grid state JSON.",
      "Reply with ONLY one JSON object, no markdown and no prose, shaped as",
      '{"gridState": <state>} where <state> may contain sort, filter, rowGroup,',
      "columnVisibility, columnOrder, columnPinning, aggregation, pagination.",
      "Use column ids exactly as listed. Understand the intent, not exact words.",
      `Columns: ${JSON.stringify(columns.map((c) => ({ id: c.colId, name: c.name, kind: c.kind })))}`,
      `Current state: ${JSON.stringify(gridApi.getState())}`,
      `JSON schema: ${JSON.stringify(schema)}`,
      `User request: ${prompt}`,
    ].join("\n");

    await api.sendChatMessage(chatId, instruction);

    const deadline = Date.now() + 60_000;
    let after: string | undefined;
    let text = "";
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 700));
      const page = await api.readChatEvents(chatId, after);
      for (const event of page.events) {
        if (event.entry_id) after = event.entry_id;
        if (event.type !== "assistant_message") continue;
        const parts = (event.content ?? [])
          .filter((part) => part.type === "text" && part.text)
          .map((part) => part.text ?? "");
        if (parts.length > 0) text = parts.join("\n");
      }
      if (text && !page.turn_running) break;
    }
    if (!text) return null;

    const body = text
      .replace(/^```(?:json)?/gm, "")
      .replace(/```$/gm, "")
      .trim();
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    const parsed = JSON.parse(body.slice(start, end + 1)) as {
      gridState?: unknown;
    };
    const state = parsed.gridState ?? parsed;
    if (!state || typeof state !== "object") return null;
    const keys: Array<keyof GridState> = [
      "sort",
      "filter",
      "rowGroup",
      "pivot",
      "columnVisibility",
      "columnOrder",
      "columnPinning",
      "aggregation",
      "pagination",
    ];
    return keys.some((key) => key in (state as object))
      ? (state as GridState)
      : null;
  } catch {
    return null;
  } finally {
    if (chatId) {
      try {
        await api.deleteChat(chatId);
      } catch {
        // The turn is the product action; a failed cleanup must not surface.
      }
    }
  }
}
