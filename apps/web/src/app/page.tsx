import { ComponentPreview } from "@/components/component-preview";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">Learning Coral</h1>
        <p className="text-muted-foreground">Web app placeholder</p>
      </div>
      <ComponentPreview />
    </main>
  );
}
