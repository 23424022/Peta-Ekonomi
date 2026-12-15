export function LiquidGlassBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#EDF2EF]"
      style={{
        backgroundImage:
          "linear-gradient(180deg, #F2F6F3 0%, #EDF2EF 420px, #EDF2EF 100%)",
      }}
    />
  );
}
