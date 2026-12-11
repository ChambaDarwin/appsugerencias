import { useEffect, useMemo, useRef } from "react";
import type { PostImage } from "../types";
import { ImageIcon } from "./icons";

export const MAX_PHOTOS = 4;

interface Props {
  existing: PostImage[];
  files: File[];
  onRemoveExisting: (path: string) => void;
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (index: number) => void;
}

const thumb = { position: "relative", width: 84, height: 84 } as const;
const xBtn = {
  position: "absolute", top: -6, right: -6, width: 22, height: 22, padding: 0, margin: 0,
  borderRadius: "50%", border: "none", background: "#333", color: "#fff", fontSize: 12, lineHeight: "22px",
} as const;

export default function PhotoPicker({ existing, files, onRemoveExisting, onAddFiles, onRemoveFile }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const total = existing.length + files.length;

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/"));
    e.target.value = "";
    onAddFiles(picked.slice(0, MAX_PHOTOS - total));
  };

  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
      {existing.map((img) => (
        <div key={img.path} style={thumb}>
          <img src={img.url} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }} />
          <button style={xBtn} onClick={() => onRemoveExisting(img.path)}>✕</button>
        </div>
      ))}
      {previews.map((src, i) => (
        <div key={src} style={thumb}>
          <img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }} />
          <button style={xBtn} onClick={() => onRemoveFile(i)}>✕</button>
        </div>
      ))}
      {total < MAX_PHOTOS && (
        <button
          title="Agregar fotos"
          onClick={() => inputRef.current?.click()}
          style={{ display: "flex", alignItems: "center", gap: 6, color: "#45bd62", border: "none", background: "transparent", padding: 6, margin: 0 }}
        >
          <ImageIcon size={28} />
          <span style={{ fontSize: 13, color: "#65676b" }}>{total}/{MAX_PHOTOS}</span>
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={onPick} />
    </div>
  );
}
