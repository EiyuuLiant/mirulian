import { Suspense } from "react";
import { Navbar } from "@/components/navbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="sticky top-0 z-40 h-14 border-b border-border/60 bg-background/80 backdrop-blur-md md:h-16"
          />
        }
      >
        <Navbar />
      </Suspense>
      <main className="mx-auto flex-1 w-full max-w-6xl px-4 py-6 pb-24 sm:px-6 md:pb-8">
        {children}
      </main>
    </div>
  );
}
