# Laboratorio 13 — Estructura de una aplicación de comercio electrónico

**Curso:** Desarrollo de Aplicaciones Empresariales (4-C24-A)
**Docente:** Michael Montgomery Rosell
**Alumno:** Jose Rojas

Catálogo de una tienda en línea: **Django + Django REST Framework** en el servidor y
**React (Vite) + Axios** en el cliente. Parte del proyecto de la semana 12 (mismo
repositorio base, misma configuración de CORS) y añade la aplicación `catalog` con los
modelos `Category` y `Product`.

---

## 1. Reparto entre servidor y cliente

| Responsabilidad | Servidor (`backend/`) | Cliente (`frontend/`) |
|---|---|---|
| Datos | Modelos `Category` y `Product`, migraciones, administrador | — |
| Reglas y validación | Serializadores (precio ≥ 0, categoría existente, imagen válida) | Formularios controlados; muestra el error que devuelve la API |
| Forma de la respuesta | `ProductSerializer` anida la categoría completa | Pinta tarjeta con imagen, precio y categoría sin pedir nada más |
| Filtrado | `?category=<id>` y `?search=<texto>` | Botones de categoría cargados del API; pide `?category=` |
| Comunicación | `ViewSet` + `DefaultRouter` bajo `/catalog/` | Carpeta `services/`: único sitio que usa Axios |
| Seguridad entre orígenes | CORS solo para `localhost:5173` / `127.0.0.1:5173` | — |

La idea clave: **una sola petición devuelve el producto con lo que la pantalla necesita**
(`category` viene como objeto con `id`, `name` y `description`), y **ningún componente
llama a Axios**: todos pasan por la capa de servicios.

## 2. Estructura del repositorio

```
Laboratorio13-Empresariales/
├── backend/
│   ├── config/                  settings (CORS, MEDIA) y urls raíz
│   ├── catalog/                 app nueva del laboratorio 13
│   │   ├── models.py            Category y Product
│   │   ├── admin.py             listados, filtros y búsqueda
│   │   ├── serializers.py       CategorySerializer, ProductSerializer (anidado)
│   │   ├── views.py             CategoryViewSet, ProductViewSet
│   │   ├── urls.py              DefaultRouter
│   │   ├── tests.py             7 pruebas de la API
│   │   └── management/commands/seed_catalog.py   3 categorías + 8 productos con imagen
│   ├── quiz/ ...                apps de semanas anteriores (se conservan)
│   └── requirements.txt
├── frontend/src/
│   ├── services/
│   │   ├── api.js               cliente Axios, dirección base y errores (único sitio)
│   │   ├── productService.js    listar, obtener, crear, modificar, eliminar
│   │   ├── categoryService.js   listar, obtener, crear, modificar, eliminar
│   │   └── examService.js       servicio del laboratorio 12
│   ├── pages/
│   │   ├── CatalogPage.jsx      catálogo + filtro + tres estados + borrado
│   │   └── ProductForm.jsx      alta y edición (misma pantalla)
│   ├── components/ProductCard.jsx
│   └── App.jsx                  rutas
└── docs/
    └── capturas/
```

## 3. Diagrama del catálogo

```
┌──────────────────────┐ 1            N ┌───────────────────────────┐
│ Category             │────────────────▶│ Product                   │
│ id (PK)              │                 │ id (PK)                   │
│ name  (único)        │                 │ name                      │
│ description          │                 │ description               │
└──────────────────────┘                 │ price      Decimal(10,2)  │
                                         │ stock      PositiveInt    │
                                         │ image      ImageField     │
                                         │ category_id (FK, PROTECT) │
                                         └───────────────────────────┘
```

Imagen: `docs/capturas/16_diagrama_catalogo.png`.

## 4. Tabla de la API

