# 🗄️ Modelo de Datos: MongoDB (BSON) y Redis (Clave-Valor)

## 1. Resumen Global del Dataset (260 Registros Coherentes)

El dataset supera el mínimo exigido por rúbrica ($\ge 200$ registros) con **260 registros interrelacionados**:
- **MongoDB (`megashop_db`):** **230 documentos** distribuidos en **5 colecciones**.
- **Redis (DB `0`):** **30 claves** distribuidas en **3 espacios de nombres (`namespaces`)**.

| Motor | Colección / Patrón de Clave | Tipo | Cant. | Rango de IDs | Estrategia de Modelado |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **MongoDB** | `clientes` | BSON | **40** | `CLI-0001` .. `CLI-0040` | Maestro + array embebido `direcciones_entrega[]` (*1-a-pocos*). |
| **MongoDB** | `productos` | BSON | **40** | `PROD-0001` .. `PROD-0040` | Catálogo + subdocumento polimórfico `especificaciones`. |
| **MongoDB** | `repartidores` | BSON | **25** | `REP-0001` .. `REP-0025` | Maestro normalizado + subdocumentos `vehiculo` (*1-a-1*) y `metricas`. |
| **MongoDB** | `pedidos` | BSON | **90** | `PED-0001` .. `PED-0090` | **Híbrido:** referencias (`cliente_id`, `repartidor_id`) + snapshots embebidos (`items[]`, `direccion_entrega`, `historial_estados[]`). |
| **MongoDB** | `resenas_incidencias` | BSON | **35** | `INC-0001` .. `INC-0035` | Normalizada post-venta por `pedido_id` (evita bloquear/inflar `pedidos`). |
| **Redis** | `pedido:tracking:PED-*` | `HASH` | **15** | `PED-0001` .. `PED-0015` | Estado en vivo, GPS, repartidor y ETA de los 15 pedidos activos (`TTL`: 24h / `86400s`). |
| **Redis** | `cliente:critico:CLI-*` | `HASH` | **10** | `CLI-0001` .. `CLI-0010` | Caché RAM de clientes con pedidos activos para checkout rápido (`TTL`: 1h / `3600s`). |
| **Redis** | `pedido:otp:PED-*` | `STRING` | **5** | `PED-0001` .. `PED-0005` | PIN/OTP de 4 dígitos para pedidos actualmente `EN_CAMINO` (`TTL`: 30m / `1800s`). |

---

## 2. Esquemas BSON y Reglas `$jsonSchema` en MongoDB (`scripts/01_mongodb_schema.js`)

### 2.1 Colección `clientes` (40 documentos)
- **Campos requeridos:** `cliente_id`, `nombre`, `email`, `telefono`, `fecha_registro`, `activo`, `direcciones_entrega`.
- **Validaciones clave:**
  - `cliente_id`: `string`, regex `^CLI-[0-9]{4}$` (único).
  - `email`: `string`, regex `^.+@.+\..+$` (único).
  - `nivel_fidelidad`: enum `["BRONCE", "PLATA", "ORO", "PLATINO"]`.
  - `direcciones_entrega`: `array` (`minItems: 1`) de objetos con requeridos `["etiqueta", "calle", "distrito", "principal"]`; `etiqueta` enum `["CASA", "TRABAJO", "OTRO"]`, `coordenadas: { lat, lng }`.
- **Particularidades del Seed (`02_mongodb_seed.js`):**
  - Clientes impares tienen 1 dirección (`CASA`, `principal: true`); clientes pares tienen 2 direcciones (`CASA` + `TRABAJO`).
  - 39 clientes tienen `activo: true` y 1 cliente (`CLI-0038`) tiene `activo: false`.
  - Distritos cubiertos: Miraflores, San Isidro, Lince, Surco, San Borja, Magdalena, Jesús María, Pueblo Libre, Los Olivos, San Miguel.

### 2.2 Colección `productos` (40 documentos)
- **Campos requeridos:** `producto_id`, `sku`, `nombre`, `categoria`, `precio_unitario`, `stock`, `disponible`.
- **Validaciones clave:**
  - `producto_id`: `string`, regex `^PROD-[0-9]{4}$` (único).
  - `sku`: `string` (único, formato `<CAT>-<SUB>-<NUM>`, ej. `TEC-AUD-001`).
  - `categoria`: enum `["SUPERMERCADO", "TECNOLOGIA", "FARMACIA", "RESTAURANTE", "HOGAR"]`.
  - `precio_unitario`: `["double", "int", "long"]`, `minimum: 0` (moneda: Soles PEN).
  - `stock`: `["int", "double", "long"]`, `minimum: 0`.
  - `especificaciones`: `object` flexible con `marca`, `peso_kg`, `requiere_cadena_frio` (`bool`), `fragil` (`bool`).
