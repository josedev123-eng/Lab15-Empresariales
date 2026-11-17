"""Carga el catálogo de ejemplo: 3 categorías y 8 productos con imagen.

Uso:  python manage.py seed_catalog
Es idempotente: si ya existen las categorías o productos, los actualiza.
Las imágenes se generan con Pillow (tarjetas de color con el nombre).
"""
import unicodedata
from io import BytesIO

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image, ImageDraw, ImageFont

from catalog.models import Category, Product

CATEGORIES = {
    'Tecnología': 'Computadoras, periféricos y accesorios para el trabajo y el estudio.',
    'Hogar': 'Artículos para la casa: cocina, descanso y orden.',
    'Deportes': 'Equipamiento para entrenar y actividades al aire libre.',
}

# (nombre, descripción, precio, existencias, categoría, color de la tarjeta)
PRODUCTS = [
    ('Laptop Lenovo IdeaPad 15', 'Core i5, 16 GB de RAM y SSD de 512 GB.', '2499.00', 8, 'Tecnología', (37, 99, 235)),
    ('Mouse inalámbrico Logitech', 'Sensor óptico de 1600 DPI y receptor USB.', '59.90', 40, 'Tecnología', (79, 70, 229)),
    ('Teclado mecánico RGB', 'Switches rojos y retroiluminación configurable.', '189.00', 15, 'Tecnología', (124, 58, 237)),
    ('Licuadora Oster 600 W', 'Vaso de vidrio de 1,5 litros y tres velocidades.', '149.50', 22, 'Hogar', (217, 119, 6)),
    ('Juego de sábanas queen', 'Algodón de 200 hilos, set de cuatro piezas.', '119.00', 30, 'Hogar', (13, 148, 136)),
    ('Lámpara de escritorio LED', 'Brazo flexible, tres tonos de luz y puerto USB.', '79.90', 18, 'Hogar', (202, 138, 4)),
    ('Pelota de fútbol N.º 5', 'Cuero sintético termosellado para cancha de grass.', '89.00', 25, 'Deportes', (22, 163, 74)),
    ('Mancuernas ajustables 20 kg', 'Par de mancuernas con discos intercambiables.', '259.00', 10, 'Deportes', (220, 38, 38)),
]


def make_image(title, color):
    """Genera una tarjeta de 600x400 con el nombre del producto."""
    width, height = 600, 400
    image = Image.new('RGB', (width, height), color)
    draw = ImageDraw.Draw(image)
    # Franja clara inferior y círculo decorativo para que no sea un plano liso.
    draw.rectangle([0, height - 110, width, height], fill=tuple(min(255, c + 45) for c in color))
    draw.ellipse([width - 220, -80, width + 60, 200], fill=tuple(max(0, c - 35) for c in color))
    try:
        font = ImageFont.load_default(size=34)
    except TypeError:  # Pillow antiguo sin parámetro size
        font = ImageFont.load_default()
    # La fuente por defecto de Pillow no dibuja tildes: se pasan a ASCII solo en la imagen.
    label = unicodedata.normalize('NFKD', title).encode('ascii', 'ignore').decode()
    draw.text((32, height - 82), label, fill='white', font=font)
    buffer = BytesIO()
    image.save(buffer, format='JPEG', quality=88)
    return ContentFile(buffer.getvalue())


class Command(BaseCommand):
    help = 'Carga 3 categorías y 8 productos de ejemplo con imagen.'

    def handle(self, *args, **options):
        categories = {}
        for name, description in CATEGORIES.items():
            category, _ = Category.objects.update_or_create(
                name=name, defaults={'description': description},
            )
            categories[name] = category

        for index, (name, description, price, stock, category, color) in enumerate(PRODUCTS, start=1):
            product, created = Product.objects.update_or_create(
                name=name,
                defaults={
                    'description': description,
                    'price': price,
                    'stock': stock,
                    'category': categories[category],
                },
            )
            if created or not product.image:
                product.image.save(f'producto_{index:02d}.jpg', make_image(name, color), save=True)

        self.stdout.write(self.style.SUCCESS(
            f'Catálogo listo: {Category.objects.count()} categorías y {Product.objects.count()} productos.'
        ))
