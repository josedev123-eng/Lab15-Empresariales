from django.contrib import admin

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    """The order lines are edited as a block inside the order form."""

    model = OrderItem
    extra = 0
    autocomplete_fields = ('product',)
    readonly_fields = ('subtotal',)
    fields = ('product', 'quantity', 'unit_price', 'subtotal')

    @admin.display(description='subtotal')
    def subtotal(self, obj):
        return obj.subtotal if obj.pk else '-'


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'created_at', 'status', 'total', 'item_count')
    list_filter = ('status', 'created_at')
    search_fields = ('user__username',)
    list_select_related = ('user',)
    readonly_fields = ('created_at',)
    inlines = [OrderItemInline]

    @admin.display(description='líneas')
    def item_count(self, obj):
        return obj.items.count()
