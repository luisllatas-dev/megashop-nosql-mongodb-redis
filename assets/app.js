    // =========================================================================
    // 1. NAVEGACIÓN DE DIAPOSITIVAS, ATAJOS Y CRONÓMETRO (10:00)
    // =========================================================================
    let currentSlide = 0;
    const totalSlides = 6;

    function goSlide(index) {
      if (index < 0 || index >= totalSlides) return;
      currentSlide = index;
      document.querySelectorAll('.slide').forEach((el, i) => el.classList.toggle('active', i === index));
      document.querySelectorAll('.nav-pill').forEach((el, i) => el.classList.toggle('active', i === index));
      document.getElementById('slideCounter').textContent = `0${index + 1} / 0${totalSlides}`;
      document.getElementById('prevBtn').disabled = index === 0;
      document.getElementById('nextBtn').disabled = index === totalSlides - 1;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function stepSlide(delta) { goSlide(currentSlide + delta); }

    document.querySelectorAll('.nav-pill').forEach(btn => {
      btn.addEventListener('click', () => goSlide(Number(btn.dataset.slide)));
    });

    document.addEventListener('keydown', (e) => {
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') stepSlide(1);
      else if (e.key === 'ArrowLeft') stepSlide(-1);
      else if (e.key >= '1' && e.key <= '6') goSlide(Number(e.key) - 1);
      else if (e.key.toLowerCase() === 'f') toggleFullscreen();
      else if (e.key.toLowerCase() === 't') toggleTheme();
    });

    function toggleTheme() {
      const root = document.documentElement;
      const isLight = root.getAttribute('data-theme') === 'light';
      if (isLight) {
        root.removeAttribute('data-theme');
        document.getElementById('themeBtn').textContent = '☀ Claro';
      } else {
        root.setAttribute('data-theme', 'light');
        document.getElementById('themeBtn').textContent = '🌙 Oscuro';
      }
    }
    document.getElementById('themeBtn').addEventListener('click', toggleTheme);

    function toggleFullscreen() {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    }
    document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreen);

    // Cronómetro 10 minutos para exposición en aula virtual
    const INITIAL_TIMER_SECONDS = 10 * 60;
    let timerSeconds = INITIAL_TIMER_SECONDS;
    let timerRunning = false;
    let timerInterval = null;
    const timerBtn = document.getElementById('timerBtn');
    const timerText = document.getElementById('timerText');

    function renderTimer() {
      const m = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
      const s = String(timerSeconds % 60).padStart(2, '0');
      timerText.textContent = `${m}:${s}`;
      timerText.style.color = timerSeconds <= 120 ? 'var(--amber)' : '';
    }
    timerBtn.addEventListener('click', () => {
      timerRunning = !timerRunning;
      timerBtn.classList.toggle('running', timerRunning);
      if (timerRunning) {
        timerInterval = setInterval(() => {
          if (timerSeconds > 0) { timerSeconds--; renderTimer(); }
          else { clearInterval(timerInterval); timerRunning = false; timerBtn.classList.remove('running'); }
        }, 1000);
      } else {
        clearInterval(timerInterval);
      }
    });
    timerBtn.addEventListener('dblclick', () => {
      clearInterval(timerInterval);
      timerRunning = false;
      timerSeconds = INITIAL_TIMER_SECONDS;
      timerBtn.classList.remove('running');
      renderTimer();
    });

    // =========================================================================
    // 2. DIAGRAMA DE ARQUITECTURA INTERACTIVO (SLIDE 2)
    // =========================================================================
    const archInfos = {
      app: {
        html: '<strong>Flujo en Megashop:</strong> La app enruta el <em>polling</em> GPS y validación de PIN hacia <code>Redis (&lt; 0.5 ms)</code> y consolida transacciones históricas, catálogos y reportes gerenciales en <code>MongoDB (IXSCAN)</code>.',
        tag: 'docker-compose.yml · Red aislada'
      },
      redis: {
        html: '<strong>Redis Stack 7.2 (config/redis.conf):</strong> Configurado con <code>maxmemory 256mb</code>, política de desalojo <code>allkeys-lru</code>, compresión <code>listpack</code> para Hashes y GUI RedisInsight en <code>:8001</code>.',
        tag: '30 claves RAM · TTL 30m / 1h / 24h'
      },
      mongo: {
        html: '<strong>MongoDB 7.0 (config/mongod.conf):</strong> Motor <code>WiredTiger</code> con compresión <code>snappy</code>, validación <code>$jsonSchema</code> en las 5 colecciones y <strong>14 índices B-Tree</strong> con Shard Key proyectada <code>{ cliente_id: "hashed" }</code>.',
        tag: '230 docs BSON · megashop_db'
      }
    };

    document.querySelectorAll('.arch-box').forEach(box => {
      box.addEventListener('click', () => {
        document.querySelectorAll('.arch-box').forEach(b => b.classList.remove('selected'));
        box.classList.add('selected');
        const info = archInfos[box.dataset.arch];
        document.getElementById('archDetail').innerHTML = `<div>${info.html}</div><code>${info.tag}</code>`;
      });
    });

    // =========================================================================
    // 3. EXPLORADOR DE ESQUEMAS (SLIDE 3)
    // =========================================================================
    const mongoSchemas = [
      {
        id: 'pedidos',
        name: 'pedidos',
        count: '90 docs',
        sub: 'Modelo Híbrido (Core)',
        meta: 'Referencias + Snapshot Embebido',
        json: {
          pedido_id: "PED-0001",
          cliente_id: "CLI-0001",
          repartidor_id: "REP-0001",
          fecha_pedido: { "$date": "2026-11-01T10:15:00Z" },
          estado_actual: "EN_CAMINO",
          metodo_pago: "PLIN",
          direccion_entrega: { calle: "Av. Arequipa 125, Dpto 101", distrito: "Miraflores", referencia: "A 2 cuadras del parque central" },
          items: [
            { producto_id: "PROD-0004", nombre: "Cargador Rápido USB-C 65W GaN", cantidad: 2, precio_unitario: 95.5, subtotal: 191.0 },
            { producto_id: "PROD-0005", nombre: "Powerbank 20000mAh Carga Rápida", cantidad: 1, precio_unitario: 145.0, subtotal: 145.0 }
          ],
          costo_envio: 6.5,
          total_pedido: 342.5,
          historial_estados: [
            { estado: "PENDIENTE", fecha: { "$date": "2026-11-01T10:15:00Z" }, comentario: "Pedido registrado en Megashop" },
            { estado: "EN_PREPARACION", fecha: { "$date": "2026-11-01T10:23:00Z" }, comentario: "Pedido validado y en empaque" },
            { estado: "EN_CAMINO", fecha: { "$date": "2026-11-01T10:37:00Z" }, comentario: "Despachado con repartidor REP-0001" }
          ]
        },
        decision: 'Referencia normalizada a cliente_id y repartidor_id (no duplica perfiles), pero embebe items[] como snapshot contable (si mañana sube el precio, el histórico no cambia) e historial_estados[] para 1 sola lectura.',
        indexes: 'idx_pedidos_id_unique · idx_pedidos_cliente_fecha (ESR: { cliente_id: 1, fecha_pedido: -1 }) · idx_pedidos_estado_fecha · idx_pedidos_repartidor'
      },
      {
        id: 'clientes',
        name: 'clientes',
        count: '40 docs',
        sub: 'Array embebido 1-a-pocos',
        meta: 'Embebido: direcciones_entrega[]',
        json: {
          cliente_id: "CLI-0001",
          nombre: "Valeria Mendoza Ríos",
          email: "cliente1.valeria@megashop.pe",
          telefono: "+51980012345",
          nivel_fidelidad: "PLATA",
          fecha_registro: { "$date": "2026-02-02T15:15:00Z" },
          activo: true,
          direcciones_entrega: [
            {
              etiqueta: "CASA",
              calle: "Av. Arequipa 125, Dpto 101",
              distrito: "Miraflores",
              referencia: "A 2 cuadras del parque central de Miraflores",
              coordenadas: { lat: -12.1189, lng: -77.0292 },
              principal: true
            }
          ]
        },
        decision: 'Las direcciones se embeben porque cada cliente tiene un número acotado (1–2) y se consultan siempre junto al perfil al crear un pedido, evitando JOINs.',
        indexes: 'idx_clientes_id_unique ({ cliente_id: 1 }) · idx_clientes_email_unique ({ email: 1 })'
      },
      {
        id: 'productos',
        name: 'productos',
        count: '40 docs',
        sub: 'Catálogo Polimórfico',
        meta: '5 Categorías sin columnas NULL',
        json: {
          producto_id: "PROD-0001",
          sku: "TEC-AUD-001",
          nombre: "Audífonos Bluetooth Cancelación de Ruido",
          categoria: "TECNOLOGIA",
          precio_unitario: 189.9,
          stock: 20,
          disponible: true,
          especificaciones: {
            marca: "SoundMax",
            peso_kg: 0.35,
            requiere_cadena_frio: false,
            fragil: true
          }
        },
        decision: 'El subdocumento especificaciones admite atributos distintos para TECNOLOGIA, SUPERMERCADO, FARMACIA, RESTAURANTE y HOGAR sin crear decenas de columnas NULL como en SQL.',
        indexes: 'idx_productos_id_unique · idx_productos_sku_unique · idx_productos_cat_disp ({ categoria: 1, disponible: 1 })'
      },
      {
        id: 'repartidores',
        name: 'repartidores',
        count: '25 docs',
        sub: 'Flota Lima & Callao',
        meta: 'Subdocumentos vehiculo y metricas',
        json: {
          repartidor_id: "REP-0001",
          nombre: "Carlos Alberto Huamán",
          telefono: "+51910054321",
          zona_cobertura: "LIMA_MODERNA",
          estado: "EN_RUTA",
          vehiculo: { tipo: "MOTO", placa: "7017-1A", capacidad_kg: 25.0 },
          metricas: { calificacion_promedio: 4.3, total_entregas: 68 }
        },
        decision: 'Colección normalizada referenciada por cientos de pedidos y por los Hashes de tracking en Redis. Embebe vehículo (relación 1-a-1) y métricas acumuladas.',
        indexes: 'idx_repartidores_id_unique · idx_repartidores_zona_estado ({ zona_cobertura: 1, estado: 1 })'
      },
      {
        id: 'resenas_incidencias',
        name: 'resenas_incidencias',
        count: '35 docs',
        sub: 'Normalizada Post-Venta',
        meta: '28 Reseñas + 7 Reclamos',
        json: {
          incidencia_id: "INC-0015",
          pedido_id: "PED-0030",
          cliente_id: "CLI-0030",
          repartidor_id: "REP-0005",
          tipo: "RECLAMO",
          calificacion_pedido: 2,
          calificacion_delivery: 3,
          motivo_incidencia: "COBRO_INDEBIDO",
          comentario: "Se duplicó el cargo de envío en la pasarela.",
          estado_resolucion: "CERRADO",
          fecha_registro: { "$date": "2026-11-10T21:45:00Z" }
        },
        decision: 'Se separa de pedidos porque surge horas o días después de la entrega. Evita reescribir y bloquear documentos transaccionales de pedidos.',
        indexes: 'idx_incidencias_id_unique · idx_incidencias_pedido · idx_incidencias_tipo_estado ({ tipo: 1, estado_resolucion: 1 })'
      }
    ];

    const redisSchemas = [
      {
        id: 'tracking',
        name: 'pedido:tracking:PED-*',
        count: '15 Hashes',
        sub: 'TTL: 86,400 s (24 horas)',
        meta: 'HASH · Acceso O(1) en RAM',
        code: `# Clave: pedido:tracking:PED-0001  (15 pedidos activos PED-0001..PED-0015)
HSET pedido:tracking:PED-0001
  pedido_id             "PED-0001"
  cliente_id            "CLI-0001"
  repartidor_id         "REP-0001"
  estado                "EN_CAMINO"
  ubicacion_actual      "-12.1145,-77.0312"
  distrito              "Miraflores"
  eta_minutos           "8"
  ultima_actualizacion  "2026-11-20T18:10:00Z"

EXPIRE pedido:tracking:PED-0001 86400   # Expira automáticamente en 24h`,
        decision: 'Absorbe el polling GPS continuo cada pocos segundos sin golpear disco en MongoDB. Permite actualizar solo eta_minutos o ubicacion_actual atómicamente.',
        indexes: 'Compresión listpack (hash-max-listpack-entries 512) · Política allkeys-lru (256 MB).'
      },
      {
        id: 'critico',
        name: 'cliente:critico:CLI-*',
        count: '10 Hashes',
        sub: 'TTL: 3,600 s (1 hora)',
        meta: 'HASH · Caché de Checkout',
        code: `# Clave: cliente:critico:CLI-0001  (10 clientes activos CLI-0001..CLI-0010)
HSET cliente:critico:CLI-0001
  cliente_id            "CLI-0001"
  nombre                "Valeria Mendoza Rios"
  telefono              "+5198001234"
  nivel_fidelidad       "PLATA"
  direccion_principal   "Av. Arequipa 125, Dpto 101 - Miraflores"
  pedido_activo         "PED-0001"

EXPIRE cliente:critico:CLI-0001 3600    # Expira automáticamente en 1h`,
        decision: 'Mantiene los datos críticos de clientes activos en memoria para autocompletar dirección, teléfono y nivel VIP durante el checkout en < 0.3 ms.',
        indexes: 'Invalidación natural vía EXPIRE 3600s sin procesos cron externos.'
      },
      {
        id: 'otp',
        name: 'pedido:otp:PED-*',
        count: '5 Strings',
        sub: 'TTL: 1,800 s (30 minutos)',
        meta: 'STRING · Seguridad de Entrega',
        code: `# Claves activas para los 5 pedidos EN_CAMINO (PED-0001..PED-0005)
SET pedido:otp:PED-0001 "4829" EX 1800
SET pedido:otp:PED-0002 "7391" EX 1800
SET pedido:otp:PED-0003 "1564" EX 1800
SET pedido:otp:PED-0004 "9042" EX 1800
SET pedido:otp:PED-0005 "6218" EX 1800

# Al entregarse el pedido, se destruye de inmediato con DEL para evitar reuso`,
        decision: 'PIN numérico efímero de 4 dígitos que el cliente dicta al repartidor. Al usar SET ... EX 1800 se crea y programa su expiración en una sola operación atómica.',
        indexes: 'Consumo mínimo (~48 bytes por clave) y purga inmediata con DEL al validar entrega.'
      }
    ];

    let schemaEngine = 'mongo';
    let selectedSchemaIdx = 0;

    function highlightJSON(obj) {
      const str = JSON.stringify(obj, null, 2);
      return str.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
        if (/^"/.test(match)) {
          if (/:$/.test(match)) return `<span class="jk">${match}</span>`;
          return `<span class="js">${match}</span>`;
        }
        if (/true|false|null/.test(match)) return `<span class="jb">${match}</span>`;
        return `<span class="jn">${match}</span>`;
      });
    }

    function highlightRedis(text) {
      return text.split('\n').map(line => {
        if (line.trim().startsWith('#')) return `<span class="jc">${line}</span>`;
        return line.replace(/^(HSET|EXPIRE|SET|GET|TTL|DEL|HMGET|HGETALL|HGET|HINCRBY|EXISTS|DBSIZE)\b/, '<span class="jr">$1</span>')
                   .replace(/"([^"]*)"/g, '<span class="js">"$1"</span>');
      }).join('\n');
    }

    function switchSchemaEngine(eng) {
      schemaEngine = eng;
      selectedSchemaIdx = 0;
      document.getElementById('tabSchemaMongo').className = 'engine-tab' + (eng === 'mongo' ? ' active-mongo' : '');
      document.getElementById('tabSchemaRedis').className = 'engine-tab' + (eng === 'redis' ? ' active-redis' : '');
      renderSchemaExplorer();
    }

    function renderSchemaExplorer() {
      const list = schemaEngine === 'mongo' ? mongoSchemas : redisSchemas;
      const listEl = document.getElementById('schemaList');
      listEl.innerHTML = list.map((item, idx) => `
        <button class="col-btn ${schemaEngine === 'redis' ? 'redis-item' : ''} ${idx === selectedSchemaIdx ? 'active' : ''}" onclick="selectSchema(${idx})">
          <div>
            <span class="col-btn-name">${item.name}</span>
            <span class="col-btn-meta">${item.sub}</span>
          </div>
          <span class="col-count">${item.count}</span>
        </button>
      `).join('');

      const cur = list[selectedSchemaIdx];
      document.getElementById('schemaCodeTitle').textContent = schemaEngine === 'mongo' ? `megashop_db.${cur.name} · Documento BSON` : `redis://localhost:6379 · ${cur.name}`;
      const metaEl = document.getElementById('schemaCodeMeta');
      metaEl.textContent = cur.meta;
      metaEl.style.color = schemaEngine === 'mongo' ? 'var(--mongo-bright)' : 'var(--redis-bright)';

      document.getElementById('schemaCodeBody').innerHTML = schemaEngine === 'mongo'
        ? highlightJSON(cur.json)
        : highlightRedis(cur.code);

      document.getElementById('schemaNotes').innerHTML = `
        <div class="note-pill">
          <strong>Justificación de Modelado</strong>
          ${cur.decision}
        </div>
        <div class="note-pill">
          <strong>${schemaEngine === 'mongo' ? 'Estrategia de Índices B-Tree' : 'Optimización de Memoria RAM'}</strong>
          ${cur.indexes}
        </div>
      `;
    }

    function selectSchema(idx) {
      selectedSchemaIdx = idx;
      renderSchemaExplorer();
    }

    // =========================================================================
    // 4. CONSOLA INTERACTIVA CON ESTADO REAL SIMULADO (SLIDE 4)
    // =========================================================================
    let simState = {};

    function createInitialState() {
      const now = Date.now();
      return {
        mongoDocs: 230,
        pedidosCount: 90,
        ped6Estado: 'EN_PREPARACION',
        ped6Historial: [
          { estado: "PENDIENTE", fecha: "2026-11-06T15:15:00.000Z", comentario: "Pedido registrado en Megashop" },
          { estado: "EN_PREPARACION", fecha: "2026-11-06T15:23:00.000Z", comentario: "Pedido validado y en empaque" }
        ],
        redis: {
          baseKeyCount: 30,
          etaPed1: 8,
          otpPed1Exp: now + 1800 * 1000,
          otpPed6: null,
          otpPed6Exp: 0,
          trackingPed1Exp: now + 86400 * 1000,
          trackingPed6: {
            pedido_id: "PED-0006",
            cliente_id: "CLI-0006",
            repartidor_id: "REP-0006",
            estado: "EN_PREPARACION",
            ubicacion_actual: "ALMACEN_CENTRAL_MAGDALENA",
            distrito: "Magdalena",
            eta_minutos: "25",
            ultima_actualizacion: "2026-11-20T18:05:00Z"
          },
          trackingPed6Exp: now + 86400 * 1000
        },
        syncDone: { 1: false, 2: false, 3: false, 4: false }
      };
    }

    function getRemainingTTL(expTs) {
      if (!expTs) return -2;
      const diff = Math.floor((expTs - Date.now()) / 1000);
      return diff > 0 ? diff : -2;
    }

    function getRedisDbSize() {
      return simState.redis.baseKeyCount + (simState.redis.otpPed6 !== null ? 1 : 0);
    }

    function updateStatusStrip() {
      document.getElementById('statMongoDocs').textContent = `${simState.mongoDocs} docs`;
      document.getElementById('statPedidos').textContent = `${simState.pedidosCount}`;
      const p6 = document.getElementById('statPed6');
      p6.textContent = simState.ped6Estado;
      p6.style.color = simState.ped6Estado === 'EN_CAMINO' ? 'var(--mongo-bright)' : '#fbbf24';
      document.getElementById('statRedisKeys').textContent = `${getRedisDbSize()} claves`;
      document.getElementById('statEta1').textContent = `${simState.redis.etaPed1} min`;

      for (let i = 1; i <= 4; i++) {
        const el = document.getElementById(`syncStep${i}`);
        if (el) el.classList.toggle('done', !!simState.syncDone[i]);
      }
    }

    const mongoQueries = [
      {
        id: 'm_count',
        group: 'Verificación del Dataset',
        title: 'Conteo de 5 Colecciones',
        tag: '230 docs',
        desc: 'show collections + countDocuments() por colección',
        cmd: 'show collections; // + conteo de las 5 colecciones',
        explainTitle: 'Verificación de Integridad del Dataset (230 documentos MongoDB)',
        explainText: 'Demuestra las 5 colecciones validadas con $jsonSchema: clientes (40), productos (40), repartidores (25), pedidos (90) y resenas_incidencias (35).',
        run: () => ({
          latency: '1 ms',
          result: {
            colecciones: ["clientes", "productos", "repartidores", "pedidos", "resenas_incidencias"],
            conteos: {
              clientes: 40,
              productos: 40,
              repartidores: 25,
              pedidos: simState.pedidosCount,
              resenas_incidencias: 35,
              TOTAL_MONGODB: simState.mongoDocs
            }
          }
        })
      },
      {
        id: 'm_q1',
        group: '5 Consultas Obligatorias',
        title: 'Consulta 1 · Pedidos por Cliente',
        tag: 'find + sort',
        desc: 'Historial de CLI-0001 con proyección limpia y orden descendente',
        cmd: `db.pedidos.find(
  { cliente_id: "CLI-0001" },
  { _id: 0, pedido_id: 1, fecha_pedido: 1, estado_actual: 1, metodo_pago: 1, total_pedido: 1, "direccion_entrega.distrito": 1, "items.nombre": 1 }
).sort({ fecha_pedido: -1 })`,
        explainTitle: 'Consulta 1: Proyección (1 = mostrar, 0 = ocultar _id) y Ordenamiento (-1 = más reciente)',
        explainText: 'Aprovecha el índice compuesto idx_pedidos_cliente_fecha ({ cliente_id: 1, fecha_pedido: -1 }) evitando escanear los 90 documentos.',
        run: () => ({
          latency: '0 ms · IXSCAN',
          result: [
            {
              pedido_id: "PED-0041", cliente_id: "CLI-0001", fecha_pedido: "2026-11-01T17:15:00.000Z",
              estado_actual: "ENTREGADO", metodo_pago: "PLIN", direccion_entrega: { distrito: "Miraflores" },
              items: [{ nombre: "Cargador Rápido USB-C 65W GaN" }, { nombre: "Powerbank 20000mAh Carga Rápida" }, { nombre: "Webcam Full HD 1080p con Micrófono" }],
              total_pedido: 600.5
            },
            {
              pedido_id: "PED-0001", cliente_id: "CLI-0001", fecha_pedido: "2026-11-01T10:15:00.000Z",
              estado_actual: "EN_CAMINO", metodo_pago: "PLIN", direccion_entrega: { distrito: "Miraflores" },
              items: [{ nombre: "Cargador Rápido USB-C 65W GaN" }, { nombre: "Powerbank 20000mAh Carga Rápida" }],
              total_pedido: 342.5
            },
            {
              pedido_id: "PED-0081", cliente_id: "CLI-0001", fecha_pedido: "2026-10-01T13:15:00.000Z",
              estado_actual: "CANCELADO", metodo_pago: "PLIN", direccion_entrega: { distrito: "Miraflores" },
              items: [{ nombre: "Cargador Rápido USB-C 65W GaN" }],
              total_pedido: 200.9
            }
          ]
        })
      },
      {
        id: 'm_q2',
        group: '5 Consultas Obligatorias',
        title: 'Consulta 2 · Rango de Fechas',
        tag: '$gte $lte $in $gt',
        desc: 'Pedidos de Nov 2026 activos/entregados con monto > S/ 100',
        cmd: `db.pedidos.find({
  fecha_pedido: { $gte: ISODate("2026-11-01T00:00:00Z"), $lte: ISODate("2026-11-30T23:59:59Z") },
  estado_actual: { $in: ["EN_CAMINO", "EN_PREPARACION", "ENTREGADO"] },
  total_pedido: { $gt: 100.00 }
}, { _id: 0, pedido_id: 1, cliente_id: 1, repartidor_id: 1, estado_actual: 1, total_pedido: 1 }).sort({ total_pedido: -1 }).limit(5)`,
        explainTitle: 'Consulta 2: Combinación de 4 operadores nativos ($gte, $lte, $in, $gt)',
        explainText: 'Filtra un rango temporal exacto de Noviembre 2026, excluye cancelados/pendientes con $in y prioriza tickets mayores a S/ 100 ordenados de mayor a menor.',
        run: () => ({
          latency: '1 ms · IXSCAN',
          result: [
            { pedido_id: "PED-0041", cliente_id: "CLI-0001", repartidor_id: "REP-0016", estado_actual: "ENTREGADO", total_pedido: 600.5 },
            { pedido_id: "PED-0026", cliente_id: "CLI-0026", repartidor_id: "REP-0001", estado_actual: "ENTREGADO", total_pedido: 508.4 },
            { pedido_id: "PED-0038", cliente_id: "CLI-0038", repartidor_id: "REP-0013", estado_actual: "ENTREGADO", total_pedido: 423.3 },
            { pedido_id: "PED-0028", cliente_id: "CLI-0028", repartidor_id: "REP-0003", estado_actual: "ENTREGADO", total_pedido: 409.5 },
            { pedido_id: "PED-0002", cliente_id: "CLI-0002", repartidor_id: "REP-0002", estado_actual: "EN_CAMINO", total_pedido: 393.9 }
          ]
        })
      },
      {
        id: 'm_q3a',
        group: '5 Consultas Obligatorias',
        title: 'Consulta 3A · Agregación por Estado',
        tag: '$group $project',
        desc: 'Resumen financiero: cantidad, ingresos, ticket promedio y máximo',
        cmd: `db.pedidos.aggregate([
  { $group: { _id: "$estado_actual", cantidad_pedidos: { $sum: 1 }, ingresos_totales_pen: { $sum: "$total_pedido" }, ticket_promedio_pen: { $avg: "$total_pedido" }, pedido_maximo_pen: { $max: "$total_pedido" } } },
  { $project: { _id: 0, estado: "$_id", cantidad_pedidos: 1, ingresos_totales_pen: { $round: ["$ingresos_totales_pen", 2] }, ticket_promedio_pen: { $round: ["$ticket_promedio_pen", 2] }, pedido_maximo_pen: 1 } },
  { $sort: { ingresos_totales_pen: -1 } }
])`,
        explainTitle: 'Consulta 3A: Pipeline de Agregación ($group = GROUP BY, $project = formato + $round)',
        explainText: 'Agrupa los 90 pedidos por estado_actual, calcula totales y ticket promedio redondeado a 2 decimales y ordena de mayor a menor ingreso.',
        run: () => ({
          latency: '2 ms · Aggregation',
          result: [
            { estado: "ENTREGADO", cantidad_pedidos: 65, ingresos_totales_pen: 14126.4, ticket_promedio_pen: 217.33, pedido_maximo_pen: 600.5 },
            { estado: "PENDIENTE", cantidad_pedidos: 5, ingresos_totales_pen: 1826, ticket_promedio_pen: 365.2, pedido_maximo_pen: 552.5 },
            { estado: "CANCELADO", cantidad_pedidos: 10, ingresos_totales_pen: 1676.3, ticket_promedio_pen: 167.63, pedido_maximo_pen: 361.5 },
            { estado: "EN_CAMINO", cantidad_pedidos: simState.ped6Estado === 'EN_CAMINO' ? 6 : 5, ingresos_totales_pen: simState.ped6Estado === 'EN_CAMINO' ? 1272.2 : 1125.9, ticket_promedio_pen: simState.ped6Estado === 'EN_CAMINO' ? 212.03 : 225.18, pedido_maximo_pen: 393.9 },
            { estado: "EN_PREPARACION", cantidad_pedidos: simState.ped6Estado === 'EN_CAMINO' ? 4 : 5, ingresos_totales_pen: simState.ped6Estado === 'EN_CAMINO' ? 477.8 : 624.1, ticket_promedio_pen: simState.ped6Estado === 'EN_CAMINO' ? 119.45 : 124.82, pedido_maximo_pen: 212.3 }
          ]
        })
      },
      {
        id: 'm_q3b',
        group: '5 Consultas Obligatorias',
        title: 'Consulta 3B · Top 5 Productos',
        tag: '$unwind $lookup',
        desc: 'Desestructura array items[] y cruza con colección productos',
        cmd: `db.pedidos.aggregate([
  { $match: { estado_actual: { $ne: "CANCELADO" } } },
  { $unwind: "$items" },
  { $group: { _id: "$items.producto_id", nombre_producto: { $first: "$items.nombre" }, unidades_vendidas: { $sum: "$items.cantidad" }, recaudacion_total: { $sum: "$items.subtotal" } } },
  { $lookup: { from: "productos", localField: "_id", foreignField: "producto_id", as: "info_catalogo" } },
  { $project: { _id: 0, producto_id: "$_id", nombre_producto: 1, categoria: { $arrayElemAt: ["$info_catalogo.categoria", 0] }, unidades_vendidas: 1, recaudacion_total: { $round: ["$recaudacion_total", 2] } } },
  { $sort: { unidades_vendidas: -1, recaudacion_total: -1 } }, { $limit: 5 }
])`,
        explainTitle: 'Consulta 3B: Analítica sobre Arrays Embebidos ($unwind) + Cruce ($lookup)',
        explainText: 'Desdobla cada ítem comprado dentro de los pedidos válidos y lo cruza con la colección productos para reportar categoría y recaudación.',
        run: () => ({
          latency: '3 ms · Aggregation',
          result: [
            { producto_id: "PROD-0006", nombre_producto: "Webcam Full HD 1080p con Micrófono", categoria: "TECNOLOGIA", unidades_vendidas: 10, recaudacion_total: 1290 },
            { producto_id: "PROD-0024", nombre_producto: "Probióticos Refrigerados 10 Billones", categoria: "FARMACIA", unidades_vendidas: 10, recaudacion_total: 920 },
            { producto_id: "PROD-0028", nombre_producto: "Pollo a la Brasa Entero + Papas + Ensalada", categoria: "RESTAURANTE", unidades_vendidas: 10, recaudacion_total: 720 },
            { producto_id: "PROD-0002", nombre_producto: "Mouse Inalámbrico Ergonómico 1600 DPI", categoria: "TECNOLOGIA", unidades_vendidas: 10, recaudacion_total: 650 },
            { producto_id: "PROD-0014", nombre_producto: "Arroz Extra Añejo Bolsa 5kg", categoria: "SUPERMERCADO", unidades_vendidas: 10, recaudacion_total: 269 }
          ]
        })
      },
      {
        id: 'm_q4',
        group: '5 Consultas Obligatorias',
        title: 'Consulta 4 · Actualizar PED-0006',
        tag: '$set + $push',
        desc: 'Cambia estado a EN_CAMINO y agrega auditoría en historial_estados',
        cmd: `db.pedidos.updateOne(
  { pedido_id: "PED-0006" },
  {
    $set: { estado_actual: "EN_CAMINO" },
    $push: { historial_estados: { estado: "EN_CAMINO", fecha: new Date("2026-11-20T18:30:00Z"), comentario: "Pedido recogido por REP-0006 (Sincronizado con Redis)" } }
  }
)`,
        explainTitle: 'Consulta 4: Actualización Atómica en 1 Documento ($set + $push)',
        explainText: 'Modifica el estado consolidado e inserta el evento en el array embebido historial_estados en una sola operación atómica. ¡Observa el indicador PED-0006 arriba!',
        run: () => {
          simState.ped6Estado = 'EN_CAMINO';
          simState.ped6Historial.push({
            estado: "EN_CAMINO",
            fecha: "2026-11-20T18:30:00.000Z",
            comentario: "Pedido recogido por REP-0006 (Sincronizado con Redis)"
          });
          simState.syncDone[1] = true;
          updateStatusStrip();
          return {
            latency: '1 ms · Atomic Update',
            result: {
              updateOne: { acknowledged: true, matchedCount: 1, modifiedCount: 1 },
              documento_actualizado: {
                pedido_id: "PED-0006",
                repartidor_id: "REP-0006",
                estado_actual: simState.ped6Estado,
                historial_estados: simState.ped6Historial
              }
            }
          };
        }
      },
      {
        id: 'm_q5',
        group: '5 Consultas Obligatorias',
        title: 'Consulta 5 · Eliminación Controlada',
        tag: 'deleteOne',
        desc: 'Inserta y elimina PED-9999 cancelado preservando los 90 base',
        cmd: `db.pedidos.insertOne({ pedido_id: "PED-9999", cliente_id: "CLI-0001", estado_actual: "CANCELADO", total_pedido: 196.40, ... });
db.pedidos.deleteOne({ pedido_id: "PED-9999", estado_actual: "CANCELADO" });`,
        explainTitle: 'Consulta 5: Eliminación Segura e Idempotente con Filtro Compuesto',
        explainText: 'Opera sobre un registro temporal cancelado (PED-9999) exigiendo coincidencia de ID y estado CANCELADO para evitar borrados accidentales.',
        run: () => ({
          latency: '1 ms · Idempotent',
          result: {
            paso_1_insert: "Pedido temporal PED-9999 insertado (pedidos: 91)",
            paso_2_deleteOne: { acknowledged: true, deletedCount: 1 },
            verificacion_final: `Total pedidos restaurado a ${simState.pedidosCount} (dataset intacto)`
          }
        })
      },
      {
        id: 'm_q6',
        group: 'Consultas Bonus (Nivel 20/20)',
        title: 'Consulta 6 · Reclamos ($lookup x2)',
        tag: 'Bonus 5 cols',
        desc: 'Cruza resenas_incidencias con clientes y repartidores',
        cmd: `db.resenas_incidencias.aggregate([
  { $match: { tipo: "RECLAMO" } },
  { $lookup: { from: "clientes", localField: "cliente_id", foreignField: "cliente_id", as: "cli" } },
  { $lookup: { from: "repartidores", localField: "repartidor_id", foreignField: "repartidor_id", as: "rep" } },
  { $project: { _id: 0, incidencia_id: 1, pedido_id: 1, motivo_incidencia: 1, estado_resolucion: 1, nombre_cliente: { $arrayElemAt: ["$cli.nombre", 0] }, nombre_repartidor: { $arrayElemAt: ["$rep.nombre", 0] }, zona: { $arrayElemAt: ["$rep.zona_cobertura", 0] } } },
  { $limit: 4 }
])`,
        explainTitle: 'Consulta 6 (Bonus): Integración de la 5.ª Colección (resenas_incidencias)',
        explainText: 'Demuestra cómo la normalización de reclamos permite reportes operativos cruzados con clientes y repartidores sin sobrecargar la colección pedidos.',
        run: () => ({
          latency: '2 ms · Double $lookup',
          result: [
            { incidencia_id: "INC-0015", pedido_id: "PED-0030", motivo_incidencia: "COBRO_INDEBIDO", estado_resolucion: "CERRADO", nombre_cliente: "Gonzalo Miranda Becerra", nombre_repartidor: "Miguel Ángel Rojas", zona: "LIMA_ESTE" },
            { incidencia_id: "INC-0010", pedido_id: "PED-0025", motivo_incidencia: "PEDIDO_INCOMPLETO", estado_resolucion: "COMPENSADO", nombre_cliente: "Natalia Campos Arévalo", nombre_repartidor: "Wilfredo Ronald Tapia", zona: "LIMA_MODERNA" },
            { incidencia_id: "INC-0020", pedido_id: "PED-0035", motivo_incidencia: "RETRASO_ENTREGA", estado_resolucion: "COMPENSADO", nombre_cliente: "Elena Figueroa Paz", nombre_repartidor: "César Augusto Ramos", zona: "LIMA_SUR" },
            { incidencia_id: "INC-0030", pedido_id: "PED-0045", motivo_incidencia: "PEDIDO_INCOMPLETO", estado_resolucion: "COMPENSADO", nombre_cliente: "Lucía Salazar Huamán", nombre_repartidor: "Christian Paul Soto", zona: "LIMA_CENTRO" }
          ]
        })
      },
      {
        id: 'm_q7',
        group: 'Consultas Bonus (Nivel 20/20)',
        title: 'Consulta 7 · .explain("executionStats")',
        tag: 'IXSCAN · 0 ms',
        desc: 'Prueba empírica del índice compuesto idx_pedidos_cliente_fecha',
        cmd: `db.pedidos.find({ cliente_id: "CLI-0001" }).sort({ fecha_pedido: -1 }).explain("executionStats")`,
        explainTitle: 'Consulta 7 (Bonus): Optimización Comprobada con B-Tree (Regla ESR)',
        explainText: 'El optimizador elige IXSCAN (no COLLSCAN): examina exactamente 3 claves de índice y 3 documentos en 0 ms.',
        run: () => ({
          latency: '0 ms · Verified IXSCAN',
          result: {
            estrategia_ganadora: "IXSCAN",
            indice_utilizado: "idx_pedidos_cliente_fecha",
            documentos_examinados: 3,
            claves_indice_examinadas: 3,
            tiempo_ejecucion_ms: 0
          }
        })
      }
    ];

    const redisQueries = [
      {
        id: 'r_dbsize',
        group: 'Inspección en Memoria RAM',
        title: 'DBSIZE y Namespaces Activos',
        tag: '30 claves',
        desc: 'Verifica las claves cargadas (15 tracking + 10 clientes + 5 OTP)',
        cmd: 'DBSIZE\nKEYS pedido:otp:*',
        explainTitle: 'Estado Actual en RAM (Redis Stack 7.2)',
        explainText: 'Muestra el conteo exacto en memoria y los prefijos consistentes (naming convention) usados por Megashop.',
        run: () => {
          const otps = ['pedido:otp:PED-0001', 'pedido:otp:PED-0002', 'pedido:otp:PED-0003', 'pedido:otp:PED-0004', 'pedido:otp:PED-0005'];
          if (simState.redis.otpPed6 !== null) otps.push('pedido:otp:PED-0006');
          return {
            latency: '0.16 ms · O(1)',
            raw: `(integer) ${getRedisDbSize()}\n` + otps.map((k, i) => `${i + 1}) "${k}"`).join('\n')
          };
        }
      },
      {
        id: 'r_otp_set',
        group: 'Strings & Expiración Atómica',
        title: 'SET + GET + TTL (OTP PED-0006)',
        tag: 'EX 1800',
        desc: 'Genera PIN "8452" con expiración automática de 30 minutos',
        cmd: 'SET pedido:otp:PED-0006 "8452" EX 1800\nGET pedido:otp:PED-0006\nTTL pedido:otp:PED-0006',
        explainTitle: 'Expiración Atómica (SET ... EX) para Uso Eficiente de RAM',
        explainText: 'Crea el código OTP de entrega para PED-0006 y asigna TTL de 1800s en una sola operación. Si ejecutas "TTL pedido:otp:PED-0006" en unos segundos, verás bajar el contador en vivo.',
        run: () => {
          simState.redis.otpPed6 = '8452';
          simState.redis.otpPed6Exp = Date.now() + 1800 * 1000;
          simState.syncDone[2] = true;
          updateStatusStrip();
          return {
            latency: '0.21 ms · O(1)',
            raw: `"OK"\n"8452"\n(integer) ${getRemainingTTL(simState.redis.otpPed6Exp)}`
          };
        }
      },
      {
        id: 'r_hash_read',
        group: 'Hashes en Tiempo Real',
        title: 'HMGET / HGETALL (PED-0001 y CLI-0001)',
        tag: 'HASH O(1)',
        desc: 'Lee tracking GPS en vivo y dirección crítica en caché',
        cmd: 'HMGET pedido:tracking:PED-0001 estado ubicacion_actual eta_minutos repartidor_id\nHGET cliente:critico:CLI-0001 direccion_principal\nTTL pedido:tracking:PED-0001',
        explainTitle: 'Lectura Selectiva de Hashes sin Deserializar Documentos Completos',
        explainText: 'HMGET trae únicamente los 4 campos necesarios para el mapa en vivo del cliente en menos de 0.3 ms.',
        run: () => ({
          latency: '0.24 ms · O(1)',
          raw: `1) "EN_CAMINO"\n2) "-12.1145,-77.0312"\n3) "${simState.redis.etaPed1}"\n4) "REP-0001"\n"Av. Arequipa 125, Dpto 101 - Miraflores"\n(integer) ${getRemainingTTL(simState.redis.trackingPed1Exp)}`
        })
      },
      {
        id: 'r_hash_upd',
        group: 'Actualización Atómica en RAM',
        title: 'HSET + EXPIRE (Tracking PED-0006)',
        tag: 'HSET + TTL',
        desc: 'Pasa PED-0006 a EN_CAMINO con GPS en Magdalena y TTL 12h',
        cmd: 'HSET pedido:tracking:PED-0006 estado "EN_CAMINO" ubicacion_actual "-12.0892,-77.0654" eta_minutos "14" ultima_actualizacion "2026-11-20T18:30:00Z"\nEXPIRE pedido:tracking:PED-0006 43200\nHGETALL pedido:tracking:PED-0006',
        explainTitle: 'Sincronización en RAM del Pedido PED-0006',
        explainText: 'HSET devuelve (integer) 0 porque actualiza campos ya existentes (sin crear nuevos), y EXPIRE renueva su TTL a 43200 s (12 h).',
        run: () => {
          simState.redis.trackingPed6.estado = 'EN_CAMINO';
          simState.redis.trackingPed6.ubicacion_actual = '-12.0892,-77.0654';
          simState.redis.trackingPed6.eta_minutos = '14';
          simState.redis.trackingPed6.ultima_actualizacion = '2026-11-20T18:30:00Z';
          simState.redis.trackingPed6Exp = Date.now() + 43200 * 1000;
          simState.ped6Estado = 'EN_CAMINO';
          simState.syncDone[3] = true;
          updateStatusStrip();
          const lines = Object.entries(simState.redis.trackingPed6).flatMap(([k, v], i) => [`${i * 2 + 1}) "${k}"`, `${i * 2 + 2}) "${v}"`]);
          return {
            latency: '0.28 ms · O(1)',
            raw: `(integer) 0\n(integer) 1\n` + lines.join('\n')
          };
        }
      },
      {
        id: 'r_hincrby',
        group: 'Actualización Atómica en RAM',
        title: 'HINCRBY (Descontar ETA PED-0001)',
        tag: 'Atómico',
        desc: 'Reduce en 3 minutos el tiempo de llegada sin race conditions',
        cmd: 'HINCRBY pedido:tracking:PED-0001 eta_minutos -3\nHGET pedido:tracking:PED-0001 eta_minutos',
        explainTitle: 'Operación Numérica Atómica en Memoria (HINCRBY)',
        explainText: 'Modifica directamente el contador entero dentro del Hash sin leer-modificar-escribir desde la aplicación. ¡Puedes ejecutarlo varias veces!',
        run: () => {
          simState.redis.etaPed1 = Math.max(0, simState.redis.etaPed1 - 3);
          updateStatusStrip();
          return {
            latency: '0.18 ms · Atomic O(1)',
            raw: `(integer) ${simState.redis.etaPed1}\n"${simState.redis.etaPed1}"`
          };
        }
      },
      {
        id: 'r_del',
        group: 'Eliminación y Liberación de RAM',
        title: 'DEL + EXISTS (Invalidar OTP PED-0006)',
        tag: 'DEL RAM',
        desc: 'Elimina el código OTP tras entregar el pedido y verifica DBSIZE',
        cmd: 'DEL pedido:otp:PED-0006\nEXISTS pedido:otp:PED-0006\nDBSIZE',
        explainTitle: 'Liberación Inmediata de Memoria RAM e Invalidación de Seguridad',
        explainText: 'Una vez que el repartidor valida el PIN "8452", DEL lo elimina inmediatamente para liberar RAM e impedir su reutilización.',
        run: () => {
          const existed = simState.redis.otpPed6 !== null ? 1 : 0;
          simState.redis.otpPed6 = null;
          simState.redis.otpPed6Exp = 0;
          simState.syncDone[4] = true;
          updateStatusStrip();
          return {
            latency: '0.15 ms · O(1)',
            raw: `(integer) ${existed}\n(integer) 0\n(integer) ${getRedisDbSize()}`
          };
        }
      }
    ];

    let labMode = 'mongo'; // 'mongo' | 'redis' | 'sync'

    function switchLabMode(mode) {
      labMode = mode;
      document.getElementById('labTabMongo').className = 'lab-tab' + (mode === 'mongo' ? ' active-mongo' : '');
      document.getElementById('labTabRedis').className = 'lab-tab' + (mode === 'redis' ? ' active-redis' : '');
      document.getElementById('labTabSync').className = 'lab-tab' + (mode === 'sync' ? ' active-sync' : '');
      document.getElementById('syncPanel').style.display = mode === 'sync' ? 'block' : 'none';

      const isRedis = mode === 'redis';
      document.getElementById('termWindowTitle').textContent = isRedis
        ? 'megashop_redis — redis-cli 127.0.0.1:6379'
        : (mode === 'sync' ? 'Arquitectura Políglota — Consola Dual (MongoDB + Redis)' : 'megashop_mongodb — mongosh megashop_db');

      const promptEl = document.getElementById('termPrompt');
      promptEl.textContent = isRedis ? '127.0.0.1:6379>' : 'megashop_db>';
      promptEl.className = isRedis ? 'prompt-r' : 'prompt-m';

      const runBtn = document.getElementById('termRunBtn');
      runBtn.className = 'term-run-btn' + (isRedis ? ' redis-btn' : '');

      renderQuerySidebar();
    }

    function renderQuerySidebar() {
      const sb = document.getElementById('querySidebar');
      const items = labMode === 'redis' ? redisQueries : (labMode === 'mongo' ? mongoQueries : [...mongoQueries.slice(5, 6), ...redisQueries.slice(1, 2), ...redisQueries.slice(3, 4), ...redisQueries.slice(5, 6)]);

      let html = '';
      let lastGroup = '';
      items.forEach(q => {
        const isR = q.id.startsWith('r_');
        const grp = labMode === 'sync' ? 'Pasos Sincronizados PED-0006' : q.group;
        if (grp !== lastGroup) {
          html += `<div class="sidebar-group-title">${grp}</div>`;
          lastGroup = grp;
        }
        html += `
          <button class="q-btn ${isR ? 'redis-q' : ''}" id="btn_${q.id}" onclick="executePreset('${q.id}')">
            <div class="q-btn-head">
              <span class="q-btn-title">${q.title}</span>
              <span class="q-btn-tag">${q.tag}</span>
            </div>
            <div class="q-btn-desc">${q.desc}</div>
          </button>
        `;
      });
      sb.innerHTML = html;
    }

    function appendTerminalEntry({ engine, cmd, latency, jsonObj, rawText }) {
      const out = document.getElementById('termOutput');
      const promptClass = engine === 'redis' ? 'prompt-r' : 'prompt-m';
      const promptStr = engine === 'redis' ? '127.0.0.1:6379>' : 'megashop_db>';
      const latClass = engine === 'redis' ? 'lat-r' : 'lat';
      const bodyHtml = jsonObj !== undefined ? highlightJSON(jsonObj) : escapeHtml(rawText);

      const entry = document.createElement('div');
      entry.className = 'term-entry';
      entry.innerHTML = `
        <div class="term-cmd-line">
          <span class="${promptClass}">${promptStr}</span>
          <span class="cmd-code">${escapeHtml(cmd)}</span>
        </div>
        <div class="term-meta">
          <span>Motor: ${engine === 'redis' ? 'Redis 7.2 RAM' : 'MongoDB 7.0'}</span>
          <span class="${latClass}">⚡ ${latency}</span>
        </div>
        <pre class="term-res">${bodyHtml}</pre>
      `;
      out.appendChild(entry);
      out.scrollTop = out.scrollHeight;
    }

    function escapeHtml(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function setExplain(title, text, engine) {
      document.getElementById('explainTitle').textContent = title;
      document.getElementById('explainText').textContent = text;
      const b = document.getElementById('explainBadge');
      b.textContent = engine === 'redis' ? 'Redis Stack · RAM O(1)' : 'MongoDB 7.0 · BSON';
      b.className = 'arch-badge ' + (engine === 'redis' ? 'badge-redis' : 'badge-mongo');
    }

    function executePreset(id) {
      const all = [...mongoQueries, ...redisQueries];
      const q = all.find(x => x.id === id);
      if (!q) return;

      document.querySelectorAll('.q-btn').forEach(b => b.classList.remove('active'));
      const activeBtn = document.getElementById(`btn_${id}`);
      if (activeBtn) activeBtn.classList.add('active');

      const engine = id.startsWith('r_') ? 'redis' : 'mongo';
      const res = q.run();
      appendTerminalEntry({
        engine,
        cmd: q.cmd,
        latency: res.latency,
        jsonObj: res.result,
        rawText: res.raw
      });
      setExplain(q.explainTitle, q.explainText, engine);
    }

    function runSyncStep(step) {
      const map = { 1: 'm_q4', 2: 'r_otp_set', 3: 'r_hash_upd', 4: 'r_del' };
      executePreset(map[step]);
    }

    // Intérprete interactivo para comandos escritos a mano en el prompt
    document.getElementById('termForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const inputEl = document.getElementById('termInput');
      const raw = inputEl.value.trim();
      if (!raw) return;
      inputEl.value = '';

      const lower = raw.toLowerCase();
      const upper = raw.toUpperCase();

      if (lower === 'clear' || lower === 'cls') { clearTerminal(); return; }
      if (lower === 'reset') { resetAllState(); return; }
      if (lower === 'help') {
        appendTerminalEntry({
          engine: labMode === 'redis' ? 'redis' : 'mongo',
          cmd: raw,
          latency: '0 ms',
          rawText: `Comandos interactivos soportados:\n` +
            `  [MongoDB] show collections | db.pedidos.countDocuments() | db.pedidos.getIndexes() | db.pedidos.findOne({ pedido_id: "PED-0006" })\n` +
            `  [Redis]   DBSIZE | KEYS * | GET pedido:otp:PED-0001 | TTL pedido:otp:PED-0001 | TTL pedido:otp:PED-0006\n` +
            `            HGETALL pedido:tracking:PED-0001 | HGETALL pedido:tracking:PED-0006 | HINCRBY pedido:tracking:PED-0001 eta_minutos -1\n` +
            `  [Control] clear | reset`
        });
        return;
      }

      // Comandos Redis escritos a mano
      if (upper === 'DBSIZE') {
        appendTerminalEntry({ engine: 'redis', cmd: raw, latency: '0.12 ms · O(1)', rawText: `(integer) ${getRedisDbSize()}` });
        return;
      }
      if (upper === 'KEYS *') {
        appendTerminalEntry({
          engine: 'redis', cmd: raw, latency: '0.35 ms',
          rawText: `1) "pedido:tracking:PED-0001" .. 15) "pedido:tracking:PED-0015" (15 Hashes, TTL 24h)\n16) "cliente:critico:CLI-0001" .. 25) "cliente:critico:CLI-0010" (10 Hashes, TTL 1h)\n26) "pedido:otp:PED-0001" .. 30) "pedido:otp:PED-0005" (5 Strings, TTL 30m)` + (simState.redis.otpPed6 ? `\n31) "pedido:otp:PED-0006" (String activo, TTL ${getRemainingTTL(simState.redis.otpPed6Exp)}s)` : '')
        });
        return;
      }
      if (upper.startsWith('TTL ')) {
        const key = raw.split(/\s+/)[1] || '';
        let ttl = -2;
        if (key === 'pedido:otp:PED-0001') ttl = getRemainingTTL(simState.redis.otpPed1Exp);
        else if (key === 'pedido:otp:PED-0006') ttl = getRemainingTTL(simState.redis.otpPed6Exp);
        else if (key === 'pedido:tracking:PED-0001') ttl = getRemainingTTL(simState.redis.trackingPed1Exp);
        else if (key === 'pedido:tracking:PED-0006') ttl = getRemainingTTL(simState.redis.trackingPed6Exp);
        else if (key.startsWith('cliente:critico:CLI-')) ttl = 3542;
        appendTerminalEntry({ engine: 'redis', cmd: raw, latency: '0.14 ms · O(1)', rawText: `(integer) ${ttl}` });
        return;
      }
      if (upper.startsWith('GET ')) {
        const key = raw.split(/\s+/)[1] || '';
        let val = '(nil)';
        if (key === 'pedido:otp:PED-0001') val = '"4829"';
        else if (key === 'pedido:otp:PED-0006') val = simState.redis.otpPed6 ? `"${simState.redis.otpPed6}"` : '(nil)';
        appendTerminalEntry({ engine: 'redis', cmd: raw, latency: '0.15 ms · O(1)', rawText: val });
        return;
      }
      if (upper === 'HGETALL PEDIDO:TRACKING:PED-0006') {
        const lines = Object.entries(simState.redis.trackingPed6).flatMap(([k, v], i) => [`${i * 2 + 1}) "${k}"`, `${i * 2 + 2}) "${v}"`]);
        appendTerminalEntry({ engine: 'redis', cmd: raw, latency: '0.22 ms · O(1)', rawText: lines.join('\n') });
        return;
      }
      if (upper === 'HGETALL PEDIDO:TRACKING:PED-0001') {
        appendTerminalEntry({
          engine: 'redis', cmd: raw, latency: '0.20 ms · O(1)',
          rawText: `1) "pedido_id"\n2) "PED-0001"\n3) "cliente_id"\n4) "CLI-0001"\n5) "repartidor_id"\n6) "REP-0001"\n7) "estado"\n8) "EN_CAMINO"\n9) "ubicacion_actual"\n10) "-12.1145,-77.0312"\n11) "distrito"\n12) "Miraflores"\n13) "eta_minutos"\n14) "${simState.redis.etaPed1}"`
        });
        return;
      }
      if (upper.startsWith('HINCRBY PEDIDO:TRACKING:PED-0001 ETA_MINUTOS')) {
        const delta = parseInt(raw.split(/\s+/)[3] || '-1', 10);
        simState.redis.etaPed1 = Math.max(0, simState.redis.etaPed1 + (isNaN(delta) ? -1 : delta));
        updateStatusStrip();
        appendTerminalEntry({ engine: 'redis', cmd: raw, latency: '0.17 ms · Atomic O(1)', rawText: `(integer) ${simState.redis.etaPed1}` });
        return;
      }

      // Comandos MongoDB escritos a mano
      if (lower === 'show collections') {
        appendTerminalEntry({ engine: 'mongo', cmd: raw, latency: '0 ms', rawText: 'clientes\npedidos\nproductos\nrepartidores\nresenas_incidencias' });
        return;
      }
      if (lower.includes('countdocuments')) {
        let count = simState.pedidosCount;
        if (lower.includes('clientes')) count = 40;
        else if (lower.includes('productos')) count = 40;
        else if (lower.includes('repartidores')) count = 25;
        else if (lower.includes('resenas_incidencias')) count = 35;
        appendTerminalEntry({ engine: 'mongo', cmd: raw, latency: '0 ms', rawText: String(count) });
        return;
      }
      if (lower.includes('getindexes')) {
        appendTerminalEntry({
          engine: 'mongo', cmd: raw, latency: '0 ms',
          jsonObj: [
            { name: "_id_", key: { _id: 1 } },
            { name: "idx_pedidos_id_unique", key: { pedido_id: 1 }, unique: true },
            { name: "idx_pedidos_cliente_fecha", key: { cliente_id: 1, fecha_pedido: -1 } },
            { name: "idx_pedidos_estado_fecha", key: { estado_actual: 1, fecha_pedido: -1 } },
            { name: "idx_pedidos_repartidor", key: { repartidor_id: 1 } }
          ]
        });
        return;
      }
      if (lower.includes('ped-0006')) {
        appendTerminalEntry({
          engine: 'mongo', cmd: raw, latency: '0 ms · IXSCAN',
          jsonObj: { pedido_id: "PED-0006", cliente_id: "CLI-0006", repartidor_id: "REP-0006", estado_actual: simState.ped6Estado, historial_estados: simState.ped6Historial }
        });
        return;
      }

      appendTerminalEntry({
        engine: labMode === 'redis' ? 'redis' : 'mongo',
        cmd: raw,
        latency: '0 ms',
        rawText: `Comando no reconocido en modo simulador. Escribe "help" para ver los comandos manuales soportados o selecciona una consulta del panel izquierdo.`
      });
    });

    function clearTerminal() {
      document.getElementById('termOutput').innerHTML = '';
    }

    function resetAllState() {
      simState = createInitialState();
      updateStatusStrip();
      clearTerminal();
      appendTerminalEntry({
        engine: 'mongo',
        cmd: '.\\1_iniciar_y_cargar_todo.ps1  # Reinicio limpio del dataset de prueba',
        latency: 'Simulación lista',
        rawText: `[OK] MongoDB (megashop_db): 230 documentos cargados (40 clientes, 40 productos, 25 repartidores, 90 pedidos, 35 resenas_incidencias) + 14 índices B-Tree.\n[OK] Redis (127.0.0.1:6379): 30 claves cargadas en RAM con TTL al 100% (15 tracking 24h, 10 clientes 1h, 5 OTP 30m).\n[TIP] Selecciona cualquier consulta a la izquierda o escribe "help" en la consola.`
      });
    }

    // Inicialización al cargar la página
    renderSchemaExplorer();
    switchLabMode('mongo');
    resetAllState();