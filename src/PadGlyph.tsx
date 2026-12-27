import React from "react";
import type { ResolvedPadStyle } from "./bladesTypes";

export type PadGlyphType = "south" | "east" | "north" | "west" | "bumpers" | "lb" | "rb" | "lt" | "rt" | "menu";

export const PadGlyph: React.FC<{
  type: PadGlyphType;
  padStyle: ResolvedPadStyle;
  tone?: "light" | "dark";
}> = ({ type, padStyle, tone = "light" }) => {
  const toneCls = tone === "dark" ? "is-dark" : "is-light";
  const fg = tone === "dark" ? "#ffffff" : "#090d16";

  if (type === "menu") {
    if (padStyle === "nintendo") {
      return (
        <span className={`bh-pad-glyph ${toneCls} is-menu`} aria-hidden="true">
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none">
            <circle cx="10" cy="10" r="8.8" fill="currentColor" />
            <line x1="6.2" y1="10" x2="13.8" y2="10" stroke={fg} strokeWidth="2.1" strokeLinecap="round" />
            <line x1="10" y1="6.2" x2="10" y2="13.8" stroke={fg} strokeWidth="2.1" strokeLinecap="round" />
          </svg>
        </span>
      );
    }
    return (
      <span className={`bh-pad-glyph ${toneCls} is-menu`} aria-hidden="true">
        <svg viewBox="0 0 22 14" width="20" height="13" fill="none">
          <rect x="0.8" y="1" width="20.4" height="12" rx="6" fill="currentColor" />
          <line x1="6.5" y1="4.6" x2="15.5" y2="4.6" stroke={fg} strokeWidth="1.65" strokeLinecap="round" />
          <line x1="6.5" y1="7" x2="15.5" y2="7" stroke={fg} strokeWidth="1.65" strokeLinecap="round" />
          <line x1="6.5" y1="9.4" x2="15.5" y2="9.4" stroke={fg} strokeWidth="1.65" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  if (type === "lt" || type === "rt") {
    if (padStyle === "dots") {
      return (
        <span className={`bh-pad-glyph ${toneCls} is-trigger`} aria-hidden="true">
          <svg viewBox="0 0 18 14" width="15" height="11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {type === "lt" ? (
              <path d="M3 11.5L5.2 4.2A2.4 2.4 0 0 1 7.5 2.5H14v9" />
            ) : (
              <path d="M15 11.5L12.8 4.2A2.4 2.4 0 0 0 10.5 2.5H4v9" />
            )}
          </svg>
        </span>
      );
    }
    const label =
      type === "lt"
        ? padStyle === "ps"
          ? "L2"
          : padStyle === "nintendo"
          ? "ZL"
          : "LT"
        : padStyle === "ps"
        ? "R2"
        : padStyle === "nintendo"
        ? "ZR"
        : "RT";
    return (
      <span className={`bh-pad-glyph ${toneCls} is-trigger`} aria-hidden="true">
        <svg viewBox="0 0 24 16" width="20" height="13" fill="none">
          <path
            d={type === "lt" ? "M4.5 1.5h15a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H3.6a2.2 2.2 0 0 1-2.1-2.8l1.2-8A2.8 2.8 0 0 1 4.5 1.5z" : "M4.5 1.5h15a2.8 2.8 0 0 1 1.8 1.2l1.2 8a2.2 2.2 0 0 1-2.1 2.8H4.5a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z"}
            fill="currentColor"
          />
          <text x="12" y="8.4" textAnchor="middle" dominantBaseline="central" fill={fg} fontSize="8.2" fontWeight="800">
            {label}
          </text>
        </svg>
      </span>
    );
  }

  if (type === "lb" || type === "rb") {
    if (padStyle === "dots") {
      return (
        <span className={`bh-pad-glyph ${toneCls} is-bumper`} aria-hidden="true">
          <svg viewBox="0 0 18 14" width="16" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {type === "lb" ? (
              <path d="M2 10.5V7.8c0-2.1 1.9-3.9 4.6-4.3L14 2.5v8" />
            ) : (
              <path d="M16 10.5V7.8c0-2.1-1.9-3.9-4.6-4.3L4 2.5v8" />
            )}
          </svg>
        </span>
      );
    }
    const label =
      type === "lb"
        ? padStyle === "ps"
          ? "L1"
          : padStyle === "nintendo"
          ? "L"
          : "LB"
        : padStyle === "ps"
        ? "R1"
        : padStyle === "nintendo"
        ? "R"
        : "RB";
    return (
      <span className={`bh-pad-glyph ${toneCls} is-bumper`} aria-hidden="true">
        <svg viewBox="0 0 24 16" width="22" height="14" fill="none">
          <rect x="0.8" y="1.5" width="22.4" height="13" rx="4.5" fill="currentColor" />
          <text x="12" y="8.4" textAnchor="middle" dominantBaseline="central" fill={fg} fontSize="8.8" fontWeight="800">
            {label}
          </text>
        </svg>
      </span>
    );
  }

  if (type === "bumpers") {
    if (padStyle === "dots") {
      return (
        <span className={`bh-pad-glyph ${toneCls} is-wide is-dots`} aria-hidden="true">
          <svg viewBox="0 0 28 14" width="24" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 10V7.5c0-2 1.8-3.8 4.4-4.2L12 2.5v7.5" />
            <path d="M26 10V7.5c0-2-1.8-3.8-4.4-4.2L16 2.5v7.5" />
          </svg>
        </span>
      );
    }
    const leftText = padStyle === "ps" ? "L1" : padStyle === "nintendo" ? "L" : "LB";
    const rightText = padStyle === "ps" ? "R1" : padStyle === "nintendo" ? "R" : "RB";
    return (
      <span className={`bh-pad-glyph ${toneCls} is-wide`} aria-hidden="true">
        <svg viewBox="0 0 46 16" width="40" height="14" fill="none">
          <rect x="0.8" y="1.5" width="20.4" height="13" rx="4.5" fill="currentColor" />
          <text x="11" y="8.4" textAnchor="middle" dominantBaseline="central" fill={fg} fontSize="8.8" fontWeight="800">
            {leftText}
          </text>
          <rect x="24.8" y="1.5" width="20.4" height="13" rx="4.5" fill="currentColor" />
          <text x="35" y="8.4" textAnchor="middle" dominantBaseline="central" fill={fg} fontSize="8.8" fontWeight="800">
            {rightText}
          </text>
        </svg>
      </span>
    );
  }

  if (padStyle === "dots") {
    return (
      <span className={`bh-pad-glyph ${toneCls}`} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor">
          <circle cx="10" cy="4.4" r={type === "north" ? 3.1 : 2.1} fillOpacity={type === "north" ? 1 : 0.28} />
          <circle cx="15.6" cy="10" r={type === "east" ? 3.1 : 2.1} fillOpacity={type === "east" ? 1 : 0.28} />
          <circle cx="10" cy="15.6" r={type === "south" ? 3.1 : 2.1} fillOpacity={type === "south" ? 1 : 0.28} />
          <circle cx="4.4" cy="10" r={type === "west" ? 3.1 : 2.1} fillOpacity={type === "west" ? 1 : 0.28} />
        </svg>
      </span>
    );
  }

  if (padStyle === "ps") {
    return (
      <span className={`bh-pad-glyph ${toneCls}`} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none">
          <circle cx="10" cy="10" r="8.8" fill="currentColor" />
          {type === "south" ? (
            <path d="M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4" stroke={fg} strokeWidth="1.9" strokeLinecap="round" />
          ) : type === "east" ? (
            <circle cx="10" cy="10" r="3.8" stroke={fg} strokeWidth="1.9" />
          ) : type === "north" ? (
            <polygon points="10,5.6 13.9,12.8 6.1,12.8" stroke={fg} strokeWidth="1.9" strokeLinejoin="round" />
          ) : (
            <rect x="6.6" y="6.6" width="6.8" height="6.8" rx="0.8" stroke={fg} strokeWidth="1.9" />
          )}
        </svg>
      </span>
    );
  }

  if (padStyle === "nintendo") {
    // Reversed Nintendo Switch diamond: B south, A east, X north, Y west
    const nintendoGlyph =
      type === "south" ? "B" : type === "east" ? "A" : type === "north" ? "X" : "Y";
    return (
      <span className={`bh-pad-glyph ${toneCls}`} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none">
          <circle cx="10" cy="10" r="8.8" fill="currentColor" />
          <text
            x="10"
            y="10.4"
            textAnchor="middle"
            dominantBaseline="central"
            fill={fg}
            fontSize="10.2"
            fontWeight="800"
          >
            {nintendoGlyph}
          </text>
        </svg>
      </span>
    );
  }

  return (
    <span className={`bh-pad-glyph ${toneCls}`} aria-hidden="true">
      <svg viewBox="0 0 20 20" width="18" height="18" fill="none">
        <circle cx="10" cy="10" r="8.8" fill="currentColor" />
        {type === "south" ? (
          <path d="M6.4 14.3L10 5.5l3.6 8.8M7.5 11.7h5" fill="none" stroke={fg} strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
        ) : type === "east" ? (
          <path d="M7.3 5.8h3.1a2.1 2.1 0 0 1 0 4.2H7.3zm0 4.2h3.4a2.2 2.2 0 0 1 0 4.4H7.3z" fill="none" stroke={fg} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        ) : type === "north" ? (
          <path d="M6.6 5.9L10 10.3l3.4-4.4M10 10.3v4.2" fill="none" stroke={fg} strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M6.8 6.4l6.4 7.2M13.2 6.4l-6.4 7.2" fill="none" stroke={fg} strokeWidth="2.05" strokeLinecap="round" />
        )}
      </svg>
    </span>
  );
};

