import { showToast } from "nextjs-toast-notify";

export function notify(kind: "success" | "error" | "info", message: string) {
  showToast[kind](message, {
    position: "bottom-right",
    duration: kind === "error" ? 5000 : 2500,
    progress: false,
  });
}
