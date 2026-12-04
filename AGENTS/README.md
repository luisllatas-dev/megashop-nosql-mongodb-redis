# 🤖 Contexto del Proyecto para Agentes IA (`AGENTS/`)

Bienvenido al directorio de contexto técnico del proyecto **Caso Megashop — Arquitectura NoSQL Políglota (MongoDB 7.0 + Redis Stack 7.2)**.

Esta carpeta centraliza el conocimiento arquitectónico, de modelado de datos, operativo y de convenciones del repositorio para que cualquier agente de IA pueda comprender y trabajar sobre el proyecto de inmediato, incluso si la carpeta local `docs/` no está disponible por estar excluida en `.gitignore`.

---

## 🗺️ Índice de Navegación Rápida (Qué leer según tu tarea)

| Archivo | Contenido Principal | Cuándo consultarlo |
| :--- | :--- | :--- |
| **[01_ARQUITECTURA_E_INFRAESTRUCTURA.md](./01_ARQUITECTURA_E_INFRAESTRUCTURA.md)** | Problemática de negocio, arquitectura políglota, contenedores Docker, puertos, volúmenes, `mongod.conf`, `redis.conf` y estrategia de escalabilidad. | Al modificar infraestructura Docker, puertos, límites de memoria RAM, persistencia o escalado (Replica Sets / Sharding). |
| **[02_MODELO_DATOS_MONGODB_REDIS.md](./02_MODELO_DATOS_MONGODB_REDIS.md)** | Detalle exacto de los **260 registros** (230 en MongoDB + 30 en Redis), reglas `$jsonSchema`, **14 índices B-Tree**, decisiones de normalización vs. snapshot y estructuras clave-valor con `TTL`. | Al crear o editar colecciones, esquemas, semillas (`seed`), índices, consultas o lógica de negocio sobre entidades. |
| **[03_FLUJO_OPERATIVO_Y_CONSULTAS.md](./03_FLUJO_OPERATIVO_Y_CONSULTAS.md)** | Orden de ejecución de scripts, automatización PowerShell 1-Click, detalle de las 7 consultas MongoDB, operaciones Redis y trazabilidad del caso sincronizado `PED-0006`. | Al ejecutar pruebas, depurar consultas, preparar demos en vivo o añadir nuevos reportes/operaciones. |
| **[04_CONVENCIONES_Y_REGLAS_AGENTE.md](./04_CONVENCIONES_Y_REGLAS_AGENTE.md)** | Invariantes críticas del proyecto, idempotencia, reglas de tipos BSON en `mongosh`, compatibilidad ASCII/UTF-8 en PowerShell + `redis-cli` y pautas para futuras extensiones. | **Lectura obligatoria antes de editar cualquier archivo en `scripts/`, `config/` o la raíz del proyecto.** |

---

## 📌 Ficha Técnica del Proyecto

- **Nombre del Caso:** Megashop (Plataforma de E-Commerce y Delivery en Lima y Callao, Perú).
- **Contexto Académico:** Unidad Didáctica *Bases de Datos No Relacionales* (Ciclo V — Zegel).
- **Integrantes del Equipo:**
  - Luis Llatas Mundaca
  - Erick Cárdenas Moscoso
  - Carlos Ocampo Zapata
- **Objetivo Técnico:** Reemplazar la gestión manual en hojas de cálculo (que sufría duplicidad, inconsistencias y latencia $> 2\text{ s}$) por una **arquitectura NoSQL políglota**:
  1. **MongoDB 7.0 (`megashop_db`):** Persistencia documental BSON con validación `$jsonSchema`, modelo híbrido (normalización + snapshots embebidos) y 14 índices B-Tree.
  2. **Redis Stack 7.2 (In-Memory):** Almacenamiento clave-valor en memoria RAM ($< 1\text{ ms}$) con estructuras `HASH` y `STRING`, expiración automática (`TTL` / `EXPIRE`) y política `allkeys-lru`.
- **Entorno de Ejecución:** Windows + PowerShell + Docker Compose.

---

## 📂 Mapa Real del Repositorio

```text
Proyecto/
├── AGENTS/                         # Contexto modular para agentes IA (esta carpeta)
│   ├── README.md                   # Punto de entrada e índice general
│   ├── 01_ARQUITECTURA_E_INFRAESTRUCTURA.md
│   ├── 02_MODELO_DATOS_MONGODB_REDIS.md
│   ├── 03_FLUJO_OPERATIVO_Y_CONSULTAS.md
│   └── 04_CONVENCIONES_Y_REGLAS_AGENTE.md
├── config/
│   ├── mongod.conf                 # Configuración referencia MongoDB (WiredTiger + snappy)
│   └── redis.conf                  # Configuración Redis (256mb + allkeys-lru + listpack)
├── docs/                           # [IGNORADO EN GIT] Informes, guiones, guías CLI y presentaciones
├── scripts/
│   ├── 01_mongodb_schema.js        # Crea las 5 colecciones ($jsonSchema) y 14 índices B-Tree
│   ├── 02_mongodb_seed.js          # Inserta los 230 documentos distribuidos en MongoDB
│   ├── 02_redis_seed.redis         # Carga las 30 claves con TTL en memoria RAM (Redis)
│   ├── 03_mongodb_queries.js       # 5 consultas obligatorias + 2 consultas bonus (.explain y $lookup)
│   └── 04_redis_operations.redis   # Operaciones funcionales en Redis (SET/GET, Hashes, EXPIRE/TTL, DEL)
├── 1_iniciar_y_cargar_todo.ps1     # Script 1-Click: levanta Docker y recarga los 260 registros con TTL al 100%
├── 2_limpiar_y_apagar.ps1          # Script 1-Click: borra datos, volúmenes y apaga contenedores
├── docker-compose.yml              # Orquestación de contenedores megashop_mongodb y megashop_redis
├── AGENTS.md                       # Reglas autodectables para agentes IA + punteros a AGENTS/
├── .gitignore                      # Excluye docs/, *.pdf, *.zip, *.tar*, *.log e IDEs
└── README.md                       # Documentación principal y guía CLI interactiva
```

---

## ⚡ Resumen Ejecutivo de Comandos Clave

```powershell
# 1. Levantar infraestructura y cargar los 260 registros limpios (idempotente)
.\1_iniciar_y_cargar_todo.ps1

# 2. Ejecutar suite completa de consultas MongoDB
docker exec megashop_mongodb mongosh --quiet /scripts/03_mongodb_queries.js

# 3. Ejecutar suite completa de operaciones Redis
Get-Content scripts/04_redis_operations.redis | docker exec -i megashop_redis redis-cli

# 4. Limpiar bases de datos, eliminar volúmenes y apagar contenedores
.\2_limpiar_y_apagar.ps1
```
