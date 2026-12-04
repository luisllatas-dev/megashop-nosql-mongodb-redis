# 🏗️ Arquitectura Políglota e Infraestructura

## 1. Problemática de Negocio y Decisión Arquitectónica

**Problema original de Megashop:**
La operación de e-commerce y delivery se gestionaba en hojas de cálculo, provocando:
1. **Duplicación e inconsistencia:** Repetición manual de datos de clientes y productos en cada fila de pedido.
2. **Alta latencia operativa ($> 2\text{ s}$):** Búsquedas secuenciales lentas para conocer la ubicación o estado de un reparto activo.
3. **Rigidez estructural:** Atributos heterogéneos entre rubros (tecnología, supermercado, farmacia, restaurante, hogar) generaban decenas de columnas vacías.

**Solución implementada (Persistencia Políglota NoSQL):**
- **MongoDB 7.0 (Motor Documental BSON en Disco):** Almacena el catálogo polimórfico, maestros de clientes y repartidores, transacciones históricas de pedidos (con snapshot contable) e incidencias post-venta. Resuelve lecturas de pedidos completos en **1 sola operación documental** sin `JOIN` de 4–5 tablas, y optimiza búsquedas en `< 1 ms` local (`2–5 ms` en red) mediante índices B-Tree (`IXSCAN`).
- **Redis Stack 7.2 (Motor Clave-Valor en Memoria RAM):** Absorbe lecturas/escrituras de alta frecuencia (*polling* GPS de repartidores, ETA, caché de checkout de clientes activos y validación de PIN/OTP) con complejidad $O(1)$ y latencia de **$0.15\text{ ms a } 0.40\text{ ms}$**, autolimpiando datos efímeros mediante expiración automática (`TTL` / `EXPIRE`).

---

## 2. Topología de Contenedores (`docker-compose.yml`)

| Servicio | Contenedor | Imagen | Puertos Host:Contenedor | Volúmenes Montados |
| :--- | :--- | :--- | :--- | :--- |
| `mongodb` | `megashop_mongodb` | `mongo:7.0` | `27017:27017` | `./scripts:/scripts` <br> `mongodb_data:/data/db` |
| `redis` | `megashop_redis` | `redis/redis-stack:latest` | `6379:6379` (Redis) <br> `8001:8001` (RedisInsight Web UI) | `./config/redis.conf:/usr/local/etc/redis/redis.conf:ro` <br> `./scripts:/scripts` <br> `redis_data:/data` |

### Conexiones Locales (sin autenticación para entorno de laboratorio)
- **MongoDB URI:** `mongodb://localhost:27017` — Base de datos: `megashop_db`
- **Redis CLI / Cliente:** `localhost:6379` (DB `0`)
- **RedisInsight GUI:** `http://localhost:8001`

---

## 3. Archivos de Configuración (`config/`)

### 3.1 `config/mongod.conf`
Archivo de configuración técnica de MongoDB diseñado para respaldar la optimización de almacenamiento:
- **Motor:** `WiredTiger` (`dbPath: /data/db`).
- **Caché interna:** `cacheSizeGB: 1.0`.
- **Compresión en disco:** `blockCompressor: snappy` (reduce hasta ~60% el tamaño en disco de documentos BSON con bajo costo de CPU).
- **Red:** Puerto `27017`, `bindIp: 127.0.0.1,0.0.0.0`.
- *Nota para agentes:* `mongod.conf` forma parte del entregable técnico en `config/`, mientras que el contenedor `mongo:7.0` en `docker-compose.yml` arranca con sus valores por defecto equivalentes (WiredTiger + snappy en `/data/db`). Si en una fase futura se monta en Docker, debe pasarse con `--config /etc/mongod.conf` cuidando que la ruta de logs (`/var/log/mongodb/mongod.log`) exista dentro del contenedor o use salida estándar.

### 3.2 `config/redis.conf`
Optimizado para uso eficiente de memoria RAM y montado como solo lectura (`:ro`) en el contenedor Redis:
- **Límite de RAM:** `maxmemory 256mb`.
- **Política de desalojo (*Eviction*):** `maxmemory-policy allkeys-lru` (desaloja las claves menos usadas recientemente si la memoria llega a 256 MB).
- **Persistencia ligera:** `appendonly yes` con `appendfsync everysec` (AOF cada segundo).
- **Compactación de Hashes en RAM:** `hash-max-listpack-entries 512` y `hash-max-listpack-value 64` (almacena los Hashes pequeños de `pedido:tracking:*` y `cliente:critico:*` en estructuras lineales `listpack` de mínimo overhead).

---

## 4. Estrategia de Escalabilidad Proyectada

En la documentación técnica del proyecto se sustenta la evolución horizontal bajo los siguientes lineamientos (importante mantener coherencia si el proyecto se amplía en fases posteriores):
- **Alta Disponibilidad en MongoDB:** Despliegue en **Replica Set** (mínimo 3 nodos: Primary-Secondary-Secondary) con *failover* automático.
- **Particionamiento Horizontal (*Sharding*) en MongoDB:** Clave de partición (*Shard Key*) propuesta sobre `pedidos`: `{ cliente_id: "hashed" }`, evitando *hotspots* de escritura monotónica (como ocurriría con `fecha_pedido` o `pedido_id` secuencial) y manteniendo juntas las consultas por cliente.
- **Escalado en Redis:** Migración transparente a **Redis Cluster** (16384 *hash slots*) gracias al uso de claves independientes con prefijos semánticos (`pedido:tracking:<id>`, `cliente:critico:<id>`, `pedido:otp:<id>`).
