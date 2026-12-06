# Laboratorio 15 — Seguridad en una aplicación de comercio electrónico

**Curso:** Desarrollo de Aplicaciones Empresariales (4-C24-A)
**Docente:** Michael Montgomery Rosell
**Alumno:** Jose Rojas

Continuación del laboratorio 14 (misma tienda: catálogo, carrito y pedidos). Esta semana se
cambia el token de DRF por **JWT** (`djangorestframework-simplejwt`), se asigna **un permiso a
cada recurso**, el cliente de React guarda el token **en un solo módulo** y lo renueva cuando
vence, y se **audita** la tienda: hallazgos, correcciones y pendientes al final de este archivo.

---

## 1. Autenticación con JWT

| Pieza | Dónde | Qué hace |
|---|---|---|
| Clase de autenticación | `config/settings.py` → `REST_FRAMEWORK` | `JWTAuthentication`: lee `Authorization: Bearer <access>` |
| Permiso por defecto | `config/settings.py` → `REST_FRAMEWORK` | `IsAuthenticated`: una vista que olvide declarar su permiso queda **cerrada**, no abierta |
| Tiempo de vida | `config/settings.py` → `SIMPLE_JWT` | access **15 min** (`JWT_ACCESS_MINUTES`), refresh **1 día**, rotación y lista negra del refresh usado |
| Obtener token | `POST /auth/token/` | `{access, refresh, user}`; 5 intentos por minuto como máximo |
| Refrescar token | `POST /auth/token/refresh/` | `{access, refresh}` nuevos; el refresh anterior deja de servir |
| Cerrar sesión | `POST /auth/logout/` | manda el refresh a la lista negra |

### Tabla de la API

| Método | Dirección | Permiso | Respuesta |
|---|---|---|---|
| `POST` | `/auth/token/` | público | `200 {access, refresh, user}` · `401 "Usuario o contraseña incorrectos."` · `429` tras 5 intentos |
| `POST` | `/auth/token/refresh/` | público (exige refresh válido) | `200 {access, refresh}` · `401` si el refresh venció o ya se usó |
| `GET` | `/auth/me/` | token | `200` identidad · `401` |
| `POST` | `/auth/logout/` | token | `204` |
| `GET` | `/catalog/products/`, `/catalog/categories/` | público | `200` |
| `POST/PUT/PATCH/DELETE` | `/catalog/products/…`, `/catalog/categories/…` | solo `is_staff` | `201/200/204` personal · `403` cliente con token · `401` sin token |
| `GET/POST` | `/orders/` | token | `200/201` solo pedidos propios · `401` sin token |
| `GET` | `/orders/{id}/` | token + dueño | `200` · `404` si el pedido es de otro usuario |
| `PATCH/DELETE` | `/orders/{id}/` | — | `405`: un pedido no se modifica desde la API |

## 2. Permisos recurso por recurso

- **Catálogo** (`catalog/views.py`) y **exámenes** (`quiz/views.py`): `IsStaffOrReadOnly`
  (`accounts/permissions.py`). Leer es libre; escribir exige `is_staff`. Un cliente con token
  válido **está identificado pero no es personal**, así que recibe `403`.
- **Pedidos** (`orders/views.py`): `IsAuthenticated` y `get_queryset` filtrado por
  `request.user`. Por eso el pedido ajeno no da `403` sino `404`: para ese usuario no existe.
- **Total del pedido**: `OrderCreateSerializer` solo acepta `product_id` y `quantity`. El total y
  el precio unitario se calculan con los precios de la base de datos; un `total` o `unit_price`
  enviado desde el cliente se ignora (prueba `test_manipulated_total_and_price_are_ignored`).

## 3. El token en el cliente de React

- **Un solo lugar:** `src/services/api.js`. El access token vive **en memoria** (variable del
  módulo), no en `localStorage` ni en el estado de React; el refresh se guarda en
  `sessionStorage` para que recargar no cierre la sesión y se borra al cerrar la pestaña. Los
  componentes solo reciben la identidad (`user`, `isStaff`), nunca un token, y nada se escribe en
  la consola.
