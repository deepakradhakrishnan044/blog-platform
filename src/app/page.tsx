import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-start justify-center gap-4 px-6">
      <h1 className="font-serif text-5xl font-semibold tracking-tight">
        Blog Platform
      </h1>
      <p className="text-muted-foreground">
        Setup complete. Phase 2 verified.
      </p>
      <Button>It works</Button>
    </main>
  );
}