- **Particularidades del Seed:**
  - Exactamente **8 productos por cada una de las 5 categorías** (`PROD-0001..0008` TECNOLOGIA, `0009..0016` SUPERMERCADO, `0017..0024` FARMACIA, `0025..0032` RESTAURANTE, `0033..0040` HOGAR).
  - 39 productos con `disponible: true`; `PROD-0040` tiene `disponible: false`.

### 2.3 Colección `repartidores` (25 documentos)
- **Campos requeridos:** `repartidor_id`, `nombre`, `telefono`, `zona_cobertura`, `estado`, `vehiculo`.
- **Validaciones clave:**
  - `repartidor_id`: `string`, regex `^REP-[0-9]{4}$` (único).
  - `zona_cobertura`: enum `["LIMA_CENTRO", "LIMA_MODERNA", "LIMA_NORTE", "LIMA_SUR", "LIMA_ESTE", "CALLAO"]`.
  - `estado`: enum `["DISPONIBLE", "EN_RUTA", "FUERA_DE_SERVICIO"]`.
  - `vehiculo`: `object` con requeridos `["tipo", "placa"]`, `tipo` enum `["MOTO", "BICICLETA", "AUTO"]`, `capacidad_kg`.
  - `metricas`: `object` con `calificacion_promedio` (`1` a `5`) y `total_entregas` ($\ge 0$).

### 2.4 Colección `pedidos` (90 documentos — Núcleo Transaccional Híbrido)
- **Campos requeridos:** `pedido_id`, `cliente_id`, `fecha_pedido`, `estado_actual`, `items`, `total_pedido`, `metodo_pago`.
- **Validaciones clave:**
  - `pedido_id`: `string`, regex `^PED-[0-9]{4}$` (único).
  - `cliente_id`: referencia a `clientes.cliente_id`.
  - `repartidor_id`: `["string", "null"]` (es `null` cuando `estado_actual === "PENDIENTE"`).
  - `estado_actual`: enum `["PENDIENTE", "EN_PREPARACION", "EN_CAMINO", "ENTREGADO", "CANCELADO"]`.
  - `metodo_pago`: enum `["TARJETA", "YAPE", "PLIN", "EFECTIVO"]`.
  - `direccion_entrega`: snapshot embebido con requeridos `["calle", "distrito"]` y opcional `referencia`.
  - `items`: `array` (`minItems: 1`) con requeridos `["producto_id", "nombre", "cantidad", "precio_unitario", "subtotal"]` (congela el precio histórico de venta).
  - `costo_envio`, `total_pedido`: numéricos $\ge 0$ (`total_pedido = sum(items.subtotal) + costo_envio`).
  - `historial_estados`: `array` de objetos con requeridos `["estado", "fecha"]` y opcional `comentario`.
- **Distribución exacta en el Seed (`02_mongodb_seed.js`):**
  - `PED-0001` a `PED-0005` (5 docs): `EN_CAMINO` (sincronizados en Redis con tracking + OTP).
  - `PED-0006` a `PED-0010` (5 docs): `EN_PREPARACION` (sincronizados en Redis con tracking; `PED-0006` se usa en demos para pasar a `EN_CAMINO`).
  - `PED-0011` a `PED-0015` (5 docs): `PENDIENTE` (`repartidor_id: null`; sincronizados en Redis con `repartidor_id: "SIN_ASIGNAR"`).
  - `PED-0016` a `PED-0080` (65 docs): `ENTREGADO`.
  - `PED-0081` a `PED-0090` (10 docs): `CANCELADO`.
  - **Fechas:** `PED-0001..0045` en **Noviembre 2026** (`UTC`); `PED-0046..0090` en **Octubre 2026** (`UTC`).

### 2.5 Colección `resenas_incidencias` (35 documentos)
- **Campos requeridos:** `incidencia_id`, `pedido_id`, `cliente_id`, `tipo`, `calificacion_pedido`, `fecha_registro`, `estado_resolucion`.
- **Validaciones clave:**
  - `incidencia_id`: `string`, regex `^INC-[0-9]{4}$` (único).
  - `tipo`: enum `["RESENA", "RECLAMO"]`.
  - `calificacion_pedido`, `calificacion_delivery`: entero/numérico de `1` a `5`.
  - `motivo_incidencia`: enum `["NINGUNO", "RETRASO_ENTREGA", "PRODUCTO_DANADO", "PEDIDO_INCOMPLETO", "COBRO_INDEBIDO"]`.
  - `estado_resolucion`: enum `["CERRADO", "EN_REVISION", "COMPENSADO"]`.
- **Particularidades del Seed:**
  - Vinculadas a pedidos entregados `PED-0016` a `PED-0050`.
  - 28 documentos son `RESENA` (calificación 4 o 5, motivo `NINGUNO`, estado `CERRADO`) y 7 documentos (`i % 5 === 0`) son `RECLAMO` (calificación 2).

---

