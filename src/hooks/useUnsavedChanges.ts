import { useState, useEffect, useCallback } from "react";

export type LeaveAction = () => void;

export interface UseUnsavedChangesReturn {
  showModal: boolean;
  isDirty: boolean;
  requestLeave: (onLeave: LeaveAction) => void;
  handleCancel: () => void;
  handleConfirm: () => void;
}

let suppressBeforeUnload = false;

/**
 * Temporarily suppresses or re-enables the native browser `beforeunload` prompt
 * across all mounted `useUnsavedChanges` hooks (for confirmed logout / 401 redirects).
 */
export const setSuppressBeforeUnload = (suppress: boolean): void => {
  suppressBeforeUnload = suppress;
};

export const useUnsavedChanges = (
  isDirty: boolean,
): UseUnsavedChangesReturn => {
  const [showModal, setShowModal] = useState<boolean>(false);
  const [leaveAction, setLeaveAction] = useState<LeaveAction | null>(null);

  // Warn on browser tab / window close or reload if form is dirty
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty && !suppressBeforeUnload) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const requestLeave = useCallback(
    (onLeave: LeaveAction) => {
      if (isDirty) {
        setLeaveAction(() => onLeave);
        setShowModal(true);
        return;
      }
      onLeave();
    },
    [isDirty],
  );

  const handleCancel = useCallback(() => {
    setShowModal(false);
    setLeaveAction(null);
  }, []);

  const handleConfirm = useCallback(() => {
    setShowModal(false);
    if (leaveAction) {
      leaveAction();
    }
    setLeaveAction(null);
  }, [leaveAction]);

  return {
    showModal,
    isDirty,
    requestLeave,
    handleCancel,
    handleConfirm,
  };
};

export default useUnsavedChanges;
