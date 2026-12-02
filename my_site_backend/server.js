const express = require('express')
const mysql = require('mysql2')
const cors = require('cors')
const dns = require('dns')
const net = require('net')
const nodemailer = require('nodemailer')
require('dotenv').config()

const app = express()


app.use(cors())
app.use(express.json())

const db = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    port: process.env.DB_PORT || 3306,
    password: process.env.DB_PASS || '319504',
    database: process.env.DB_NAME || 'my_site',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
})

db.query('SELECT 1', (err) => {
  if (err) {
    console.error('Error conectando a MySQL:', err)
    return
  }

  console.log('Conexión a MySQL funcionando')
})


// ============================================
// OBTENER TODOS LOS USUARIOS
// ============================================

app.get('/api/usuarios', (req, res) => {
  const query = `
    SELECT 
      id,
      name AS nombre,
      address AS email,
      phone AS telefono,
      occupation AS ocupacion
    FROM users
    ORDER BY id DESC
  `

  db.query(query, (err, results) => {
    if (err) {
      console.error(err)
      return res.status(500).json({
        error: 'Error al obtener los usuarios'
      })
    }

    res.json(results)
  })
})


// ============================================
// OBTENER UN USUARIO
// ============================================

app.get('/api/usuarios/:id', (req, res) => {
  const { id } = req.params

  const query = `
    SELECT 
      id,
      name AS nombre,
      address AS email,
      phone AS telefono,
      occupation AS ocupacion
    FROM users
    WHERE id = ?
  `

  db.query(query, [id], (err, results) => {
    if (err) {
      console.error(err)
      return res.status(500).json({
        error: 'Error al obtener el usuario'
      })
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: 'Usuario no encontrado'
      })
    }

    res.json(results[0])
  })
})


// ============================================
// CREAR USUARIO
// ============================================

app.post('/api/usuarios', (req, res) => {
  const {
    nombre,
    email,
    telefono,
    ocupacion
  } = req.body

  if (!nombre || !email || !telefono || !ocupacion) {
    return res.status(400).json({
      error: 'Todos los campos son obligatorios'
    })
  }

  const query = `
    INSERT INTO users
      (name, address, phone, occupation)
    VALUES (?, ?, ?, ?)
  `

  db.query(
    query,
    [nombre, email, telefono, ocupacion],
    (err, result) => {
      if (err) {
        console.error(err)

        return res.status(500).json({
          error: 'Error al crear el usuario'
        })
      }

      res.status(201).json({
        message: 'Usuario creado correctamente',
        usuario: {
          id: result.insertId,
          nombre,
          email,
          telefono,
          ocupacion
        }
      })
    }
  )
})


// ============================================
// ACTUALIZAR USUARIO
// ============================================

app.put('/api/usuarios/:id', (req, res) => {
  const { id } = req.params

  const {
    nombre,
    email,
    telefono,
    ocupacion
  } = req.body

  const query = `
    UPDATE users
    SET
      name = ?,
      address = ?,
      phone = ?,
      occupation = ?
    WHERE id = ?
  `

  db.query(
    query,
    [nombre, email, telefono, ocupacion, id],
    (err, result) => {
      if (err) {
        console.error(err)

        return res.status(500).json({
          error: 'Error al actualizar el usuario'
        })
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: 'Usuario no encontrado'
        })
      }

      res.json({
        message: 'Usuario actualizado correctamente'
      })
    }
  )
})


// ============================================
// ELIMINAR USUARIO
// ============================================

app.delete('/api/usuarios/:id', (req, res) => {
  const { id } = req.params

  db.query(
    'DELETE FROM users WHERE id = ?',
    [id],
    (err, result) => {
      if (err) {
        console.error(err)

        return res.status(500).json({
          error: 'Error al eliminar el usuario'
        })
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: 'Usuario no encontrado'
        })
      }

      res.json({
        message: 'Usuario eliminado correctamente'
      })
    }
  )
})

dns.setDefaultResultOrder('ipv4first')
if (net.setDefaultAutoSelectFamily) {
  net.setDefaultAutoSelectFamily(false)
}


let transporter

dns.promises.lookup('smtp.gmail.com', { family: 4 }).then(({ address }) => {
  transporter = nodemailer.createTransport({
    host: address,
    port: 465,
    secure: true,
    tls: { servername: 'smtp.gmail.com' },
    auth: {
      user: process.env.GOOGLE_USER,
      pass: process.env.GOOGLE_PASSWORD
    }
  })
})


app.post('/api/usuarios/:id/enviar-correo', (req, res) => {
  const { id } = req.params

  db.query(
    'SELECT * FROM users WHERE id = ?',
    [id],
    (err, results) => {

      if (err) {
        return res.status(500).json({
          error: err.message
        })
      }

      if (results.length === 0) {
        return res.status(404).json({
          message: 'Usuario no encontrado'
        })
      }

      const usuario = results[0]

      const mailOptions = {
        from: 'ortizcrisoforo35@gmail.com',
        to: usuario.address,
        subject: `Información del usuario: ${usuario.name}`,
        html: `
          <h1>Datos del Usuario Registrado</h1>

          <p>
            <strong>ID:</strong>
            ${usuario.id}
          </p>

          <p>
            <strong>Nombre:</strong>
            ${usuario.name}
          </p>

          <p>
            <strong>Dirección:</strong>
            ${usuario.address}
          </p>

          <p>
            <strong>Teléfono:</strong>
            ${usuario.phone}
          </p>

          <p>
            <strong>Ocupación:</strong>
            ${usuario.occupation}
          </p>
        `
      }

      transporter.sendMail(
        mailOptions,
        (error, info) => {

          if (error) {
            return res.status(500).json({
              error: 'Error al enviar el correo: ' + error.message
            })
          }

          res.json({
            message: 'Correo enviado con éxito',
            info: info.response
          })
        }
      )
    }
  )
})




// ============================================
// SERVIDOR
// ============================================

const PORT = process.env.PORT || 3000

app.listen(PORT, '0.0.0.0', () => {
  console.log(
    'Servidor Node.js corriendo en http://localhost:' + PORT
  )
})
