# Contexto y Reglas del Proyecto — Caso Megashop (NoSQL)

Este repositorio implementa una arquitectura de **persistencia políglota NoSQL** para la plataforma de e-commerce y delivery **Megashop** (Lima y Callao, Perú), combinando **MongoDB 7.0** (`megashop_db`, puerto `27017`) y **Redis Stack 7.2** (puerto `6379`, RedisInsight en `8001`) sobre Docker Compose y PowerShell.

## Documentación Detallada para Agentes (`AGENTS/`)

Antes de realizar cambios de arquitectura, esquemas, semillas (`seed`), consultas o configuraciones, consulta la guía correspondiente dentro de la carpeta `AGENTS/`:

- **Índice general y mapa del repositorio:** [AGENTS/README.md](./AGENTS/README.md)
- **Arquitectura, Docker, `mongod.conf` y `redis.conf`:** [AGENTS/01_ARQUITECTURA_E_INFRAESTRUCTURA.md](./AGENTS/01_ARQUITECTURA_E_INFRAESTRUCTURA.md)
- **Modelo de datos (260 registros), `$jsonSchema`, 14 índices B-Tree y `TTL` en Redis:** [AGENTS/02_MODELO_DATOS_MONGODB_REDIS.md](./AGENTS/02_MODELO_DATOS_MONGODB_REDIS.md)
- **Flujo de scripts, las 7 consultas MongoDB, operaciones Redis y caso `PED-0006`:** [AGENTS/03_FLUJO_OPERATIVO_Y_CONSULTAS.md](./AGENTS/03_FLUJO_OPERATIVO_Y_CONSULTAS.md)
- **Convenciones obligatorias e invariantes técnicas:** [AGENTS/04_CONVENCIONES_Y_REGLAS_AGENTE.md](./AGENTS/04_CONVENCIONES_Y_REGLAS_AGENTE.md)

## Reglas Esenciales (Siempre Activas)

1. **Idioma y localización:** Responder y documentar siempre en **español**. Mantener el contexto de negocio en Lima/Callao, moneda en Soles (`PEN` / `S/`) y medios de pago locales (`YAPE`, `PLIN`, `TARJETA`, `EFECTIVO`).
2. **Invariante del dataset (260 registros):** Preservar los conteos base salvo instrucción explícita del usuario:
   - **MongoDB (`230` docs):** `clientes` (`40`), `productos` (`40`), `repartidores` (`25`), `pedidos` (`90`), `resenas_incidencias` (`35`).
   - **Redis (`30` claves):** `pedido:tracking:PED-*` (`15` Hashes, TTL 24h), `cliente:critico:CLI-*` (`10` Hashes, TTL 1h), `pedido:otp:PED-*` (`5` Strings, TTL 30m).
3. **Validación `$jsonSchema` en `mongosh`:** En esquemas BSON numéricos, usar siempre `bsonType: ["double", "int", "long"]` para evitar rechazos por inferencia de tipos numéricos de JavaScript en `mongosh`.
4. **Compatibilidad Windows PowerShell + `redis-cli`:** En archivos `.redis` (`scripts/*.redis`), usar únicamente texto **ASCII sin tildes ni `ñ`** para evitar corrupción de caracteres al enviar contenido por tubería (`Get-Content ... | docker exec -i megashop_redis redis-cli`).
5. **Idempotencia:** Todo script de carga (`01`, `02`) y de demostración (`03`, `04`) debe poder re-ejecutarse limpiamente; las pruebas de borrado (`deleteOne`, `DEL`) deben operar sobre registros temporales creados en el mismo script (ej. `PED-9999`).
6. **Nota sobre `.gitignore`:** La carpeta `docs/`, `*.pdf` y `*.zip` están ignorados en Git; no eliminarlos ni sobrescribirlos sin solicitud expresa.

## Comandos Rápidos de Verificación

```powershell
# Levantar contenedores y recargar los 260 registros con TTL al 100%
.\1_iniciar_y_cargar_todo.ps1

# Ejecutar consultas MongoDB y operaciones Redis
docker exec megashop_mongodb mongosh --quiet /scripts/03_mongodb_queries.js
Get-Content scripts/04_redis_operations.redis | docker exec -i megashop_redis redis-cli

# Limpiar bases de datos, volúmenes y apagar contenedores
.\2_limpiar_y_apagar.ps1
```