- **Interceptor de petición:** añade `Authorization: Bearer <access>` a todas las peticiones.
  Ningún componente pone la cabecera a mano.
- **Interceptor de respuesta (caducidad):** ante un `401` pide `/auth/token/refresh/` **una vez**
  (si llegan varios `401` a la vez comparten el mismo refresco) y repite la petición. Si el refresco
  también falla, borra los tokens, emite `auth:expired` y `AuthContext` lleva a `/ingresar` con el
  aviso *"Tu sesión venció"*.
- **Pantallas del personal:** `StaffRoute` protege `/productos/nuevo`, `/productos/:id/editar` y
  `/examenes/nuevo`; los botones **Nuevo producto**, **Editar** y **Eliminar** solo se muestran a
  `is_staff`. Esto es comodidad: quien protege de verdad es la API.

## 4. Variables de entorno

| Variable | Proyecto | Para qué |
|---|---|---|
| `DJANGO_SECRET_KEY` | `backend/.env` | clave secreta; **sin ella el servidor no arranca** |
| `DJANGO_DEBUG` | `backend/.env` | `False` si no se define |
| `DJANGO_ALLOWED_HOSTS`, `DJANGO_CSRF_TRUSTED_ORIGINS` | `backend/.env` | hosts y orígenes del servidor |
| `CORS_ALLOWED_ORIGINS` | `backend/.env` | orígenes del cliente React autorizados |
| `JWT_ACCESS_MINUTES`, `LOGIN_THROTTLE_RATE` | `backend/.env` | vida del access token y límite de intentos |
| `VITE_API_URL` | `frontend/.env.local` | dirección del API. **Va dentro del JavaScript que descarga el navegador**: ahí no se pone ningún secreto |

Solo se versionan `backend/.env.example` y `frontend/.env.example`; `.env` y `.env.*` están en
`.gitignore`. Comprobación antes de subir: `git ls-files | grep -i env` solo lista los dos
`.env.example`.

## 5. Cómo levantarlo

