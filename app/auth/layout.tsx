import { isDemoMode } from "@/lib/demo/mode";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {isDemoMode() && (
        <p role="note" className="bg-foreground px-4 py-3 text-center text-sm text-background">
          This is the demo, so signing in is off. Use the Demo button in the corner to pick a person.
        </p>
      )}
      {children}
    </>
  );
}
