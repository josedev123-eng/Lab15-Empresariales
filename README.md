# Laboratorio 14 — Componentes principales de la tienda en línea

**Curso:** Desarrollo de Aplicaciones Empresariales (4-C24-A)
**Docente:** Michael Montgomery Rosell
**Alumno:** Jose Rojas

Continuación del laboratorio 13 (mismo proyecto, misma configuración de CORS). Sobre el
catálogo se añaden los **pedidos** (`Order` y `OrderItem`), el **ingreso** con token
(`rest_framework.authtoken`), las **pantallas de la tienda** en React (catálogo, detalle,
carrito, ingreso y mis pedidos) y el **carrito** como estado compartido que sobrevive a
las recargas.

---

## 1. Piezas implementadas: servidor y cliente

| Pieza | Servidor (`backend/`) | Cliente (`frontend/src/`) |
|---|---|---|
| Base de datos | `orders`: `Order` (usuario, fecha, estado, total) y `OrderItem` (producto, cantidad, precio del momento); token de `authtoken` | — |
| Administrador | `OrderAdmin` con `OrderItemInline`: las líneas se editan como bloque dentro del pedido | — |
| Identidad | `UserSerializer`, `LoginSerializer`, `LoginView` (`POST /auth/login/`), `MeView`, `LogoutView` | `authService.js`, `AuthContext` + `useAuth`, `LoginPage`, `UserMenu` (nombre y **Salir**) |
| Token en cada petición | `TokenAuthentication` en `REST_FRAMEWORK` | `api.js`: interceptor que añade `Authorization: Token <clave>`; un `401` cierra la sesión |
| Rutas | `/auth/…`, `/orders/` | `/`, `/productos/:id`, `/carrito`, `/ingresar`, `/mis-pedidos` (react-router) |
| Protección | `IsAuthenticated` en `OrderViewSet` y queryset filtrado por `request.user` | `ProtectedRoute` redirige a `/ingresar` y vuelve a la pantalla pedida |
| Carrito | — (solo recibe las líneas al confirmar) | `CartContext` + `useCart` (`useReducer`), `cartStorage.js` (localStorage), `CartButton` con contador, `CartPage` |
| Pedido | `OrderCreateSerializer`: precios, total y stock en una transacción con `select_for_update` | `orderService.js` (`createOrder`, `listMyOrders`), `MyOrdersPage` |
| Vistas / plantillas | `APIView` y `GenericViewSet`; plantillas del administrador y de la API navegable | Componentes JSX: `ProductCard`, `ProductImage`, `AddToCartButton`, páginas |

## 2. Tabla de la API (nuevo en esta semana)

| Método | Dirección | Identidad | Respuesta |
|---|---|---|---|
| `POST` | `/auth/login/` | no | `200 {token, user}` · `400 {"non_field_errors": ["Usuario o contraseña incorrectos."]}` |
| `GET` | `/auth/me/` | token | `200` con la identidad · `401` sin token |
| `POST` | `/auth/logout/` | token | `204`: el token se borra en el servidor |
| `GET` | `/orders/` | token | `200` solo los pedidos del usuario identificado · `401` sin token |
| `GET` | `/orders/{id}/` | token | `200` · `404` si el pedido es de otro usuario |
| `POST` | `/orders/` | token | `201` pedido con total y estado `pending` · `400` si no hay stock |

Cuerpo de `POST /orders/` (solo producto y cantidad: cualquier precio que mande el cliente se ignora):

```json
{ "items": [ { "product_id": 1, "quantity": 1 }, { "product_id": 2, "quantity": 2 } ] }
```

## 3. Dónde vive el carrito y por qué ahí

- **Vive en el cliente**, en `CartContext`, que envuelve a toda la aplicación en `main.jsx`
  (por encima de las rutas). Por eso el catálogo, el detalle, el contador de la cabecera y la
  pantalla del carrito leen **las mismas líneas**: no hay una copia por pantalla.
- **Se guarda en `localStorage`** (`shop.cart`) cada vez que cambia y se lee al arrancar, así
  que **recargar la página no lo vacía**. También se sincroniza entre pestañas (evento `storage`).
