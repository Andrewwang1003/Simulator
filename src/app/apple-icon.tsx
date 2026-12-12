import { ImageResponse } from "next/og";

// Home-screen icon for iOS (and Safari's fallback tab icon), rendered to PNG at build time.
// Same drawing as app/icon.svg; iOS rounds the corners itself, so the tile is square.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0c1a2b" }}>
        <svg width="180" height="180" viewBox="0 0 32 32">
          <path d="M9.5 22.5 22 10" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
          <circle cx="9.5" cy="22.5" r="4.5" fill="#ffffff" />
          <circle cx="22.5" cy="9.5" r="3.6" fill="#a78bfa" />
        </svg>
      </div>
    ),
    size,
  );
}
