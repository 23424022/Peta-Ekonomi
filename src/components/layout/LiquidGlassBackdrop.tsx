export function LiquidGlassBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#dde7e1]"
      style={{
        backgroundImage: [
          "radial-gradient(rgba(15, 68, 51, 0.06) 1px, transparent 1px)",
          "radial-gradient(ellipse 75% 45% at 50% 0%, rgba(243, 247, 244, 0.72) 0%, transparent 65%)",
          "radial-gradient(circle 42vw at 8% 10%, rgba(20, 92, 70, 0.1) 0%, rgba(58, 117, 95, 0.05) 45%, transparent 72%)",
          "radial-gradient(circle 36vw at 92% 14%, rgba(181, 137, 56, 0.08) 0%, rgba(58, 117, 95, 0.04) 48%, transparent 74%)",
          "linear-gradient(168deg, #e4ede8 0%, #dce6e0 55%, #d2dfd8 100%)",
        ].join(", "),
        backgroundSize: "28px 28px, 100% 100%, 100% 100%, 100% 100%, 100% 100%",
      }}
    />
  );
}
