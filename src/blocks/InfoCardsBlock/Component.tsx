import React from 'react'

type Props = {
  cards?: { id?: string | null; title?: string | null; text?: string | null }[] | null
}

export default function InfoCardsBlockComponent({ cards }: Props) {
  const shown = (cards ?? []).filter((c) => c.title && c.text)
  if (shown.length === 0) {
    return null
  }
  return (
    <div className="info-cards">
      {shown.map((card, i) => (
        <div key={card.id ?? i} className="info-card">
          <h3>{card.title}</h3>
          <p>{card.text}</p>
        </div>
      ))}
    </div>
  )
}
