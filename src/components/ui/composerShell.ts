export const COMPOSER_SHELL_CLASS =
  "flex w-full flex-col rounded-composer border border-border bg-background ps-3.5 pe-2 pt-1.5 pb-2 " +
  "shadow-composer " +
  "transition-[box-shadow,border-color] duration-(--duration-menu) ease-out-soft " +
  "focus-within:border-[var(--color-accent)]/35 focus-within:shadow-composer-focus " +
  "dark:bg-[var(--color-surface)]";

export const COMPOSER_INPUT_CLASS =
  "w-full resize-none bg-transparent text-[16px] sm:text-lead outline-none placeholder:text-muted-foreground/80 " +
  "px-1.5 py-[9px] leading-[1.4] [field-sizing:content] max-h-[200px] overflow-y-auto";

export const COMPOSER_ACTIONS_CLASS = "flex items-center gap-1";

// The voice and send buttons sit side by side; on a phone they get finger-sized
// targets and a wider gap, so a tap meant for send doesn't start dictation.
export const COMPOSER_END_ACTIONS_CLASS =
  "ms-auto flex items-center gap-[10px] sm:gap-1";

export const COMPOSER_SEND_CLASS =
  "ui-press flex size-[40px] sm:size-8 shrink-0 items-center justify-center rounded-pill bg-primary text-primary-foreground " +
  "transition-[background-color,color,transform] duration-(--duration-press) ease-out-soft " +
  "hover:bg-[var(--color-accent-hover)] " +
  "disabled:bg-[var(--color-surface-2)] disabled:text-[var(--color-text-dim)]";
