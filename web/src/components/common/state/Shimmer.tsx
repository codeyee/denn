export function Shimmer({ className }: { className: string }) {
  return (
    <div className={`${className} relative overflow-hidden`}>
      <div
        className="absolute inset-0 animate-glare pointer-events-none"
        style={{
          background:
            "linear-gradient(-45deg, transparent 40%, var(--color-glare) 45%, var(--color-glare) 55%, transparent 60%)",
          backgroundSize: "200% 200%",
          backgroundRepeat: "no-repeat",
        }}
      />
    </div>
  );
}