## 3. Catálogo de los 14 Índices B-Tree en MongoDB

*(Nota: son 14 índices secundarios definidos explícitamente en `01_mongodb_schema.js`, adicionales al índice `_id_` por defecto de cada colección).*

| # | Colección | Nombre del Índice | Definición de Claves | Único | Propósito Técnico |
| :-: | :--- | :--- | :--- | :---: | :--- |
| 1 | `clientes` | `idx_clientes_id_unique` | `{ cliente_id: 1 }` | Sí | Integridad y `$lookup` desde otras colecciones. |
| 2 | `clientes` | `idx_clientes_email_unique` | `{ email: 1 }` | Sí | Unicidad de correo en login/registro. |
| 3 | `productos` | `idx_productos_id_unique` | `{ producto_id: 1 }` | Sí | Integridad y `$lookup` en Consulta 3B. |
| 4 | `productos` | `idx_productos_sku_unique` | `{ sku: 1 }` | Sí | Búsqueda exacta de inventario por SKU. |
| 5 | `productos` | `idx_productos_cat_disp` | `{ categoria: 1, disponible: 1 }` | No | Filtrado rápido de catálogo activo por rubro. |
| 6 | `repartidores` | `idx_repartidores_id_unique` | `{ repartidor_id: 1 }` | Sí | Integridad y `$lookup` en Consulta 6. |
| 7 | `repartidores` | `idx_repartidores_zona_estado` | `{ zona_cobertura: 1, estado: 1 }` | No | Asignación de repartidores `DISPONIBLE` por zona. |
| 8 | `pedidos` | `idx_pedidos_id_unique` | `{ pedido_id: 1 }` | Sí | Búsqueda/actualización puntual (`PED-0006`, `PED-9999`). |
| 9 | `pedidos` | `idx_pedidos_cliente_fecha` | `{ cliente_id: 1, fecha_pedido: -1 }` | No | **Regla ESR** para Consulta 1 y Consulta 7 (`.explain` `IXSCAN` en `0 ms`). |
| 10 | `pedidos` | `idx_pedidos_estado_fecha` | `{ estado_actual: 1, fecha_pedido: -1 }` | No | Optimiza Consulta 2 (rango de fechas + `$in` de estados). |
| 11 | `pedidos` | `idx_pedidos_repartidor` | `{ repartidor_id: 1 }` | No | Historial de entregas asignadas por repartidor. |
| 12 | `resenas_incidencias` | `idx_incidencias_id_unique` | `{ incidencia_id: 1 }` | Sí | Integridad de tickets post-venta. |
| 13 | `resenas_incidencias` | `idx_incidencias_pedido` | `{ pedido_id: 1 }` | No | Consulta de reseñas/reclamos asociados a un pedido. |
| 14 | `resenas_incidencias` | `idx_incidencias_tipo_estado` | `{ tipo: 1, estado_resolucion: 1 }` | No | Filtrado de tickets `RECLAMO` (Consulta 6) y bandeja de soporte. |

---

## 4. Estructuras Clave-Valor en Redis (`scripts/02_redis_seed.redis`)

1. **`pedido:tracking:PED-0001` .. `PED-0015` (15 `HASH`, `TTL`: `86400` s = 24 h)**
   - **Campos:** `pedido_id`, `cliente_id`, `repartidor_id`, `estado`, `ubicacion_actual`, `distrito`, `eta_minutos`, `ultima_actualizacion`.
   - **Coherencia con MongoDB:**
     - `PED-0001..0005`: `estado = "EN_CAMINO"`, `ubicacion_actual` con coordenadas GPS `"-lat,-lng"`.
     - `PED-0006..0010`: `estado = "EN_PREPARACION"`, `ubicacion_actual` con código de almacén (ej. `"ALMACEN_CENTRAL_MAGDALENA"`).
     - `PED-0011..0015`: `estado = "PENDIENTE"`, `repartidor_id = "SIN_ASIGNAR"`, `ubicacion_actual = "COLA_DESPACHO"`.

2. **`cliente:critico:CLI-0001` .. `CLI-0010` (10 `HASH`, `TTL`: `3600` s = 1 h)**
   - **Campos:** `cliente_id`, `nombre`, `telefono`, `nivel_fidelidad`, `direccion_principal`, `pedido_activo` (`PED-0001` a `PED-0010`).

3. **`pedido:otp:PED-0001` .. `PED-0005` (5 `STRING`, `TTL`: `1800` s = 30 min)**
   - **Valores iniciales:** `PED-0001="4829"`, `PED-0002="7391"`, `PED-0003="1564"`, `PED-0004="9042"`, `PED-0005="6218"`.
   - Solo los 5 pedidos `EN_CAMINO` nacen con código OTP activo; el código de `PED-0006` (`"8452"`) se crea y consume dinámicamente durante la demostración en `04_redis_operations.redis`.
