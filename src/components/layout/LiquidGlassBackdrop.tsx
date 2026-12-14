export function LiquidGlassBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#f5f8f6]"
      style={{
        backgroundImage: [
          "radial-gradient(rgba(20, 92, 70, 0.065) 1px, transparent 1px)",
          "radial-gradient(ellipse 75% 48% at 50% 0%, rgba(255, 255, 255, 0.94) 0%, transparent 65%)",
          "radial-gradient(circle 40vw at 6% 8%, rgba(20, 92, 70, 0.11) 0%, rgba(61, 122, 99, 0.05) 45%, transparent 72%)",
          "radial-gradient(circle 34vw at 94% 12%, rgba(181, 137, 56, 0.08) 0%, rgba(61, 122, 99, 0.04) 48%, transparent 74%)",
          "radial-gradient(circle 38vw at 90% 90%, rgba(20, 92, 70, 0.09) 0%, rgba(61, 122, 99, 0.04) 48%, transparent 74%)",
          "linear-gradient(165deg, #f8fbf9 0%, #f4f8f5 52%, #ebf3ee 100%)",
        ].join(", "),
        backgroundSize: "28px 28px, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%",
      }}
    />
  );
}
