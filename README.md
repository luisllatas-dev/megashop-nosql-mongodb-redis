# 🛒 Caso Megashop — Arquitectura NoSQL Políglota (MongoDB + Redis)

Proyecto de diseño e implementación de una solución basada en **Bases de Datos No Relacionales** para la plataforma de e-commerce y delivery **Megashop**, combinando **MongoDB 7.0** (persistencia documental BSON) y **Redis Stack 7.2** (almacenamiento clave-valor en memoria RAM con expiración automática `TTL`).

> 🌐 **Presentación Web Interactiva y Simulador de Consola (GitHub Pages):**  
> **[Abrir Demo Interactiva — Megashop NoSQL ↗](https://luisllatas-dev.github.io/megashop-nosql-mongodb-redis/)**
> ### Video de Exposicion
> **[Abrir video de Exposición — Megashop NoSQL ↗](https://drive.google.com/file/d/1iqm34eRSLN2UIvKDycZpahZmz9rGGqQH/view?usp=sharing)**

---

## 👥 Integrantes del Equipo - Grupo 02
- **Luis Llatas Mundaca**
- **Erick Cárdenas Moscoso**
- **Carlos Ocampo Zapata**

### 👨‍🏫 Docente
- **Felix Rafael Contreras Martinez**

---

## 🏗️ Arquitectura y Distribución del Dataset (260 Registros)

La solución reemplaza el uso de hojas de cálculo por una arquitectura híbrida de persistencia políglota con **260 registros de prueba distribuidos**:

| Motor NoSQL | Colección / Patrón de Clave | Tipo | Registros | Descripción Técnica |
| :--- | :--- | :---: | :---: | :--- |
| **MongoDB** | `clientes` | BSON | **40** | Datos maestros (`CLI-0001` a `CLI-0040`) con array embebido `direcciones_entrega[]`. |
| **MongoDB** | `productos` | BSON | **40** | Catálogo (`PROD-0001` a `PROD-0040`) en 5 categorías con subdocumento polimórfico `especificaciones`. |
| **MongoDB** | `repartidores` | BSON | **25** | Flota de delivery (`REP-0001` a `REP-0025`) con subdocumentos `vehiculo` y `metricas`. |
| **MongoDB** | `pedidos` | BSON | **90** | Modelo híbrido (`PED-0001` a `PED-0090`): referencias a `cliente_id`/`repartidor_id` + snapshot embebido de `items[]` e `historial_estados[]`. |
| **MongoDB** | `resenas_incidencias` | BSON | **35** | Calificaciones y reclamos post-venta (`INC-0001` a `INC-0035`) normalizados por `pedido_id`. |
| **Redis** | `pedido:tracking:PED-*` | `HASH` | **15** | Estado en vivo, coordenadas GPS, repartidor y ETA de pedidos activos (`TTL`: 24h / `86400s`). |
| **Redis** | `cliente:critico:CLI-*` | `HASH` | **10** | Caché en memoria RAM de clientes activos para checkout rápido (`TTL`: 1h / `3600s`). |
| **Redis** | `pedido:otp:PED-*` | `STRING` | **5** | Códigos PIN/OTP de 4 dígitos para confirmar entregas en ruta (`TTL`: 30m / `1800s`). |

---

## 📂 Estructura del Repositorio

```text
├── assets/
│   ├── styles.css                  # Estilos de la presentación web (Modo Oscuro ergonómico + toggle Claro)
│   └── app.js                      # Lógica interactiva de diapositivas, explorador y consola simulada
├── config/
│   ├── mongod.conf                 # Configuración MongoDB (WiredTiger + compresión snappy)
│   └── redis.conf                  # Configuración Redis (maxmemory 256mb + allkeys-lru + listpack)
├── scripts/
│   ├── 01_mongodb_schema.js        # Creación de las 5 colecciones ($jsonSchema) y 14 índices B-Tree
│   ├── 02_mongodb_seed.js          # Inserción de los 230 documentos distribuidos en MongoDB
│   ├── 02_redis_seed.redis         # Carga de los 30 registros clave-valor con TTL en Redis
│   ├── 03_mongodb_queries.js       # 5 consultas obligatorias + 2 consultas bonus (.explain e integración)
│   └── 04_redis_operations.redis   # Operaciones funcionales en Redis (SET/GET, Hashes, EXPIRE/TTL, DEL)
├── 1_iniciar_y_cargar_todo.ps1     # Script 1-Click: levanta Docker y carga los 260 registros con TTL al 100%
├── 2_limpiar_y_apagar.ps1          # Script 1-Click: limpia bases de datos y apaga los contenedores
├── docker-compose.yml              # Orquestación de contenedores (MongoDB 7.0 + Redis Stack)
├── index.html                      # Presentación web interactiva oscura y consola simulada (GitHub Pages)
└── README.md
```

---

## 🚀 Inicio Rápido (Automatizado con PowerShell y Docker)

### Requisitos previos
- Tener **Docker Desktop** instalado y en ejecución.

### 1. Levantar contenedores y cargar los 260 registros limpios
Abre **PowerShell** en la raíz del proyecto y ejecuta:

```powershell
.\1_iniciar_y_cargar_todo.ps1
```
> **Nota sobre la expiración (`TTL`) en Redis:** Puedes ejecutar `.\1_iniciar_y_cargar_todo.ps1` todas las veces que quieras (para practicar o 1 minuto antes de la exposición en vivo). Siempre limpia los datos previos y reinicia el tiempo de expiración (`TTL`) de las 30 claves de Redis al 100%.

### 2. Ejecutar todas las consultas de demostración en lote
```powershell
# Ejecutar las consultas en MongoDB
docker exec megashop_mongodb mongosh --quiet /scripts/03_mongodb_queries.js

# Ejecutar las operaciones en memoria en Redis
Get-Content scripts/04_redis_operations.redis | docker exec -i megashop_redis redis-cli
```

### 3. Limpiar todo y apagar contenedores al terminar de practicar
```powershell
.\2_limpiar_y_apagar.ps1
```

---

## 💻 Guía Paso a Paso para Practicar Consulta por Consulta desde el CLI

### Parte A: Consola Interactiva de MongoDB (`mongosh`)

1. **Entrar al CLI de MongoDB:**
   ```powershell
   docker exec -it megashop_mongodb mongosh megashop_db
   ```

2. **Verificar las 5 colecciones, conteos (230 docs) e índices:**
   ```javascript
   show collections

   print({
     clientes: db.clientes.countDocuments(),
     productos: db.productos.countDocuments(),
     repartidores: db.repartidores.countDocuments(),
     pedidos: db.pedidos.countDocuments(),
     resenas_incidencias: db.resenas_incidencias.countDocuments()
   })

   db.pedidos.getIndexes()
   ```

3. **Consulta 1 — Búsqueda por cliente (`find` + `projection` + `sort`):**
   ```javascript
   db.pedidos.find(
     { cliente_id: "CLI-0001" },
     {
       _id: 0, pedido_id: 1, cliente_id: 1, fecha_pedido: 1,
       estado_actual: 1, metodo_pago: 1, total_pedido: 1,
       "direccion_entrega.distrito": 1, "items.nombre": 1, "items.cantidad": 1
     }
   ).sort({ fecha_pedido: -1 })
   ```
   **Ejemplo de resultado:**
   ```json
   [
     {
       "pedido_id": "PED-0041",
       "cliente_id": "CLI-0001",
       "fecha_pedido": "2026-11-01T17:15:00.000Z",
       "estado_actual": "ENTREGADO",
       "metodo_pago": "PLIN",
       "direccion_entrega": { "distrito": "Miraflores" },
       "items": [
         { "nombre": "Cargador Rápido USB-C 65W GaN", "cantidad": 2 },
         { "nombre": "Powerbank 20000mAh Carga Rápida", "cantidad": 1 },
         { "nombre": "Webcam Full HD 1080p con Micrófono", "cantidad": 2 }
       ],
       "total_pedido": 600.5
     },
     {
       "pedido_id": "PED-0001",
       "cliente_id": "CLI-0001",
       "fecha_pedido": "2026-11-01T10:15:00.000Z",
       "estado_actual": "EN_CAMINO",
       "metodo_pago": "PLIN",
       "direccion_entrega": { "distrito": "Miraflores" },
       "items": [
         { "nombre": "Cargador Rápido USB-C 65W GaN", "cantidad": 2 },
         { "nombre": "Powerbank 20000mAh Carga Rápida", "cantidad": 1 }
       ],
       "total_pedido": 342.5
     },
     {
       "pedido_id": "PED-0081",
       "cliente_id": "CLI-0001",
       "fecha_pedido": "2026-10-01T13:15:00.000Z",
       "estado_actual": "CANCELADO",
       "metodo_pago": "PLIN",
       "direccion_entrega": { "distrito": "Miraflores" },
       "items": [
         { "nombre": "Cargador Rápido USB-C 65W GaN", "cantidad": 2 }
       ],
       "total_pedido": 200.9
     }
   ]
   ```

4. **Consulta 2 — Rango de fechas con múltiples operadores (`$gte`, `$lte`, `$in`, `$gt`):**
   ```javascript
   db.pedidos.find(
     {
       fecha_pedido: {
         $gte: ISODate("2026-11-01T00:00:00Z"),
         $lte: ISODate("2026-11-30T23:59:59Z")
       },
       estado_actual: { $in: ["EN_CAMINO", "EN_PREPARACION", "ENTREGADO"] },
       total_pedido: { $gt: 100.00 }
     },
     { _id: 0, pedido_id: 1, cliente_id: 1, repartidor_id: 1, fecha_pedido: 1, estado_actual: 1, total_pedido: 1 }
   ).sort({ total_pedido: -1 }).limit(8)
   ```
   **Ejemplo de resultado (primeros 3 de 8 documentos retornados):**
   ```json
   [
     {
       "pedido_id": "PED-0041",
       "cliente_id": "CLI-0001",
       "repartidor_id": "REP-0016",
       "fecha_pedido": "2026-11-01T17:15:00.000Z",
       "estado_actual": "ENTREGADO",
       "total_pedido": 600.5
     },
     {
       "pedido_id": "PED-0026",
       "cliente_id": "CLI-0026",
       "repartidor_id": "REP-0001",
       "fecha_pedido": "2026-11-06T13:15:00.000Z",
       "estado_actual": "ENTREGADO",
       "total_pedido": 508.4
     },
     {
       "pedido_id": "PED-0038",
       "cliente_id": "CLI-0038",
       "repartidor_id": "REP-0013",
       "fecha_pedido": "2026-11-18T14:15:00.000Z",
       "estado_actual": "ENTREGADO",
       "total_pedido": 423.3
     }
   ]
   ```

5. **Consulta 3A — Agregación financiera por estado de pedido (`$group`, `$project`, `$sort`):**
   ```javascript
   db.pedidos.aggregate([
     {
       $group: {
         _id: "$estado_actual",
         cantidad_pedidos: { $sum: 1 },
         ingresos_totales_pen: { $sum: "$total_pedido" },
         ticket_promedio_pen: { $avg: "$total_pedido" },
         pedido_maximo_pen: { $max: "$total_pedido" }
       }
     },
     {
       $project: {
         _id: 0,
         estado: "$_id",
         cantidad_pedidos: 1,
         ingresos_totales_pen: { $round: ["$ingresos_totales_pen", 2] },
         ticket_promedio_pen: { $round: ["$ticket_promedio_pen", 2] },
         pedido_maximo_pen: 1
       }
     },
     { $sort: { ingresos_totales_pen: -1 } }
   ])
   ```
   **Ejemplo de resultado:**
   ```json
   [
     { "estado": "ENTREGADO", "cantidad_pedidos": 65, "ingresos_totales_pen": 14126.4, "ticket_promedio_pen": 217.33, "pedido_maximo_pen": 600.5 },
     { "estado": "PENDIENTE", "cantidad_pedidos": 5, "ingresos_totales_pen": 1826, "ticket_promedio_pen": 365.2, "pedido_maximo_pen": 552.5 },
     { "estado": "CANCELADO", "cantidad_pedidos": 10, "ingresos_totales_pen": 1676.3, "ticket_promedio_pen": 167.63, "pedido_maximo_pen": 361.5 },
     { "estado": "EN_CAMINO", "cantidad_pedidos": 5, "ingresos_totales_pen": 1125.9, "ticket_promedio_pen": 225.18, "pedido_maximo_pen": 393.9 },
     { "estado": "EN_PREPARACION", "cantidad_pedidos": 5, "ingresos_totales_pen": 624.1, "ticket_promedio_pen": 124.82, "pedido_maximo_pen": 212.3 }
   ]
   ```

6. **Consulta 3B — Agregación avanzada: Top 5 productos más vendidos (`$unwind` + `$lookup`):**
   ```javascript
   db.pedidos.aggregate([
     { $match: { estado_actual: { $ne: "CANCELADO" } } },
     { $unwind: "$items" },
     {
       $group: {
         _id: "$items.producto_id",
         nombre_producto: { $first: "$items.nombre" },
         unidades_vendidas: { $sum: "$items.cantidad" },
         recaudacion_total: { $sum: "$items.subtotal" }
       }
     },
     {
       $lookup: { from: "productos", localField: "_id", foreignField: "producto_id", as: "info_catalogo" }
     },
     {
       $project: {
         _id: 0, producto_id: "$_id", nombre_producto: 1,
         categoria: { $arrayElemAt: ["$info_catalogo.categoria", 0] },
         unidades_vendidas: 1, recaudacion_total: { $round: ["$recaudacion_total", 2] }
       }
     },
     { $sort: { unidades_vendidas: -1, recaudacion_total: -1 } },
     { $limit: 5 }
   ])
   ```
   **Ejemplo de resultado:**
   ```json
   [
     { "producto_id": "PROD-0006", "nombre_producto": "Webcam Full HD 1080p con Micrófono", "categoria": "TECNOLOGIA", "unidades_vendidas": 10, "recaudacion_total": 1290 },
     { "producto_id": "PROD-0024", "nombre_producto": "Probióticos Refrigerados 10 Billones", "categoria": "FARMACIA", "unidades_vendidas": 10, "recaudacion_total": 920 },
     { "producto_id": "PROD-0028", "nombre_producto": "Pollo a la Brasa Entero + Papas + Ensalada", "categoria": "RESTAURANTE", "unidades_vendidas": 10, "recaudacion_total": 720 },
     { "producto_id": "PROD-0002", "nombre_producto": "Mouse Inalámbrico Ergonómico 1600 DPI", "categoria": "TECNOLOGIA", "unidades_vendidas": 10, "recaudacion_total": 650 },
     { "producto_id": "PROD-0014", "nombre_producto": "Arroz Extra Añejo Bolsa 5kg", "categoria": "SUPERMERCADO", "unidades_vendidas": 10, "recaudacion_total": 269 }
   ]
   ```

7. **Consulta 4 — Actualización de estado e historial embebido (`$set` + `$push`):**
   ```javascript
   db.pedidos.updateOne(
     { pedido_id: "PED-0006" },
     {
       $set: { estado_actual: "EN_CAMINO" },
       $push: {
         historial_estados: {
           estado: "EN_CAMINO",
           fecha: new Date("2026-11-20T18:30:00Z"),
           comentario: "Pedido recogido de almacén por repartidor REP-0006 (Sincronizado con Redis)"
         }
       }
     }
   )

   db.pedidos.findOne({ pedido_id: "PED-0006" }, { _id: 0, pedido_id: 1, estado_actual: 1, historial_estados: 1 })
   ```
   **Ejemplo de resultado:**
   ```json
   // Respuesta de updateOne:
   { "acknowledged": true, "insertedId": null, "matchedCount": 1, "modifiedCount": 1, "upsertedCount": 0 }

   // Documento PED-0006 tras la actualización:
   {
     "pedido_id": "PED-0006",
     "estado_actual": "EN_CAMINO",
     "historial_estados": [
       { "estado": "PENDIENTE", "fecha": "2026-11-06T15:15:00.000Z", "comentario": "Pedido registrado en Megashop" },
       { "estado": "EN_PREPARACION", "fecha": "2026-11-06T15:23:00.000Z", "comentario": "Pedido validado y en empaque" },
       { "estado": "EN_CAMINO", "fecha": "2026-11-20T18:30:00.000Z", "comentario": "Pedido recogido de almacén por repartidor REP-0006 (Sincronizado con Redis)" }
     ]
   }
   ```

8. **Consulta 5 — Eliminación controlada (`deleteOne`):**
   ```javascript
   db.pedidos.insertOne({
     pedido_id: "PED-9999", cliente_id: "CLI-0001", repartidor_id: null,
     fecha_pedido: new Date(), estado_actual: "CANCELADO", metodo_pago: "TARJETA",
     direccion_entrega: { calle: "Av. Arequipa 125", distrito: "Miraflores", referencia: "Prueba" },
     items: [{ producto_id: "PROD-0001", nombre: "Audífonos Bluetooth", cantidad: 1, precio_unitario: 189.90, subtotal: 189.90 }],
     costo_envio: 6.50, total_pedido: 196.40,
     historial_estados: [{ estado: "CANCELADO", fecha: new Date(), comentario: "Prueba eliminación" }]
   })

   db.pedidos.deleteOne({ pedido_id: "PED-9999", estado_actual: "CANCELADO" })
   ```
   **Ejemplo de resultado:**
   ```json
   { "acknowledged": true, "deletedCount": 1 }
   ```

9. **Demostración de optimización por índice (`IXSCAN` en `0 ms`):**
   ```javascript
   const exp = db.pedidos.find({ cliente_id: "CLI-0001" }).sort({ fecha_pedido: -1 }).explain("executionStats");
   print({
     estrategia: exp.queryPlanner.winningPlan.inputStage.stage,
     indice_usado: exp.queryPlanner.winningPlan.inputStage.indexName,
     docs_examinados: exp.executionStats.totalDocsExamined,
     tiempo_ms: exp.executionStats.executionTimeMillis
   })

   exit
   ```
   **Ejemplo de resultado:**
   ```json
   {
     "estrategia": "IXSCAN",
     "indice_usado": "idx_pedidos_cliente_fecha",
     "docs_examinados": 3,
     "tiempo_ms": 0
   }
   ```

---

### Parte B: Consola Interactiva de Redis (`redis-cli`)

1. **Entrar al CLI de Redis:**
   ```powershell
   docker exec -it megashop_redis redis-cli
   ```

2. **Ejecutar operaciones funcionales en memoria RAM (`SET/GET`, `EXPIRE/TTL`, `Hashes`, `DEL`) con ejemplos de resultados:**
   ```redis
   # Verificar las 30 claves cargadas
   > DBSIZE
   (integer) 30

   # 1. Strings y Expiración (Generar código OTP de entrega para PED-0006 por 30 min)
   > SET pedido:otp:PED-0006 "8452" EX 1800
   "OK"
   > GET pedido:otp:PED-0006
   "8452"
   > TTL pedido:otp:PED-0006
   (integer) 1799

   # 2. Lectura en tiempo real de Hashes (Tracking de pedido y Caché de cliente)
   > HMGET pedido:tracking:PED-0001 estado ubicacion_actual eta_minutos repartidor_id
   1) "EN_CAMINO"
   2) "-12.1145,-77.0312"
   3) "8"
   4) "REP-0001"

   > HGET cliente:critico:CLI-0001 direccion_principal
   "Av. Arequipa 125, Dpto 101 - Miraflores"

   # 3. Actualización en memoria de Hash, renovación de TTL y descuento de ETA
   > HSET pedido:tracking:PED-0006 estado "EN_CAMINO" ubicacion_actual "-12.0892,-77.0654" eta_minutos "14" ultima_actualizacion "2026-11-20T18:30:00Z"
   (integer) 0
   > EXPIRE pedido:tracking:PED-0006 43200
   (integer) 1
   > TTL pedido:tracking:PED-0006
   (integer) 43200
   > HINCRBY pedido:tracking:PED-0001 eta_minutos -3
   (integer) 5
   > HGET pedido:tracking:PED-0001 eta_minutos
   "5"

   # 4. Eliminación y liberación de memoria RAM tras entrega
   > DEL pedido:otp:PED-0006
   (integer) 1
   > EXISTS pedido:otp:PED-0006
   (integer) 0
   > DBSIZE
   (integer) 30
   > exit
   ```

---

## 🧠 Justificación Técnica del Modelo Elegido en Función del Problema Megashop

### 1. Diagnóstico del Problema y Evaluación de Familias NoSQL
La plataforma de e-commerce y delivery **Megashop** gestionaba sus pedidos y clientes en hojas de cálculo, lo que originaba duplicación de datos, inconsistencias transaccionales, bloqueos por concurrencia y alta latencia (`> 2 s`) al consultar el estado de los repartidores en tiempo real.

Para resolver esta problemática se evaluaron las cuatro familias de bases de datos NoSQL frente al modelo Relacional (SQL):

| Tipo de Base de Datos | Motor Ref. | Características Técnicas | Ventajas Principales | Limitaciones | Aplicabilidad en Megashop |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Documental** | **MongoDB** | Almacena documentos **BSON** autodescriptivos con arrays, subdocumentos e índices compuestos B-Tree. | Esquema flexible (polimorfismo), localidad de datos (lectura sin `JOIN`), escalabilidad horizontal (*Sharding*). | Mayor tamaño en disco si se abusa de la desnormalización. | **Elegido:** Catálogo heterogéneo, perfiles de clientes, repartidores, pedidos e incidencias. |
| **Clave-Valor (In-Memory)** | **Redis** | Almacenamiento en memoria RAM con acceso `O(1)` por clave, estructuras nativas (`Hashes`, `Strings`) y expiración (`TTL`). | Latencia sub-milisegundo (`< 1 ms`), operaciones atómicas en memoria, limpieza automática con `EXPIRE`. | Capacidad acotada al tamaño de la memoria RAM disponible. | **Elegido:** Tracking GPS de pedidos en vivo, caché de clientes activos y validación de códigos OTP. |
| **Columnar (Wide-Column)** | Apache Cassandra | Almacena datos por familias de columnas distribuidas en anillos peer-to-peer sin nodo maestro. | Escritura masiva lineal y altísima disponibilidad multi-región. | Sin soporte para agregaciones dinámicas ni `JOIN`. | Telemetría IoT masiva o logs históricos, pero rígido para consultas ad-hoc de pedidos. |
| **Orientada a Grafos** | Neo4j | Modela nodos, aristas y propiedades con recorrido de punteros directos (*index-free adjacency*). | Consultas de relaciones profundas en tiempo constante. | Baja eficiencia para almacenamiento transaccional de documentos de pedidos. | Detección de fraude o motores de recomendación social, no para el núcleo operativo de pedidos. |
| **Relacional (SQL)** | PostgreSQL / MySQL | Tablas bidimensionales con esquema rígido, integridad referencial y transacciones ACID multi-tabla. | Consistencia fuerte y estándar SQL maduro. | Costo elevado de múltiples `JOIN` bajo alta concurrencia y escalado principalmente vertical. | Sistemas contables tradicionales de esquema estático. |

### 2. Decisiones de Modelado, Rendimiento, Escalabilidad y Mantenimiento
1. **Equilibrio entre Normalización y Desnormalización en MongoDB:**
   - **Normalización (Referencias):** `pedidos` referencia a `cliente_id` y `repartidor_id` para evitar duplicar perfiles maestros; `resenas_incidencias` se separa por `pedido_id` para no bloquear ni inflar el documento transaccional del pedido.
   - **Desnormalización Controlada (Embebido / Snapshot):** `clientes` embebe `direcciones_entrega[]` (relación *1-a-pocos*); `productos` usa un subdocumento polimórfico `especificaciones` sin columnas nulas; y `pedidos` embebe `items[]` (congelando `precio_unitario` y `subtotal` en el momento de la compra), `direccion_entrega` e `historial_estados[]` (trazabilidad completa en una sola lectura I/O).
2. **Comparación Empírica de Latencia (Redis vs. MongoDB):**
   - **Redis (Memoria RAM):** Las operaciones `HGETALL`, `HMGET`, `HSET` y `HINCRBY` tienen complejidad temporal `O(1)` y una latencia de **`0.15 ms` a `0.40 ms`**, absorbiendo miles de actualizaciones GPS y consultas de estado por segundo sin degradar la base documental.
   - **MongoDB (Persistencia Indexada):** Se implementaron **14 índices B-Tree**, destacando `idx_pedidos_cliente_fecha` (`{ cliente_id: 1, fecha_pedido: -1 }`) diseñado bajo la regla **ESR (Equality, Sort, Range)**. Al ejecutar `.explain("executionStats")` sobre la Consulta 1, el plan ganador es **`IXSCAN`**, examinando únicamente **3 documentos** en **`0 ms`** en motor local (`2–5 ms` bajo carga en red), evitando escaneos completos (`COLLSCAN`).
3. **Escalabilidad y Mantenimiento:**
   - **MongoDB** ofrece alta disponibilidad con **Replica Sets** (failover automático), escalabilidad horizontal mediante **Sharding** (clave de partición `{ cliente_id: "hashed" }` en `pedidos`) y evolución sin `ALTER TABLE` con bloqueo de tabla.
   - **Redis** garantiza un consumo de memoria acotado y predecible mediante `EXPIRE` (`TTL`), compresión `listpack` para Hashes y la política `allkeys-lru` (`maxmemory 256mb` en `config/redis.conf`), purgando automáticamente datos efímeros de tracking y códigos OTP sin tareas programadas externas.

---

## ⚖️ Comparación con una Alternativa Relacional (SQL): Ventajas y Limitaciones

Si Megashop implementara esta misma solución únicamente sobre un motor relacional tradicional (ej. PostgreSQL o MySQL), enfrentaría las siguientes diferencias frente a nuestra arquitectura **MongoDB + Redis**:

| Criterio Técnico | Propuesta NoSQL (MongoDB + Redis) | Alternativa Relacional Tradicional (SQL) | Impacto en el Negocio Megashop |
| :--- | :--- | :--- | :--- |
| **Complejidad de Lectura de un Pedido** | **1 sola lectura documental** en `pedidos` recupera cabecera, `items[]`, `direccion_entrega` e `historial_estados[]`. | Requiere un **`JOIN` de 4 a 5 tablas** (`pedidos`, `detalle_pedido`, `productos`, `historial_estados`, `direcciones`). | Menor consumo de CPU y respuesta hasta 4 veces más rápida en horas punta de delivery. |
| **Tracking de Estados y GPS en Tiempo Real** | **Redis en RAM (`< 0.5 ms`)** con `HSET`/`HMGET` y autolimpieza mediante `TTL`. | Miles de `UPDATE` y `SELECT` por segundo sobre disco generan **bloqueos de fila (*Row Locks*)** y saturación de I/O. | Evita caídas del sistema durante campañas de alta demanda. |
| **Evolución del Catálogo de Productos** | **Esquema BSON flexible:** cada categoría define sus propios campos en `especificaciones`. | Requiere tablas EAV complejas o decenas de columnas `NULL` y migraciones `ALTER TABLE`. | Lanzamiento inmediato de nuevas categorías de productos sin tiempo de inactividad. |
| **Escalabilidad Horizontal** | Nativa mediante **Sharding** en MongoDB y **Redis Cluster**. | Escalado principalmente vertical (más CPU/RAM en un solo servidor maestro). | Crecimiento sostenible a medida que Megashop se expanda a más distritos y ciudades. |
| **Consistencia y Transaccionalidad** | Consistencia eventual entre caché Redis y persistencia MongoDB; mitigada con `DEL`/`EXPIRE` al cerrar el pedido. | Transacciones ACID nativas multi-tabla con integridad referencial estricta (`FOREIGN KEY`). | Balance óptimo entre velocidad en tiempo real (Redis) e integridad histórica (MongoDB). |

### Resumen de Ventajas y Limitaciones de la Propuesta NoSQL
- **Ventajas principales:**
  - Lecturas completas de pedidos en una sola operación I/O sin `JOINs` costosos.
  - Respuestas sub-milisegundo (`< 0.5 ms`) para tracking GPS, caché de checkout y validación de códigos OTP.
  - Alta flexibilidad para almacenar productos de rubros heterogéneos (`TECNOLOGIA`, `SUPERMERCADO`, `FARMACIA`, `RESTAURANTE`, `HOGAR`) sin desperdiciar almacenamiento con valores `NULL`.
  - Escalabilidad horizontal nativa y mantenimiento simplificado gracias al vencimiento automático (`TTL`) en memoria RAM.
- **Limitaciones y mitigación aplicada:**
  - **Sincronización entre caché y persistencia:** Al mantener dos motores (Redis y MongoDB), existe el riesgo de lecturas desactualizadas si solo se actualiza uno; se mitiga actualizando ambos motores en cada transición de estado crítica (ej. `PED-0006` → `EN_CAMINO`) y aplicando `TTL` cortos + invalidación explícita con `DEL`.
  - **Integridad referencial no nativa entre colecciones:** A diferencia de SQL (`FOREIGN KEY`), la integridad entre `cliente_id`, `repartidor_id` y `pedido_id` se controla desde la capa de aplicación y las validaciones `$jsonSchema` en MongoDB.
  - **Mayor uso de disco si se abusa del embebido:** Se mitiga embebiendo únicamente subdocumentos acotados (*1-a-pocos* o snapshots históricos como `items[]`) y normalizando colecciones de crecimiento independiente como `resenas_incidencias`.

---

## 🖥️ Conexión desde Interfaces Gráficas (Opcional)
Cuando los contenedores están encendidos:
- **MongoDB Compass / DBeaver:** `mongodb://localhost:27017` (Base de datos: `megashop_db`).
- **RedisInsight (Web UI):** `http://localhost:8001`.
