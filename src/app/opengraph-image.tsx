import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "EgimuLMS — LMS & Manajemen Mentor untuk Program Pendampingan";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const logoPath = path.join(process.cwd(), "public", "logo.png");
  const logoBase64 = `data:image/png;base64,${readFileSync(logoPath).toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#ffffff",
          padding: "64px 72px",
          fontFamily:
            'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          border: "1px solid #e6e6e6",
        }}
      >
        {/* Top Brand Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <img
              src={logoBase64}
              width={56}
              height={56}
              alt="Egimu"
              style={{ objectFit: "contain" }}
            />
            <span
              style={{
                fontSize: "28px",
                fontWeight: 700,
                color: "#000000",
                letterSpacing: "-0.02em",
              }}
            >
              EgimuLMS
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 16px",
              borderRadius: "9999px",
              backgroundColor: "#f2f9ff",
              border: "1px solid rgba(0, 117, 222, 0.22)",
              color: "#0068c5",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            lms.egimu.com
          </div>
        </div>

        {/* Center Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              color: "#000000",
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
            }}
          >
            LMS dan manajemen mentor untuk program pendampingan.
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#615d59",
              lineHeight: 1.45,
            }}
          >
            Ruang kelas, review esai langsung, absensi peserta, dan tracking jam
            kerja mentor dalam satu portal.
          </div>
        </div>

        {/* Bottom Highlights */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "24px",
            borderTop: "1px solid #e6e6e6",
            fontSize: "19px",
            color: "#706c67",
          }}
        >
          <div style={{ display: "flex", gap: "28px" }}>
            <span>Review Esai Inline</span>
            <span>•</span>
            <span>Absensi &amp; Jam Kerja Mentor</span>
            <span>•</span>
            <span>Bank Materi Terpusat</span>
          </div>
          <span style={{ color: "#000000", fontWeight: 600 }}>
            by Noufal Rizka
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
