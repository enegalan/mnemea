export function detectIsTauri(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const anyWindow = window as any;

  // Heuristic: Tauri injects internals on the window object.
  return (
    typeof anyWindow.__TAURI__ !== "undefined" ||
    typeof anyWindow.__TAURI_INTERNALS__ !== "undefined" ||
    typeof anyWindow.__TAURI_METADATA__ !== "undefined"
  );
}

export const isTauri: boolean = detectIsTauri();

