import { useCallback, useEffect, useRef } from "react";

import { atRef, basenameOf } from "@/lib/chatInsert";
import { parseAttachmentRefs } from "@/lib/attachmentRefs";
import { chipIconSvg } from "@/components/assistant-ui/mentionChipIcon";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import { detectDir } from "@/lib/detectDir";

function coarsePointer(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

export interface MentionRef {
  path: string;
  name: string;
  isDir: boolean;
}

interface Props {
  value: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  registerInsert?: (fn: ((item: MentionRef) => void) | null) => void;
  onPasteFiles?: (files: File[]) => void;
}

const CHIP_CLASS =
  "mx-0.5 inline-flex items-center gap-1 rounded border " +
  "border-[var(--color-border)] bg-[var(--color-surface-2)] px-1 py-px " +
  "align-baseline font-mono text-[0.85em] text-[var(--color-accent)] " +
  "select-none";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildChip(path: string, isDir: boolean): HTMLSpanElement {
  const name = basenameOf(path) || path;
  const span = document.createElement("span");
  span.contentEditable = "false";
  span.dir = "auto";
  span.dataset.mentionPath = path;
  span.dataset.mentionDir = isDir ? "1" : "";
  span.title = path;
  span.className = CHIP_CLASS;
  const icon = chipIconSvg(name, isDir);
  span.innerHTML =
    `${icon}<span>${escapeHtml(name)}</span>` +
    `<span data-mention-remove class="ms-0.5 cursor-pointer opacity-70 hover:opacity-100" aria-hidden="true">×</span>`;
  return span;
}

function renderValue(el: HTMLElement, value: string): void {
  el.textContent = "";
  const refs = parseAttachmentRefs(value);
  let cursor = 0;
  for (const ref of refs) {
    if (ref.start > cursor) {
      el.appendChild(document.createTextNode(value.slice(cursor, ref.start)));
    }
    el.appendChild(buildChip(ref.path, ref.isDir));
    cursor = ref.end;
  }
  if (cursor < value.length) {
    el.appendChild(document.createTextNode(value.slice(cursor)));
  }
}

function serialize(el: HTMLElement): string {
  let out = "";
  const walk = (node: Node, topLevel: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += node.textContent ?? "";
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const e = node as HTMLElement;
    if (e.dataset.mentionPath !== undefined) {
      out += atRef(e.dataset.mentionPath, e.dataset.mentionDir === "1");
      return;
    }
    if (e.tagName === "BR") {
      out += "\n";
      return;
    }
    if (topLevel && e.tagName === "DIV" && out && !out.endsWith("\n")) {
      out += "\n";
    }
    e.childNodes.forEach((c) => walk(c, false));
  };
  el.childNodes.forEach((c) => walk(c, true));
  return out;
}

function placeCaretAtEnd(el: HTMLElement): void {
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

function insertNodeAtCaret(el: HTMLElement, node: Node): void {
  const sel = window.getSelection();
  let range: Range;
  if (
    sel &&
    sel.rangeCount > 0 &&
    el.contains(sel.getRangeAt(0).commonAncestorContainer)
  ) {
    range = sel.getRangeAt(0);
    range.deleteContents();
  } else {
    range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
  }
  range.insertNode(node);
  range.setStartAfter(node);
  range.collapse(true);
  sel?.removeAllRanges();
  sel?.addRange(range);
}

// A composer that mounts while the user types elsewhere (a file rename in the
// tree, when opening a file swaps the page layout) must not take the focus:
// the field it leaves submits on blur, with whatever was typed so far.
function typingElsewhere(): boolean {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  return (
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement ||
    active instanceof HTMLSelectElement ||
    active.isContentEditable
  );
}

export function MentionInput({
  value,
  onChange,
  onSubmit,
  placeholder,
  className,
  autoFocus,
  disabled = false,
  onFocus,
  onBlur,
  registerInsert,
  onPasteFiles,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef<string>(value);
  const composing = useRef(false);

  const emit = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const text = serialize(el);
    lastEmitted.current = text;
    onChange(text);
  }, [onChange]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    renderValue(el, value);
    lastEmitted.current = value;
    if (autoFocus && !disabled && !typingElsewhere()) {
      el.focus();
      placeCaretAtEnd(el);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (value === lastEmitted.current) return;
    renderValue(el, value);
    lastEmitted.current = value;
    if (document.activeElement === el) placeCaretAtEnd(el);
  }, [value]);

  const insert = useCallback(
    (item: MentionRef) => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      insertNodeAtCaret(el, buildChip(item.path, item.isDir));
      insertNodeAtCaret(el, document.createTextNode(" "));
      emit();
    },
    [emit],
  );

  useEffect(() => {
    registerInsert?.(disabled ? null : insert);
    return () => registerInsert?.(null);
  }, [registerInsert, insert, disabled]);

  useEffect(() => {
    const el = ref.current;
    if (disabled && el && document.activeElement === el) el.blur();
  }, [disabled]);

  return (
    <div
      ref={ref}
      role="textbox"
      aria-multiline="true"
      aria-label={t("chatMessageInput")}
      tabIndex={disabled ? -1 : 0}
      data-mention-input=""
      data-placeholder={placeholder}
      aria-disabled={disabled || undefined}
      contentEditable={!disabled}
      suppressContentEditableWarning
      dir={value ? "auto" : detectDir(placeholder ?? "")}
      onFocus={onFocus}
      onBlur={onBlur}
      className={cn(
        "whitespace-pre-wrap break-words",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
      onInput={() => {
        if (disabled || composing.current) return;
        emit();
      }}
      onCompositionStart={() => {
        composing.current = true;
      }}
      onCompositionEnd={() => {
        composing.current = false;
        if (disabled) return;
        emit();
      }}
      onKeyDown={(e) => {
        if (disabled) return;
        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
          // Phone keyboards have no Shift+Enter: there Enter is a newline and
          // the Send button sends (ChatGPT / Claude mobile).
          if (e.shiftKey || coarsePointer()) {
            e.preventDefault();
            insertNodeAtCaret(e.currentTarget, document.createTextNode("\n"));
            emit();
            return;
          }
          e.preventDefault();
          onSubmit();
          return;
        }
        if (e.key === "Backspace") {
          const sel = window.getSelection();
          if (sel && sel.isCollapsed && sel.rangeCount > 0) {
            const r = sel.getRangeAt(0);
            const before =
              r.startOffset > 0 &&
              r.startContainer.nodeType === Node.ELEMENT_NODE
                ? r.startContainer.childNodes[r.startOffset - 1]
                : r.startOffset === 0
                  ? r.startContainer.previousSibling
                  : null;
            if (
              before &&
              before.nodeType === Node.ELEMENT_NODE &&
              (before as HTMLElement).dataset?.mentionPath !== undefined
            ) {
              e.preventDefault();
              (before as HTMLElement).remove();
              emit();
            }
          }
        }
      }}
      onPaste={(e) => {
        if (disabled) {
          e.preventDefault();
          return;
        }
        const files = Array.from(e.clipboardData.files ?? []);
        if (files.length && onPasteFiles) {
          e.preventDefault();
          onPasteFiles(files);
          return;
        }
        e.preventDefault();
        const text = e.clipboardData.getData("text/plain");
        if (text) {
          insertNodeAtCaret(e.currentTarget, document.createTextNode(text));
          emit();
        }
      }}
      onClick={(e) => {
        if (disabled) return;
        const target = e.target as HTMLElement;
        const remove = target.closest("[data-mention-remove]");
        if (remove) {
          e.preventDefault();
          remove.closest("[data-mention-path]")?.remove();
          emit();
        }
      }}
    />
  );
}
