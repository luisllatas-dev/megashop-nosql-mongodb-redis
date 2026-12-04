# ⚙️ Flujo Operativo, Scripts y Consultas Implementadas

## 1. Pipeline de Inicialización y Limpieza

### Inicio 1-Click (`1_iniciar_y_cargar_todo.ps1`)
Ejecuta secuencialmente 4 pasos garantizando un estado determinista de **260 registros con `TTL` al 100%**:
1. `docker compose up -d` (+ espera de 2 segundos).
2. `docker exec megashop_mongodb mongosh --quiet /scripts/01_mongodb_schema.js`
   - Hace `drop()` de las 5 colecciones si existen, las recrea con validación `$jsonSchema` y construye los 14 índices B-Tree.
3. `docker exec megashop_mongodb mongosh --quiet /scripts/02_mongodb_seed.js`
   - Ejecuta `deleteMany({})` preventivo e inserta determinísticamente los 230 documentos (`40 + 40 + 25 + 90 + 35`).
4. `Get-Content scripts/02_redis_seed.redis | docker exec -i megashop_redis redis-cli`
   - Ejecuta `FLUSHDB` e inserta las 30 claves en RAM (`15 + 10 + 5`) con sus tiempos `EXPIRE` recién iniciados, cerrando con `DBSIZE` (`30`).

### Apagado y Limpieza 1-Click (`2_limpiar_y_apagar.ps1`)
1. `db.dropDatabase()` sobre `megashop_db`.
2. `FLUSHALL` sobre Redis.
3. `docker compose down -v` (elimina contenedores y volúmenes `mongodb_data` / `redis_data`).

---

## 2. Detalle de Consultas en MongoDB (`scripts/03_mongodb_queries.js`)

El script ejecuta **7 bloques de consultas** (las 5 obligatorias de la rúbrica + 2 bonus de nivel sobresaliente):

| Bloque | Operación Técnica | Caso de Uso / Detalles |
| :--- | :--- | :--- |
| **Consulta 1** | `find` + `projection` + `sort` | Historial de pedidos de `CLI-0001` ordenado por `fecha_pedido: -1`. Proyecta campos específicos (`direccion_entrega.distrito`, `items.nombre`, `items.cantidad`). Usa `idx_pedidos_cliente_fecha`. |
| **Consulta 2** | `find` con `$gte`, `$lte`, `$in`, `$gt` + `sort` + `limit(8)` | Pedidos de Noviembre 2026 (`2026-11-01` a `2026-11-30`), con `estado_actual` en `["EN_CAMINO", "EN_PREPARACION", "ENTREGADO"]` y `total_pedido > 100.00`. |
| **Consulta 3A** | `aggregate` (`$group`, `$sum`, `$avg`, `$max`, `$round`, `$sort`) | Resumen financiero gerencial agrupado por `estado_actual`: cantidad de pedidos, ingresos totales PEN, ticket promedio y pedido máximo. |
| **Consulta 3B** | `aggregate` (`$match`, `$unwind`, `$group`, `$lookup`, `$project`, `$sort`, `$limit(5)`) | Top 5 productos más vendidos (excluyendo `CANCELADO`), desestructurando `items[]` y cruzando con `productos` para obtener la `categoria`. |
| **Consulta 4** | `updateOne` con `$set` + `$push` | Transiciona `PED-0006` de `EN_PREPARACION` a `EN_CAMINO` y añade una entrada de auditoría en `historial_estados[]`. |
| **Consulta 5** | `insertOne` temporal + `deleteOne` compuesto | Inserta el pedido cancelado de prueba `PED-9999` (`CLI-0001`) y lo elimina filtrando por `{ pedido_id: "PED-9999", estado_actual: "CANCELADO" }`, preservando intactos los **90 pedidos base (230 docs totales)**. |
| **Consulta 6 (Bonus)** | `aggregate` con doble `$lookup` | Reporte de tickets `tipo: "RECLAMO"` en `resenas_incidencias` cruzando con `clientes` y `repartidores`. |
| **Consulta 7 (Bonus)** | `.explain("executionStats")` | Verifica empíricamente que la Consulta 1 usa `IXSCAN` sobre `idx_pedidos_cliente_fecha` examinando solo las claves/documentos del cliente (`totalDocsExamined: 3`) en `0 ms`, evitando `COLLSCAN`. |

> **Nota sobre re-ejecución de `03_mongodb_queries.js`:** Si se ejecuta varias veces seguidas sin recargar `02_mongodb_seed.js`, la Consulta 4 volverá a hacer `$push` de un evento `EN_CAMINO` en `PED-0006`. Para demostraciones limpias, ejecutar primero `.\1_iniciar_y_cargar_todo.ps1` (o recargar `02_mongodb_seed.js`).

---

## 3. Detalle de Operaciones en Redis (`scripts/04_redis_operations.redis`)

El script demuestra las 4 familias de operaciones en memoria RAM manteniendo la coherencia con MongoDB:

1. **Strings y Expiración Atómica (`SET ... EX`, `GET`, `TTL`):**
   - Crea el OTP de entrega para `PED-0006` al salir a ruta: `SET pedido:otp:PED-0006 "8452" EX 1800`.
   - Consulta valor y `TTL` de `pedido:otp:PED-0006` y `pedido:otp:PED-0001`.
2. **Lectura en Tiempo Real de Hashes (`HGETALL`, `HMGET`, `HGET`):**
   - Inspecciona el tracking completo y parcial de `pedido:tracking:PED-0001`.
   - Inspecciona la caché del cliente `cliente:critico:CLI-0001` y su `direccion_principal`.
3. **Actualización Atómica de Hashes y Gestión de `TTL` (`HSET`, `EXPIRE`, `HINCRBY`):**
   - Sincroniza `pedido:tracking:PED-0006` pasándolo a `estado "EN_CAMINO"`, nuevas coordenadas GPS `"-12.0892,-77.0654"` y `eta_minutos "14"`, renovando su `EXPIRE` a `43200` s (12 h).
   - Descuenta atómicamente 3 minutos al ETA de `PED-0001`: `HINCRBY pedido:tracking:PED-0001 eta_minutos -3`.
4. **Eliminación y Liberación de Memoria RAM (`DEL`, `EXISTS`, `DBSIZE`):**
   - Crea y destruye una clave efímera de prueba `sesion:temporal:CLI-9999`.
   - Elimina `pedido:otp:PED-0006` (`DEL`) simulando la confirmación de entrega y verifica con `EXISTS` (`0`) y `DBSIZE` (`30`), dejando nuevamente **30 claves exactas en RAM**.

---

## 4. Trazabilidad Cruzada del Caso `PED-0006` (Hilo Conductor de Demo)

`PED-0006` (cliente `CLI-0006`, repartidor `REP-0006`, distrito Magdalena) conecta ambos motores en vivo:
1. **Estado inicial tras el Seed:** En MongoDB (`pedidos`) y en Redis (`pedido:tracking:PED-0006`) figura como `EN_PREPARACION` en almacén, sin clave `pedido:otp:PED-0006`.
2. **Paso a reparto en MongoDB (Consulta 4):** `updateOne` cambia `estado_actual` a `"EN_CAMINO"` y hace `$push` en `historial_estados`.
3. **Sincronización en RAM en Redis (`04_redis_operations.redis`):** Se genera `pedido:otp:PED-0006` (`"8452"`, TTL 30m), se actualiza `pedido:tracking:PED-0006` a `"EN_CAMINO"` con GPS en tiempo real, y al entregarse se invalida el OTP con `DEL`.
