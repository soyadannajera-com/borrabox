import React, { useEffect, useState } from 'react';
import { Check, Link2, LogOut, X } from 'lucide-react';
import { VALIDATION_LIMITS } from '../types/storybox';

interface PenNameModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPenName: string;
  currentBio: string;
  isAnonymous: boolean;
  isSignedIn: boolean;
  userEmail: string | null;
  linkingGoogle: boolean;
  onSaveProfile: (penName: string, bio: string) => Promise<void>;
  onLinkGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function PenNameModal({
  isOpen,
  onClose,
  currentPenName,
  currentBio,
  isAnonymous,
  isSignedIn,
  userEmail,
  linkingGoogle,
  onSaveProfile,
  onLinkGoogle,
  onSignOut,
}: PenNameModalProps) {
  const [penName, setPenName] = useState(currentPenName);
  const [bio, setBio] = useState(currentBio);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPenName(currentPenName === 'Anónimo' ? '' : currentPenName);
    setBio(currentBio);
    setErrorMsg(null);
  }, [isOpen, currentPenName, currentBio]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSaveProfile(penName.trim() || 'Anónimo', bio.trim());
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar tu seudónimo.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="penname-modal-title"
      className="fixed inset-0 z-50 bg-[#222222]/55 dark:bg-[#0D0C0B]/80 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[460px] bg-[#FFFFFF] dark:bg-[#24211E] border border-[#E6E2D8] dark:border-[#36312B] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E6E2D8] dark:border-[#36312B]">
          <h2
            id="penname-modal-title"
            className="font-literary text-xl font-semibold text-[#222222] dark:text-[#E0D8CC]"
          >
            Tu seudónimo y cuenta
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1 text-[#5C564D] dark:text-[#A89E90] hover:text-[#222222] dark:hover:text-[#E0D8CC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="modal-penname-input"
              className="block text-xs font-medium text-[#6B645A] dark:text-[#A09688]"
            >
              Seudónimo literario
            </label>
            <input
              id="modal-penname-input"
              type="text"
              maxLength={VALIDATION_LIMITS.AUTHOR_PEN_NAME_MAX}
              value={penName}
              onChange={(e) => setPenName(e.target.value)}
              placeholder="Anónimo"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] dark:bg-[#1A1816] border border-[#E6E2D8] dark:border-[#36312B] text-[#222222] dark:text-[#E0D8CC] placeholder:text-[#8A8276] rounded-sm focus:outline-none focus:border-[#2C4A6E] dark:focus:border-[#86ACD6]"
            />
            <p className="text-xs text-[#7A7267] dark:text-[#8E8477]">
              Si lo dejas vacío, tus relatos se firmarán como «Anónimo».
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="modal-bio-input"
              className="block text-xs font-medium text-[#6B645A] dark:text-[#A09688]"
            >
              Nota breve de autor (opcional)
            </label>
            <textarea
              id="modal-bio-input"
              rows={2}
              maxLength={VALIDATION_LIMITS.BIO_MAX}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ej. Escribo microrrelatos en trenes de medianoche."
              className="w-full px-3.5 py-2 text-sm bg-[#FAF8F5] dark:bg-[#1A1816] border border-[#E6E2D8] dark:border-[#36312B] text-[#222222] dark:text-[#E0D8CC] placeholder:text-[#8A8276] rounded-sm focus:outline-none focus:border-[#2C4A6E] dark:focus:border-[#86ACD6] resize-none"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-[#9E2A2B] dark:text-[#E58A8A]" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium bg-[#B85D43] text-[#FAF8F5] hover:bg-[#9F4D36] dark:bg-[#C46A4F] dark:text-[#1A1816] rounded-sm transition-colors cursor-pointer disabled:opacity-40"
            >
              {saving ? 'Guardando...' : 'Guardar seudónimo'}
            </button>
          </div>
        </form>

        {/* Account linking / Google session status */}
        <div className="mt-6 pt-5 border-t border-[#E6E2D8] dark:border-[#36312B] space-y-3">
          {isSignedIn && !isAnonymous ? (
            <div className="space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-[#3A3630] dark:text-[#D4CBC0]">
                <Check className="w-4 h-4 text-[#2C4A6E] dark:text-[#86ACD6] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Cuenta de Google vinculada</p>
                  {userEmail && (
                    <p className="text-[#6B645A] dark:text-[#A09688] mt-0.5">
                      {userEmail}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 text-xs text-[#6B645A] dark:text-[#A09688] hover:text-[#9E2A2B] dark:hover:text-[#E58A8A] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[#5C564D] dark:text-[#A89E90]">
                {isSignedIn
                  ? 'Actualmente escribes con una sesión anónima temporal. Vincula tu cuenta de Google para conservar tus relatos, aplausos y Mi Estantería en cualquier dispositivo.'
                  : 'Conecta tu cuenta de Google para publicar relatos, aplaudir y guardar lecturas en Mi Estantería.'}
              </p>
              <button
                type="button"
                onClick={onLinkGoogle}
                disabled={linkingGoogle}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#2C4A6E] text-[#2C4A6E] hover:bg-[#2C4A6E] hover:text-[#FAF8F5] dark:border-[#86ACD6] dark:text-[#86ACD6] dark:hover:bg-[#86ACD6] dark:hover:text-[#1A1816] rounded-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                <Link2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {linkingGoogle
                    ? 'Conectando con Google...'
                    : isSignedIn
                      ? 'Vincular cuenta de Google'
                      : 'Continuar con Google'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
