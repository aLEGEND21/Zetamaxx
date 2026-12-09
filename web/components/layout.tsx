import type { ReactNode } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

// The app's own page furniture, built on the primitives in components/ui.

export function PageShell({ title, actions, children }: { title?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-content flex-1 px-4 py-8">
      {(title || actions) && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          {title && <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>}
          {actions}
        </div>
      )}
      {children}
    </main>
  );
}

/** A card with a heading line: the title on the left and, on the right, `aside` (a control, a
 *  legend). A card with neither is just `Card` from components/ui/card. */
export function TitledCard({ title, aside, children, className }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={className}>
      {(title || aside) && (
        <CardHeader>
          {title && <CardTitle>{title}</CardTitle>}
          {aside}
        </CardHeader>
      )}
      {children}
    </Card>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted">{children}</p>;
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="py-6 text-center text-sm text-danger">
      {children}
    </p>
  );
}
