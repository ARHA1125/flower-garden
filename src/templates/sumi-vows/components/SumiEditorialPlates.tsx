"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { Check, ChevronDown } from "lucide-react";
import type { SumiFallbackMotif } from "@/templates/sumi-vows/config/wedding";

export interface SumiSelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface SumiDropdownProps {
  id: string;
  label: string;
  value: string;
  options: readonly SumiSelectOption[];
  onChange: (value: string) => void;
}

export function SumiDropdown({
  id,
  label,
  value,
  options,
  onChange,
}: SumiDropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(
      0,
      options.findIndex((option) => option.value === value)
    )
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();
  const labelId = `${id}-label`;

  const selected =
    options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleTriggerKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>
  ) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (event.key === "Enter" || event.key === " ") {
      if (open) {
        event.preventDefault();
        const choice = options[activeIndex];
        if (choice) {
          onChange(choice.value);
        }
        setOpen(false);
      }
    }
  };

  return (
    <div ref={rootRef} className="sumi-field">
      <label id={labelId} htmlFor={id} className="sumi-label">
        {label}
      </label>
      <div className="sumi-select-wrap">
        <button
          id={id}
          type="button"
          className="sumi-select-trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-labelledby={`${labelId} ${id}`}
          onClick={() => {
            setActiveIndex(
              Math.max(
                0,
                options.findIndex((option) => option.value === value)
              )
            );
            setOpen((prev) => !prev);
          }}
          onKeyDown={handleTriggerKeyDown}
        >
          <span className="sumi-select-trigger__text">{selected?.label}</span>
          <ChevronDown
            className={`sumi-select-trigger__chevron ${
              open ? "is-open" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {open && (
          <ul
            id={listId}
            role="listbox"
            aria-labelledby={labelId}
            className="sumi-select-menu"
          >
            {options.map((option, idx) => {
              const isSelected = option.value === value;
              const isFocused = idx === activeIndex;
              return (
                <li key={option.value} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    className={`sumi-select-option ${
                      isSelected ? "is-selected" : ""
                    } ${isFocused ? "is-focused" : ""}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                  >
                    <span className="sumi-select-option__body">
                      <span className="sumi-select-option__label">
                        {option.label}
                      </span>
                      {option.hint && (
                        <span className="sumi-select-option__hint">
                          {option.hint}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <Check
                        className="sumi-select-option__check"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export function SumiPhotoFrame({
  src,
  alt,
  fallbackMotif = "blossom",
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority = false,
  objectPosition = "center 24%",
  className = "",
}: {
  src?: string;
  alt: string;
  fallbackMotif?: SumiFallbackMotif;
  sizes?: string;
  priority?: boolean;
  objectPosition?: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showFallback = !src || failedSrc === src;

  return (
    <div className={`sumi-photo-frame ${className}`.trim()}>
      {showFallback ? (
        <SumiEtchedPlateArt motif={fallbackMotif} />
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized
          className="sumi-photo-frame__img"
          style={{ objectPosition }}
          onError={() => setFailedSrc(src)}
        />
      )}
      <span className="sumi-photo-frame__hairline" aria-hidden="true" />
    </div>
  );
}

export function SumiEtchedPlateArt({
  motif,
}: {
  motif: SumiFallbackMotif;
}) {
  return (
    <svg
      viewBox="0 0 420 300"
      className="sumi-plate-art"
      role="img"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={`hatch-${motif}`}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(28)"
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="8"
            stroke="#1A1917"
            strokeOpacity="0.11"
            strokeWidth="0.9"
          />
        </pattern>
        <radialGradient id={`sun-${motif}`} cx="74%" cy="28%" r="48%">
          <stop offset="0%" stopColor="#B83B28" stopOpacity="0.18" />
          <stop offset="55%" stopColor="#EAE2D2" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FBF8F1" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="420" height="300" fill="#FBF8F1" />
      <rect width="420" height="300" fill={`url(#sun-${motif})`} />
      <rect
        x="12"
        y="12"
        width="396"
        height="276"
        fill="none"
        stroke="#1A1917"
        strokeOpacity="0.24"
        strokeWidth="1"
      />
      <rect
        x="17"
        y="17"
        width="386"
        height="266"
        fill="none"
        stroke="#1A1917"
        strokeOpacity="0.1"
        strokeWidth="0.7"
      />

      {motif === "cranes" && (
        <g>
          <circle cx="308" cy="84" r="36" fill="#B83B28" fillOpacity="0.16" />
          <path
            d="M20 228 Q115 184 210 212 T400 202 L400 282 L20 282 Z"
            fill={`url(#hatch-${motif})`}
          />
          <path
            d="M20 228 Q115 184 210 212 T400 202"
            fill="none"
            stroke="#1A1917"
            strokeOpacity="0.55"
            strokeWidth="1.6"
          />
          <path
            d="M84 148 C118 112 162 110 198 134 C166 136 138 148 114 166 C140 160 174 164 204 184 C162 178 116 174 84 148 Z"
            fill="#1A1917"
            fillOpacity="0.88"
          />
          <path
            d="M198 134 C216 124 232 118 248 116"
            fill="none"
            stroke="#1A1917"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="244" cy="115" r="3.2" fill="#B83B28" />
          <path
            d="M190 104 C218 76 254 74 282 94 C256 96 232 104 214 118 C236 114 264 118 286 132 C252 128 214 124 190 104 Z"
            fill="#1A1917"
            fillOpacity="0.72"
          />
          <path
            d="M282 94 C298 86 310 82 322 80"
            fill="none"
            stroke="#1A1917"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="318" cy="80" r="2.6" fill="#B83B28" />
          <path
            d="M44 252 Q128 242 210 254 T376 248"
            fill="none"
            stroke="#1A1917"
            strokeOpacity="0.32"
            strokeWidth="1.1"
          />
        </g>
      )}

      {motif === "blossom" && (
        <g>
          <path
            d="M24 246 C96 218 148 188 214 144 C266 110 318 92 386 78"
            fill="none"
            stroke="#1A1917"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M144 188 C172 146 202 104 246 68"
            fill="none"
            stroke="#1A1917"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M214 144 C258 158 302 162 346 154"
            fill="none"
            stroke="#1A1917"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {[
            { cx: 184, cy: 132, r: 16 },
            { cx: 244, cy: 76, r: 14 },
            { cx: 288, cy: 112, r: 17 },
            { cx: 332, cy: 150, r: 13 },
            { cx: 128, cy: 196, r: 12 },
          ].map((blossom, index) => (
            <g key={index} transform={`translate(${blossom.cx} ${blossom.cy})`}>
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy={-blossom.r * 0.58}
                  rx={blossom.r * 0.36}
                  ry={blossom.r * 0.56}
                  transform={`rotate(${deg})`}
                  fill="#FBF8F1"
                  stroke="#1A1917"
                  strokeWidth="1.25"
                />
              ))}
              <circle cx="0" cy="0" r={blossom.r * 0.25} fill="#B83B28" />
            </g>
          ))}
          <ellipse
            cx="94"
            cy="112"
            rx="7"
            ry="3.5"
            transform="rotate(-24 94 112)"
            fill="#B83B28"
            fillOpacity="0.72"
          />
          <ellipse
            cx="332"
            cy="218"
            rx="6"
            ry="3"
            transform="rotate(18 332 218)"
            fill="#B83B28"
            fillOpacity="0.65"
          />
        </g>
      )}

      {motif === "pavilion" && (
        <g>
          <path
            d="M52 134 Q210 56 368 134"
            fill="none"
            stroke="#1A1917"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M84 146 Q210 86 336 146"
            fill="none"
            stroke="#1A1917"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <rect
            x="104"
            y="146"
            width="212"
            height="86"
            fill={`url(#hatch-${motif})`}
          />
          <line x1="112" y1="146" x2="112" y2="232" stroke="#1A1917" strokeWidth="3.5" />
          <line x1="308" y1="146" x2="308" y2="232" stroke="#1A1917" strokeWidth="3.5" />
          <line x1="168" y1="146" x2="168" y2="232" stroke="#1A1917" strokeWidth="2" strokeOpacity="0.6" />
          <line x1="252" y1="146" x2="252" y2="232" stroke="#1A1917" strokeWidth="2" strokeOpacity="0.6" />
          <circle cx="210" cy="186" r="24" fill="#FBF8F1" stroke="#B83B28" strokeWidth="1.8" />
          <path
            d="M44 232 L376 232"
            stroke="#1A1917"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M66 250 Q140 242 210 252 T354 248"
            fill="none"
            stroke="#1A1917"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <path
            d="M96 264 Q162 258 210 266 T324 262"
            fill="none"
            stroke="#1A1917"
            strokeOpacity="0.28"
            strokeWidth="1.1"
          />
        </g>
      )}

      {motif === "lanterns" && (
        <g>
          <path
            d="M24 72 Q210 132 396 72"
            fill="none"
            stroke="#1A1917"
            strokeWidth="1.8"
          />
          {[
            { x: 112, y: 122, rx: 22, ry: 28, accent: false },
            { x: 210, y: 148, rx: 28, ry: 35, accent: true },
            { x: 308, y: 122, rx: 22, ry: 28, accent: false },
          ].map((lantern, idx) => (
            <g key={idx}>
              <line
                x1={lantern.x}
                y1={lantern.y - lantern.ry - 24}
                x2={lantern.x}
                y2={lantern.y - lantern.ry}
                stroke="#1A1917"
                strokeWidth="1.4"
              />
              <ellipse
                cx={lantern.x}
                cy={lantern.y}
                rx={lantern.rx}
                ry={lantern.ry}
                fill={lantern.accent ? "#B83B28" : "#FBF8F1"}
                fillOpacity={lantern.accent ? 0.16 : 0.96}
                stroke="#1A1917"
                strokeWidth="1.8"
              />
              <line
                x1={lantern.x - lantern.rx * 0.85}
                y1={lantern.y}
                x2={lantern.x + lantern.rx * 0.85}
                y2={lantern.y}
                stroke="#1A1917"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
              <rect
                x={lantern.x - 9}
                y={lantern.y - lantern.ry - 4}
                width="18"
                height="5"
                fill="#1A1917"
              />
              <rect
                x={lantern.x - 8}
                y={lantern.y + lantern.ry - 1}
                width="16"
                height="5"
                fill="#1A1917"
              />
              <line
                x1={lantern.x}
                y1={lantern.y + lantern.ry + 4}
                x2={lantern.x}
                y2={lantern.y + lantern.ry + 28}
                stroke="#B83B28"
                strokeWidth="1.8"
              />
            </g>
          ))}
          <path
            d="M42 252 Q126 240 210 252 T378 248"
            fill="none"
            stroke="#1A1917"
            strokeOpacity="0.36"
            strokeWidth="1.2"
          />
        </g>
      )}

      {/* Corner hanko mark */}
      <rect
        x="362"
        y="244"
        width="26"
        height="26"
        rx="2"
        fill="none"
        stroke="#B83B28"
        strokeWidth="1.6"
      />
      <circle cx="375" cy="257" r="6" fill="none" stroke="#B83B28" strokeWidth="1.2" />
    </svg>
  );
}
