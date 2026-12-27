export function OpeningDetailsOverlay() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-xl bg-black/55 text-sm font-medium text-white"
      role="status"
    >
      Opening details…
    </div>
  );
}
