import logoOnDark from "@/assets/brand/cocinia-logo-light.png";
import logoOnLight from "@/assets/brand/cocinia-logo-dark.png";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <>
      <img src={logoOnLight} alt="Cocinia" className={cn("w-auto dark:hidden", className)} />
      <img src={logoOnDark} alt="Cocinia" className={cn("hidden w-auto dark:block", className)} />
    </>
  );
}
