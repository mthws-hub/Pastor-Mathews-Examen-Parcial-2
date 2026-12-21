const API_URL = '/api/vuelos';

const form = document.getElementById('form-vuelo');
const formTitulo = document.getElementById('form-titulo');
const inputId = document.getElementById('vuelo-id');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelar = document.getElementById('btn-cancelar');
const btnRecargar = document.getElementById('btn-recargar');
const tablaCuerpo = document.getElementById('tabla-cuerpo');
const divMensaje = document.getElementById('mensaje');

const inputNumeroVuelo = document.getElementById('numero_vuelo');
const inputAerolinea = document.getElementById('aerolinea');
const inputOrigen = document.getElementById('origen');
const inputDestino = document.getElementById('destino');
const inputFechaSalida = document.getElementById('fecha_salida');
const inputFechaLlegada = document.getElementById('fecha_llegada');
const inputEstado = document.getElementById('estado');
const inputCapacidad = document.getElementById('capacidad');
const inputPrecioBase = document.getElementById('precio_base');
const inputPrecio = document.getElementById('precio');
const inputStock = document.getElementById('stock');

let timerMensaje = null;

function mostrarMensaje(texto, tipo = 'exito') {
    divMensaje.textContent = texto;
    divMensaje.className = `mensaje ${tipo}`;
    clearTimeout(timerMensaje);
    timerMensaje = setTimeout(() => {
        divMensaje.className = 'mensaje oculto';
    }, 4000);
}

function crearCelda(texto) {
    const td = document.createElement('td');
    td.textContent = texto;
    return td;
}

function limpiarFormulario() {
    form.reset();
    inputId.value = '';
    formTitulo.textContent = 'Registrar vuelo';
    btnGuardar.textContent = 'Guardar';
    btnCancelar.classList.add('oculto');
}


async function cargarRegistros() {
    try {
        const res = await fetch(API_URL);
        const data = await res.json().catch(() => null);

        if (!res.ok) {
            throw new Error(data?.error || `Error HTTP ${res.status}`);
        }

        tablaCuerpo.innerHTML = '';

        if (!Array.isArray(data) || data.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 11; 
            td.className = 'texto-centro';
            td.textContent = 'No hay registros todavía.';
            tr.appendChild(td);
            tablaCuerpo.appendChild(tr);
            return;
        }

        data.forEach((item) => {
            const tr = document.createElement('tr');

            tr.appendChild(crearCelda(item.id));
            tr.appendChild(crearCelda(item.numero_vuelo));
            tr.appendChild(crearCelda(item.aerolinea));
            tr.appendChild(crearCelda(item.origen));
            tr.appendChild(crearCelda(item.destino));
            tr.appendChild(crearCelda(item.fecha_salida));
            tr.appendChild(crearCelda(item.fecha_llegada));
            tr.appendChild(crearCelda(item.estado));
            tr.appendChild(crearCelda(item.capacidad));
            tr.appendChild(crearCelda(`$${Number(item.precio_base).toFixed(2)}`));
            tr.appendChild(crearCelda(
                item.fecha_registro
                    ? new Date(item.fecha_registro).toLocaleString('es-EC')
                    : '-'
            ));

            const tdAcciones = document.createElement('td');

            const btnEditar = document.createElement('button');
            btnEditar.type = 'button';
            btnEditar.textContent = 'Editar';
            btnEditar.className = 'pequeno';
            btnEditar.addEventListener('click', () => prepararEdicion(item.id));

            const btnEliminar = document.createElement('button');
            btnEliminar.type = 'button';
            btnEliminar.textContent = 'Eliminar';
            btnEliminar.className = 'pequeno peligro';
            btnEliminar.addEventListener('click', () => eliminarRegistro(item.id));

            tdAcciones.appendChild(btnEditar);
            tdAcciones.appendChild(btnEliminar);
            tr.appendChild(tdAcciones);

            tablaCuerpo.appendChild(tr);
        });
    } catch (err) {
        mostrarMensaje(`No se pudieron cargar los datos: ${err.message}`, 'error');
    }
}

async function prepararEdicion(id) {
    try {
        const res = await fetch(`${API_URL}/${id}`);
        const data = await res.json().catch(() => null);

        if (!res.ok) {
            throw new Error(data?.error || `Error HTTP ${res.status}`);
        }

        inputId.value = data.id;
        inputNumeroVuelo.value = data.numero_vuelo;
        inputAerolinea.value = data.aerolinea;
        inputOrigen.value = data.origen;
        inputDestino.value = data.destino;
        inputFechaSalida.value = data.fecha_salida;
        inputFechaLlegada.value = data.fecha_llegada;
        inputEstado.value = data.estado;
        inputCapacidad.value = data.capacidad;
        inputPrecioBase.value = data.precio_base;

        formTitulo.textContent = `Editando vuelo #${data.id}`;
        btnGuardar.textContent = 'Actualizar';
        btnCancelar.classList.remove('oculto');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
        mostrarMensaje(`No se pudo cargar el registro: ${err.message}`, 'error');
        cargarRegistros();
    }
}

async function guardarRegistro(e) {
    e.preventDefault();

    const payload = {
        numero_vuelo: inputNumeroVuelo.value.trim(),
        aerolinea: inputAerolinea.value.trim(),
        origen: inputOrigen.value.trim(),
        destino: inputDestino.value.trim(),
        fecha_salida: inputFechaSalida.value,
        fecha_llegada: inputFechaLlegada.value,
        estado: inputEstado.value.trim(),
        capacidad: Number(inputCapacidad.value),
        precio_base: Number(inputPrecioBase.value)
    };

    const id = inputId.value;
    const url = id ? `${API_URL}/${id}` : API_URL;
    const metodo = id ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => null);

        if (!res.ok) {
            throw new Error(data?.error || `Error HTTP ${res.status}`);
        }

        mostrarMensaje(
            id ? `Registro #${id} actualizado (HTTP ${res.status}).` : `Registro creado (HTTP ${res.status}).`,
            'exito'
        );
        limpiarFormulario();
        cargarRegistros();
    } catch (err) {
        mostrarMensaje(`Error al guardar: ${err.message}`, 'error');
    }
}

async function eliminarRegistro(id) {
    if (!confirm(`¿Seguro que deseas eliminar el registro #${id}?`)) return;

    try {
        const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        const data = await res.json().catch(() => null);

        if (!res.ok) {
            throw new Error(data?.error || `Error HTTP ${res.status}`);
        }

        if (inputId.value === String(id)) {
            limpiarFormulario();
        }
        mostrarMensaje(`Registro #${id} eliminado (HTTP ${res.status}).`, 'exito');
        cargarRegistros();
    } catch (err) {
        mostrarMensaje(`Error al eliminar: ${err.message}`, 'error');
        cargarRegistros();
    }
}

form.addEventListener('submit', guardarRegistro);
btnCancelar.addEventListener('click', limpiarFormulario);
btnRecargar.addEventListener('click', cargarRegistros);

cargarRegistros();