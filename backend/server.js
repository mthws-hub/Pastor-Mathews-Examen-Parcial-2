const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const RUTA_RECURSO = '/api/vuelos';

const ESTADOS_VALIDOS = ['programado', 'en_vuelo', 'aterrizado', 'cancelado'];

const REGEX_FECHA = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:?\d{2})?$/;

const pool = new Pool({
    host: process.env.DB_HOST || 'db',
    port: Number(process.env.DB_PORT) || 5432, // Corregido: PostgreSQL escucha en 5432, no 3000.
    database: process.env.DB_NAME || 'aerolinea_db',
    user: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || 'admin123'
});

app.use(cors());
app.use(express.json());


function esIdValido(id) {
    if (!/^\d+$/.test(id)) return false;
    const numero = Number(id);
    return Number.isSafeInteger(numero) && numero >= 1 && numero <= 2147483647;
}

function parsearFechaValida(valor) {
    if (typeof valor !== 'string') return null;
    const texto = valor.trim();
    const match = texto.match(REGEX_FECHA);
    if (!match) return null;

    const anio = Number(match[1]);
    const mes = Number(match[2]);
    const dia = Number(match[3]);
    const hora = Number(match[4]);
    const minuto = Number(match[5]);
    const segundo = match[6] ? Number(match[6]) : 0;

    if (mes < 1 || mes > 12 || hora > 23 || minuto > 59 || segundo > 59) {
        return null;
    }

    const fechaCalendario = new Date(Date.UTC(anio, mes - 1, dia));
    if (
        fechaCalendario.getUTCFullYear() !== anio ||
        fechaCalendario.getUTCMonth() !== mes - 1 ||
        fechaCalendario.getUTCDate() !== dia
    ) {
        return null;
    }

    const ms = Date.parse(texto.replace(' ', 'T'));
    if (!Number.isFinite(ms)) return null;

    return { texto, ms };
}

function validarVuelo(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'El cuerpo de la petición debe ser un objeto JSON válido.' };
    }


    const numero_vuelo = typeof body.numero_vuelo === 'string'
        ? body.numero_vuelo.trim().toUpperCase()
        : '';
    if (!numero_vuelo || numero_vuelo.length > 6) {
        return { error: 'El campo "numero_vuelo" es obligatorio (entre 1 y 6 caracteres).' };
    }

    const aerolinea = body.aerolinea === undefined || body.aerolinea === null
        ? ''
        : (typeof body.aerolinea === 'string' ? body.aerolinea.trim() : null);
    if (aerolinea === null || aerolinea.length > 60) {
        return { error: 'El campo "aerolinea" debe ser texto (máximo 60 caracteres).' };
    }

    const origen = typeof body.origen === 'string' ? body.origen.trim().toUpperCase() : '';
    if (!/^[A-Z]{3}$/.test(origen)) {
        return { error: 'El campo "origen" es obligatorio y debe tener exactamente 3 letras (ej. UIO).' };
    }

    const destino = typeof body.destino === 'string' ? body.destino.trim().toUpperCase() : '';
    if (!/^[A-Z]{3}$/.test(destino)) {
        return { error: 'El campo "destino" es obligatorio y debe tener exactamente 3 letras (ej. GYE).' };
    }

    if (origen === destino) {
        return { error: 'El "origen" y el "destino" no pueden ser iguales.' };
    }

    const fechaSalidaParsed = parsearFechaValida(body.fecha_salida);
    if (!fechaSalidaParsed) {
        return { error: 'El campo "fecha_salida" debe ser una fecha válida (ej. 2026-12-22 14:30:00).' };
    }

    const fechaLlegadaParsed = parsearFechaValida(body.fecha_llegada);
    if (!fechaLlegadaParsed) {
        return { error: 'El campo "fecha_llegada" debe ser una fecha válida (ej. 2026-12-22 15:25:00).' };
    }

    if (fechaLlegadaParsed.ms <= fechaSalidaParsed.ms) {
        return { error: 'La "fecha_llegada" debe ser posterior a la "fecha_salida".' };
    }

    let estado = 'programado';
    if (body.estado !== undefined && body.estado !== null && body.estado !== '') {
        if (typeof body.estado !== 'string') {
            return { error: `El campo "estado" debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}.` };
        }
        estado = body.estado.trim().toLowerCase();
        if (!ESTADOS_VALIDOS.includes(estado)) {
            return { error: `Estado inválido. Valores permitidos: ${ESTADOS_VALIDOS.join(', ')}.` };
        }
    }

    const capacidadRaw = body.capacidad;
    const capacidadValida =
        (typeof capacidadRaw === 'number' || typeof capacidadRaw === 'string') &&
        String(capacidadRaw).trim() !== '' &&
        Number.isInteger(Number(capacidadRaw));
    const capacidad = Number(capacidadRaw);
    if (!capacidadValida || capacidad <= 0 || capacidad > 2147483647) {
        return { error: 'El campo "capacidad" debe ser un número entero mayor a 0.' };
    }

    const precioRaw = body.precio_base;
    const precioValido =
        (typeof precioRaw === 'number' || typeof precioRaw === 'string') &&
        String(precioRaw).trim() !== '' &&
        Number.isFinite(Number(precioRaw));
    const precio_base = Number(precioRaw);
    if (!precioValido || precio_base < 0 || precio_base > 99999999.99) {
        return { error: 'El campo "precio_base" debe ser un número mayor o igual a 0.' };
    }

    return {
        datos: {
            numero_vuelo,
            aerolinea,
            origen,
            destino,
            fecha_salida: fechaSalidaParsed.texto,
            fecha_llegada: fechaLlegadaParsed.texto,
            estado,
            capacidad,
            precio_base
        }
    };
}

