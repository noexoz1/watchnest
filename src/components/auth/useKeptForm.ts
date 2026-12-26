import { startTransition } from "react";

// React empties a form after its action has run. That would throw away a typed
// password because of a mistake in another field, so these forms are sent by
// hand. Without JavaScript they still post normally through `action`.
export function useKeptForm(action: (formData: FormData) => void, pending: boolean) {
  return {
    action,
    onSubmit(event: React.FormEvent<HTMLFormElement>) {
      event.preventDefault();
      if (pending) return;
      const formData = new FormData(event.currentTarget);
      startTransition(() => action(formData));
    },
  };
}
