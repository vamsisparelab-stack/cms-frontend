import { useLayoutEffect, useRef, useState } from "react";

async function compress(file: File, logo: boolean) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024)
    throw new Error("Choose a PNG, JPEG or WebP up to 10 MB.");

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image editing is unavailable in this browser.");
    for (const size of logo ? [640, 480, 320] : [960, 720, 540, 360, 240]) {
      const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL("image/webp", logo ? 0.94 : 0.82);
      if (!url.startsWith("data:image/webp;base64,"))
        throw new Error("This browser cannot export WebP. Use an image URL instead.");
      if (url.length <= 65536) return url;
    }
    throw new Error("Choose a smaller image or use an HTTPS URL.");
  } finally {
    bitmap.close();
  }
}

export default function ImagePicker({ logo, disabled, onSelect }: {
  logo: boolean;
  disabled: boolean;
  onSelect: (url: string) => void;
}) {
  const [status, setStatus] = useState("");
  const latest = useRef(onSelect);
  useLayoutEffect(() => { latest.current = onSelect; }, [onSelect]);

  return (
    <>
      <input
        type="file"
        aria-label={logo ? "Upload logo" : "Upload product photo"}
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled || status === "Compressing..."}
        onChange={async (event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = "";
          if (!file) return;
          setStatus("Compressing...");
          try {
            const url = await compress(file, logo);
            if (input.isConnected) latest.current(url);
            setStatus("");
          } catch (error) {
            setStatus(error instanceof DOMException || !(error instanceof Error)
              ? "Cannot read this image. Try another file." : error.message);
          }
        }}
      />
      <small role="status">{status || "PNG, JPEG or WebP up to 10 MB. Compressed images count toward the 512 KiB draft limit."}</small>
    </>
  );
}
