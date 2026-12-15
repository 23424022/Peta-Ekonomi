export function LiquidGlassBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#f8fafc]"
      style={{
        backgroundImage:
          "linear-gradient(180deg, #ffffff 0%, #f8fafc 420px, #f8fafc 100%)",
      }}
    />
  );
}
