'use client'

import React, { useState } from 'react'
import Lightbox from 'yet-another-react-lightbox'
import 'yet-another-react-lightbox/styles.css'

type Props = React.ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string }

// An image in richText content: a click opens the original in a lightbox.
export default function ZoomableImage({ src, alt, className, ...img }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className={className ? `zoomable-image ${className}` : 'zoomable-image'}
        onClick={() => setOpen(true)}
        aria-label={alt ? `Vergroot: ${alt}` : 'Vergroot afbeelding'}
      >
        <img src={src} alt={alt} {...img} />
      </button>
      <Lightbox
        open={open}
        close={() => setOpen(false)}
        slides={[{ src, alt }]}
        carousel={{ finite: true, imageFit: 'contain', padding: '0px' }}
        animation={{ fade: 200, swipe: 200 }}
        controller={{ closeOnBackdropClick: true }}
        render={{ buttonPrev: () => null, buttonNext: () => null }}
      />
    </>
  )
}
