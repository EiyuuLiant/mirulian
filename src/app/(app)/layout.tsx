import { Suspense } from "react";
import { Navbar } from "@/components/navbar";
import { createClient } from "@/lib/supabase/server";

async function NavbarLoader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <Navbar isAuthenticated={Boolean(user)} />;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col bg-background has-[[data-mobile-bottom-nav]]:pb-20 md:has-[[data-mobile-bottom-nav]]:pb-0">
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="sticky top-0 z-40 h-14 border-b border-border/60 bg-background/80 backdrop-blur-md md:h-16"
          />
        }
      >
        <NavbarLoader />
      </Suspense>
      <main className="mx-auto flex-1 w-full max-w-6xl px-4 py-6 sm:px-6 md:py-8">
        {children}
      </main>
    </div>
  );
}
