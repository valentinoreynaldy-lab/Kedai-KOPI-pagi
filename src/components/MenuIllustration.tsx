import React from 'react';
import americanoImg from '../assets/images/americano.jpg';
import coklatImg from '../assets/images/coklat_panas_dingin.jpg';
import kentangGorengImg from '../assets/images/kentang_goreng.jpg';
import kopiSusuImg from '../assets/images/kopi_susu_gula_aren.jpg';
import latteImg from '../assets/images/latte.jpg';
import matchaLatteImg from '../assets/images/matcha_latte.jpg';
import mieInstanTelurImg from '../assets/images/mie_instan_telur.jpg';
import nasiAyamGeprekImg from '../assets/images/nasi_ayam_geprek.jpg';
import rotiBakarImg from '../assets/images/roti_bakar_coklat_keju.jpg';
import tehTarikImg from '../assets/images/teh_tarik.jpg';
import { MenuCategory } from '../types/pos';

interface MenuIllustrationProps {
  menuId: string;
  name: string;
  category: MenuCategory;
  soldOut?: boolean;
}

const PHOTO_BY_ID: Record<string, string> = {
  'kopi-susu-gula-aren': kopiSusuImg,
  americano: americanoImg,
  latte: latteImg,
  'teh-tarik': tehTarikImg,
  'matcha-latte': matchaLatteImg,
  'coklat-panas-dingin': coklatImg,
  'nasi-ayam-geprek': nasiAyamGeprekImg,
  'roti-bakar-coklat-keju': rotiBakarImg,
  'kentang-goreng': kentangGorengImg,
  'mie-instan-telur': mieInstanTelurImg,
};

export const MenuIllustration: React.FC<MenuIllustrationProps> = ({
  menuId,
  name,
  category,
  soldOut = false,
}) => {
  const photoSrc = PHOTO_BY_ID[menuId];

  const renderFallbackArtwork = () => {
    switch (menuId) {
      case 'nasi-ayam-geprek':
        return (
          <svg viewBox="0 0 200 100" className="w-full h-full" aria-hidden="true">
            <rect width="200" height="100" fill="#FFF1ED" />
            <circle cx="100" cy="52" r="40" fill="#FFFFFF" stroke="#DEC0B7" strokeWidth="2" />
            <circle cx="100" cy="52" r="31" fill="#FFF8F6" stroke="#F4DED8" strokeWidth="1.5" />
            <circle cx="84" cy="48" r="14" fill="#FFFFFF" stroke="#DEC0B7" strokeWidth="1.5" />
            <ellipse cx="112" cy="54" rx="15" ry="11" fill="#B45309" stroke="#781F00" strokeWidth="1.5" />
            <circle cx="112" cy="50" r="6" fill="#BA1A1A" opacity="0.85" />
            <circle cx="94" cy="68" r="5" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.2" />
            <circle cx="105" cy="70" r="5" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.2" />
          </svg>
        );
      case 'roti-bakar-coklat-keju':
        return (
          <svg viewBox="0 0 200 100" className="w-full h-full" aria-hidden="true">
            <rect width="200" height="100" fill="#FFF1ED" />
            <ellipse cx="100" cy="74" rx="52" ry="12" fill="#FFFFFF" stroke="#DEC0B7" strokeWidth="2" />
            <g transform="translate(64, 24)">
              <rect x="6" y="10" width="58" height="36" rx="6" fill="#FDE68A" stroke="#781F00" strokeWidth="2" />
              <line x1="35" y1="10" x2="35" y2="46" stroke="#781F00" strokeWidth="1.5" />
              <path d="M12 18 H30 V30 H12 Z" fill="#57423C" opacity="0.85" />
              <path d="M40 18 H58 V30 H40 Z" fill="#F59E0B" opacity="0.7" />
            </g>
          </svg>
        );
      case 'kentang-goreng':
        return (
          <svg viewBox="0 0 200 100" className="w-full h-full" aria-hidden="true">
            <rect width="200" height="100" fill="#FFF1ED" />
            <g transform="translate(74, 14)">
              <rect x="10" y="6" width="6" height="36" rx="2" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" transform="rotate(-10 13 24)" />
              <rect x="19" y="3" width="6" height="38" rx="2" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
              <rect x="28" y="5" width="6" height="36" rx="2" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" transform="rotate(6 31 23)" />
              <rect x="37" y="8" width="6" height="34" rx="2" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" transform="rotate(14 40 25)" />
              <path d="M6 34 H46 L42 68 H10 Z" fill="#781F00" stroke="#241916" strokeWidth="2" />
              <circle cx="26" cy="51" r="6" fill="#FFE9E4" />
            </g>
          </svg>
        );
      case 'mie-instan-telur':
        return (
          <svg viewBox="0 0 200 100" className="w-full h-full" aria-hidden="true">
            <rect width="200" height="100" fill="#FFF1ED" />
            <g transform="translate(62, 22)">
              <path d="M8 24 H68 C68 48 54 58 38 58 C22 58 8 48 8 24 Z" fill="#FFFFFF" stroke="#781F00" strokeWidth="2" />
              <path d="M12 24 C18 14 58 14 64 24 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
              <ellipse cx="42" cy="18" rx="11" ry="7" fill="#FFFFFF" stroke="#DEC0B7" strokeWidth="1.5" />
              <circle cx="42" cy="18" r="4" fill="#D97706" />
              <line x1="50" y1="2" x2="72" y2="16" stroke="#781F00" strokeWidth="2" strokeLinecap="round" />
              <line x1="54" y1="8" x2="74" y2="22" stroke="#781F00" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 200 100" className="w-full h-full" aria-hidden="true">
            <rect width="200" height="100" fill="#FFF1ED" />
            <circle cx="100" cy="50" r="24" fill="#FFE9E4" />
            <text x="100" y="55" textAnchor="middle" fill="#781F00" fontSize="14" fontWeight="700">
              {category}
            </text>
          </svg>
        );
    }
  };

  return (
    <div
      className={`relative w-full h-36 bg-light-surface-container-low overflow-hidden border-b border-light-outline-variant ${
        soldOut ? 'opacity-50 grayscale' : ''
      }`}
    >
      {photoSrc ? (
        <img
          src={photoSrc}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        renderFallbackArtwork()
      )}
    </div>
  );
};
