// --- DEPENDENCIES ---
const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const mysql = require('mysql2/promise');
const multer = require('multer');
const path = require('path');
const bcrypt = require('bcrypt');
const cors = require('cors');
const session = require('express-session');
const nodemailer = require('nodemailer');

// --- APP SETUP ---
const app = express();
app.use(cors());
const server = http.createServer(app);
const io = socketio(server);
const upload = multer({ dest: 'uploads/' });

// --- MIDDLEWARE ---
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(cors({
  origin: "http://localhost:8080",   // replace with your frontend URL
  credentials: true                  // ✅ allow cookies
}));
app.use(session({
  secret: 'secret_key',
  resave: false,
  saveUninitialized: false,
  cookie: {httpOnly: true,
    secure: false,        // set true if using HTTPS
    sameSite: "lax",      // allow sending cookie on fetch
    maxAge: 10 * 60 * 1000 } // 10 min
}));

// --- MYSQL POOL ---
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'chat_db',
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0
});

// --- Nodemailer setup ---
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'jeffreyigot08@gmail.com', // replace with your Gmail
    pass: 'pkexqwyaxlunfquq'     // Gmail App Password
  }
});

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// --- REGISTER ---
app.post('/admin/register', async (req, res) => {
  try {
    const { fullname, username, email, password } = req.body;
    if (!fullname || !username || !email || !password)
      return res.status(400).json({ message: 'All fields required' });

    const [rows] = await pool.query(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );
    if (rows.length > 0) return res.status(400).json({ message: 'Username or email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO users (fullname, username, email, password) VALUES (?, ?, ?, ?)',
      [fullname, username, email, hashedPassword]
    );

    res.json({ message: 'Registration successful! You can now login.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// --- LOGIN (SEND OTP) ---
app.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password required' });

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(400).json({ message: 'Admin not found' });

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Incorrect password' });

    const otp = generateOTP();
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 mins
    await pool.query('UPDATE users SET otp_code = ?, otp_expiry = ? WHERE id = ?', [otp, expiry, user.id]);

    // ✅ store in session correctly
    req.session.tempAdminId = user.id;

    // ✅ send OTP to email
    await transporter.sendMail({
      from: '"Admin OTP" <your_email@gmail.com>',
      to: user.email,
      subject: 'Your OTP Code',
      text: `Your OTP code is: ${otp} (valid for 5 minutes)`
    });

    res.json({ message: 'OTP sent! Check your email.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// --- Verify OTP ---
app.post('/admin/verify-otp', async (req, res) => {
  const { otp_code } = req.body;

  if (!otp_code) {
    return res.status(400).json({ message: "OTP is required" });
  }

  // ✅ use correct session key
  if (!req.session.tempAdminId) {
    return res.status(400).json({ message: "Session expired, please login again" });
  }

  try {
    // ✅ use pool not db
    const [rows] = await pool.query(
      "SELECT id, otp_code, otp_expiry FROM users WHERE id = ?",
      [req.session.tempAdminId]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: "User not found" });
    }

    const user = rows[0];

    if (user.otp_code !== otp_code) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (new Date(user.otp_expiry) < new Date()) {
      return res.status(400).json({ message: "OTP expired" });
    }

    // ✅ Clear OTP
    await pool.query("UPDATE users SET otp_code = NULL, otp_expiry = NULL WHERE id = ?", [user.id]);

    // ✅ Promote session to logged in admin
    req.session.adminId = user.id;
    delete req.session.tempAdminId;

    return res.json({ message: "OTP verified successfully" });
  } catch (err) {
    console.error("OTP verification error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// --- Admin Stats (Unique Users) ---
app.get("/admin/stats", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        SUM(last_seen >= NOW() - INTERVAL 5 MINUTE) AS active,
        SUM(last_seen < NOW() - INTERVAL 5 MINUTE) AS inactive,
        COUNT(*) AS total
      FROM (
        SELECT username, age, location, MAX(timestamp) AS last_seen
        FROM messages
        GROUP BY username, age, location
      ) AS unique_users
    `);

    res.json({
      active: rows[0].active || 0,
      inactive: rows[0].inactive || 0,
      total: rows[0].total || 0
    });
  } catch (err) {
    console.error("Error fetching stats:", err);
    res.status(500).json({ message: "Error fetching stats" });
  }
});

// --- FETCH ROOMS ---
app.get("/admin/rooms", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT room AS name, COUNT(*) AS messageCount
      FROM messages
      GROUP BY room
      ORDER BY room ASC
    `);
    res.json(rows);
  } catch (err) {
    console.error("Error fetching rooms:", err);
    res.status(500).json({ message: "Error fetching rooms" });
  }
});

// --- FETCH USERS (Paginated Unique Users) ---
app.get('/admin/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Count total unique users
    const [countRows] = await pool.query(`
      SELECT COUNT(*) AS total
      FROM (
        SELECT username, age, location
        FROM messages
        GROUP BY username, age, location
      ) AS unique_users
    `);
    const totalUsers = countRows[0].total;
    const totalPages = Math.ceil(totalUsers / limit);

    // Fetch paginated unique users
    const [rows] = await pool.query(`
      SELECT username, age, location
      FROM messages
      GROUP BY username, age, location
      ORDER BY MAX(timestamp) DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    res.json({ users: rows, totalPages });
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Error fetching users' });
  }
});

// --- DASHBOARD ---
function isAdminLoggedIn(req, res, next){
  if(req.session.adminId) next();
  else res.redirect('/admin/index.html');
}
app.get('/admin/dashboard', isAdminLoggedIn, (req,res) => {
  res.sendFile(path.join(__dirname,'public','admin','Dashboard.html'));
});

app.get('/admin/logout', (req,res) => {
  req.session.destroy(() => res.redirect('/admin/index.html'));
});


// --- SERVE MAIN PAGE ---
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

// --- FILE UPLOAD ---
app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({ fileUrl: `/uploads/${req.file.filename}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// --- SOCKET.IO CHAT ---
const connectedUsers = {};

io.on('connection', (socket) => {
  console.log('New client connected');

  socket.on('join room', (room, userData) => {
    socket.join(room);
    connectedUsers[socket.id] = userData?.username || 'Unknown';
    console.log(`${connectedUsers[socket.id]} joined room: ${room}`);
  });

  socket.on('user joined', (userData) => {
    if (!userData.room) return;
    socket.to(userData.room).emit('system message', `${userData.username} joined the chat`);
  });

  socket.on('request chat history', async (room) => {
    try {
      const [rows] = await pool.query(
        'SELECT username, age, location, room, message, file, timestamp FROM messages WHERE room = ? ORDER BY timestamp DESC LIMIT 30',
        [room]
      );
      socket.emit('chat history', rows.reverse());
    } catch (err) {
      console.error('Error fetching chat history:', err);
    }
  });

  socket.on('chat message', async (data) => {
    const { username, age, location, room, message, file } = data;
    if (!room) return;

    try {
      const conn = await pool.getConnection();
      await conn.query(
        'INSERT INTO messages (username, age, location, room, message, file) VALUES (?, ?, ?, ?, ?, ?)',
        [username, age, location, room, message, file || null]
      );
      conn.release();

      io.to(room).emit('chat message', {
        username,
        age,
        location,
        room,
        message,
        file: file || null,
        timestamp: new Date()
      });
    } catch (err) {
      console.error('Error saving message:', err);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${connectedUsers[socket.id] || socket.id}`);
    delete connectedUsers[socket.id];
  });
});

// --- START SERVER ---
const PORT = 8080;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
