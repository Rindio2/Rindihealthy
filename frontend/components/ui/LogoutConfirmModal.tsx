"use client";

import { useEffect, useRef } from "react";
import { LogOut } from "lucide-react";
import { activateFocusTrap } from "@/lib/utils/modal";
import { useTranslation } from "@/lib/i18n";

type LogoutConfirmModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  isLoading?: boolean;
};

export function LogoutConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
}: LogoutConfirmModalProps) {
  const { t } = useTranslation();
  const modalRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const modal = modalRef.current;
    if (!modal) return;

    return activateFocusTrap({
      container: modal,
      initialFocus: cancelButtonRef.current,
      onEscape: onClose,
    });
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="confirm-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) {
          onClose();
        }
      }}
    >
      <div
        className="confirm-modal-box"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-confirm-title"
        tabIndex={-1}
      >
        <div className="confirm-modal-icon" aria-hidden="true">
          <LogOut size={26} />
        </div>

        <h3 id="logout-confirm-title" className="confirm-modal-title">
          {t.auth.logoutConfirmTitle}
        </h3>

        <p className="confirm-modal-desc">
          {t.auth.logoutConfirmDesc}
        </p>

        <div className="confirm-modal-actions">
          <button
            ref={cancelButtonRef}
            type="button"
            className="confirm-btn-cancel"
            onClick={onClose}
            disabled={isLoading}
          >
            {t.auth.cancelBtn}
          </button>
          <button
            type="button"
            className="confirm-btn-logout"
            onClick={() => void onConfirm()}
            disabled={isLoading}
          >
            <LogOut size={16} />
            <span>{isLoading ? t.common.loading : t.auth.logoutBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
