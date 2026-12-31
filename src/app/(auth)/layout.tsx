import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Link
            href="/discover"
            className="flex flex-col items-center gap-2 transition-opacity hover:opacity-85"
          >
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-foreground ring-1 ring-primary/20">
              <Logo className="size-7" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Mirulian</h1>
          </Link>
          <p className="text-sm text-muted-foreground">
            Simpan ingatan &amp; rencana rewatch anime favoritmu.
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}
