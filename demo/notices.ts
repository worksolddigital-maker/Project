export type NoticeTone = "info" | "warning" | "error";

/** Storage problems shown in the corner of the demo (warnings and errors only). */
export function notify(message: string, tone: NoticeTone = "info") {
  window.dispatchEvent(new CustomEvent("demo:notice", { detail: { message, tone } }));
}
