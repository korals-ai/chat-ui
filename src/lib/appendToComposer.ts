interface ComposerTextHandle {
  getState(): { text: string };
  setText(text: string): void;
}

export function appendToComposer(
  composer: ComposerTextHandle,
  addition: string,
): void {
  const current = composer.getState().text;
  const sep = current && !current.endsWith(" ") ? " " : "";
  composer.setText(`${current}${sep}${addition}`);
}