| Método | Dirección | Uso |
|---|---|---|
| `GET` | `/catalog/categories/` | lista de categorías (filtro y lista desplegable) |
| `POST` `PUT` `PATCH` `DELETE` | `/catalog/categories/` y `/catalog/categories/{id}/` | alta, modificación y baja de categorías |
| `GET` | `/catalog/products/` | productos **con la categoría anidada** |
| `GET` | `/catalog/products/?category={id}` | filtro por categoría en el servidor |
| `GET` | `/catalog/products/?search={texto}` | búsqueda por nombre |
| `GET` | `/catalog/products/{id}/` | un producto |
| `POST` | `/catalog/products/` | crea un producto (`multipart`: `name`, `description`, `price`, `stock`, `category_id`, `image`) |
| `PATCH` | `/catalog/products/{id}/` | modifica un producto (si no se envía `image`, se conserva) |
| `DELETE` | `/catalog/products/{id}/` | elimina un producto |

Ejemplo de respuesta de `GET /catalog/products/`:

```json
{
  "id": 1,
  "name": "Laptop Lenovo IdeaPad 15",
  "description": "Core i5, 16 GB de RAM y SSD de 512 GB.",
  "price": "2499.00",
  "stock": 8,
  "image": "http://127.0.0.1:8000/media/products/producto_01.jpg",
  "category": { "id": 1, "name": "Tecnología", "description": "Computadoras, periféricos…" }
}
```

Para escribir se envía solo `category_id`; para leer llega el objeto `category`.

## 5. Cómo levantarlo

### Servidor (Python 3.11 o superior)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_catalog          # 3 categorías y 8 productos con imagen
python manage.py createsuperuser       # opcional, para entrar al administrador
python manage.py runserver 127.0.0.1:8000
```

- API: http://127.0.0.1:8000/catalog/products/ (se ve la categoría anidada en el navegador)
- Administrador: http://127.0.0.1:8000/admin/ → *Catálogo* → Categorías / Productos
- Pruebas: `python manage.py test catalog`

### Cliente (Node.js 20 o superior)

```powershell
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Abrir **http://localhost:5173** (origen autorizado en CORS). La dirección de la API se
declara una sola vez en `frontend/src/services/api.js` (`API_BASE_URL`).

## 6. Pantallas del cliente

| Ruta | Pantalla |
|---|---|
| `/` | catálogo: esqueleto de carga → tarjetas → tarjeta de error con *Reintentar*; filtro por categoría |
| `/productos/nuevo` | formulario controlado, categorías desde el API, envío con `POST` y vuelta al catálogo |
| `/productos/:id/editar` | el mismo formulario precargado; `PATCH` con los mismos servicios |
| `/examenes`, `/examenes/nuevo` | pantallas del laboratorio 12, ahora también por `examService` |

Eliminar quita la tarjeta al instante y editar/crear vuelven a cargar el catálogo, sin
recargar la página del navegador.

## 7. Observaciones

- La categoría usa `on_delete=PROTECT`: no se puede borrar una categoría que aún tiene productos.
- `get_queryset` usa `select_related('category')`: el listado anidado cuesta 2 consultas
  (conteo de la paginación + productos con el JOIN), sin una consulta por producto. Una
  prueba lo comprueba con `assertNumQueries(2)`.
- Las imágenes de ejemplo las genera `seed_catalog` con Pillow; la carpeta `backend/media/`
  y la base `db.sqlite3` no se versionan.
- `seed_catalog` es idempotente: se puede ejecutar varias veces.
- El catálogo del cliente muestra fotos reales tomadas de internet (Freepik, licencia gratuita con
  atribución en el pie de página): un banner en la portada y una foto por cada producto de ejemplo,
  declaradas en `frontend/src/constants/stockPhotos.js`. El navegador las carga desde el CDN; si una
  no carga, la tarjeta vuelve a la imagen guardada por la API. Un producto creado desde el formulario
  muestra la imagen que se subió.
- El código de semanas anteriores (`quiz`, `library`, `movies`, `news`) se conserva sin cambios.

## 8. Evidencia

Capturas en `docs/capturas/` (`10` a `20` son de este laboratorio).
