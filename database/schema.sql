CREATE TABLE IF NOT EXISTS vuelos (
    id SERIAL PRIMARY KEY,
    numero_vuelo VARCHAR(6) NOT NULL,
    aerolinea VARCHAR(60) NOT NULL DEFAULT '',
    origen VARCHAR(3) NOT NULL,
    destino VARCHAR(3) NOT NULL,
    fecha_salida TIMESTAMP NOT NULL,
    fecha_llegada TIMESTAMP NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'programado'
        CHECK (estado IN ('programado', 'en_vuelo', 'aterrizado', 'cancelado')),
    capacidad INTEGER NOT NULL CHECK (capacidad > 0),
    precio_base NUMERIC(10, 2) NOT NULL CHECK (precio_base >= 0),
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (origen <> destino),
    CHECK (fecha_llegada > fecha_salida)
);

INSERT INTO vuelos (
    numero_vuelo, aerolinea, origen, destino,
    fecha_salida, fecha_llegada, estado, capacidad, precio_base
)
VALUES
    ('AA123', 'Aerolíneas Argentinas', 'UIO', 'GYE', '2026-12-21 08:00:00', '2026-12-21 09:00:00', 'aterrizado', 100, 120.00),
    ('UA789', 'United Airlines',       'UIO', 'CUE', '2026-12-21 09:30:00', '2026-12-21 10:30:00', 'en_vuelo',    80,  95.50),
    ('DL456', 'Delta Air Lines',       'UIO', 'MEC', '2026-12-21 11:00:00', '2026-12-21 12:00:00', 'programado',  90, 110.00),
    ('DL457', 'Delta Air Lines',       'UIO', 'GPS', '2026-12-21 13:00:00', '2026-12-21 15:30:00', 'programado', 120, 285.00),
    ('LA1402','LATAM Airlines',        'GYE', 'UIO', '2026-12-21 14:15:00', '2026-12-21 15:10:00', 'programado', 150,  89.99),
    ('AV1631','Avianca',               'UIO', 'GPS', '2026-12-22 07:00:00', '2026-12-22 09:20:00', 'programado', 140, 260.00),
    ('CM804', 'Copa Airlines',         'GYE', 'CUE', '2026-12-22 10:00:00', '2026-12-22 10:50:00', 'cancelado',   70,  75.00),
    ('AA124', 'Aerolíneas Argentinas', 'GYE', 'MEC', '2026-12-22 12:30:00', '2026-12-22 13:20:00', 'programado', 100,  82.25),
    ('UA790', 'United Airlines',       'CUE', 'UIO', '2026-12-22 16:00:00', '2026-12-22 17:00:00', 'programado',  80,  98.00),
    ('LA1405','LATAM Airlines',        'GPS', 'GYE', '2026-12-22 17:30:00', '2026-12-22 19:20:00', 'programado', 150, 240.00);