export const PlayIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d="M6 4l14 8-14 8V4z" />
  </svg>
);

export const StopIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
);

export const DownloadIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M5 20h14" />
  </svg>
);

export const UpdateIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

export const InfoIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" />
    <path d="M12 7.5h.01" />
  </svg>
);

export const SearchIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.2 4.2" />
  </svg>
);

export const SlidersIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="4" y1="6" x2="20" y2="6" />
    <circle cx="9" cy="6" r="2.2" fill="#0c1018" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <circle cx="15" cy="12" r="2.2" fill="#0c1018" />
    <line x1="4" y1="18" x2="20" y2="18" />
    <circle cx="10.5" cy="18" r="2.2" fill="#0c1018" />
  </svg>
);

export const FilterIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);

export const LayoutIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="7" height="10" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
    <rect x="3" y="17" width="7" height="4" rx="1.5" />
  </svg>
);

export const PinIcon: React.FC<{ size?: number; filled?: boolean }> = ({ size = 14, filled = false }) =>
  filled ? (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M8 3.5h8a1.5 1.5 0 0 1 1.5 1.5v1.6c0 .8-.5 1.4-1.2 1.7v4.1l1.8 2.1a.9.9 0 0 1-.7 1.5h-4.5v4.8a.9.9 0 0 1-1.8 0V16H6.6a.9.9 0 0 1-.7-1.5l1.8-2.1V8.3c-.7-.3-1.2-.9-1.2-1.7V5A1.5 1.5 0 0 1 8 3.5z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 16.5V21" />
      <path d="M8.2 4.5h7.6v2.2c0 .6-.4 1.1-1 1.3v4.4l2 2.2c.4.4.1 1.1-.5 1.1H7.7c-.6 0-.9-.7-.5-1.1l2-2.2V8c-.6-.2-1-.7-1-1.3V4.5z" />
    </svg>
  );

