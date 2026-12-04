# 🛡️ Convenciones, Invariantes y Reglas para Futuros Agentes

Antes de modificar scripts, esquemas, configuraciones o documentación de este repositorio, cualquier agente IA debe respetar las siguientes reglas técnicas y de estilo.

---

## 1. Idioma y Dominio de Negocio

- **Idioma:** Toda comunicación con el usuario, comentarios en código, nombres de campos de negocio, mensajes de consola y documentación deben escribirse en **español**.
- **Localización del dominio:** Datos ambientados en **Lima y Callao (Perú)**, teléfonos con prefijo `+519...`, moneda en **Soles (`PEN` / `S/`)**, y métodos de pago locales (`YAPE`, `PLIN`, `TARJETA`, `EFECTIVO`).

---

## 2. Invariantes Críticas del Dataset y Esquemas

1. **Conteo base exacto (260 registros):**
   - Salvo que el usuario pida explícitamente ampliar el volumen de datos, mantener la distribución documentada en el `README.md` y los informes:
     - MongoDB (`230`): `clientes` (`40`), `productos` (`40`), `repartidores` (`25`), `pedidos` (`90`), `resenas_incidencias` (`35`).
     - Redis (`30`): `pedido:tracking:PED-*` (`15`), `cliente:critico:CLI-*` (`10`), `pedido:otp:PED-*` (`5`).
   - Las pruebas destructivas (`deleteOne`, `DEL`) dentro de los scripts de consultas (`03` y `04`) deben seguir el patrón **insertar registro temporal -> eliminar registro temporal** (ej. `PED-9999`, `sesion:temporal:CLI-9999`, `pedido:otp:PED-0006`) para no alterar los conteos base al finalizar el script.

2. **Cumplimiento estricto de `$jsonSchema` en MongoDB:**
   - Respetar los formatos de ID con padding de 4 dígitos: `CLI-XXXX`, `PROD-XXXX`, `REP-XXXX`, `PED-XXXX`, `INC-XXXX`.
   - **Cuidado con tipos numéricos en `mongosh`:** En JavaScript (`mongosh`), literales como `210.00` o `25.0` se evalúan como enteros o flotantes indistintamente. Por ello, los esquemas en `01_mongodb_schema.js` declaran `bsonType: ["double", "int", "long"]` en campos numéricos (`precio_unitario`, `stock`, `costo_envio`, `total_pedido`, calificaciones). **Nunca restringir esos campos únicamente a `"double"` o únicamente a `"int"`**, o fallarán inserciones válidas desde `mongosh`.

3. **Idempotencia de los scripts:**
   - `01_mongodb_schema.js`, `02_mongodb_seed.js` y `02_redis_seed.redis` deben poder ejecutarse múltiples veces seguidas sin lanzar errores de colección existente o clave única duplicada.

---

## 3. Reglas de Entorno: Windows + PowerShell + Docker

1. **Codificación ASCII en scripts `.redis` (`02_redis_seed.redis` y `04_redis_operations.redis`):**
   - En Windows PowerShell, el pipe `Get-Content scripts/*.redis | docker exec -i megashop_redis redis-cli` puede corromper caracteres acentuados (`á, é, í, ó, ú, ñ`) dependiendo de la página de códigos de la consola (`CP850` / `CP1252` vs `UTF-8`).
   - **Regla:** En los archivos `.redis`, escribir los textos de `ECHO` y valores string en **ASCII limpio sin tildes ni eñes** (ej. `"Jesus Maria"`, `"Valeria Mendoza Rios"`, `"Informacion Critica"`), tal como ya están implementados. En cambio, los scripts `.js` de MongoDB se ejecutan directamente *dentro* del contenedor Linux (`/scripts/*.js`) por lo que sí soportan UTF-8 completo con tildes.

2. **Rutas montadas en Docker:**
   - El directorio `./scripts` de Windows está montado en `/scripts` dentro de ambos contenedores (`megashop_mongodb` y `megashop_redis`). Para ejecutar un script en MongoDB usar siempre `docker exec megashop_mongodb mongosh --quiet /scripts/<archivo>.js`.

3. **Gestión del `.gitignore`:**
   - Actualmente `.gitignore` excluye `docs/`, `*.pdf`, `*.zip`, `*.tar`, `*.tar.gz` y `*.log`.
   - No eliminar ni sobrescribir archivos dentro de `docs/` sin solicitud expresa, y recordar que si se cambian conteos, índices o consultas en `scripts/`, se debe actualizar `README.md` (y avisar si impacta en `docs/`).

---

## 4. Guía para Posibles Extensiones Futuras del Proyecto

Si en una siguiente etapa del curso (ej. **Evaluación Final** o integración con aplicación backend) se solicita expandir el proyecto:
- **Backend / API REST:** Conectar al puerto `27017` (`megashop_db`) y `6379` implementando el patrón **Cache-Aside** para `cliente:critico:<id>` y **Write-Through / sincronización de eventos** al cambiar el estado de un pedido entre `pedidos` (MongoDB) y `pedido:tracking:<id>` + `pedido:otp:<id>` (Redis).
- **Transacciones / Consistencia:** Si se requiere actualizar simultáneamente `pedidos`, descontar `productos.stock` y cambiar `repartidores.estado`, recordar que las transacciones multi-documento en MongoDB requieren que el contenedor corra como **Replica Set** (`--replSet rs0`).
- **Nuevos Índices:** Validar siempre con `.explain("executionStats")` que las nuevas consultas frecuentes utilicen `IXSCAN` siguiendo la regla **ESR (Equality, Sort, Range)**.
