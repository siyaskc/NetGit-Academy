import React from 'react';

interface NetGitLogoProps {
  className?: string;
}

export const NetGitLogo: React.FC<NetGitLogoProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8 23L16 9L24 21"
        stroke="#8B5CF6"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 23L24 21"
        stroke="#7C3AED"
        strokeOpacity="0.45"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="2.5 2.5"
      />
      <circle
        cx="8"
        cy="23"
        r="3.4"
        fill="var(--ng-bg)"
        stroke="var(--ng-accent)"
        strokeWidth="2.4"
      />
      <circle
        cx="24"
        cy="21"
        r="3.4"
        fill="var(--ng-bg)"
        stroke="var(--ng-accent)"
        strokeWidth="2.4"
      />
      <circle
        cx="16"
        cy="9"
        r="3.8"
        fill="var(--ng-accent)"
        stroke="var(--ng-text)"
        strokeWidth="1.8"
      />
    </svg>
  );
};
