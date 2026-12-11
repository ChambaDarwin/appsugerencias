import type { PostImage } from "../types";

export default function PostImages({ images }: { images: PostImage[] }) {
  const n = images.length;
  if (n === 0) return null;

  return (
    <div
      style={{
        display: "grid", gap: 2, marginTop: 10,
        gridTemplateColumns: n === 1 ? "1fr" : "1fr 1fr",
        gridAutoRows: n === 1 ? "auto" : n === 2 ? 300 : 180,
      }}
    >
      {images.map((img, i) => (
        <a
          key={img.path}
          href={img.url}
          target="_blank"
          rel="noreferrer"
          style={{ display: "block", overflow: "hidden", gridRow: n === 3 && i === 0 ? "1 / span 2" : undefined }}
        >
          <img
            src={img.url}
            style={{
              width: "100%", display: "block", objectFit: "cover",
              height: n === 1 ? "auto" : "100%", maxHeight: n === 1 ? 520 : undefined,
            }}
          />
        </a>
      ))}
    </div>
  );
}
