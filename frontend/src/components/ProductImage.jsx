import { useState } from 'react'
import { getProductPhoto } from '../constants/stockPhotos.js'

/**
 * Product picture: the internet photo when there is one, the image stored by
 * the API if that photo fails to load, and a placeholder when there is none.
 */
export default function ProductImage({ product, className }) {
  const [src, setSrc] = useState(getProductPhoto(product))
  if (!src) return <div className={`product-noimg ${className ?? ''}`}>Sin imagen</div>
  return (
    <img
      className={className}
      src={src}
      alt={product.name}
      loading="lazy"
      onError={() => setSrc(src !== product.image ? product.image : null)}
    />
  )
}
