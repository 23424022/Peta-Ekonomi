"use client";

import * as React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px 16px",
          backgroundColor: "#edf5f1",
          color: "#1e293b",
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "400px",
            backgroundColor: "#ffffff",
            border: "1px solid rgba(31, 110, 85, 0.16)",
            borderRadius: "20px",
            padding: "28px 24px",
            textAlign: "center",
            boxShadow: "0 18px 40px -14px rgba(14, 45, 35, 0.2)",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "44px",
              height: "44px",
              borderRadius: "14px",
              backgroundColor: "#143e31",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "16px",
              marginBottom: "14px",
            }}
          >
            NU
          </div>
          <h1
            style={{
              margin: "0 0 8px",
              fontSize: "18px",
              color: "#143e31",
            }}
          >
            Peta Perekonomian NU Sidoarjo
          </h1>
          <p
            style={{
              margin: "0 0 22px",
              fontSize: "13px",
              lineHeight: 1.55,
              color: "#475569",
            }}
          >
            Terjadi gangguan saat memuat aplikasi. Sentuh tombol di bawah untuk
            memuat ulang halaman.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              width: "100%",
              height: "42px",
              border: 0,
              borderRadius: "12px",
              backgroundColor: "#1f6e55",
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Muat Ulang Halaman
          </button>
        </main>
      </body>
    </html>
  );
}
