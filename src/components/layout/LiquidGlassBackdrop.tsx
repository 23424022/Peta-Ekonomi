export function LiquidGlassBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#f6f8f7]"
      style={{
        backgroundImage: [
          "radial-gradient(rgba(15, 23, 42, 0.028) 1px, transparent 1px)",
          "linear-gradient(180deg, #f8faf9 0%, #f6f8f7 100%)",
        ].join(", "),
        backgroundSize: "28px 28px, 100% 100%",
      }}
    />
  );
}
