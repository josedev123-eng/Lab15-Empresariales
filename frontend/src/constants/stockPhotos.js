// Stock photos taken from the internet (Freepik, free license with attribution).
// They are loaded by the browser straight from the CDN; nothing is stored in the repo.
const CDN = 'https://img.magnific.com/free-photo'
const SIZE = '?w=740'

export const PHOTO_CREDIT = {
  label: 'Freepik',
  url: 'https://www.freepik.com',
}

/** Banner shown at the top of the catalog. */
export const HERO_PHOTO = `${CDN}/front-view-cyber-monday-shopping-cart-with-bags-copy-space_23-2148657638.jpg${SIZE}`

/**
 * Real photo for each sample product loaded by `seed_catalog`, keyed by name.
 * A product created from the form keeps the image uploaded to the API.
 */
export const PRODUCT_PHOTOS = {
  'Laptop Lenovo IdeaPad 15': `${CDN}/gray-laptop-simple-wooden-desk_23-2148267466.jpg${SIZE}`,
  'Mouse inalámbrico Logitech': `${CDN}/white-wireless-computer-mouse-desk_58702-29607.jpg${SIZE}`,
  'Teclado mecánico RGB': `${CDN}/computer-keyboard-with-colorful-led-lights_250224-283.jpg${SIZE}`,
  'Licuadora Oster 600 W': `${CDN}/blender-juice-machine_1203-7838.jpg${SIZE}`,
  'Juego de sábanas queen': `${CDN}/white-bed-linen-bed-white-bedroom_53876-101290.jpg${SIZE}`,
  'Lámpara de escritorio LED': `${CDN}/black-desk-lamp-wooden-table_53876-95436.jpg${SIZE}`,
  'Pelota de fútbol N.º 5': `${CDN}/soccer-ball-green-grass_1232-3031.jpg${SIZE}`,
  'Mancuernas ajustables 20 kg': `${CDN}/black-dumbbells-with-different-weight_7502-8973.jpg${SIZE}`,
}

/** Photo to show for a product: the stock photo if there is one, else the API image. */
export function getProductPhoto(product) {
  return PRODUCT_PHOTOS[product.name] ?? product.image
}
