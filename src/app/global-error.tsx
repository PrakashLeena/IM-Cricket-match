"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center" }}>
        <div>
          <h1 style={{ color: "#0b2c6b" }}>IM MATCH 2026</h1>
          <p>Something went wrong. Please try again.</p>
          <button onClick={reset} style={{ padding: "10px 18px", borderRadius: 8, border: 0, background: "#0b2c6b", color: "#fff", fontWeight: 600 }}>
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}