// Avatar por defecto (SVG embebido, no requiere archivos en /public)
export const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" fill="#cbd5e1"/>
      <circle cx="32" cy="24" r="11" fill="#64748b"/>
      <path d="M10 60c2-14 12-20 22-20s20 6 22 20z" fill="#64748b"/>
    </svg>`
  );
