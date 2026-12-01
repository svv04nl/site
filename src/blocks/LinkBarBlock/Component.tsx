import React from 'react'

type Props = {
  icon?: 'chat' | 'info' | 'none' | null
  text?: string | null
  buttonLabel?: string | null
  buttonUrl?: string | null
}

const ICONS = {
  chat: <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.3A8.5 8.5 0 1 1 21 12z" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
}

export default function LinkBarBlockComponent({ icon, text, buttonLabel, buttonUrl }: Props) {
  if (!text || !buttonLabel || !buttonUrl) {
    return null
  }
  const external = !buttonUrl.startsWith('/')
  const shape = icon && icon !== 'none' ? ICONS[icon] : null

  return (
    <div className="link-bar">
      {shape && (
        <svg
          className="link-bar-icon"
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {shape}
        </svg>
      )}
      <p className="link-bar-text">{text}</p>
      <a
        className="btn btn--outline-dark link-bar-button"
        href={buttonUrl}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {buttonLabel}
      </a>
    </div>
  )
}
