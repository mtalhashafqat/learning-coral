import { Wordmark } from "@lc/ui/components/wordmark";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="sr-only">Learning Coral</h1>
      <Wordmark aria-hidden="true" className="h-10 sm:h-14" />
      <p className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        One place for your institution, its teachers, students and parents.
      </p>
      <p className="text-muted-foreground">Coming soon.</p>
    </main>
  );
}