export const EyeOffIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <path d="M1 1l22 22" />
  </svg>
);

export const RestoreIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const FlagIcon: React.FC<{ size?: number; filled?: boolean }> = ({ size = 16, filled = false }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <line x1="4" y1="22" x2="4" y2="15" />
  </svg>
);

export const HeartIcon: React.FC<{ size?: number; filled?: boolean }> = ({ size = 16, filled = false }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
  </svg>
);

export const CheckIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

export const SettingsIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
    <path d="M4 7h4m4 0h8M4 12h10m4 0h2M4 17h6m4 0h6" />
    <circle cx="10" cy="7" r="2" />
    <circle cx="16" cy="12" r="2" />
    <circle cx="12" cy="17" r="2" />
  </svg>
);

export const TrashIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M19 6l-1 14H6L5 6" />
  </svg>
);

export const ImageIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M5 17l4.5-4.5 3.2 3.2 2.8-2.8L19 17" />
  </svg>
);

export const BoltIcon: React.FC<{ size?: number; className?: string }> = ({ size = 11, className }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor" aria-hidden="true">
    <path d="M13 2L4.5 13.5h6.2L9.8 22 19.5 10.2h-6.1L13 2Z" />
  </svg>
);

export const ControllerStatusIcon: React.FC<{
  iconKind?: "ps5" | "triton" | "xbox";
  size?: number;
  className?: string;
}> = ({ iconKind = "xbox", size = 16, className }) => {
  if (iconKind === "ps5") {
    return (
      <svg className={className} viewBox="0 0 36 36" width={size} height={size} fill="none" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4.5 8.77962V8.17604C4.5 7.98797 4.59324 7.8129 4.75606 7.71875C5.29052 7.40971 6.58276 6.75 7.875 6.75C9.5625 6.75 9.5625 7.3125 9.5625 7.3125V7.79346C9.92732 7.74841 10.3079 7.7053 10.7038 7.66469L10.7001 7.66881C10.4768 7.91891 10.3639 8.22982 10.4289 8.58762L11.114 12.3555C11.3614 13.7163 10.9231 15.1154 9.99052 16.155C8.88458 17.3878 7.44481 19.1078 6.50883 20.6678C5.85918 21.7505 5.21964 23.4605 4.67636 25.1549C4.13086 26.8562 3.67463 28.5672 3.3961 29.6673C3.27268 30.1547 2.76181 30.4366 2.2902 30.2794L2.14425 30.2308C1.59878 29.9208 1.15999 29.4611 0.929107 28.8508C0.480791 27.6656 0 25.7647 0 23.0625C0 18 2.8125 9.5625 3.9375 9C4.07055 8.93348 4.25867 8.85908 4.5 8.77962ZM5.625 11.25C5.625 10.9393 5.87684 10.6875 6.1875 10.6875H7.3125C7.62316 10.6875 7.875 10.9393 7.875 11.25V12.142C7.875 12.2912 7.81574 12.4343 7.71025 12.5398L7.14775 13.1023C6.92808 13.3219 6.57192 13.3219 6.35225 13.1023L5.78975 12.5398C5.68426 12.4343 5.625 12.2912 5.625 12.142V11.25ZM5.625 16.3125C5.625 16.6232 5.87684 16.875 6.1875 16.875H7.3125C7.62316 16.875 7.875 16.6232 7.875 16.3125V15.4205C7.875 15.2713 7.81574 15.1282 7.71025 15.0227L7.14775 14.4602C6.92808 14.2406 6.57192 14.2406 6.35225 14.4602L5.78975 15.0227C5.68426 15.1282 5.625 15.2713 5.625 15.4205V16.3125ZM9.84375 14.3438C9.84375 14.6544 9.59191 14.9062 9.28125 14.9062H8.38924C8.24006 14.9062 8.09699 14.847 7.9915 14.7415L7.429 14.179C7.20933 13.9593 7.20933 13.6032 7.429 13.3835L7.9915 12.821C8.09699 12.7155 8.24006 12.6562 8.38925 12.6562H9.28125C9.59191 12.6562 9.84375 12.9081 9.84375 13.2188V14.3438ZM4.21875 14.9062C3.90809 14.9062 3.65625 14.6544 3.65625 14.3438V13.2188C3.65625 12.9081 3.90809 12.6562 4.21875 12.6562H5.11076C5.25994 12.6562 5.40301 12.7155 5.5085 12.821L6.071 13.3835C6.29067 13.6032 6.29067 13.9593 6.071 14.179L5.5085 14.7415C5.40301 14.847 5.25994 14.9062 5.11076 14.9062H4.21875ZM9.0297 9.05937C9.30756 8.92044 9.64544 9.03307 9.78437 9.31093L10.0656 9.87343C10.2046 10.1513 10.0919 10.4892 9.81406 10.6281C9.5362 10.767 9.19832 10.6544 9.05939 10.3765L8.77814 9.81404C8.63921 9.53618 8.75183 9.1983 9.0297 9.05937Z"
          fill="currentColor"
        />
        <path
          d="M18 7.3125C15.7603 7.3125 13.748 7.4035 11.9892 7.54668C11.9209 7.57082 11.8551 7.59586 11.7919 7.62185C11.4768 7.75142 11.2526 7.89452 11.1197 8.04343C10.9961 8.18189 10.9523 8.32182 10.9824 8.48699L11.5138 11.4097L12.1573 13.5129C12.4103 14.3408 13.1744 14.9062 14.0401 14.9062H21.9642C22.8281 14.9062 23.591 14.3431 23.8456 13.5176L24.4729 11.483L25.0176 8.48699C25.0463 8.32909 25.0039 8.1935 24.8798 8.05684C24.7463 7.90988 24.5214 7.76808 24.2057 7.6392C24.1215 7.60486 24.0327 7.57213 23.9398 7.54094C22.1978 7.40107 20.2096 7.3125 18 7.3125Z"
          fill="currentColor"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M3.37124 30.6556L3.34019 30.6503C3.62833 30.4606 3.84996 30.1665 3.94139 29.8054C4.2185 28.7109 4.67149 27.0124 5.212 25.3266C5.75474 23.6339 6.37801 21.9791 6.99117 20.9572C7.89825 19.4454 9.30802 17.7581 10.4092 16.5306C11.085 15.7773 11.5326 14.8493 11.6859 13.8677C12.0647 14.8275 12.9948 15.4687 14.0401 15.4687H21.9642C23.0065 15.4687 23.9345 14.8312 24.3153 13.8755C24.4698 14.8543 24.9168 15.7794 25.5908 16.5306C26.692 17.7581 28.1017 19.4454 29.0088 20.9572C29.622 21.9791 30.2453 23.6339 30.788 25.3266C31.3285 27.0124 31.7815 28.7109 32.0586 29.8054C32.15 30.1664 32.3717 30.4606 32.6598 30.6503L32.6288 30.6556C31.6413 30.8202 30.6725 30.275 30.3007 29.3455L28.4111 24.6216C27.8986 23.3402 26.6576 22.5 25.2775 22.5H10.7225C9.34243 22.5 8.10142 23.3402 7.58888 24.6216L5.69928 29.3455C5.3275 30.275 4.35868 30.8202 3.37124 30.6556ZM25.875 19.125C25.875 20.3676 24.8676 21.375 23.625 21.375C22.3824 21.375 21.375 20.3676 21.375 19.125C21.375 17.8824 22.3824 16.875 23.625 16.875C24.8676 16.875 25.875 17.8824 25.875 19.125ZM12.375 21.375C13.6176 21.375 14.625 20.3676 14.625 19.125C14.625 17.8824 13.6176 16.875 12.375 16.875C11.1324 16.875 10.125 17.8824 10.125 19.125C10.125 20.3676 11.1324 21.375 12.375 21.375Z"
          fill="currentColor"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M33.7098 30.2794L33.8557 30.2308C34.4012 29.9208 34.84 29.4611 35.0709 28.8508C35.5192 27.6656 36 25.7647 36 23.0625C36 18 33.1875 9.5625 32.0625 9C31.9295 8.93348 31.7413 8.85908 31.5 8.77962V8.17604C31.5 7.98797 31.4068 7.8129 31.2439 7.71875C30.7095 7.40971 29.4172 6.75 28.125 6.75C26.4375 6.75 26.4375 7.3125 26.4375 7.3125V7.79346C26.0683 7.74787 25.683 7.70427 25.282 7.66324L25.2962 7.67864C25.52 7.92502 25.6356 8.23268 25.5711 8.58762L25.0274 11.5776L25.0319 11.579L25.0203 11.6166L24.886 12.3555C24.6386 13.7163 25.0769 15.1154 26.0095 16.155C27.1154 17.3878 28.5552 19.1078 29.4912 20.6678C30.1408 21.7505 30.7804 23.4605 31.3236 25.1549C31.8691 26.8562 32.3254 28.5672 32.6039 29.6673C32.7273 30.1547 33.2382 30.4366 33.7098 30.2794ZM26.2156 9.31093C26.3546 9.03307 26.6924 8.92044 26.9703 9.05937C27.2482 9.1983 27.3608 9.53618 27.2219 9.81404L26.9406 10.3765C26.8017 10.6544 26.4638 10.767 26.1859 10.6281C25.9081 10.4892 25.7954 10.1513 25.9344 9.87343L26.2156 9.31093ZM30.375 15.75C30.375 16.3713 29.8713 16.875 29.25 16.875C28.6287 16.875 28.125 16.3713 28.125 15.75C28.125 15.1287 28.6287 14.625 29.25 14.625C29.8713 14.625 30.375 15.1287 30.375 15.75ZM31.5 14.625C32.1213 14.625 32.625 14.1213 32.625 13.5C32.625 12.8787 32.1213 12.375 31.5 12.375C30.8787 12.375 30.375 12.8787 30.375 13.5C30.375 14.1213 30.8787 14.625 31.5 14.625ZM30.375 11.25C30.375 11.8713 29.8713 12.375 29.25 12.375C28.6287 12.375 28.125 11.8713 28.125 11.25C28.125 10.6287 28.6287 10.125 29.25 10.125C29.8713 10.125 30.375 10.6287 30.375 11.25ZM27 14.625C27.6213 14.625 28.125 14.1213 28.125 13.5C28.125 12.8787 27.6213 12.375 27 12.375C26.3787 12.375 25.875 12.8787 25.875 13.5C25.875 14.1213 26.3787 14.625 27 14.625Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (iconKind === "triton") {
    return (
      <svg className={className} viewBox="0 0 36 36" width={size} height={size} fill="none" aria-hidden="true">
        <path
          d="M34.5489 14.8979C34.0471 13.107 33.4146 11.3703 32.6633 9.69886C31.5496 7.22244 29.0787 5.63623 26.3628 5.63623H9.539C6.82361 5.63623 4.35214 7.22244 3.23897 9.69886C2.48764 11.3703 1.85526 13.107 1.35345 14.8979C0.452174 18.1113 -0.0302734 21.4994 -0.0302734 25.0005C-0.0302734 25.6495 -0.0136754 26.2952 0.0189672 26.9359C0.121874 28.9492 1.77614 30.5332 3.79169 30.5332C5.15659 30.5332 6.41639 29.7979 7.0836 28.6073C7.09136 28.5929 7.09967 28.5791 7.10742 28.5647C7.86815 27.2191 9.29118 26.3837 10.837 26.3837H25.0637C26.6095 26.3837 28.0325 27.2191 28.7932 28.5647C28.801 28.5785 28.8092 28.5929 28.817 28.6067C29.4843 29.7974 30.744 30.5327 32.1089 30.5327C34.1251 30.5327 35.7788 28.9492 35.8817 26.9353C35.9143 26.294 35.9309 25.649 35.9309 25C35.9309 21.4989 35.4485 18.1107 34.5477 14.8973L34.5489 14.8979ZM25.2634 8.40256C26.0274 8.40256 26.6466 9.02167 26.6466 9.78573C26.6466 10.5498 26.0274 11.1689 25.2634 11.1689C24.4993 11.1689 23.8802 10.5498 23.8802 9.78573C23.8802 9.02167 24.4993 8.40256 25.2634 8.40256ZM26.6466 15.3184C26.6466 16.0825 26.0274 16.7016 25.2634 16.7016C24.4993 16.7016 23.8802 16.0825 23.8802 15.3184C23.8802 14.5544 24.4993 13.9352 25.2634 13.9352C26.0274 13.9352 26.6466 14.5544 26.6466 15.3184ZM10.6383 9.78573C12.1659 9.78573 13.4047 11.0245 13.4047 12.552C13.4047 14.0796 12.1659 15.3184 10.6383 15.3184C9.11076 15.3184 7.87203 14.0796 7.87203 12.552C7.87203 11.0245 9.11076 9.78573 10.6383 9.78573ZM13.6913 19.262L13.0506 23.3059C12.9886 23.6982 12.6202 23.9659 12.2279 23.904L8.18409 23.2633C7.79179 23.2013 7.52403 22.8328 7.58597 22.4406L8.2267 18.3968C8.28864 18.0045 8.65712 17.7367 9.04936 17.7987L13.0932 18.4394C13.4855 18.5013 13.7532 18.8698 13.6913 19.262ZM21.1139 12.552C21.1139 11.788 21.733 11.1689 22.4971 11.1689C23.2611 11.1689 23.8802 11.788 23.8802 12.552C23.8802 13.3161 23.2611 13.9352 22.4971 13.9352C21.733 13.9352 21.1139 13.3161 21.1139 12.552ZM27.7177 23.2633L23.6738 23.904C23.2816 23.9659 22.9131 23.6987 22.8511 23.3059L22.2105 19.262C22.1485 18.8698 22.4157 18.5013 22.8086 18.4394L26.8524 17.7987C27.2446 17.7367 27.6131 18.0045 27.6751 18.3968L28.3158 22.4406C28.3777 22.8328 28.11 23.2013 27.7177 23.2633ZM28.0297 13.9352C27.2657 13.9352 26.6466 13.3161 26.6466 12.552C26.6466 11.788 27.2657 11.1689 28.0297 11.1689C28.7938 11.1689 29.4129 11.788 29.4129 12.552C29.4129 13.3161 28.7938 13.9352 28.0297 13.9352Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 36 36" width={size} height={size} fill="none" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11.25 5.625C11.909 5.625 12.182 5.81802 12.4081 5.97792C12.568 6.09099 12.7045 6.1875 12.9375 6.1875H23.0625C23.2955 6.1875 23.432 6.09099 23.5919 5.97792C23.818 5.81802 24.091 5.625 24.75 5.625C25.875 5.625 29.25 6.75 29.8125 7.3125C30.375 7.875 30.375 8.4375 30.375 8.4375V8.5803C30.8163 8.91923 31.1986 9.26106 31.5 9.5625C32.625 10.6875 36 20.25 36 25.3125C36 30.375 32.625 30.9375 32.625 30.9375C31.7178 30.9375 30.323 29.1494 28.9649 27.4083C27.7966 25.9106 26.6553 24.4476 25.875 24.1875C24.1875 23.625 11.8125 23.625 10.125 24.1875C9.34465 24.4476 8.20344 25.9106 7.03512 27.4083C5.67696 29.1494 4.28215 30.9375 3.375 30.9375C3.375 30.9375 0 30.375 0 25.3125C0 20.25 3.375 10.6875 4.5 9.5625C4.80144 9.26106 5.18366 8.91923 5.625 8.5803V8.4375C5.625 8.4375 5.625 7.875 6.1875 7.3125C6.75 6.75 10.125 5.625 11.25 5.625ZM27.5625 8.71875C28.3392 8.71875 28.9688 9.34835 28.9688 10.125C28.9688 10.9017 28.3392 11.5312 27.5625 11.5312C26.7858 11.5312 26.1562 10.9017 26.1562 10.125C26.1562 9.34835 26.7858 8.71875 27.5625 8.71875ZM8.4375 14.625C9.68014 14.625 10.6875 13.6176 10.6875 12.375C10.6875 11.1324 9.68014 10.125 8.4375 10.125C7.19486 10.125 6.1875 11.1324 6.1875 12.375C6.1875 13.6176 7.19486 14.625 8.4375 14.625ZM23.0625 20.25C24.3051 20.25 25.3125 19.2426 25.3125 18C25.3125 16.7574 24.3051 15.75 23.0625 15.75C21.8199 15.75 20.8125 16.7574 20.8125 18C20.8125 19.2426 21.8199 20.25 23.0625 20.25ZM12.0938 17.1562V16.3125C12.0938 16.0018 12.3456 15.75 12.6562 15.75H13.7812C14.0919 15.75 14.3438 16.0018 14.3438 16.3125V17.1562H15.1875C15.4982 17.1562 15.75 17.4081 15.75 17.7188V18.8438C15.75 19.1544 15.4982 19.4062 15.1875 19.4062H14.3438V20.25C14.3438 20.5607 14.0919 20.8125 13.7812 20.8125H12.6562C12.3456 20.8125 12.0938 20.5607 12.0938 20.25V19.4062H11.25C10.9393 19.4062 10.6875 19.1544 10.6875 18.8438V17.7188C10.6875 17.4081 10.9393 17.1562 11.25 17.1562H12.0938ZM25.0312 14.0625C25.8079 14.0625 26.4375 13.4329 26.4375 12.6562C26.4375 11.8796 25.8079 11.25 25.0312 11.25C24.2546 11.25 23.625 11.8796 23.625 12.6562C23.625 13.4329 24.2546 14.0625 25.0312 14.0625ZM31.5 12.6562C31.5 13.4329 30.8704 14.0625 30.0938 14.0625C29.3171 14.0625 28.6875 13.4329 28.6875 12.6562C28.6875 11.8796 29.3171 11.25 30.0938 11.25C30.8704 11.25 31.5 11.8796 31.5 12.6562ZM28.9688 15.1875C28.9688 14.4108 28.3392 13.7812 27.5625 13.7812C26.7858 13.7812 26.1562 14.4108 26.1562 15.1875C26.1562 15.9642 26.7858 16.5938 27.5625 16.5938C28.3392 16.5938 28.9688 15.9642 28.9688 15.1875Z"
        fill="currentColor"
      />
    </svg>
  );
};

export const DriveIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 13h18" />
    <circle cx="7.5" cy="16" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export const ExternalIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 4h6v6" />
    <path d="M10 14L20 4" />
    <path d="M19 14v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
  </svg>
);

export const VolumeIcon: React.FC<{ muted?: boolean; size?: number }> = ({ muted = false, size = 15 }) =>
  muted ? (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );

export const MaximizeIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 3h6v6" />
    <path d="M9 21H3v-6" />
    <path d="M21 3l-7 7" />
    <path d="M3 21l7-7" />
  </svg>
);

export const ChevronIcon: React.FC<{ dir: "left" | "right"; size?: number }> = ({ dir, size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {dir === "left" ? <path d="M15 18l-6-6 6-6" /> : <path d="M9 18l6-6-6-6" />}
  </svg>
);

export const TallCardIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 20 20" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="4.5" y="2" width="11" height="16" rx="2.2" />
  </svg>
);

export const SquareCardIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 20 20" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="3" y="3" width="14" height="14" rx="2.4" />
  </svg>
);

