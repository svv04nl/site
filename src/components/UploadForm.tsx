'use client'

import React, { useState } from 'react'

type Item = {
  file: File
  alt: string
  status: 'ready' | 'uploading' | 'done' | 'error'
  message?: string
}

const stripExtension = (name: string) => name.replace(/\.[^.]*$/, '')

export default function UploadForm({ token }: { token: string }) {
  const [items, setItems] = useState<Item[]>([])
  const [busy, setBusy] = useState(false)

  const add = (files: FileList | null) => {
    const images = Array.from(files ?? []).filter((f) => f.type.startsWith('image/'))
    setItems((prev) => [
      ...prev,
      ...images.map((file) => ({
        file,
        alt: stripExtension(file.name),
        status: 'ready' as const,
      })),
    ])
  }

  const patch = (index: number, changes: Partial<Item>) =>
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...changes } : item)))

  async function upload() {
    setBusy(true)
    for (const [index, item] of items.entries()) {
      if (item.status === 'done') {
        continue
      }
      patch(index, { status: 'uploading', message: undefined })
      const body = new FormData()
      body.set('file', item.file)
      body.set('alt', item.alt)
      try {
        const res = await fetch(`/api/mcp-upload/${token}`, { method: 'POST', body })
        const json = await res.json().catch(() => ({}))
        patch(
          index,
          res.ok
            ? { status: 'done', message: 'Geupload' }
            : { status: 'error', message: json.error ?? 'Uploaden is niet gelukt.' },
        )
      } catch {
        patch(index, { status: 'error', message: 'Uploaden is niet gelukt.' })
      }
    }
    setBusy(false)
  }

  const pending = items.some((i) => i.status !== 'done')

  return (
    <div className="upload-form">
      <label
        className="upload-drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          add(e.dataTransfer.files)
        }}
      >
        <span>Sleep afbeeldingen hierheen of klik om te kiezen</span>
        <small>JPEG, PNG, WebP, GIF of AVIF, maximaal 10 MB per bestand</small>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          multiple
          onChange={(e) => {
            add(e.target.files)
            e.target.value = ''
          }}
        />
      </label>

      {items.map((item, index) => (
        <div key={index} className="upload-item">
          <div className="contact-form-field">
            <label htmlFor={`upload-alt-${index}`}>{item.file.name}</label>
            <input
              id={`upload-alt-${index}`}
              type="text"
              value={item.alt}
              placeholder="Alt-tekst: beschrijf wat er te zien is"
              disabled={item.status === 'uploading' || item.status === 'done'}
              onChange={(e) => patch(index, { alt: e.target.value })}
            />
          </div>
          {item.message && (
            <p className={item.status === 'error' ? 'contact-form-error' : 'upload-ok'}>
              {item.message}
            </p>
          )}
        </div>
      ))}

      {items.length > 0 && (
        <button
          className="contact-form-submit"
          type="button"
          disabled={busy || !pending || items.some((i) => i.status !== 'done' && !i.alt.trim())}
          onClick={upload}
        >
          {busy ? 'Uploaden…' : 'Upload afbeeldingen'}
        </button>
      )}
    </div>
  )
}
