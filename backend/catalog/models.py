from django.core.validators import MinValueValidator
from django.db import models


class Category(models.Model):
    """Categoría del catálogo. Una categoría agrupa muchos productos."""

    name = models.CharField('nombre', max_length=100, unique=True)
    description = models.TextField('descripción', blank=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'categoría'
        verbose_name_plural = 'categorías'

    def __str__(self):
        return self.name


class Product(models.Model):
    """Producto del catálogo. Pertenece a una sola categoría."""

    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name='products',
        verbose_name='categoría',
    )
    name = models.CharField('nombre', max_length=150)
    description = models.TextField('descripción', blank=True)
    price = models.DecimalField(
        'precio', max_digits=10, decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    stock = models.PositiveIntegerField('existencias', default=0)
    image = models.ImageField('imagen', upload_to='products/', blank=True, null=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'producto'
        verbose_name_plural = 'productos'

    def __str__(self):
        return self.name
