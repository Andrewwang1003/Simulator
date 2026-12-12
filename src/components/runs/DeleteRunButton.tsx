"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { removeRun } from "@/server/actions/runs";

export default function DeleteRunButton({ id, name }: { id: number; name: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={pending}
      aria-label={`Delete ${name}`}
      onClick={() => {
        if (confirm(`Delete "${name}"?`)) start(() => removeRun(id).then(() => undefined));
      }}
    >
      {pending ? "Deleting…" : "Delete"}
    </Button>
  );
}
