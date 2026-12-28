'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, X, Lock, Image as ImageIcon } from 'lucide-react';
import { Faction } from '@/app/types';
import {
  CardsApiResponse,
  FactionCardFolder,
  findCardImageForLabel,
  findFactionCardFolder,
} from '@/lib/card-images';

const CARDS_PASSWORD = 'spearhead';
const SESSION_UNLOCK_KEY = 'spearhead_original_cards_unlocked';

interface OriginalCardsMenuProps {
  faction: Faction;
}

export function OriginalCardsMenu({ faction }: OriginalCardsMenuProps) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [cardFolder, setCardFolder] = useState<FactionCardFolder | null>(null);
  const [selectedLabel, setSelectedLabel] = useState<string>('');
  const [viewerCard, setViewerCard] = useState<{ label: string; url: string } | null>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_UNLOCK_KEY) === 'true') {
        setIsUnlocked(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/cards', { cache: 'no-store' })
      .then(res => res.json())
      .then((data: CardsApiResponse) => {
        if (!active) return;
        const folder = findFactionCardFolder(data.folders || {}, faction.name, faction.spearheadName);
        setCardFolder(folder);
      })
      .catch(err => {
        console.error('Failed to load original card index:', err);
      });
    return () => {
      active = false;
    };
  }, [faction.name, faction.spearheadName]);

  useEffect(() => {
    if (!viewerCard && !showPasswordModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewerCard(null);
        setShowPasswordModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewerCard, showPasswordModal]);

  const menuItems = useMemo(() => {
    const labels: string[] = ['Battle Traits', 'Regiment Abilities', 'Enhancements'];
    const seenUnits = new Set<string>();
    for (const unit of faction.units) {
      const normalized = unit.name.trim().toLowerCase();
      if (!seenUnits.has(normalized)) {
        seenUnits.add(normalized);
        labels.push(unit.name);
      }
    }
    return labels.map(label => ({
      label,
      image: findCardImageForLabel(cardFolder, label),
    }));
  }, [faction.units, cardFolder]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === CARDS_PASSWORD) {
      setIsUnlocked(true);
      setShowPasswordModal(false);
      setPasswordInput('');
      setPasswordError('');
      try {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, 'true');
      } catch {
        // Ignore storage access errors
      }
    } else {
      setPasswordError('Incorrect password.');
    }
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const label = e.target.value;
    setSelectedLabel('');
    if (!label) return;
    const item = menuItems.find(m => m.label === label);
    if (item?.image) {
      setViewerCard({ label: item.label, url: item.image.url });
    }
  };

  return (
    <>
      {!isUnlocked ? (
        <button
          type="button"
          onClick={() => {
            setPasswordError('');
            setPasswordInput('');
            setShowPasswordModal(true);
          }}
          title="Unlock Original Cards"
          aria-label="Unlock Original Cards"
          className="h-7 w-7 flex items-center justify-center rounded-lg border border-[#2c3548] bg-[#1c2230] text-gray-400 hover:text-amber-400 hover:border-amber-500/40 transition-colors"
        >
          <Plus className="h-4 w-4" />
        </button>
      ) : (
        <div className="flex items-center gap-1.5">
          <ImageIcon className="h-3.5 w-3.5 text-amber-500 shrink-0 hidden sm:block" />
          <select
            value={selectedLabel}
            onChange={handleSelectChange}
            aria-label="Original Cards"
            className="h-7 bg-[#1c2230] border border-[#2c3548] rounded-lg px-2 text-xxs font-bold text-gray-200 focus:border-amber-500 focus:outline-none max-w-[160px] sm:max-w-[200px]"
          >
            <option value="">
              {cardFolder ? 'Original Cards...' : 'Original Cards (None)'}
            </option>
            {menuItems.map(item => (
              <option key={item.label} value={item.label} disabled={!item.image}>
                {item.label}{item.image ? '' : ' (Missing)'}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Password Prompt Modal */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowPasswordModal(false)}
        >
          <div
            className="bg-[#151923] border border-[#2c3548] rounded-xl max-w-xs w-full p-5 space-y-4 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-amber-500" />
                <h3 className="text-sm font-black text-white uppercase tracking-wide">Original Cards</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="text-gray-400 hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xxs text-gray-400 leading-relaxed">
              Enter the password to unlock the original warscroll and ability cards dropdown.
            </p>
            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <input
                type="password"
                value={passwordInput}
                onChange={e => {
                  setPasswordInput(e.target.value);
                  if (passwordError) setPasswordError('');
                }}
                placeholder="Password"
                autoFocus
                className="w-full h-9 bg-[#1c2230] border border-[#2c3548] rounded-lg px-3 text-xs text-white focus:border-amber-500 focus:outline-none"
              />
              {passwordError && (
                <p className="text-xxs font-bold text-red-400">{passwordError}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#2c3548] text-gray-300 hover:bg-[#1c2230] text-xxs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d1015] text-xxs font-black uppercase"
                >
                  Unlock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Card Image Lightbox Modal */}
      {viewerCard && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setViewerCard(null)}
        >
          <div
            className="bg-[#151923] border border-[#2c3548] rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#222834] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-white uppercase tracking-wide truncate">
                  {viewerCard.label}
                </h3>
                <p className="text-[10px] text-gray-400 font-semibold truncate">
                  {faction.name} — {faction.spearheadName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewerCard(null)}
                className="h-8 w-8 rounded-lg bg-[#1c2230] border border-[#2c3548] flex items-center justify-center text-gray-300 hover:text-white hover:border-amber-500/40 shrink-0"
                aria-label="Close card viewer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-[#0d1015]">
              <img
                src={viewerCard.url}
                alt={`${faction.name} ${faction.spearheadName} - ${viewerCard.label}`}
                className="max-w-full max-h-[78vh] object-contain rounded-lg shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
