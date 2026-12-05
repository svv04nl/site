import React from 'react'

type ChartNode = { title?: string | null; names?: string | null }

type Props = {
  top?: ChartNode | null
  middle?: ChartNode | null
  columns?: { label?: string | null; nodes?: ChartNode[] | null }[] | null
}

function Node({ node, variant }: { node: ChartNode; variant?: 'top' }) {
  const names = (node.names ?? '')
    .split('\n')
    .map((n) => n.trim())
    .filter(Boolean)
  return (
    <div className={`orgchart-node${variant ? ` orgchart-node--${variant}` : ''}`}>
      <span className="orgchart-node-title">{node.title}</span>
      {names.map((name) => (
        <span className="orgchart-node-name" key={name}>
          {name}
        </span>
      ))}
    </div>
  )
}

export default function OrgChartBlockComponent({ top, middle, columns }: Props) {
  const cols = (columns ?? []).filter((c) => (c.nodes ?? []).some((n) => n.title))
  if (!top?.title || cols.length === 0) {
    return null
  }

  return (
    <div className="orgchart" style={{ '--orgchart-cols': cols.length } as React.CSSProperties}>
      <div className="orgchart-trunk">
        <Node node={top} variant="top" />
        {middle?.title && <Node node={middle} />}
      </div>
      <div className="orgchart-columns">
        {cols.map((col, i) => (
          <div className="orgchart-column" key={i}>
            {col.label && <span className="orgchart-label">{col.label}</span>}
            {(col.nodes ?? [])
              .filter((n) => n.title)
              .map((node, j) => (
                <Node node={node} key={j} />
              ))}
          </div>
        ))}
      </div>
    </div>
  )
}