### Servidor (Python 3.12 o superior)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env                # y poner una DJANGO_SECRET_KEY propia:
python -c "from django.core.management.utils import get_random_secret_key as k; print(k())"
python manage.py migrate              # incluye la lista negra de simplejwt
python manage.py seed_catalog
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8000
```

Los usuarios de prueba (un cliente y uno del personal con *Es staff* marcado) se crean desde el
administrador con las credenciales acordadas en clase; no se guardan en el repositorio.
Pruebas: `python manage.py test catalog accounts orders` (31 pruebas).

### Cliente (Node.js 20 o superior)

```powershell
cd frontend
copy .env.example .env.local
npm install
npm run dev        # http://localhost:5173
```

## 6. Informe de auditoría

Lista de comprobación de la sesión de aula pasada sobre la propia tienda.
**Estado:** ✅ estaba bien · 🔧 corregido esta semana · ⏳ pendiente.

| # | Comprobación | Hallazgo | Corrección aplicada | Estado |
|---|---|---|---|---|
| 1 | Autenticación de la API | El token de `authtoken` no caducaba nunca: si se filtraba, servía para siempre | JWT: access de 15 min, refresh de 1 día con rotación y lista negra; `logout` invalida el refresh | 🔧 |
| 2 | Permiso por defecto | `DEFAULT_PERMISSION_CLASSES = AllowAny`: toda vista nueva nacía abierta | Por defecto `IsAuthenticated`; lo público se abre explícitamente | 🔧 |
| 3 | Escritura del catálogo | Cualquiera, **incluso sin token**, podía crear, editar y borrar productos y categorías | `IsStaffOrReadOnly`: lectura pública, escritura solo `is_staff` (cliente `403`, anónimo `401`) | 🔧 |
| 4 | API de exámenes (labs anteriores) | El CRUD de exámenes también estaba abierto | Mismo permiso `IsStaffOrReadOnly` | 🔧 |
| 5 | Pedidos sin token | `GET/POST /orders/` ya respondían `401` | — (pruebas con Bearer) | ✅ |
| 6 | Acceso a pedido ajeno (IDOR) | Ya filtraba por dueño: el pedido ajeno respondía `404` | — (prueba explícita `test_other_users_order_answers_404`) | ✅ |
| 7 | Total manipulado | El servidor ya ignoraba `total` y `unit_price` del cliente | — (prueba explícita; se envió `total: 0.01` por 2 unidades de S/ 119.00 y guardó `238.00`) | ✅ |
| 8 | Modificar pedidos | La API no expone `PATCH/DELETE` de pedidos | — (`405`, con prueba) | ✅ |
| 9 | Dónde guarda el token el cliente | El token iba en `localStorage` junto con la identidad, legible por cualquier script y sin caducidad | Access en memoria dentro de `api.js`; refresh en `sessionStorage`; los componentes no ven tokens | 🔧 |
| 10 | Caducidad en el cliente | Un `401` cerraba la sesión sin intentar renovar | Interceptor: refresco único y, si falla, cierre de sesión y vuelta a `/ingresar` | 🔧 |
| 11 | Botones de administración | **Nuevo producto / Editar / Eliminar** se mostraban a cualquiera | Solo para `is_staff` + `StaffRoute` | 🔧 |
| 12 | Clave secreta | `SECRET_KEY` tenía un valor por defecto en el código y la clave original de `startproject` quedó en el historial (lab 8) | Solo se lee de `DJANGO_SECRET_KEY`; sin ella no arranca. Cada máquina genera la suya, así que la del historial ya no firma nada | 🔧 |
| 13 | `DEBUG` | `DEBUG = True` fijo en el código | Variable `DJANGO_DEBUG`, `False` por defecto | 🔧 |
| 14 | Hosts y CORS | `ALLOWED_HOSTS` y `CORS_ALLOWED_ORIGINS` escritos a mano | Variables de entorno; CORS sigue sin `ALLOW_ALL` | 🔧 |
| 15 | Dirección del API en React | `http://127.0.0.1:8000` escrita en `api.js` | `VITE_API_URL` (`.env.example`); solo la dirección, ningún secreto | 🔧 |
| 16 | Claves en el repositorio | No había `.env` en el repo, pero tampoco estaba ignorado | `.env` y `.env.*` en `.gitignore`; solo se versionan los `.env.example` | 🔧 |
| 17 | Mensajes del ingreso | Ya daba el mismo mensaje para usuario inexistente y contraseña errada | Se mantiene con simplejwt (`401 "Usuario o contraseña incorrectos."`) | ✅ |
| 18 | Fuerza bruta en el ingreso | Intentos ilimitados en el login | `ScopedRateThrottle`: 5 intentos por minuto (`429`) | 🔧 |
| 19 | Contraseñas | Validadores de Django activos (longitud, comunes, numéricas, parecidas al usuario) | — | ✅ |
| 20 | Dependencias | Versiones fijadas en `requirements.txt` y `package-lock.json`; `npm audit --omit=dev`: 0 vulnerabilidades | — | ✅ |
| 21 | HTTPS y cabeceras de producción | En local no hay HTTPS: faltan `SECURE_SSL_REDIRECT`, HSTS y cookies `Secure` | Se configuran al desplegar | ⏳ |
| 22 | Refresh token legible por JavaScript | `sessionStorage` sigue al alcance de un script inyectado (XSS) | Mitigado con vida corta y rotación; lo ideal es una cookie `HttpOnly` | ⏳ |
| 23 | Subida de imágenes | Pillow valida que sea imagen, pero no hay límite de tamaño | Añadir validador de tamaño en `Product.image` | ⏳ |
| 24 | Ruta del administrador | El administrador sigue en `/admin/` | Cambiarla o restringirla por IP al desplegar | ⏳ |
| 25 | Historial de Git | La clave antigua sigue en un commit del lab 8 | Ya no se usa (punto 12); reescribir el historial no compensa en un repo compartido | ⏳ |

## 7. Evidencia

Capturas y explicación en el entregable `GLAB-S15-MMONTGOMERY-2026-02.docx` (campus virtual).