- **No vive en el servidor** porque mientras el usuario arma el carrito no hace falta
  identidad ni escribir en la base de datos: se puede comprar sin haber ingresado y solo se pide
  el ingreso al confirmar. El servidor recibe el carrito una sola vez, al crear el pedido.
- El total del carrito es **provisional**: el servidor vuelve a leer los precios, calcula el
  total definitivo y verifica las existencias. Lo que manda el cliente nunca se toma como precio.

## 4. Cuándo se descuenta el stock

Se descuenta **al crear el pedido** (paso 10). El pedido queda en estado `pending` (pendiente de
pago) pero las unidades ya están reservadas, de modo que nadie compra algo que ya no existe. Si
se descontara al pagar, dos clientes podrían tener pedidos por la última unidad y uno se enteraría
recién al pagar. El costo de reservar al crear es que un pedido no pagado retiene stock: en la
semana 16 (pasarela de pago) habrá que **devolver las unidades** cuando un pedido se cancele o
venza sin pagarse.

**Última unidad (paso 11):** con `stock = 1`, el primer pedido responde `201` y deja `stock = 0`;
el segundo responde `400` con *No hay stock suficiente de "Pelota de fútbol N.º 5": pediste 1 y
quedan 0.* La interfaz muestra ese mensaje en el carrito, conserva las líneas y el catálogo marca
el producto como **Agotado**.

**Si los dos pedidos llegaran a la vez:** leer el stock, comprobarlo y restarlo tiene que ser una
sola operación. Por eso todo ocurre dentro de `transaction.atomic()` y los productos se leen con
`select_for_update()`, que bloquea esas filas hasta terminar: el segundo pedido espera, ve
`stock = 0` y se rechaza. En PostgreSQL ese bloqueo es por fila; SQLite (desarrollo) no lo soporta
y serializa las escrituras de toda la base, con el mismo resultado. Otra opción equivalente es
restar con `F('stock') - cantidad` y una restricción `CHECK (stock >= 0)`.

## 5. Cómo levantarlo

### Servidor (Python 3.12 o superior)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate              # incluye las tablas de orders y authtoken
python manage.py seed_catalog         # 3 categorías y 8 productos
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8000
```

Los **dos usuarios de prueba** se crean desde el administrador (http://127.0.0.1:8000/admin/ →
*Usuarios* → *Añadir*) con las credenciales acordadas en clase; no se guardan en el repositorio.
Pruebas: `python manage.py test catalog accounts orders` (19 pruebas).

### Cliente (Node.js 20 o superior)

```powershell
cd frontend
npm install
npm run dev        # http://localhost:5173
```

## 6. Pantallas

| Ruta | Pantalla | Identidad |
|---|---|---|
| `/` | catálogo con filtro, botón **Agregar al carrito** y enlace al detalle | no |
| `/productos/:id` | detalle del producto con su foto, precio, existencias y botón para agregar | no |
| `/carrito` | líneas, cantidad, quitar, total provisional y **Confirmar pedido** | para confirmar |
| `/ingresar` | formulario controlado con el mensaje de error de la API | no |
| `/mis-pedidos` | pedidos del usuario con sus líneas y el total confirmado por el servidor | sí |

La cabecera muestra en todas las pantallas el contador del carrito y, si hay sesión, el nombre
del usuario con la opción **Salir**.

## 7. Observaciones

- La identidad se obtiene **una sola vez** (en la respuesta del ingreso) y se guarda en el estado
  y en `localStorage`; las pantallas no vuelven a preguntar a la API quién está dentro. Si el token
  deja de valer, la primera respuesta `401` cierra la sesión en el cliente.
- Ocultar `/mis-pedidos` en React no protege nada por sí solo: la API exige el token y filtra por
  `request.user`, así que un usuario no puede ver pedidos ajenos (`404`).
- `OrderItem.unit_price` guarda el precio del momento: si el producto cambia de precio, los
  pedidos antiguos no cambian.
- `SECRET_KEY` se lee de la variable de entorno `DJANGO_SECRET_KEY`; el valor por defecto solo
  sirve para desarrollo local.
- En la semana 15 el token de DRF se reemplaza por JWT.

## 8. Evidencia

Capturas en `docs/capturas/` (`21` en adelante son de este laboratorio).
