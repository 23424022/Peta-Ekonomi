export function LiquidGlassBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#edf5f1]"
      style={{
        backgroundImage: [
          "radial-gradient(ellipse 70% 45% at 50% 0%, rgba(255, 255, 255, 0.88) 0%, transparent 65%)",
          "radial-gradient(circle 42vw at 6% 8%, rgba(31, 110, 85, 0.16) 0%, rgba(74, 139, 113, 0.08) 45%, transparent 72%)",
          "radial-gradient(circle 38vw at 94% 10%, rgba(74, 139, 113, 0.16) 0%, rgba(31, 110, 85, 0.06) 48%, transparent 74%)",
          "radial-gradient(circle 34vw at 8% 54%, rgba(74, 139, 113, 0.1) 0%, transparent 70%)",
          "radial-gradient(circle 40vw at 90% 92%, rgba(31, 110, 85, 0.14) 0%, rgba(74, 139, 113, 0.07) 48%, transparent 74%)",
          "linear-gradient(160deg, #f4faf7 0%, #edf5f1 50%, #e4f0ea 100%)",
        ].join(", "),
      }}
    />
  );
}