export const WideCardIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 20 20" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="1.8" y="4.5" width="16.4" height="11" rx="2.2" />
  </svg>
);

export const ClockIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const QuickZapIcon: React.FC<{ size?: number }> = ({ size = 21 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d="M13.2 2.2a.8.8 0 0 1 .76.97L12.6 10h6.15a.8.8 0 0 1 .63 1.3l-8.6 10.5a.8.8 0 0 1-1.39-.67L10.9 14H4.9a.8.8 0 0 1-.63-1.29l8.3-10.2a.8.8 0 0 1 .63-.31z" />
  </svg>
);

export const PaletteIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <rect x="3" y="3" width="8" height="8" rx="2.2" />
    <rect x="13" y="3" width="8" height="8" rx="2.2" />
    <rect x="3" y="13" width="8" height="8" rx="2.2" />
    <rect x="13" y="13" width="8" height="8" rx="2.2" />
  </svg>
);

export const SoundSolidIcon: React.FC<{ size?: number }> = ({ size = 21 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
    <path d="M3.5 9.2h3.4l4.7-4.1c.52-.45 1.4-.08 1.4.62v12.56c0 .7-.88 1.07-1.4.62l-4.7-4.1H3.5A1.5 1.5 0 0 1 2 13.3v-2.6a1.5 1.5 0 0 1 1.5-1.5z" fill="currentColor" />
    <path d="M16 9a4.5 4.5 0 0 1 0 6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M18.8 6.4a8.2 8.2 0 0 1 0 11.2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const GearSolidIcon: React.FC<{ size?: number }> = ({ size = 21 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" clipRule="evenodd" d="M10.35 2.4h3.3l.52 2.4a7.5 7.5 0 0 1 1.98.82l2.06-1.3 2.33 2.33-1.3 2.06c.35.62.63 1.28.82 1.98l2.4.52v3.3l-2.4.52a7.5 7.5 0 0 1-.82 1.98l1.3 2.06-2.33 2.33-2.06-1.3a7.5 7.5 0 0 1-1.98.82l-.52 2.4h-3.3l-.52-2.4a7.5 7.5 0 0 1-1.98-.82l-2.06 1.3-2.33-2.33 1.3-2.06a7.5 7.5 0 0 1-.82-1.98l-2.4-.52v-3.3l2.4-.52c.19-.7.47-1.36.82-1.98l-1.3-2.06 2.33-2.33 2.06 1.3c.62-.35 1.28-.63 1.98-.82l.52-2.4zM12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z" />
  </svg>
);

export const MoonIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a8.8 8.8 0 1 0 10.8 10.8z" />
  </svg>
);

export const RestartIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5" />
    <path d="M20 3.5v5h-5" />
  </svg>
);

export const MonitorIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="4" width="19" height="12.5" rx="2.2" />
    <path d="M8.5 20h7M12 16.5V20" />
  </svg>
);

export const BluetoothIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 7l10 10-5 5V2l5 5L7 17" />
  </svg>
);

export const WifiIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.55a11 11 0 0 1 14.08 0" />
    <path d="M1.42 9a16 16 0 0 1 21.16 0" />
    <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
    <circle cx="12" cy="20" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export const PowerIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2v10" />
    <path d="M18.4 6.6a9 9 0 1 1-12.8 0" />
  </svg>
);

export const SunIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

export const ShieldCheckIcon: React.FC<{ size?: number; className?: string }> = ({ size = 12, className }) => (
  <svg className={className} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);
