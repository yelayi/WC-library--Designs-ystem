import { useId } from "react";

/** Ids and aria attributes that link a control to its label and message. */
export function useFieldIds(id?: string, hasMessage?: boolean) {
  const autoId = useId();
  const controlId = id ?? `ds-${autoId.replace(/:/g, "")}`;
  const messageId = `${controlId}-message`;
  return {
    controlId,
    messageId,
    describedBy: hasMessage ? messageId : undefined,
  };
}
