const currentHostname = window.location.hostname;

let API_URL = '';

// Si detecta que estás trabajando localmente
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    API_URL = `http://${window.location.hostname}:3000`;
} 
// Si detecta cualquier otra cosa (como sitio.cloudsmart.dev)
else {
    API_URL = 'https://api-node-latest-1p2o.onrender.com'; // Nota que usamos https y tu nuevo subdominio
}


let registros = []

const form = document.getElementById('registerForm')
const nombreInput = document.getElementById('nombre')
const emailInput = document.getElementById('email')
const telefonoInput = document.getElementById('telefono')
const ocupacionInput = document.getElementById('ocupacion')
const editIndexInput = document.getElementById('editIndex')

const submitButton = document.getElementById('submitButton')
const cancelEditButton = document.getElementById('cancelEdit')

const recordsContainer = document.getElementById('recordsContainer')
const emptyState = document.getElementById('emptyState')
const recordCounter = document.getElementById('recordCounter')
const heroCounter = document.getElementById('heroCounter')


// ============================================
// INICIAR
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  cargarRegistros()
  M.updateTextFields()
})


// ============================================
// OBTENER REGISTROS DESDE MYSQL
// ============================================

async function cargarRegistros() {
  try {
    const response = await fetch(API_URL + '/api/usuarios')

    if (!response.ok) {
      throw new Error('Error al obtener los registros')
    }

    registros = await response.json()

    renderRecords()
  } catch (error) {
    console.error(error)

    M.toast({
      html: 'No se pudieron cargar los registros',
      classes: 'red darken-1'
    })
  }
}


// ============================================
// OBTENER INICIALES
// ============================================

function getInitials(nombre) {
  return nombre
    .split(' ')
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('')
}


// ============================================
// RENDERIZAR REGISTROS
// ============================================

function renderRecords() {
  recordsContainer.innerHTML = ''

  recordCounter.textContent =
    `${registros.length} ${registros.length === 1 ? 'registro' : 'registros'}`

  heroCounter.textContent = registros.length

  if (registros.length === 0) {
    emptyState.style.display = 'block'
    return
  }

  emptyState.style.display = 'none'

  registros.forEach((registro, index) => {
    const card = document.createElement('div')

    card.className = 'col s12 m6 l4'

    card.innerHTML = `
      <div class="card record-card">
        <div class="card-content">

          <div class="record-header">

            <div class="record-avatar">
              ${getInitials(registro.nombre)}
            </div>

            <div>
              <h6>${escapeHTML(registro.nombre)}</h6>
              <small>Registro #${index + 1}</small>
            </div>

          </div>

          <div class="record-info">

            <p>
              <i class="material-icons">email</i>
              ${escapeHTML(registro.email)}
            </p>

            <p>
              <i class="material-icons">phone</i>
              ${escapeHTML(registro.telefono)}
            </p>

            <p>
              <i class="material-icons">work</i>
              ${escapeHTML(registro.ocupacion)}
            </p>

          </div>

          <div class="record-actions">

            <button
              class="btn btn-small btn-edit waves-effect"
              onclick="editRecord(${registro.id})"
            >
              <i class="material-icons left">edit</i>
              Editar
            </button>

            <button
              class="btn btn-small waves-effect"
              onclick="sendEmail(${registro.id})"
            >
              <i class="material-icons left">email</i>
              Enviar correo
            </button>

            <button
              class="btn btn-small btn-delete waves-effect"
              onclick="deleteRecord(${registro.id})"
            >
              <i class="material-icons left">delete</i>
              Eliminar
            </button>

          </div>

        </div>
      </div>
    `

    recordsContainer.appendChild(card)
  })
}


// ============================================
// AGREGAR / ACTUALIZAR
// ============================================

form.addEventListener('submit', async event => {
  event.preventDefault()

  const nombre = nombreInput.value.trim()
  const email = emailInput.value.trim()
  const telefono = telefonoInput.value.trim()
  const ocupacion = ocupacionInput.value.trim()

  const nuevoRegistro = {
    nombre,
    email,
    telefono,
    ocupacion
  }

  const editId = Number(editIndexInput.value)

  try {

    // ========================================
    // CREAR
    // ========================================

    if (editId === -1) {

      const response = await fetch(API_URL + '/api/usuarios', {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify(nuevoRegistro)
      })

      if (!response.ok) {
        throw new Error('Error al crear el registro')
      }

      M.toast({
        html: 'Registro agregado correctamente',
        classes: 'green darken-1'
      })

    }

    // ========================================
    // ACTUALIZAR
    // ========================================

    else {

      const response = await fetch(`${API_URL}/api/usuarios/${editId}`, {
        method: 'PUT',

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify(nuevoRegistro)
      })

      if (!response.ok) {
        throw new Error('Error al actualizar el registro')
      }

      M.toast({
        html: 'Registro actualizado correctamente',
        classes: 'blue darken-1'
      })
    }

    await cargarRegistros()

    resetForm()

  } catch (error) {

    console.error(error)

    M.toast({
      html: 'Ocurrió un error al guardar el registro',
      classes: 'red darken-1'
    })

  }
})


// ============================================
// EDITAR
// ============================================

function editRecord(id) {

  const registro = registros.find(
    registro => registro.id === id
  )

  if (!registro) {
    return
  }

  nombreInput.value = registro.nombre
  emailInput.value = registro.email
  telefonoInput.value = registro.telefono
  ocupacionInput.value = registro.ocupacion

  editIndexInput.value = registro.id

  submitButton.innerHTML = `
    <i class="material-icons left">save</i>
    Actualizar registro
  `

  cancelEditButton.classList.remove('hidden')

  M.updateTextFields()

  document.getElementById('registro').scrollIntoView({
    behavior: 'smooth'
  })
}


// ============================================
// ELIMINAR
// ============================================

async function deleteRecord(id) {

  const registro = registros.find(
    registro => registro.id === id
  )

  if (!registro) {
    return
  }

  const confirmar = confirm(
    `¿Deseas eliminar el registro de ${registro.nombre}?`
  )

  if (!confirmar) {
    return
  }

  try {

    const response = await fetch(`${API_URL}/api/usuarios/${id}`, {
      method: 'DELETE'
    })

    if (!response.ok) {
      throw new Error('Error al eliminar el registro')
    }

    await cargarRegistros()

    M.toast({
      html: 'Registro eliminado correctamente',
      classes: 'red darken-1'
    })

  } catch (error) {

    console.error(error)

    M.toast({
      html: 'No se pudo eliminar el registro',
      classes: 'red darken-1'
    })
  }
}


// ============================================
// CANCELAR EDICIÓN
// ============================================

cancelEditButton.addEventListener(
  'click',
  resetForm
)


// ============================================
// LIMPIAR FORMULARIO
// ============================================

function resetForm() {

  form.reset()

  editIndexInput.value = -1

  submitButton.innerHTML = `
    <i class="material-icons left">person_add</i>
    Guardar registro
  `

  cancelEditButton.classList.add('hidden')

  M.updateTextFields()
}


// ============================================
// ESCAPAR HTML
// ============================================

function escapeHTML(text) {

  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

// ============================================
// ENVIAR CORREO
// ============================================

async function sendEmail(id) {
  try {
    const response = await fetch(`${API_URL}/api/usuarios/${id}/enviar-correo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Error al enviar el correo')
    }

    M.toast({
      html: 'Correo enviado correctamente',
      classes: 'green darken-1'
    })
  } catch (error) {
    console.error('Error al enviar correo:', error)

    M.toast({
      html: error.message,
      classes: 'red darken-1'
    })
  }
}