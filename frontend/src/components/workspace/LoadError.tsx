import { Button } from "@/components/ui/button";
export function LoadError({
  name,
  retry,
}: {
  name: string;
  retry: () => void;
}) {
  return (
    <div className="module-load-error" role="alert">
      <div>
        <strong>Couldn’t load {name}</strong>
        <p>Try again. Your saved work has not been changed.</p>
      </div>
      <Button variant="outline" size="sm" onClick={retry}>
        Retry
      </Button>
    </div>
  );
}
