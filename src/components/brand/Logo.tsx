export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <img
      src="/brand/logo-mark.svg"
      alt="述影漫界"
      width={size}
      height={size}
      style={{ width: size, height: size }}
    />
  );
}

export function LogoFull({ className = "" }: { className?: string }) {
  return <img src="/brand/logo-full.svg" alt="述影漫界" className={className} />;
}
