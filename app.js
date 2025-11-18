const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const mysql = require('mysql2');
const expressLayouts = require('express-ejs-layouts');

const app = express();

// Configuraciones
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(expressLayouts);
app.set('layout', 'layout'); 

// Conexión con MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'hotel_db'
});

db.connect((err) => {
  if (err) {
    console.error('Error de conexión a la base de datos:', err);
  } else {
    console.log('✅ Conectado a la base de datos MySQL');
  }
});

// Ruta principal
app.get('/', (req, res) => {
  res.redirect('/registro');
});

// Formulario de registro
app.get('/registro', (req, res) => {
  res.render('registro');
});

// Procesar formulario y guardar en MySQL
app.post('/registro', (req, res) => {
  const { nombre, correo, telefono, documento } = req.body;

  const sql = 'INSERT INTO clientes (nombre, correo, telefono, documento) VALUES (?, ?, ?, ?)';
  db.query(sql, [nombre, correo, telefono, documento], (err, result) => {
    if (err) {
      console.error('Error al registrar el cliente:', err);
      res.send('Hubo un error al registrar el cliente');
    } else {
      const nuevoCliente = { id: result.insertId, nombre, correo, telefono, documento };
      res.render('exito', { cliente: nuevoCliente });
    }
  });
});

// Mostrar formulario de reserva
app.get('/reserva', (req, res) => {
  const sql = 'SELECT * FROM clientes';
  db.query(sql, (err, clientes) => {
    if (err) {
      console.error('Error al obtener clientes:', err);
      res.send('Error al cargar el formulario');
    } else {
      res.render('reserva', { clientes });
    }
  });
});

// Procesar reserva
app.post('/reservar', (req, res) => {
  const { cliente_id, tipo_habitacion, fecha_entrada, fecha_salida, personas } = req.body;

  const sql = 'INSERT INTO reservas (cliente_id, tipo_habitacion, fecha_entrada, fecha_salida, personas) VALUES (?, ?, ?, ?, ?)';
  db.query(sql, [cliente_id, tipo_habitacion, fecha_entrada, fecha_salida, personas], (err, result) => {
    if (err) {
      console.error('Error al guardar reserva:', err);
      res.send('Hubo un error al realizar la reserva');
    } else {
      res.redirect(`/confirmacion/${result.insertId}`);
    }
  });
});

// Página de confirmación
app.get('/confirmacion/:id', (req, res) => {
  const reservaId = req.params.id;
  const sql = `
    SELECT r.id, c.nombre, c.correo, c.telefono, c.documento, 
           r.tipo_habitacion, r.fecha_entrada, r.fecha_salida, r.personas
    FROM reservas r
    JOIN clientes c ON r.cliente_id = c.id
    WHERE r.id = ?`;

  db.query(sql, [reservaId], (err, results) => {
    if (err || results.length === 0) {
      console.error('Error al obtener la reserva:', err);
      res.send('Reserva no encontrada');
    } else {
      const reserva = results[0];
      res.render('confirmacion', { reserva });
    }
  });
});

// Panel admin
app.get('/admin/reservas', (req, res) => {
  const sql = `
    SELECT r.id, c.nombre AS cliente, c.correo, 
           r.tipo_habitacion, r.fecha_entrada AS entrada, 
           r.fecha_salida AS salida, r.personas
    FROM reservas r
    JOIN clientes c ON r.cliente_id = c.id
    ORDER BY r.id DESC;
  `;

  db.query(sql, (err, resultados) => {
    if (err) {
      console.error('Error al obtener reservas:', err);
      res.send('Error al cargar las reservas');
    } else {
      res.render('admin_reservas', { reservas: resultados });
    }
  });
});

// Eliminar
app.post('/admin/eliminar/:id', (req, res) => {
  const reservaId = req.params.id;
  const sql = 'DELETE FROM reservas WHERE id = ?';
  db.query(sql, [reservaId], (err) => {
    if (err) {
      console.error('Error al eliminar la reserva:', err);
      res.send('Error al cancelar la reserva');
    } else {
      res.redirect('/admin/reservas');
    }
  });
});

// Servidor
app.listen(3000, () => {
  console.log('Servidor iniciado en http://localhost:3000');
});