function manejarErrorBD(err, res) {
    console.error('Error en base de datos:', err);
    const erroresCliente = new Set([
        '22P02', // tipo de dato inválido
        '22001', // texto excede longitud VARCHAR
        '22003', // número fuera de rango
        '22007', // formato de fecha/hora inválido
        '22008', // desbordamiento de fecha/hora
        '23502', // campo NOT NULL omitido
        '23514'  // restricción CHECK violada
    ]);
    if (erroresCliente.has(err.code)) {
        return res.status(400).json({ error: 'Datos inválidos o fuera de rango.' });
    }
    if (err.code === '23505') {
        return res.status(409).json({ error: 'Ya existe un registro con ese valor único.' });
    }
    return res.status(500).json({ error: 'Error interno del servidor.' });
}

app.get('/api/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.status(200).json({ estado: 'ok' });
    } catch (err) {
        res.status(500).json({ estado: 'error', detalle: 'Sin conexión a base de datos' });
    }
});

app.get(RUTA_RECURSO, async (req, res) => {
    try {
        const resultado = await pool.query('SELECT * FROM vuelos ORDER BY id ASC');
        res.status(200).json(resultado.rows);
    } catch (err) {
        manejarErrorBD(err, res);
    }
});

app.get(`${RUTA_RECURSO}/:id`, async (req, res) => {
    const { id } = req.params;
    if (!esIdValido(id)) {
        return res.status(400).json({ error: 'El identificador debe ser un número entero positivo.' });
    }

    try {
        const resultado = await pool.query('SELECT * FROM vuelos WHERE id = $1', [Number(id)]);
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Vuelo no encontrado.' });
        }
        res.status(200).json(resultado.rows[0]);
    } catch (err) {
        manejarErrorBD(err, res);
    }
});

app.post(RUTA_RECURSO, async (req, res) => {
    const { error, datos } = validarVuelo(req.body);
    if (error) {
        return res.status(400).json({ error });
    }

    try {
        const query = `
            INSERT INTO vuelos (
                numero_vuelo, aerolinea, origen, destino,
                fecha_salida, fecha_llegada, estado, capacidad, precio_base
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `;
        const valores = [
            datos.numero_vuelo,
            datos.aerolinea,
            datos.origen,
            datos.destino,
            datos.fecha_salida,
            datos.fecha_llegada,
            datos.estado,
            datos.capacidad,
            datos.precio_base
        ];
        const resultado = await pool.query(query, valores);
        res.status(201).json(resultado.rows[0]);
    } catch (err) {
        manejarErrorBD(err, res);
    }
});

app.put(`${RUTA_RECURSO}/:id`, async (req, res) => {
    const { id } = req.params;
    if (!esIdValido(id)) {
        return res.status(400).json({ error: 'El identificador debe ser un número entero positivo.' });
    }

    const { error, datos } = validarVuelo(req.body);
    if (error) {
        return res.status(400).json({ error });
    }

    try {
        const query = `
            UPDATE vuelos
            SET
                numero_vuelo = $1,
                aerolinea = $2,
                origen = $3,
                destino = $4,
                fecha_salida = $5,
                fecha_llegada = $6,
                estado = $7,
                capacidad = $8,
                precio_base = $9
            WHERE id = $10
            RETURNING *
        `;
        const valores = [
            datos.numero_vuelo,
            datos.aerolinea,
            datos.origen,
            datos.destino,
            datos.fecha_salida,
            datos.fecha_llegada,
            datos.estado,
            datos.capacidad,
            datos.precio_base,
            Number(id)
        ];
        const resultado = await pool.query(query, valores);
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Vuelo no encontrado para actualizar.' });
        }
        res.status(200).json(resultado.rows[0]);
    } catch (err) {
        manejarErrorBD(err, res);
    }
});

app.delete(`${RUTA_RECURSO}/:id`, async (req, res) => {
    const { id } = req.params;
    if (!esIdValido(id)) {
        return res.status(400).json({ error: 'El identificador debe ser un número entero positivo.' });
    }

    try {
        const resultado = await pool.query(
            'DELETE FROM vuelos WHERE id = $1 RETURNING *',
            [Number(id)]
        );
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Vuelo no encontrado para eliminar.' });
        }
        res.status(200).json({
            mensaje: 'Vuelo eliminado correctamente.',
            registro: resultado.rows[0]
        });
    } catch (err) {
        manejarErrorBD(err, res);
    }
});

app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ error: 'JSON mal formado en el cuerpo de la petición.' });
    }
    console.error('Error no controlado:', err);
    res.status(500).json({ error: 'Error interno del servidor.' });
});

async function iniciarServidor() {
    const maxIntentos = 10;
    for (let intento = 1; intento <= maxIntentos; intento++) {
        try {
            await pool.query('SELECT 1');
            console.log('Conexión a PostgreSQL establecida.');
            app.listen(PORT, '0.0.0.0', () => {
                console.log(`Backend escuchando en http://0.0.0.0:${PORT}${RUTA_RECURSO}`);
            });
            return;
        } catch (err) {
            console.log(`Esperando a PostgreSQL (intento ${intento}/${maxIntentos})...`);
            await new Promise((resolve) => setTimeout(resolve, 2000));
        }
    }
    console.error('No se pudo conectar a PostgreSQL. Cerrando servidor.');
    process.exit(1);
}

iniciarServidor();