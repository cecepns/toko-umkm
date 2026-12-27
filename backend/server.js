const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads-ud-mahatani';
const UPLOAD_PATH = path.join(__dirname, UPLOAD_DIR);
const JWT_SECRET = process.env.JWT_SECRET || 'toko_umkm_secret_key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const MAX_ORDERS_LIMIT = 100;

const DEFAULT_EMAIL_CONFIG = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT || 465),
  secure: process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === 'true' : true,
  user: process.env.SMTP_USER || 'cecepns29@gmail.com',
  pass: process.env.SMTP_PASS || 'bxxq nvgg pese negt',
  senderName: process.env.SMTP_SENDER_NAME || 'LMS Bisnis',
  senderEmail: process.env.SMTP_SENDER_EMAIL || 'sampurdi@gmail.com',
};

const createMailTransporter = () =>
  nodemailer.createTransport({
    host: DEFAULT_EMAIL_CONFIG.host,
    port: DEFAULT_EMAIL_CONFIG.port,
    secure: DEFAULT_EMAIL_CONFIG.secure,
    auth: {
      user: DEFAULT_EMAIL_CONFIG.user,
      pass: String(DEFAULT_EMAIL_CONFIG.pass || '').replace(/\s+/g, ''),
    },
  });

const maskEmailAddress = (email) => {
  const str = String(email || '').trim();
  const [local, domain] = str.split('@');
  if (!local || !domain) return str;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${domain}`;
};

const buildPhoneVariants = (raw) => {
  const clean = String(raw || '').trim();
  const digits = clean.replace(/\D/g, '');
  const variants = new Set();
  if (clean) variants.add(clean);
  if (digits) {
    variants.add(digits);
    if (digits.startsWith('0')) {
      variants.add(`62${digits.slice(1)}`);
      variants.add(`+62${digits.slice(1)}`);
    } else if (digits.startsWith('62')) {
      variants.add(`0${digits.slice(2)}`);
      variants.add(`+${digits}`);
    }
  }
  return Array.from(variants);
};

const findUserByIdentifier = async (identifier) => {
  const raw = String(identifier || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const phoneVariants = buildPhoneVariants(raw);
  const placeholders = phoneVariants.map(() => '?').join(', ');
  const sql = phoneVariants.length
    ? `SELECT * FROM users WHERE LOWER(email) = ? OR phone IN (${placeholders}) LIMIT 1`
    : 'SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1';
  const [rows] = await pool.query(sql, [lower, ...phoneVariants]);
  return rows[0] || null;
};

if (!fs.existsSync(UPLOAD_PATH)) {
  fs.mkdirSync(UPLOAD_PATH, { recursive: true });
}

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : '*',
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(UPLOAD_PATH));

// Database Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'umkm_toko_online',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
});

// Multer Secure Upload Configuration
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_PATH);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .slice(0, 40);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeName}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const imageMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const videoMimes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg'];
  if (file.fieldname === 'video') {
    if (videoMimes.includes(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new Error('Format video harus berupa MP4, WEBM, MOV, atau OGG'), false);
  }
  if (file.fieldname === 'evidence') {
    if ([...imageMimes, ...videoMimes].includes(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new Error('Bukti harus berupa gambar (JPG/PNG/WEBP) atau video (MP4/WEBM)'), false);
  }
  if (imageMimes.includes(file.mimetype)) {
    return cb(null, true);
  }
  return cb(new Error('Format file harus berupa JPG, PNG, atau WEBP'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
});

const uploadProductMedia = upload.fields([
  { name: 'images', maxCount: 10 },
  { name: 'video', maxCount: 1 },
]);

// Helpers
const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

const buildPaginationResponse = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

const removeUploadedFile = (fileUrl) => {
  if (!fileUrl || fileUrl.startsWith('/uploads/samples/')) return;
  const relative = fileUrl.replace(/^\/uploads\//, '');
  const fullPath = path.join(UPLOAD_PATH, relative);
  if (fullPath.startsWith(UPLOAD_PATH) && fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
};

// Auth Middlewares
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Sesi login tidak valid atau kadaluarsa' });
  }
};

const optionalAuthenticateToken = (req, _res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return next();
  try {
    req.user = jwt.verify(token, JWT_SECRET);
  } catch {
    req.user = null;
  }
  return next();
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Akses ditolak. Khusus Admin.' });
  }
  return next();
};

const requireCourierOrAdmin = (req, res, next) => {
  if (!req.user || !['admin', 'courier'].includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak. Khusus Kurir atau Admin.' });
  }
  return next();
};

// Attach product images helper
const attachProductImages = async (products) => {
  if (!products.length) return [];
  const ids = products.map((p) => p.id);
  const placeholders = ids.map(() => '?').join(',');
  const [images] = await pool.query(
    `SELECT id, product_id, image_url, is_primary, sort_order
     FROM product_images
     WHERE product_id IN (${placeholders})
     ORDER BY is_primary DESC, sort_order ASC, id ASC`,
    ids
  );

  const imageMap = {};
  for (const img of images) {
    if (!imageMap[img.product_id]) imageMap[img.product_id] = [];
    imageMap[img.product_id].push(img);
  }

  return products.map((p) => {
    const imgs = imageMap[p.id] || [];
    return {
      ...p,
      price: Number(p.price),
      discount_price: p.discount_price !== null ? Number(p.discount_price) : null,
      images: imgs,
      primary_image: imgs.length > 0 ? imgs[0].image_url : null,
    };
  });
};

// ==========================================================
// Health Check
// ==========================================================
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, message: 'TOKO UMKM API is running', database: 'connected' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Database connection error', error: err.message });
  }
});

// ==========================================================
// Auth Routes
// ==========================================================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, phone, password, address } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Nama, email, dan password wajib diisi' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password minimal 6 karakter' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, phone, password_hash, role, address) VALUES (?, ?, ?, ?, ?, ?)',
      [String(name).trim(), cleanEmail, phone ? String(phone).trim() : null, passwordHash, 'buyer', address ? String(address).trim() : null]
    );

    const user = {
      id: result.insertId,
      name: String(name).trim(),
      email: cleanEmail,
      phone: phone ? String(phone).trim() : null,
      role: 'buyer',
      address: address ? String(address).trim() : null,
    };
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.status(201).json({ success: true, message: 'Registrasi berhasil', data: { token, user } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal mendaftar', error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const identifier = req.body.email || req.body.identifier;
    const { password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Email / No. WhatsApp dan password wajib diisi' });
    }

    const userRow = await findUserByIdentifier(identifier);
    if (!userRow) {
      return res.status(401).json({ success: false, message: 'Email / No. WhatsApp atau password salah' });
    }

    const valid = await bcrypt.compare(String(password), userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Email / No. WhatsApp atau password salah' });
    }

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      phone: userRow.phone,
      role: userRow.role,
      branch_name: userRow.branch_name || null,
      address: userRow.address,
    };
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.json({ success: true, message: 'Login berhasil', data: { token, user } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal login', error: err.message });
  }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier || !String(identifier).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Masukkan email atau nomor WhatsApp yang terdaftar',
      });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Akun dengan email atau nomor WhatsApp tersebut tidak ditemukan',
      });
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    await pool.query(
      'UPDATE users SET reset_code = ?, reset_expires_at = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id = ?',
      [otpCode, user.id]
    );

    let emailSent = false;
    let emailError = '';
    const hasEmail = Boolean(user.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email));

    if (hasEmail) {
      try {
        const transporter = createMailTransporter();
        await transporter.sendMail({
          from: `"${DEFAULT_EMAIL_CONFIG.senderName}" <${DEFAULT_EMAIL_CONFIG.senderEmail}>`,
          replyTo: DEFAULT_EMAIL_CONFIG.senderEmail,
          to: user.email,
          subject: 'Kode Reset Password Akun TOKO UMKM',
          html: `
            <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
              <h2 style="color:#00793a;margin:0 0 10px;">Reset Password TOKO UMKM</h2>
              <p style="color:#334155;font-size:14px;">Halo <strong>${user.name}</strong>,</p>
              <p style="color:#334155;font-size:14px;">Kami menerima permintaan reset password untuk akun Anda. Gunakan kode OTP berikut (berlaku 15 menit):</p>
              <div style="background:#ecfdf3;border:1px solid #a7f3c9;padding:14px;text-align:center;border-radius:10px;margin:16px 0;">
                <span style="font-size:28px;font-weight:800;letter-spacing:6px;color:#064e29;">${otpCode}</span>
              </div>
              <p style="color:#64748b;font-size:12px;">Jika Anda tidak meminta reset password, abaikan email ini atau hubungi Admin TOKO UMKM.</p>
            </div>
          `,
        });
        emailSent = true;
      } catch (mailErr) {
        emailError = mailErr.message;
      }
    }

    return res.json({
      success: true,
      message: emailSent
        ? `Kode OTP reset password berhasil dikirim ke ${maskEmailAddress(user.email)}`
        : 'Pengiriman email otomatis gagal atau email belum valid. Silakan hubungi Admin toko untuk reset password.',
      data: {
        emailSent,
        maskedEmail: hasEmail ? maskEmailAddress(user.email) : null,
        name: user.name,
        ...(emailError ? { fallbackAdmin: true } : {}),
      },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memproses lupa password',
      error: err.message,
    });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { identifier, code, new_password } = req.body;
    if (!identifier || !code || !new_password) {
      return res.status(400).json({
        success: false,
        message: 'Email/No. WA, kode OTP, dan password baru wajib diisi',
      });
    }
    if (String(new_password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal 6 karakter',
      });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Akun tidak ditemukan' });
    }

    if (
      !user.reset_code ||
      String(user.reset_code).trim() !== String(code).trim() ||
      !user.reset_expires_at ||
      new Date(user.reset_expires_at).getTime() < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Kode OTP tidak valid atau sudah kadaluarsa',
      });
    }

    const passwordHash = await bcrypt.hash(String(new_password), 10);
    await pool.query(
      'UPDATE users SET password_hash = ?, reset_code = NULL, reset_expires_at = NULL WHERE id = ?',
      [passwordHash, user.id]
    );

    return res.json({
      success: true,
      message: 'Password berhasil direset. Silakan masuk dengan password baru.',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mereset password',
      error: err.message,
    });
  }
});

app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, phone, role, branch_name, address, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat profil', error: err.message });
  }
});

app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { name, phone, address, password } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama wajib diisi' });
    }

    if (password && String(password).length > 0) {
      if (String(password).length < 6) {
        return res.status(400).json({ success: false, message: 'Password baru minimal 6 karakter' });
      }
      const passwordHash = await bcrypt.hash(String(password), 10);
      await pool.query(
        'UPDATE users SET name = ?, phone = ?, address = ?, password_hash = ? WHERE id = ?',
        [String(name).trim(), phone || null, address || null, passwordHash, req.user.id]
      );
    } else {
      await pool.query(
        'UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?',
        [String(name).trim(), phone || null, address || null, req.user.id]
      );
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, phone, role, address FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ success: true, message: 'Profil berhasil diperbarui', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui profil', error: err.message });
  }
});

// ==========================================================
// Categories Routes
// ==========================================================
app.get('/api/categories', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const activeOnly = req.query.active_only === 'true' || req.query.active_only === '1';
    const sortMap = {
      newest: 'c.created_at DESC',
      oldest: 'c.created_at ASC',
      name_asc: 'c.name ASC',
      name_desc: 'c.name DESC',
    };
    const orderBy = sortMap[req.query.sort] || 'c.id ASC';

    const where = [];
    const params = [];

    if (search) {
      where.push('(c.name LIKE ? OR c.description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (activeOnly) {
      where.push('c.is_active = 1');
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM categories c ${whereSql}`, params);
    const [rows] = await pool.query(
      `SELECT c.*,
        (SELECT COUNT(*) FROM sub_categories sc WHERE sc.category_id = c.id) AS sub_categories_count,
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS products_count
       FROM categories c
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat kategori', error: err.message });
  }
});

app.post('/api/categories', authenticateToken, requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, description, icon_name, has_membership, membership_fee, is_active } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi' });
    }

    const cleanName = String(name).trim();
    let slug = slugify(cleanName);
    const [dup] = await pool.query('SELECT id FROM categories WHERE slug = ?', [slug]);
    if (dup.length > 0) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const active = is_active === undefined ? 1 : Number(is_active) ? 1 : 0;
    const hasMembership = Number(has_membership) ? 1 : 0;
    const fee = hasMembership ? Math.max(0, Number(membership_fee || 20000)) : 0;

    const [result] = await pool.query(
      'INSERT INTO categories (name, slug, description, icon_name, image_url, has_membership, membership_fee, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [cleanName, slug, description ? String(description).trim() : null, icon_name || 'ShoppingBag', imageUrl, hasMembership, fee, active]
    );

    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Kategori berhasil ditambahkan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan kategori', error: err.message });
  }
});

app.put('/api/categories/:id', authenticateToken, requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan' });
    }

    const existing = existingRows[0];
    const { name, description, icon_name, has_membership, membership_fee, remove_image, is_active } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi' });
    }

    const cleanName = String(name).trim();
    let slug = slugify(cleanName);
    const [dup] = await pool.query('SELECT id FROM categories WHERE slug = ? AND id != ?', [slug, id]);
    if (dup.length > 0) slug = `${slug}-${id}`;

    let imageUrl = existing.image_url;
    if (req.file) {
      removeUploadedFile(existing.image_url);
      imageUrl = `/uploads/${req.file.filename}`;
    } else if (remove_image === '1' || remove_image === 'true') {
      removeUploadedFile(existing.image_url);
      imageUrl = null;
    }

    const active = is_active === undefined ? existing.is_active : Number(is_active) ? 1 : 0;
    const hasMembership =
      has_membership === undefined ? existing.has_membership : Number(has_membership) ? 1 : 0;
    const fee = hasMembership
      ? Math.max(0, Number(membership_fee !== undefined ? membership_fee : existing.membership_fee || 20000))
      : 0;

    await pool.query(
      'UPDATE categories SET name = ?, slug = ?, description = ?, icon_name = ?, image_url = ?, has_membership = ?, membership_fee = ?, is_active = ? WHERE id = ?',
      [
        cleanName,
        slug,
        description !== undefined ? description : existing.description,
        icon_name || existing.icon_name,
        imageUrl,
        hasMembership,
        fee,
        active,
        id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Kategori berhasil diperbarui', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui kategori', error: err.message });
  }
});

app.delete('/api/categories/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [prodCheck] = await pool.query('SELECT COUNT(*) AS total FROM products WHERE category_id = ?', [id]);
    if (prodCheck[0].total > 0) {
      return res.status(400).json({
        success: false,
        message: 'Kategori masih digunakan oleh produk. Pindahkan atau hapus produk terlebih dahulu.',
      });
    }

    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan' });
    }

    removeUploadedFile(rows[0].image_url);
    await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Kategori berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus kategori', error: err.message });
  }
});

// ==========================================================
// Sub-Categories Routes
// ==========================================================
app.get('/api/sub-categories', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const categoryId = req.query.category_id ? Number(req.query.category_id) : null;
    const activeOnly = req.query.active_only === 'true' || req.query.active_only === '1';

    const sortMap = {
      newest: 'sc.created_at DESC',
      oldest: 'sc.created_at ASC',
      name_asc: 'sc.name ASC',
      name_desc: 'sc.name DESC',
    };
    const orderBy = sortMap[req.query.sort] || 'sc.id ASC';

    const where = [];
    const params = [];

    if (search) {
      where.push('(sc.name LIKE ? OR sc.description LIKE ? OR c.name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (categoryId) {
      where.push('sc.category_id = ?');
      params.push(categoryId);
    }
    if (activeOnly) {
      where.push('sc.is_active = 1');
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM sub_categories sc LEFT JOIN categories c ON sc.category_id = c.id ${whereSql}`,
      params
    );
    const [rows] = await pool.query(
      `SELECT sc.*, c.name AS category_name,
        (SELECT COUNT(*) FROM products p WHERE p.sub_category_id = sc.id) AS products_count
       FROM sub_categories sc
       LEFT JOIN categories c ON sc.category_id = c.id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat sub kategori', error: err.message });
  }
});

app.post('/api/sub-categories', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { category_id, name, description, is_active } = req.body;
    if (!category_id || !name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Kategori induk dan nama sub kategori wajib diisi' });
    }

    const cleanName = String(name).trim();
    let slug = slugify(cleanName);
    const [dup] = await pool.query('SELECT id FROM sub_categories WHERE slug = ?', [slug]);
    if (dup.length > 0) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const active = is_active === undefined ? 1 : Number(is_active) ? 1 : 0;

    const [result] = await pool.query(
      'INSERT INTO sub_categories (category_id, name, slug, description, is_active) VALUES (?, ?, ?, ?, ?)',
      [Number(category_id), cleanName, slug, description ? String(description).trim() : null, active]
    );

    const [rows] = await pool.query(
      'SELECT sc.*, c.name AS category_name FROM sub_categories sc LEFT JOIN categories c ON sc.category_id = c.id WHERE sc.id = ?',
      [result.insertId]
    );
    res.status(201).json({ success: true, message: 'Sub kategori berhasil ditambahkan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan sub kategori', error: err.message });
  }
});

app.put('/api/sub-categories/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query('SELECT * FROM sub_categories WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Sub kategori tidak ditemukan' });
    }
    const existing = existingRows[0];

    const { category_id, name, description, is_active } = req.body;
    if (!category_id || !name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Kategori induk dan nama sub kategori wajib diisi' });
    }

    const cleanName = String(name).trim();
    let slug = slugify(cleanName);
    const [dup] = await pool.query('SELECT id FROM sub_categories WHERE slug = ? AND id != ?', [slug, id]);
    if (dup.length > 0) slug = `${slug}-${id}`;

    const active = is_active === undefined ? existing.is_active : Number(is_active) ? 1 : 0;

    await pool.query(
      'UPDATE sub_categories SET category_id = ?, name = ?, slug = ?, description = ?, is_active = ? WHERE id = ?',
      [Number(category_id), cleanName, slug, description !== undefined ? description : existing.description, active, id]
    );

    const [rows] = await pool.query(
      'SELECT sc.*, c.name AS category_name FROM sub_categories sc LEFT JOIN categories c ON sc.category_id = c.id WHERE sc.id = ?',
      [id]
    );
    res.json({ success: true, message: 'Sub kategori berhasil diperbarui', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui sub kategori', error: err.message });
  }
});

app.delete('/api/sub-categories/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT id FROM sub_categories WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Sub kategori tidak ditemukan' });
    }
    await pool.query('DELETE FROM sub_categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Sub kategori berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus sub kategori', error: err.message });
  }
});

// ==========================================================
// Products Routes (Multiple Images Support)
// ==========================================================
app.get('/api/products', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const categoryId = req.query.category_id ? Number(req.query.category_id) : null;
    const subCategoryId = req.query.sub_category_id ? Number(req.query.sub_category_id) : null;
    const featured = req.query.featured === 'true' || req.query.featured === '1';
    const activeOnly = req.query.active_only === 'true' || req.query.active_only === '1';

    const sortMap = {
      newest: 'p.created_at DESC',
      bestseller: 'p.sold_count DESC, p.created_at DESC',
      price_asc: 'COALESCE(p.discount_price, p.price) ASC',
      price_desc: 'COALESCE(p.discount_price, p.price) DESC',
      name_asc: 'p.name ASC',
    };
    const orderBy = sortMap[req.query.sort] || 'p.created_at DESC';

    const where = [];
    const params = [];

    if (search) {
      where.push('(p.name LIKE ? OR p.sku LIKE ? OR c.name LIKE ? OR sc.name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (categoryId) {
      where.push('p.category_id = ?');
      params.push(categoryId);
    }
    if (subCategoryId) {
      where.push('p.sub_category_id = ?');
      params.push(subCategoryId);
    }
    if (featured) {
      where.push('p.is_featured = 1');
    }
    if (activeOnly) {
      where.push('p.is_active = 1');
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN sub_categories sc ON p.sub_category_id = sc.id
       ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              c.has_membership AS category_has_membership, c.membership_fee AS category_membership_fee,
              sc.name AS sub_category_name,
              COALESCE((SELECT ROUND(AVG(pr.rating), 1) FROM product_reviews pr WHERE pr.product_id = p.id), 0) AS avg_rating,
              (SELECT COUNT(*) FROM product_reviews pr WHERE pr.product_id = p.id) AS review_count
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN sub_categories sc ON p.sub_category_id = sc.id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const enriched = (await attachProductImages(rows)).map((p) => ({
      ...p,
      avg_rating: Number(p.avg_rating || 0),
      review_count: Number(p.review_count || 0),
    }));

    res.json({
      success: true,
      data: enriched,
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat produk', error: err.message });
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const isNumeric = /^\d+$/.test(id);
    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              c.has_membership AS category_has_membership, c.membership_fee AS category_membership_fee,
              sc.name AS sub_category_name,
              COALESCE((SELECT ROUND(AVG(pr.rating), 1) FROM product_reviews pr WHERE pr.product_id = p.id), 0) AS avg_rating,
              (SELECT COUNT(*) FROM product_reviews pr WHERE pr.product_id = p.id) AS review_count
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN sub_categories sc ON p.sub_category_id = sc.id
       WHERE ${isNumeric ? 'p.id = ?' : 'p.slug = ?'}`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
    }

    const [enriched] = await attachProductImages(rows);
    enriched.avg_rating = Number(enriched.avg_rating || 0);
    enriched.review_count = Number(enriched.review_count || 0);
    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat detail produk', error: err.message });
  }
});

app.get('/api/products/:id/reviews', async (req, res) => {
  try {
    const { id } = req.params;
    const { page, limit, offset } = parsePagination(req.query);
    const [[summary]] = await pool.query(
      'SELECT COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating, COUNT(*) AS total FROM product_reviews WHERE product_id = ?',
      [Number(id)]
    );
    const [rows] = await pool.query(
      `SELECT pr.*, u.name AS user_name
       FROM product_reviews pr
       LEFT JOIN users u ON pr.user_id = u.id
       WHERE pr.product_id = ?
       ORDER BY pr.created_at DESC
       LIMIT ? OFFSET ?`,
      [Number(id), limit, offset]
    );
    res.json({
      success: true,
      data: rows,
      summary: {
        average_rating: Number(summary.average_rating || 0),
        total: Number(summary.total || 0),
      },
      pagination: buildPaginationResponse(page, limit, summary.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat ulasan produk', error: err.message });
  }
});

app.post('/api/products', authenticateToken, requireAdmin, uploadProductMedia, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const {
      category_id,
      sub_category_id,
      name,
      sku,
      price,
      discount_price,
      stock,
      unit,
      weight_gram,
      description,
      is_featured,
      is_active,
      primary_index,
    } = req.body;

    if (!category_id || !name || !price) {
      return res.status(400).json({ success: false, message: 'Kategori, nama produk, dan harga wajib diisi' });
    }

    const cleanName = String(name).trim();
    let slug = slugify(cleanName);
    const [dup] = await conn.query('SELECT id FROM products WHERE slug = ?', [slug]);
    if (dup.length > 0) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const videoFile = req.files?.video?.[0];
    const videoUrl = videoFile ? `/uploads/${videoFile.filename}` : null;

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO products
       (category_id, sub_category_id, name, slug, sku, price, discount_price, stock, unit, weight_gram, video_url, description, is_featured, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(category_id),
        sub_category_id ? Number(sub_category_id) : null,
        cleanName,
        slug,
        sku ? String(sku).trim() : null,
        Number(price),
        discount_price && Number(discount_price) > 0 ? Number(discount_price) : null,
        Number(stock || 0),
        unit ? String(unit).trim() : 'Pcs',
        Number(weight_gram || 500),
        videoUrl,
        description || null,
        Number(is_featured) ? 1 : 0,
        is_active === undefined ? 1 : Number(is_active) ? 1 : 0,
      ]
    );

    const productId = result.insertId;
    const files = req.files?.images || [];
    const primaryIdx = Math.max(0, parseInt(primary_index, 10) || 0);

    for (let i = 0; i < files.length; i += 1) {
      const imageUrl = `/uploads/${files[i].filename}`;
      const isPrimary = i === primaryIdx ? 1 : 0;
      await conn.query(
        'INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)',
        [productId, imageUrl, isPrimary, i]
      );
    }

    await conn.commit();

    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category_name, sc.name AS sub_category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN sub_categories sc ON p.sub_category_id = sc.id
       WHERE p.id = ?`,
      [productId]
    );
    const [enriched] = await attachProductImages(rows);

    res.status(201).json({ success: true, message: 'Produk berhasil ditambahkan', data: enriched });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: 'Gagal menambahkan produk', error: err.message });
  } finally {
    conn.release();
  }
});

app.put('/api/products/:id', authenticateToken, requireAdmin, uploadProductMedia, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const [existingRows] = await conn.query('SELECT * FROM products WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
    }
    const existing = existingRows[0];

    const {
      category_id,
      sub_category_id,
      name,
      sku,
      price,
      discount_price,
      stock,
      unit,
      weight_gram,
      description,
      is_featured,
      is_active,
      deleted_image_ids,
      primary_image_id,
      remove_video,
    } = req.body;

    if (!category_id || !name || !price) {
      return res.status(400).json({ success: false, message: 'Kategori, nama produk, dan harga wajib diisi' });
    }

    const cleanName = String(name).trim();
    let slug = slugify(cleanName);
    const [dup] = await conn.query('SELECT id FROM products WHERE slug = ? AND id != ?', [slug, id]);
    if (dup.length > 0) slug = `${slug}-${id}`;

    const videoFile = req.files?.video?.[0];
    let videoUrl = existing.video_url;
    if (videoFile) {
      removeUploadedFile(existing.video_url);
      videoUrl = `/uploads/${videoFile.filename}`;
    } else if (remove_video === '1' || remove_video === 'true') {
      removeUploadedFile(existing.video_url);
      videoUrl = null;
    }

    await conn.beginTransaction();

    await conn.query(
      `UPDATE products SET
       category_id = ?, sub_category_id = ?, name = ?, slug = ?, sku = ?,
       price = ?, discount_price = ?, stock = ?, unit = ?, weight_gram = ?, video_url = ?,
       description = ?, is_featured = ?, is_active = ?
       WHERE id = ?`,
      [
        Number(category_id),
        sub_category_id ? Number(sub_category_id) : null,
        cleanName,
        slug,
        sku ? String(sku).trim() : null,
        Number(price),
        discount_price && Number(discount_price) > 0 ? Number(discount_price) : null,
        Number(stock ?? existing.stock),
        unit ? String(unit).trim() : existing.unit,
        Number(weight_gram ?? existing.weight_gram),
        videoUrl,
        description !== undefined ? description : existing.description,
        is_featured !== undefined ? (Number(is_featured) ? 1 : 0) : existing.is_featured,
        is_active !== undefined ? (Number(is_active) ? 1 : 0) : existing.is_active,
        id,
      ]
    );

    // Delete removed images
    if (deleted_image_ids) {
      let parsedIds = [];
      try {
        parsedIds = Array.isArray(deleted_image_ids) ? deleted_image_ids : JSON.parse(deleted_image_ids);
      } catch {
        parsedIds = String(deleted_image_ids).split(',').map((v) => Number(v.trim())).filter(Boolean);
      }
      if (parsedIds.length > 0) {
        const placeholders = parsedIds.map(() => '?').join(',');
        const [toDelete] = await conn.query(
          `SELECT id, image_url FROM product_images WHERE product_id = ? AND id IN (${placeholders})`,
          [id, ...parsedIds]
        );
        for (const img of toDelete) {
          removeUploadedFile(img.image_url);
        }
        await conn.query(
          `DELETE FROM product_images WHERE product_id = ? AND id IN (${placeholders})`,
          [id, ...parsedIds]
        );
      }
    }

    // Add newly uploaded images
    const files = req.files?.images || [];
    const [[maxSort]] = await conn.query(
      'SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM product_images WHERE product_id = ?',
      [id]
    );
    let nextOrder = Number(maxSort.max_order) + 1;

    for (let i = 0; i < files.length; i += 1) {
      const imageUrl = `/uploads/${files[i].filename}`;
      await conn.query(
        'INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, 0, ?)',
        [id, imageUrl, nextOrder + i]
      );
    }

    // Update primary image
    if (primary_image_id) {
      await conn.query('UPDATE product_images SET is_primary = 0 WHERE product_id = ?', [id]);
      await conn.query('UPDATE product_images SET is_primary = 1 WHERE id = ? AND product_id = ?', [
        Number(primary_image_id),
        id,
      ]);
    } else {
      const [hasPrimary] = await conn.query(
        'SELECT id FROM product_images WHERE product_id = ? AND is_primary = 1',
        [id]
      );
      if (hasPrimary.length === 0) {
        await conn.query(
          'UPDATE product_images SET is_primary = 1 WHERE product_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1',
          [id]
        );
      }
    }

    await conn.commit();

    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category_name, sc.name AS sub_category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN sub_categories sc ON p.sub_category_id = sc.id
       WHERE p.id = ?`,
      [id]
    );
    const [enriched] = await attachProductImages(rows);

    res.json({ success: true, message: 'Produk berhasil diperbarui', data: enriched });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: 'Gagal memperbarui produk', error: err.message });
  } finally {
    conn.release();
  }
});

app.delete('/api/products/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT id, video_url FROM products WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
    }
    const [imgs] = await pool.query('SELECT image_url FROM product_images WHERE product_id = ?', [id]);
    for (const img of imgs) {
      removeUploadedFile(img.image_url);
    }
    removeUploadedFile(rows[0].video_url);
    await pool.query('DELETE FROM products WHERE id = ?', [id]);
    res.json({ success: true, message: 'Produk berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus produk', error: err.message });
  }
});

// ==========================================================
// Payment Accounts Routes (Bank Transfer & QRIS Upload)
// ==========================================================
app.get('/api/payment-accounts', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const type = req.query.type ? String(req.query.type).trim() : '';
    const activeOnly = req.query.active_only === 'true' || req.query.active_only === '1';

    const sortMap = {
      newest: 'created_at DESC',
      oldest: 'created_at ASC',
      name_asc: 'bank_name ASC',
    };
    const orderBy = sortMap[req.query.sort] || 'id ASC';

    const where = [];
    const params = [];

    if (search) {
      where.push('(bank_name LIKE ? OR account_number LIKE ? OR account_holder LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (type) {
      where.push('type = ?');
      params.push(type);
    }
    if (activeOnly) {
      where.push('is_active = 1');
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM payment_accounts ${whereSql}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM payment_accounts ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat rekening pembayaran', error: err.message });
  }
});

app.post('/api/payment-accounts', authenticateToken, requireAdmin, upload.single('qris_image'), async (req, res) => {
  try {
    const { type, bank_name, account_number, account_holder, notes, is_active } = req.body;
    const payType = type === 'qris' ? 'qris' : 'bank_transfer';

    if (!bank_name || !String(bank_name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama bank atau QRIS wajib diisi' });
    }
    if (payType === 'bank_transfer' && (!account_number || !account_holder)) {
      return res.status(400).json({ success: false, message: 'Nomor rekening dan nama pemilik wajib diisi' });
    }
    if (payType === 'qris' && !req.file) {
      return res.status(400).json({ success: false, message: 'Gambar QRIS wajib diunggah untuk metode QRIS' });
    }

    const qrisImageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const active = is_active === undefined ? 1 : Number(is_active) ? 1 : 0;

    const [result] = await pool.query(
      `INSERT INTO payment_accounts (type, bank_name, account_number, account_holder, qris_image_url, notes, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        payType,
        String(bank_name).trim(),
        account_number ? String(account_number).trim() : null,
        account_holder ? String(account_holder).trim() : null,
        qrisImageUrl,
        notes ? String(notes).trim() : null,
        active,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM payment_accounts WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Rekening pembayaran berhasil ditambahkan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan rekening pembayaran', error: err.message });
  }
});

app.put('/api/payment-accounts/:id', authenticateToken, requireAdmin, upload.single('qris_image'), async (req, res) => {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query('SELECT * FROM payment_accounts WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Rekening pembayaran tidak ditemukan' });
    }
    const existing = existingRows[0];

    const { type, bank_name, account_number, account_holder, notes, is_active } = req.body;
    const payType = type ? (type === 'qris' ? 'qris' : 'bank_transfer') : existing.type;

    if (!bank_name || !String(bank_name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama bank atau QRIS wajib diisi' });
    }

    let qrisImageUrl = existing.qris_image_url;
    if (req.file) {
      removeUploadedFile(existing.qris_image_url);
      qrisImageUrl = `/uploads/${req.file.filename}`;
    }

    if (payType === 'qris' && !qrisImageUrl) {
      return res.status(400).json({ success: false, message: 'Gambar QRIS wajib diunggah untuk metode QRIS' });
    }

    const active = is_active === undefined ? existing.is_active : Number(is_active) ? 1 : 0;

    await pool.query(
      `UPDATE payment_accounts
       SET type = ?, bank_name = ?, account_number = ?, account_holder = ?, qris_image_url = ?, notes = ?, is_active = ?
       WHERE id = ?`,
      [
        payType,
        String(bank_name).trim(),
        account_number !== undefined ? account_number : existing.account_number,
        account_holder !== undefined ? account_holder : existing.account_holder,
        qrisImageUrl,
        notes !== undefined ? notes : existing.notes,
        active,
        id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM payment_accounts WHERE id = ?', [id]);
    res.json({ success: true, message: 'Rekening pembayaran berhasil diperbarui', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui rekening pembayaran', error: err.message });
  }
});

app.delete('/api/payment-accounts/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM payment_accounts WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Rekening pembayaran tidak ditemukan' });
    }
    removeUploadedFile(rows[0].qris_image_url);
    await pool.query('DELETE FROM payment_accounts WHERE id = ?', [id]);
    res.json({ success: true, message: 'Rekening pembayaran berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus rekening pembayaran', error: err.message });
  }
});

// ==========================================================
// Orders Helpers & Routes
// ==========================================================
const ORDER_TRACKING_DEFAULTS = {
  pending: { title: 'Pesanan Dibuat', description: 'Menunggu pembayaran dari pembeli.' },
  waiting_verification: { title: 'Menunggu Verifikasi', description: 'Bukti pembayaran telah diunggah dan menunggu konfirmasi admin.' },
  paid: { title: 'Pembayaran Dikonfirmasi', description: 'Pembayaran telah diterima oleh toko.' },
  processing: { title: 'Sedang Diproses', description: 'Pesanan sedang disiapkan dan dikemas oleh tim toko.' },
  ready_to_ship: { title: 'Siap Dikirim (Scan Muat)', description: 'Paket sudah discan dan siap dibawa kurir / armada pengiriman.' },
  shipped: { title: 'Sedang Diperjalanan', description: 'Paket sedang dalam perjalanan menuju alamat tujuan.' },
  delivered: { title: 'Sampai di Tujuan', description: 'Paket sudah discan tiba dan diterima di lokasi tujuan.' },
  completed: { title: 'Pesanan Selesai', description: 'Transaksi selesai. Terima kasih telah berbelanja di TOKO UMKM.' },
  cancelled: { title: 'Pesanan Dibatalkan', description: 'Pesanan dibatalkan.' },
};

const attachOrdersDetails = async (orders) => {
  if (!orders.length) return [];
  const orderIds = orders.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(',');

  const [items] = await pool.query(
    `SELECT oi.*, pr.id AS review_id, pr.rating AS review_rating, pr.comment AS review_comment, pr.photo_url AS review_photo_url
     FROM order_items oi
     LEFT JOIN product_reviews pr ON pr.order_id = oi.order_id AND pr.product_id = oi.product_id
     WHERE oi.order_id IN (${placeholders})`,
    orderIds
  );

  const [logs] = await pool.query(
    `SELECT * FROM order_tracking_logs
     WHERE order_id IN (${placeholders})
     ORDER BY created_at ASC, id ASC`,
    orderIds
  );

  const itemMap = {};
  for (const item of items) {
    if (!itemMap[item.order_id]) itemMap[item.order_id] = [];
    itemMap[item.order_id].push({
      ...item,
      price: Number(item.price),
      subtotal: Number(item.subtotal),
      review_rating: item.review_rating ? Number(item.review_rating) : null,
    });
  }

  const logMap = {};
  for (const log of logs) {
    if (!logMap[log.order_id]) logMap[log.order_id] = [];
    logMap[log.order_id].push(log);
  }

  return orders.map((o) => ({
    ...o,
    subtotal: Number(o.subtotal),
    shipping_cost: Number(o.shipping_cost),
    cod_fee: Number(o.cod_fee || 0),
    total_amount: Number(o.total_amount),
    items: itemMap[o.id] || [],
    tracking_logs: logMap[o.id] || [],
  }));
};

app.get('/api/orders/checkout-meta', authenticateToken, async (req, res) => {
  try {
    const [[orderCountRow]] = await pool.query(
      "SELECT COUNT(*) AS total FROM orders WHERE user_id = ? AND status != 'cancelled'",
      [req.user.id]
    );
    const [activeMemberships] = await pool.query(
      "SELECT id, member_code, expires_at FROM memberships WHERE user_id = ? AND status = 'active' AND (expires_at IS NULL OR expires_at > NOW()) LIMIT 1",
      [req.user.id]
    );
    const [settingsRows] = await pool.query(
      'SELECT default_shipping_cost, free_shipping_min, gercep_fresh_min, cod_admin_fee FROM store_settings WHERE id = 1'
    );
    const s = settingsRows[0] || {};
    res.json({
      success: true,
      data: {
        is_first_order: Number(orderCountRow.total || 0) === 0,
        has_active_membership: activeMemberships.length > 0,
        active_membership: activeMemberships[0] || null,
        default_shipping_cost: Number(s.default_shipping_cost ?? 15000),
        free_shipping_min: Number(s.free_shipping_min ?? 100000),
        gercep_fresh_min: Number(s.gercep_fresh_min ?? 30000),
        cod_admin_fee: Number(s.cod_admin_fee ?? 5000),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat info pengiriman', error: err.message });
  }
});

const findOrderByCode = async (rawCode) => {
  const raw = String(rawCode || '').trim();
  if (!raw) return null;

  const [exactRows] = await pool.query(
    `SELECT o.*, u.name AS buyer_name, u.email AS buyer_email
     FROM orders o
     LEFT JOIN users u ON o.user_id = u.id
     WHERE LOWER(o.order_code) = LOWER(?) OR LOWER(o.tracking_number) = LOWER(?)
     LIMIT 1`,
    [raw, raw]
  );
  if (exactRows.length > 0) return exactRows[0];

  const compact = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (compact.length < 6) return null;

  const [normRows] = await pool.query(
    `SELECT o.*, u.name AS buyer_name, u.email AS buyer_email
     FROM orders o
     LEFT JOIN users u ON o.user_id = u.id
     WHERE UPPER(REPLACE(COALESCE(o.tracking_number, ''), '-', '')) = ?
        OR UPPER(REPLACE(COALESCE(o.order_code, ''), '-', '')) = ?
        OR UPPER(REPLACE(REPLACE(COALESCE(o.tracking_number, ''), 'RESI-', ''), '-', '')) = ?
        OR UPPER(REPLACE(REPLACE(COALESCE(o.order_code, ''), 'UMKM-', ''), '-', '')) = ?
     ORDER BY o.id DESC
     LIMIT 1`,
    [compact, compact, compact, compact]
  );
  return normRows[0] || null;
};

app.get('/api/orders/by-code/:code', authenticateToken, async (req, res) => {
  try {
    const order = await findOrderByCode(req.params.code);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan / Resi tidak ditemukan' });
    }
    if (!['admin', 'courier'].includes(req.user.role) && order.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }
    const [enriched] = await attachOrdersDetails([order]);
    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal melacak resi', error: err.message });
  }
});

app.get('/api/orders', authenticateToken, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const status = req.query.status ? String(req.query.status).trim() : '';

    const sortMap = {
      newest: 'o.created_at DESC',
      oldest: 'o.created_at ASC',
      total_desc: 'o.total_amount DESC',
    };
    const orderBy = sortMap[req.query.sort] || 'o.created_at DESC';

    const where = [];
    const params = [];

    if (req.user.role !== 'admin') {
      where.push('o.user_id = ?');
      params.push(req.user.id);
    }
    if (search) {
      where.push('(o.order_code LIKE ? OR o.tracking_number LIKE ? OR o.recipient_name LIKE ? OR o.recipient_phone LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      where.push('o.status = ?');
      params.push(status);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM orders o ${whereSql}`, params);

    const [orders] = await pool.query(
      `SELECT o.*, u.name AS buyer_name, u.email AS buyer_email
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const enriched = await attachOrdersDetails(orders);

    res.json({
      success: true,
      data: enriched,
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat pesanan', error: err.message });
  }
});

app.get('/api/orders/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      `SELECT o.*, u.name AS buyer_name, u.email AS buyer_email
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    const order = rows[0];
    if (!['admin', 'courier'].includes(req.user.role) && order.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    const [enriched] = await attachOrdersDetails([order]);
    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat detail pesanan', error: err.message });
  }
});

app.post('/api/orders', authenticateToken, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const {
      payment_account_id,
      shipping_method = 'custom_shipping',
      recipient_name,
      recipient_phone,
      shipping_address,
      notes,
      items,
    } = req.body;

    const allowedShippingMethods = ['cod', 'custom_shipping', 'member_free'];
    const shipMethod = allowedShippingMethods.includes(shipping_method)
      ? shipping_method
      : 'custom_shipping';

    if (!recipient_name || !recipient_phone || !shipping_address) {
      return res.status(400).json({ success: false, message: 'Data penerima dan alamat pengiriman wajib diisi' });
    }
    if (shipMethod !== 'cod' && !payment_account_id) {
      return res.status(400).json({ success: false, message: 'Metode pembayaran wajib dipilih' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Keranjang belanja kosong' });
    }

    let payAccount = null;
    if (shipMethod !== 'cod') {
      const [payRows] = await conn.query('SELECT * FROM payment_accounts WHERE id = ? AND is_active = 1', [
        Number(payment_account_id),
      ]);
      if (payRows.length === 0) {
        return res.status(400).json({ success: false, message: 'Metode pembayaran tidak valid atau nonaktif' });
      }
      payAccount = payRows[0];
    }

    const [[orderCountRow]] = await conn.query(
      "SELECT COUNT(*) AS total FROM orders WHERE user_id = ? AND status != 'cancelled'",
      [req.user.id]
    );
    const isFirstOrder = Number(orderCountRow.total || 0) === 0;

    const [activeMemberships] = await conn.query(
      "SELECT id FROM memberships WHERE user_id = ? AND status = 'active' AND (expires_at IS NULL OR expires_at > NOW()) LIMIT 1",
      [req.user.id]
    );
    const hasActiveMembership = activeMemberships.length > 0;

    if (shipMethod === 'member_free' && !hasActiveMembership) {
      return res.status(400).json({
        success: false,
        message: 'Gratis ongkir khusus untuk member Buah & Sayur aktif. Silakan gabung member terlebih dahulu.',
      });
    }

    const [settingsRows] = await conn.query(
      'SELECT default_shipping_cost, free_shipping_min, gercep_fresh_min, cod_admin_fee FROM store_settings WHERE id = 1'
    );
    const s = settingsRows[0] || {};
    const defaultShippingCost = Number(s.default_shipping_cost ?? 15000);
    const freeShippingMin = Number(s.free_shipping_min ?? 100000);
    const gercepFreshMin = Number(s.gercep_fresh_min ?? 30000);
    const codAdminFee = Number(s.cod_admin_fee ?? 5000);

    await conn.beginTransaction();

    let subtotal = 0;
    let gercepFreshSubtotal = 0;
    let otherSubtotal = 0;
    const preparedItems = [];

    for (const item of items) {
      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      const [prodRows] = await conn.query(
        `SELECT p.*, c.slug AS category_slug, c.name AS category_name, c.has_membership AS category_has_membership
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE p.id = ? FOR UPDATE`,
        [Number(item.product_id)]
      );
      if (prodRows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ success: false, message: `Produk ID ${item.product_id} tidak ditemukan` });
      }
      const prod = prodRows[0];
      if (prod.stock < qty) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          message: `Stok "${prod.name}" tidak mencukupi (tersedia: ${prod.stock})`,
        });
      }

      const [imgRows] = await conn.query(
        'SELECT image_url FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC LIMIT 1',
        [prod.id]
      );
      const unitPrice = prod.discount_price !== null && Number(prod.discount_price) > 0
        ? Number(prod.discount_price)
        : Number(prod.price);
      const lineSubtotal = unitPrice * qty;
      subtotal += lineSubtotal;

      const isGercepFresh =
        Boolean(prod.category_has_membership) ||
        prod.category_slug === 'buah-sayur' ||
        /buah.*sayur/i.test(prod.category_name || '');

      if (isGercepFresh) {
        gercepFreshSubtotal += lineSubtotal;
      } else {
        otherSubtotal += lineSubtotal;
      }

      preparedItems.push({
        product_id: prod.id,
        product_name: prod.name,
        product_image: imgRows.length > 0 ? imgRows[0].image_url : null,
        unit: prod.unit,
        price: unitPrice,
        quantity: qty,
        subtotal: lineSubtotal,
      });

      await conn.query('UPDATE products SET stock = stock - ?, sold_count = sold_count + ? WHERE id = ?', [
        qty,
        qty,
        prod.id,
      ]);
    }

    if (gercepFreshSubtotal > 0 && gercepFreshSubtotal < gercepFreshMin) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Minimal belanja produk Gercep Fresh (Buah & Sayur) adalah Rp ${gercepFreshMin.toLocaleString('id-ID')}`,
      });
    }

    const codFee = shipMethod === 'cod' ? codAdminFee : 0;
    let shippingCost = defaultShippingCost;

    if (shipMethod === 'member_free') {
      shippingCost = 0;
    } else if (hasActiveMembership && gercepFreshSubtotal > 0 && otherSubtotal === 0) {
      shippingCost = 0;
    } else if (otherSubtotal >= freeShippingMin && (gercepFreshSubtotal === 0 || hasActiveMembership)) {
      shippingCost = 0;
    } else if (isFirstOrder && gercepFreshSubtotal === 0) {
      shippingCost = 0;
    }

    const totalAmount = subtotal + shippingCost + codFee;
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand3 = Math.floor(100 + Math.random() * 900);
    const orderCode = `UMKM-${datePart}-${rand3}`;
    const trackingNumber = `RESI-${datePart}-${Math.floor(1000 + Math.random() * 9000)}`;

    const courierNameMap = {
      cod: 'COD Tim Toko Sendiri',
      custom_shipping: 'Kurir Toko / Ekspedisi',
      member_free: 'Gratis Ongkir Member',
    };
    const initialStatus = shipMethod === 'cod' ? 'processing' : 'pending';

    const [orderResult] = await conn.query(
      `INSERT INTO orders
       (order_code, tracking_number, user_id, payment_account_id, payment_type, payment_bank_name, payment_account_number,
        payment_account_holder, payment_qris_image_url, shipping_method, courier_name, recipient_name, recipient_phone,
        shipping_address, notes, subtotal, shipping_cost, cod_fee, total_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderCode,
        trackingNumber,
        req.user.id,
        payAccount ? payAccount.id : null,
        payAccount ? payAccount.type : 'cod',
        payAccount ? payAccount.bank_name : 'COD (Bayar di Tempat)',
        payAccount ? payAccount.account_number : null,
        payAccount ? payAccount.account_holder : null,
        payAccount ? payAccount.qris_image_url : null,
        shipMethod,
        courierNameMap[shipMethod],
        String(recipient_name).trim(),
        String(recipient_phone).trim(),
        String(shipping_address).trim(),
        notes ? String(notes).trim() : null,
        subtotal,
        shippingCost,
        codFee,
        totalAmount,
        initialStatus,
      ]
    );

    const orderId = orderResult.insertId;
    for (const pi of preparedItems) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, product_name, product_image, unit, price, quantity, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, pi.product_id, pi.product_name, pi.product_image, pi.unit, pi.price, pi.quantity, pi.subtotal]
      );
    }

    const logMeta = ORDER_TRACKING_DEFAULTS[initialStatus];
    await conn.query(
      `INSERT INTO order_tracking_logs (order_id, status, title, description, location, scanned_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        initialStatus,
        logMeta.title,
        shipMethod === 'cod'
          ? 'Pesanan COD diterima dan sedang disiapkan oleh tim toko.'
          : logMeta.description,
        'TOKO UMKM Sliyeg',
        req.user.id,
      ]
    );

    // Otomatis hapus order terlama jika total order melebihi MAX_ORDERS_LIMIT (100)
    const [[orderTotalRow]] = await conn.query('SELECT COUNT(*) AS total FROM orders');
    const excessCount = Number(orderTotalRow.total || 0) - MAX_ORDERS_LIMIT;
    const prunedProofUrls = [];
    if (excessCount > 0) {
      const [oldestOrders] = await conn.query(
        'SELECT id, payment_proof_url FROM orders ORDER BY created_at ASC, id ASC LIMIT ?',
        [excessCount]
      );
      if (oldestOrders.length > 0) {
        const oldestIds = oldestOrders.map((o) => o.id);
        oldestOrders.forEach((o) => {
          if (o.payment_proof_url) prunedProofUrls.push(o.payment_proof_url);
        });
        await conn.query('DELETE FROM orders WHERE id IN (?)', [oldestIds]);
      }
    }

    await conn.commit();
    prunedProofUrls.forEach(removeUploadedFile);

    const [createdRows] = await pool.query('SELECT * FROM orders WHERE id = ?', [orderId]);
    const [enriched] = await attachOrdersDetails(createdRows);
    res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat',
      data: enriched,
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: 'Gagal membuat pesanan', error: err.message });
  } finally {
    conn.release();
  }
});

app.post(
  '/api/orders/:id/payment-proof',
  authenticateToken,
  upload.single('payment_proof'),
  async (req, res) => {
    try {
      const { id } = req.params;
      const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
      }
      const order = rows[0];
      if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Akses ditolak' });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'File bukti pembayaran wajib diunggah' });
      }

      removeUploadedFile(order.payment_proof_url);
      const proofUrl = `/uploads/${req.file.filename}`;
      const nextStatus = order.status === 'pending' ? 'waiting_verification' : order.status;

      await pool.query('UPDATE orders SET payment_proof_url = ?, status = ? WHERE id = ?', [
        proofUrl,
        nextStatus,
        id,
      ]);

      if (order.status === 'pending') {
        const logMeta = ORDER_TRACKING_DEFAULTS.waiting_verification;
        await pool.query(
          'INSERT INTO order_tracking_logs (order_id, status, title, description, scanned_by) VALUES (?, ?, ?, ?, ?)',
          [id, 'waiting_verification', logMeta.title, logMeta.description, req.user.id]
        );
      }

      const [updated] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
      const [enriched] = await attachOrdersDetails(updated);
      res.json({ success: true, message: 'Bukti pembayaran berhasil diunggah', data: enriched });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Gagal mengunggah bukti pembayaran', error: err.message });
    }
  }
);

app.patch('/api/orders/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, tracking_number, courier_name, shipping_cost, scan_location, scan_note } = req.body;
    const allowed = [
      'pending',
      'waiting_verification',
      'paid',
      'processing',
      'ready_to_ship',
      'shipped',
      'delivered',
      'completed',
      'cancelled',
    ];
    if (status && !allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status pesanan tidak valid' });
    }

    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    const existing = rows[0];

    const nextStatus = status || existing.status;
    const nextTracking =
      tracking_number !== undefined
        ? tracking_number && String(tracking_number).trim()
          ? String(tracking_number).trim()
          : existing.tracking_number
        : existing.tracking_number;
    const nextCourier =
      courier_name !== undefined
        ? courier_name && String(courier_name).trim()
          ? String(courier_name).trim()
          : existing.courier_name
        : existing.courier_name;
    const nextShippingCost =
      shipping_cost !== undefined && shipping_cost !== ''
        ? Math.max(0, Number(shipping_cost))
        : Number(existing.shipping_cost);
    const nextTotalAmount =
      Number(existing.subtotal) + nextShippingCost + Number(existing.cod_fee || 0);

    await pool.query(
      `UPDATE orders
       SET status = ?, tracking_number = ?, courier_name = ?, shipping_cost = ?, total_amount = ?
       WHERE id = ?`,
      [nextStatus, nextTracking, nextCourier, nextShippingCost, nextTotalAmount, id]
    );

    if (nextStatus !== existing.status || scan_note || scan_location) {
      const logMeta = ORDER_TRACKING_DEFAULTS[nextStatus] || {
        title: `Status: ${nextStatus}`,
        description: '',
      };
      await pool.query(
        `INSERT INTO order_tracking_logs (order_id, status, title, description, location, scanned_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          id,
          nextStatus,
          logMeta.title,
          scan_note && String(scan_note).trim() ? String(scan_note).trim() : logMeta.description,
          scan_location && String(scan_location).trim() ? String(scan_location).trim() : 'TOKO UMKM Sliyeg',
          req.user.id,
        ]
      );
    }

    const [updated] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    const [enriched] = await attachOrdersDetails(updated);
    res.json({ success: true, message: 'Status & pelacakan pesanan diperbarui', data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui status pesanan', error: err.message });
  }
});

app.delete('/api/orders/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT id, payment_proof_url FROM orders WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    const proofUrl = rows[0].payment_proof_url;
    await pool.query('DELETE FROM orders WHERE id = ?', [id]);
    removeUploadedFile(proofUrl);
    res.json({ success: true, message: 'Pesanan berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus pesanan', error: err.message });
  }
});

app.post('/api/orders/bulk-delete', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { ids, delete_all } = req.body || {};

    let rowsToDelete = [];
    if (delete_all) {
      const [rows] = await pool.query('SELECT id, payment_proof_url FROM orders');
      rowsToDelete = rows;
      if (rowsToDelete.length > 0) {
        await pool.query('DELETE FROM orders');
      }
    } else if (Array.isArray(ids) && ids.length > 0) {
      const cleanIds = ids.map((n) => parseInt(n, 10)).filter((n) => !Number.isNaN(n) && n > 0);
      if (cleanIds.length === 0) {
        return res.status(400).json({ success: false, message: 'Pilih minimal 1 pesanan yang valid' });
      }
      const [rows] = await pool.query(
        'SELECT id, payment_proof_url FROM orders WHERE id IN (?)',
        [cleanIds]
      );
      rowsToDelete = rows;
      if (rowsToDelete.length > 0) {
        await pool.query('DELETE FROM orders WHERE id IN (?)', [cleanIds]);
      }
    } else {
      return res.status(400).json({ success: false, message: 'Tentukan pesanan yang akan dihapus' });
    }

    rowsToDelete.forEach((r) => removeUploadedFile(r.payment_proof_url));
    res.json({
      success: true,
      message: `${rowsToDelete.length} pesanan berhasil dihapus`,
      data: { deletedCount: rowsToDelete.length },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus pesanan', error: err.message });
  }
});

// ==========================================================
// Product Reviews Routes (Rating, Comment & Photo)
// ==========================================================
app.post('/api/reviews', authenticateToken, upload.single('photo'), async (req, res) => {
  try {
    const { order_id, product_id, rating, comment } = req.body;
    const star = parseInt(rating, 10);
    if (!order_id || !product_id || Number.isNaN(star) || star < 1 || star > 5) {
      return res.status(400).json({ success: false, message: 'Order, produk, dan rating 1-5 bintang wajib diisi' });
    }

    const [orderRows] = await pool.query('SELECT * FROM orders WHERE id = ?', [Number(order_id)]);
    if (orderRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    const order = orderRows[0];
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }
    if (!['delivered', 'completed'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: 'Ulasan hanya dapat diberikan setelah pesanan sampai / selesai',
      });
    }

    const [itemRows] = await pool.query(
      'SELECT id FROM order_items WHERE order_id = ? AND product_id = ?',
      [Number(order_id), Number(product_id)]
    );
    if (itemRows.length === 0) {
      return res.status(400).json({ success: false, message: 'Produk tidak ada pada pesanan ini' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM product_reviews WHERE order_id = ? AND product_id = ?',
      [Number(order_id), Number(product_id)]
    );
    if (existing.length > 0) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(409).json({ success: false, message: 'Anda sudah memberikan ulasan untuk produk ini' });
    }

    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const [result] = await pool.query(
      `INSERT INTO product_reviews (order_id, product_id, user_id, rating, comment, photo_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        Number(order_id),
        Number(product_id),
        req.user.id,
        star,
        comment && String(comment).trim() ? String(comment).trim() : null,
        photoUrl,
      ]
    );

    const [created] = await pool.query(
      `SELECT pr.*, u.name AS user_name
       FROM product_reviews pr
       LEFT JOIN users u ON pr.user_id = u.id
       WHERE pr.id = ?`,
      [result.insertId]
    );
    res.status(201).json({ success: true, message: 'Terima kasih atas ulasan Anda!', data: created[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal mengirim ulasan', error: err.message });
  }
});

// ==========================================================
// Order Returns / Refunds Routes (Retur & Pengembalian Dana)
// ==========================================================
app.get('/api/returns', authenticateToken, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const status = req.query.status ? String(req.query.status).trim() : '';

    const where = [];
    const params = [];

    if (req.user.role !== 'admin') {
      where.push('r.user_id = ?');
      params.push(req.user.id);
    }
    if (search) {
      where.push('(r.return_code LIKE ? OR o.order_code LIKE ? OR r.reason LIKE ? OR u.name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      where.push('r.status = ?');
      params.push(status);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM order_returns r
       LEFT JOIN orders o ON r.order_id = o.id
       LEFT JOIN users u ON r.user_id = u.id
       ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT r.*, o.order_code, o.total_amount AS order_total, u.name AS buyer_name, u.phone AS buyer_phone
       FROM order_returns r
       LEFT JOIN orders o ON r.order_id = o.id
       LEFT JOIN users u ON r.user_id = u.id
       ${whereSql}
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows.map((r) => ({
        ...r,
        refund_amount: Number(r.refund_amount),
        order_total: Number(r.order_total || 0),
      })),
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data retur', error: err.message });
  }
});

app.post('/api/returns', authenticateToken, upload.single('evidence'), async (req, res) => {
  try {
    const { order_id, reason, description, refund_amount, refund_method } = req.body;
    if (!order_id || !reason || !String(reason).trim()) {
      return res.status(400).json({ success: false, message: 'Pesanan dan alasan retur wajib diisi' });
    }

    const [orderRows] = await pool.query('SELECT * FROM orders WHERE id = ?', [Number(order_id)]);
    if (orderRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    const order = orderRows[0];
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    const [existing] = await pool.query(
      "SELECT id FROM order_returns WHERE order_id = ? AND status IN ('pending', 'approved')",
      [Number(order_id)]
    );
    if (existing.length > 0) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(409).json({
        success: false,
        message: 'Pengajuan retur untuk pesanan ini sedang diproses',
      });
    }

    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const returnCode = `RTR-${datePart}-${Math.floor(100 + Math.random() * 900)}`;
    const evidenceUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const requestedRefund =
      refund_amount && Number(refund_amount) > 0
        ? Math.min(Number(order.total_amount), Number(refund_amount))
        : Number(order.total_amount);

    const [result] = await pool.query(
      `INSERT INTO order_returns
       (return_code, order_id, user_id, reason, description, refund_amount, refund_method, evidence_url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        returnCode,
        Number(order_id),
        req.user.id,
        String(reason).trim(),
        description ? String(description).trim() : null,
        requestedRefund,
        refund_method ? String(refund_method).trim() : null,
        evidenceUrl,
      ]
    );

    const [created] = await pool.query('SELECT * FROM order_returns WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Pengajuan retur & pengembalian dana berhasil dikirim',
      data: { ...created[0], refund_amount: Number(created[0].refund_amount) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal mengajukan retur', error: err.message });
  }
});

app.patch('/api/returns/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, admin_notes } = req.body;
    const allowed = ['pending', 'approved', 'refunded', 'rejected'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status retur tidak valid' });
    }
    const [rows] = await pool.query('SELECT id FROM order_returns WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Data retur tidak ditemukan' });
    }
    await pool.query(
      'UPDATE order_returns SET status = ?, admin_notes = COALESCE(?, admin_notes) WHERE id = ?',
      [status, admin_notes !== undefined ? admin_notes : null, id]
    );
    const [updated] = await pool.query('SELECT * FROM order_returns WHERE id = ?', [id]);
    res.json({
      success: true,
      message: 'Status pengajuan retur diperbarui',
      data: { ...updated[0], refund_amount: Number(updated[0].refund_amount) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui status retur', error: err.message });
  }
});

// ==========================================================
// Admin Dashboard Stats
// ==========================================================
app.get('/api/admin/stats', authenticateToken, requireAdmin, async (_req, res) => {
  try {
    const [[prodCount]] = await pool.query('SELECT COUNT(*) AS total FROM products');
    const [[catCount]] = await pool.query('SELECT COUNT(*) AS total FROM categories');
    const [[subCatCount]] = await pool.query('SELECT COUNT(*) AS total FROM sub_categories');
    const [[orderCount]] = await pool.query('SELECT COUNT(*) AS total FROM orders');
    const [[pendingCount]] = await pool.query(
      "SELECT COUNT(*) AS total FROM orders WHERE status IN ('pending', 'waiting_verification')"
    );
    const [[revenueRow]] = await pool.query(
      "SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE status IN ('paid', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'completed')"
    );
    const [[memberCount]] = await pool.query('SELECT COUNT(*) AS total FROM memberships');
    const [[pendingMemberCount]] = await pool.query(
      "SELECT COUNT(*) AS total FROM memberships WHERE status = 'pending'"
    );
    const [[pendingReturnCount]] = await pool.query(
      "SELECT COUNT(*) AS total FROM order_returns WHERE status = 'pending'"
    );
    const [recentOrdersRaw] = await pool.query(
      'SELECT o.* FROM orders o ORDER BY o.created_at DESC LIMIT 5'
    );
    const recentOrders = await attachOrdersDetails(recentOrdersRaw);

    res.json({
      success: true,
      data: {
        total_products: prodCount.total,
        total_categories: catCount.total,
        total_sub_categories: subCatCount.total,
        total_orders: orderCount.total,
        pending_orders: pendingCount.total,
        total_revenue: Number(revenueRow.total),
        total_memberships: memberCount.total,
        pending_memberships: pendingMemberCount.total,
        pending_returns: pendingReturnCount.total,
        recent_orders: recentOrders,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat statistik', error: err.message });
  }
});

// ==========================================================
// Admin Customer Database & Password Reset Routes
// ==========================================================
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const memberFilter = req.query.member_status ? String(req.query.member_status).trim() : '';
    const roleFilter = req.query.role ? String(req.query.role).trim() : 'buyer';

    const baseJoinSql = `
      FROM users u
      LEFT JOIN (
        SELECT m1.*
        FROM memberships m1
        INNER JOIN (
          SELECT user_id, MAX(id) AS max_id
          FROM memberships
          WHERE user_id IS NOT NULL
          GROUP BY user_id
        ) lm ON lm.max_id = m1.id
      ) m ON m.user_id = u.id
      LEFT JOIN (
        SELECT user_id, COUNT(*) AS orders_count
        FROM orders
        GROUP BY user_id
      ) oc ON oc.user_id = u.id
    `;

    const where = [];
    const params = [];

    if (roleFilter && roleFilter !== 'all') {
      where.push('u.role = ?');
      params.push(roleFilter);
    }

    if (search) {
      where.push('(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR u.address LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const activeCond = "(m.status = 'active' AND (m.expires_at IS NULL OR m.expires_at > NOW()))";
    if (memberFilter === 'member') {
      where.push(activeCond);
    } else if (memberFilter === 'non_member') {
      where.push(`NOT ${activeCond}`);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total ${baseJoinSql} ${whereSql}`, params);

    const [[summaryRow]] = await pool.query(
      `SELECT
         COUNT(*) AS total_buyers,
         SUM(CASE WHEN ${activeCond} THEN 1 ELSE 0 END) AS active_members,
         SUM(CASE WHEN NOT ${activeCond} THEN 1 ELSE 0 END) AS non_members
       ${baseJoinSql}
       WHERE u.role = 'buyer'`
    );

    const [rows] = await pool.query(
      `SELECT
         u.id, u.name, u.email, u.phone, u.role, u.address, u.created_at,
         m.status AS membership_raw_status,
         m.member_code,
         m.ktp_name,
         m.nik,
         m.expires_at AS membership_expires_at,
         CASE WHEN ${activeCond} THEN 1 ELSE 0 END AS is_active_member,
         COALESCE(oc.orders_count, 0) AS orders_count
       ${baseJoinSql}
       ${whereSql}
       ORDER BY u.created_at DESC, u.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows.map((r) => ({
        ...r,
        is_active_member: Boolean(r.is_active_member),
        orders_count: Number(r.orders_count || 0),
      })),
      summary: {
        total_buyers: Number(summaryRow?.total_buyers || 0),
        active_members: Number(summaryRow?.active_members || 0),
        non_members: Number(summaryRow?.non_members || 0),
      },
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data pelanggan', error: err.message });
  }
});

app.post('/api/admin/users/:id/reset-password', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { new_password } = req.body || {};
    if (!new_password || String(new_password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal 6 karakter',
      });
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, phone, role FROM users WHERE id = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Akun pelanggan tidak ditemukan' });
    }

    const passwordHash = await bcrypt.hash(String(new_password), 10);
    await pool.query(
      'UPDATE users SET password_hash = ?, reset_code = NULL, reset_expires_at = NULL WHERE id = ?',
      [passwordHash, id]
    );

    res.json({
      success: true,
      message: `Password untuk ${rows[0].name} berhasil direset`,
      data: rows[0],
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal mereset password akun', error: err.message });
  }
});

// ==========================================================
// Memberships Routes (Member Buah & Sayur Rp 20.000/bulan)
// ==========================================================
const maskName = (name) => {
  const parts = String(name || '').trim().split(/\s+/);
  return parts
    .map((p) => (p.length <= 2 ? p : `${p.slice(0, 2)}${'*'.repeat(Math.min(4, p.length - 2))}`))
    .join(' ');
};

app.get('/api/memberships/check', async (req, res) => {
  try {
    const nik = String(req.query.nik || '').replace(/\D/g, '');
    if (!/^\d{16}$/.test(nik)) {
      return res.status(400).json({ success: false, message: 'NIK KTP harus 16 digit angka' });
    }
    const [rows] = await pool.query(
      `SELECT m.id, m.member_code, m.ktp_name, m.payment_method, m.monthly_fee, m.status, m.started_at, m.expires_at, m.created_at,
              c.name AS category_name
       FROM memberships m
       LEFT JOIN categories c ON m.category_id = c.id
       WHERE m.nik = ?`,
      [nik]
    );
    if (rows.length === 0) {
      return res.json({ success: true, data: null });
    }
    const row = rows[0];
    res.json({
      success: true,
      data: {
        member_code: row.member_code,
        masked_name: maskName(row.ktp_name),
        category_name: row.category_name || 'Buah & Sayur',
        payment_method: row.payment_method,
        monthly_fee: Number(row.monthly_fee),
        status: row.status,
        started_at: row.started_at,
        expires_at: row.expires_at,
        created_at: row.created_at,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memeriksa status member', error: err.message });
  }
});

app.get('/api/memberships/my', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, c.name AS category_name, pa.bank_name AS store_bank_name
       FROM memberships m
       LEFT JOIN categories c ON m.category_id = c.id
       LEFT JOIN payment_accounts pa ON m.payment_account_id = pa.id
       WHERE m.user_id = ?
       ORDER BY m.created_at DESC`,
      [req.user.id]
    );
    res.json({
      success: true,
      data: rows.map((r) => ({ ...r, monthly_fee: Number(r.monthly_fee) })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat keanggotaan Anda', error: err.message });
  }
});

app.get('/api/memberships', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const status = req.query.status ? String(req.query.status).trim() : '';
    const paymentMethod = req.query.payment_method ? String(req.query.payment_method).trim() : '';

    const sortMap = {
      newest: 'm.created_at DESC',
      oldest: 'm.created_at ASC',
      name_asc: 'm.ktp_name ASC',
    };
    const orderBy = sortMap[req.query.sort] || 'm.created_at DESC';

    const where = [];
    const params = [];

    if (search) {
      where.push('(m.ktp_name LIKE ? OR m.nik LIKE ? OR m.member_code LIKE ? OR m.phone LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      where.push('m.status = ?');
      params.push(status);
    }
    if (paymentMethod) {
      where.push('m.payment_method = ?');
      params.push(paymentMethod);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM memberships m ${whereSql}`, params);

    const [rows] = await pool.query(
      `SELECT m.*, c.name AS category_name, u.email AS user_email, pa.bank_name AS store_bank_name
       FROM memberships m
       LEFT JOIN categories c ON m.category_id = c.id
       LEFT JOIN users u ON m.user_id = u.id
       LEFT JOIN payment_accounts pa ON m.payment_account_id = pa.id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows.map((r) => ({ ...r, monthly_fee: Number(r.monthly_fee) })),
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data member', error: err.message });
  }
});

app.post('/api/memberships', optionalAuthenticateToken, upload.single('payment_proof'), async (req, res) => {
  try {
    const {
      category_id,
      ktp_name,
      nik,
      phone,
      payment_method,
      atm_bank_name,
      atm_account_number,
      payment_account_id,
      notes,
    } = req.body;

    const cleanName = String(ktp_name || '').trim();
    const cleanNik = String(nik || '').replace(/\D/g, '');
    const cleanPhone = String(phone || '').trim();
    const payMethod = payment_method === 'potongan_atm' ? 'potongan_atm' : 'potongan_manual';

    if (cleanName.length < 3) {
      return res.status(400).json({ success: false, message: 'Nama lengkap sesuai KTP wajib diisi (minimal 3 karakter)' });
    }
    if (!/^\d{16}$/.test(cleanNik)) {
      return res.status(400).json({ success: false, message: 'Nomor Induk KTP (NIK) wajib tepat 16 digit angka' });
    }
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 8) {
      return res.status(400).json({ success: false, message: 'Nomor WhatsApp / HP yang aktif wajib diisi' });
    }

    if (payMethod === 'potongan_atm') {
      if (!atm_bank_name || !String(atm_bank_name).trim() || !atm_account_number || !String(atm_account_number).trim()) {
        return res.status(400).json({
          success: false,
          message: 'Nama bank dan nomor rekening/kartu ATM wajib diisi untuk potongan langsung ATM',
        });
      }
    }

    const [settingsFeeRows] = await pool.query('SELECT membership_fee FROM store_settings WHERE id = 1');
    let monthlyFee = Number(settingsFeeRows[0]?.membership_fee ?? 20000);
    let resolvedCategoryId = category_id ? Number(category_id) : null;
    if (resolvedCategoryId) {
      const [catRows] = await pool.query('SELECT id, membership_fee FROM categories WHERE id = ?', [resolvedCategoryId]);
      if (catRows.length > 0 && Number(catRows[0].membership_fee) > 0 && !settingsFeeRows[0]?.membership_fee) {
        monthlyFee = Number(catRows[0].membership_fee);
      } else if (catRows.length === 0) {
        resolvedCategoryId = null;
      }
    }

    const proofUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const [existingRows] = await pool.query('SELECT * FROM memberships WHERE nik = ?', [cleanNik]);

    if (existingRows.length > 0) {
      const existing = existingRows[0];
      if (existing.status === 'pending' || existing.status === 'active') {
        if (req.file) removeUploadedFile(proofUrl);
        return res.status(409).json({
          success: false,
          message: `NIK ${cleanNik} sudah terdaftar sebagai member (${existing.status === 'active' ? 'Aktif' : 'Menunggu Verifikasi'}). Satu NIK hanya berlaku untuk 1 pendaftaran.`,
        });
      }

      if (proofUrl) removeUploadedFile(existing.payment_proof_url);
      await pool.query(
        `UPDATE memberships
         SET user_id = ?, category_id = ?, ktp_name = ?, phone = ?, payment_method = ?,
             atm_bank_name = ?, atm_account_number = ?, payment_account_id = ?,
             payment_proof_url = COALESCE(?, payment_proof_url), monthly_fee = ?,
             status = 'pending', notes = ?, started_at = NULL, expires_at = NULL
         WHERE id = ?`,
        [
          req.user?.id || existing.user_id || null,
          resolvedCategoryId,
          cleanName,
          cleanPhone,
          payMethod,
          payMethod === 'potongan_atm' ? String(atm_bank_name).trim() : null,
          payMethod === 'potongan_atm' ? String(atm_account_number).trim() : null,
          payMethod === 'potongan_manual' && payment_account_id ? Number(payment_account_id) : null,
          proofUrl,
          monthlyFee,
          notes ? String(notes).trim() : null,
          existing.id,
        ]
      );
      const [updatedRows] = await pool.query('SELECT * FROM memberships WHERE id = ?', [existing.id]);
      return res.status(201).json({
        success: true,
        message: 'Pendaftaran ulang member berhasil dikirim dan menunggu verifikasi admin',
        data: { ...updatedRows[0], monthly_fee: Number(updatedRows[0].monthly_fee) },
      });
    }

    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const memberCode = `MBR-${datePart}-${Math.floor(100 + Math.random() * 900)}`;

    const [result] = await pool.query(
      `INSERT INTO memberships
       (member_code, user_id, category_id, ktp_name, nik, phone, payment_method,
        atm_bank_name, atm_account_number, payment_account_id, payment_proof_url, monthly_fee, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [
        memberCode,
        req.user?.id || null,
        resolvedCategoryId,
        cleanName,
        cleanNik,
        cleanPhone,
        payMethod,
        payMethod === 'potongan_atm' ? String(atm_bank_name).trim() : null,
        payMethod === 'potongan_atm' ? String(atm_account_number).trim() : null,
        payMethod === 'potongan_manual' && payment_account_id ? Number(payment_account_id) : null,
        proofUrl,
        monthlyFee,
        notes ? String(notes).trim() : null,
      ]
    );

    const [createdRows] = await pool.query('SELECT * FROM memberships WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Pendaftaran member berhasil dikirim! Admin akan memverifikasi data Anda.',
      data: { ...createdRows[0], monthly_fee: Number(createdRows[0].monthly_fee) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal mendaftar member', error: err.message });
  }
});

app.patch('/api/memberships/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const allowed = ['pending', 'active', 'expired', 'rejected'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status keanggotaan tidak valid' });
    }

    const [rows] = await pool.query('SELECT * FROM memberships WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Data member tidak ditemukan' });
    }

    if (status === 'active') {
      await pool.query(
        `UPDATE memberships
         SET status = ?, notes = COALESCE(?, notes),
             started_at = COALESCE(started_at, NOW()),
             expires_at = DATE_ADD(NOW(), INTERVAL 1 MONTH)
         WHERE id = ?`,
        [status, notes !== undefined ? notes : null, id]
      );
    } else {
      await pool.query(
        'UPDATE memberships SET status = ?, notes = COALESCE(?, notes) WHERE id = ?',
        [status, notes !== undefined ? notes : null, id]
      );
    }

    const [updated] = await pool.query('SELECT * FROM memberships WHERE id = ?', [id]);
    res.json({
      success: true,
      message: 'Status keanggotaan diperbarui',
      data: { ...updated[0], monthly_fee: Number(updated[0].monthly_fee) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui status member', error: err.message });
  }
});

app.delete('/api/memberships/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM memberships WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Data member tidak ditemukan' });
    }
    removeUploadedFile(rows[0].payment_proof_url);
    await pool.query('DELETE FROM memberships WHERE id = ?', [id]);
    res.json({ success: true, message: 'Data member berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus data member', error: err.message });
  }
});

// ==========================================================
// Banners Routes
// ==========================================================
app.get('/api/banners', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const activeOnly = req.query.active_only === 'true' || req.query.active_only === '1';

    const sortMap = {
      order_asc: 'sort_order ASC, id DESC',
      newest: 'created_at DESC',
      oldest: 'created_at ASC',
    };
    const orderBy = sortMap[req.query.sort] || 'sort_order ASC, id DESC';

    const where = [];
    const params = [];

    if (search) {
      where.push('(title LIKE ? OR subtitle LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (activeOnly) {
      where.push('is_active = 1');
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM banners ${whereSql}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM banners ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat banner', error: err.message });
  }
});

app.post('/api/banners', authenticateToken, requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { title, subtitle, link_url, sort_order, is_active } = req.body;
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Gambar banner wajib diunggah' });
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    const active = is_active === undefined ? 1 : Number(is_active) ? 1 : 0;

    const [result] = await pool.query(
      'INSERT INTO banners (title, subtitle, image_url, link_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [
        title && String(title).trim() ? String(title).trim() : null,
        subtitle && String(subtitle).trim() ? String(subtitle).trim() : null,
        imageUrl,
        link_url && String(link_url).trim() ? String(link_url).trim() : null,
        Number(sort_order || 0),
        active,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM banners WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Banner berhasil ditambahkan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan banner', error: err.message });
  }
});

app.put('/api/banners/:id', authenticateToken, requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query('SELECT * FROM banners WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Banner tidak ditemukan' });
    }
    const existing = existingRows[0];

    const { title, subtitle, link_url, sort_order, is_active } = req.body;

    let imageUrl = existing.image_url;
    if (req.file) {
      removeUploadedFile(existing.image_url);
      imageUrl = `/uploads/${req.file.filename}`;
    }

    const active = is_active === undefined ? existing.is_active : Number(is_active) ? 1 : 0;

    await pool.query(
      'UPDATE banners SET title = ?, subtitle = ?, image_url = ?, link_url = ?, sort_order = ?, is_active = ? WHERE id = ?',
      [
        title !== undefined ? (title && String(title).trim() ? String(title).trim() : null) : existing.title,
        subtitle !== undefined ? (subtitle && String(subtitle).trim() ? String(subtitle).trim() : null) : existing.subtitle,
        imageUrl,
        link_url !== undefined ? (link_url && String(link_url).trim() ? String(link_url).trim() : null) : existing.link_url,
        sort_order !== undefined ? Number(sort_order || 0) : existing.sort_order,
        active,
        id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM banners WHERE id = ?', [id]);
    res.json({ success: true, message: 'Banner berhasil diperbarui', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui banner', error: err.message });
  }
});

app.delete('/api/banners/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM banners WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Banner tidak ditemukan' });
    }
    removeUploadedFile(rows[0].image_url);
    await pool.query('DELETE FROM banners WHERE id = ?', [id]);
    res.json({ success: true, message: 'Banner berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus banner', error: err.message });
  }
});

// ==========================================================
// Store Settings Routes
// ==========================================================
app.get('/api/settings', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM store_settings WHERE id = 1');
    res.json({ success: true, data: rows[0] || null });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat pengaturan toko', error: err.message });
  }
});

app.put('/api/settings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      store_name,
      tagline,
      hero_badge,
      hero_title,
      hero_subtitle,
      address,
      phone,
      default_shipping_cost,
      free_shipping_min,
      gercep_fresh_min,
      cod_admin_fee,
      membership_fee,
      instagram_url,
      tiktok_url,
      facebook_url,
    } = req.body;
    if (!store_name || !String(store_name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama toko wajib diisi' });
    }

    const resolvedMembershipFee =
      membership_fee !== undefined ? Math.max(0, Number(membership_fee)) : 20000;

    await pool.query(
      `UPDATE store_settings
       SET store_name = ?, tagline = ?, hero_badge = ?, hero_title = ?, hero_subtitle = ?, address = ?, phone = ?,
           default_shipping_cost = ?, free_shipping_min = ?, gercep_fresh_min = ?, cod_admin_fee = ?, membership_fee = ?,
           instagram_url = ?, tiktok_url = ?, facebook_url = ?
       WHERE id = 1`,
      [
        String(store_name).trim(),
        tagline ? String(tagline).trim() : null,
        hero_badge !== undefined ? (String(hero_badge).trim() || null) : null,
        hero_title !== undefined ? (String(hero_title).trim() || null) : null,
        hero_subtitle !== undefined ? (String(hero_subtitle).trim() || null) : null,
        address ? String(address).trim() : null,
        phone ? String(phone).trim() : null,
        default_shipping_cost !== undefined ? Math.max(0, Number(default_shipping_cost)) : 15000,
        free_shipping_min !== undefined ? Math.max(0, Number(free_shipping_min)) : 100000,
        gercep_fresh_min !== undefined ? Math.max(0, Number(gercep_fresh_min)) : 30000,
        cod_admin_fee !== undefined ? Math.max(0, Number(cod_admin_fee)) : 5000,
        resolvedMembershipFee,
        instagram_url ? String(instagram_url).trim() : null,
        tiktok_url ? String(tiktok_url).trim() : null,
        facebook_url ? String(facebook_url).trim() : null,
      ]
    );

    if (membership_fee !== undefined) {
      await pool.query('UPDATE categories SET membership_fee = ? WHERE has_membership = 1', [
        resolvedMembershipFee,
      ]);
    }

    const [rows] = await pool.query('SELECT * FROM store_settings WHERE id = 1');
    res.json({ success: true, message: 'Pengaturan toko berhasil disimpan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menyimpan pengaturan toko', error: err.message });
  }
});

// ==========================================================
// Courier / Delivery App Routes (GERCEP EXPRES)
// ==========================================================
app.get('/api/courier/summary', authenticateToken, requireCourierOrAdmin, async (req, res) => {
  try {
    const todayStr = new Date().toISOString().slice(0, 10);
    const [[counts]] = await pool.query(
      `SELECT
         COUNT(*) AS total_orders,
         SUM(CASE WHEN DATE(created_at) = ? THEN 1 ELSE 0 END) AS today_orders,
         SUM(CASE WHEN status NOT IN ('delivered', 'completed', 'cancelled') AND courier_state IN ('pending', 'loaded') THEN 1 ELSE 0 END) AS belum_kirim,
         SUM(CASE WHEN (status = 'shipped' OR courier_state = 'in_transit') AND courier_state NOT IN ('delivered', 'delayed', 'transferred') THEN 1 ELSE 0 END) AS sedang_diantar,
         SUM(CASE WHEN status IN ('delivered', 'completed') OR courier_state = 'delivered' THEN 1 ELSE 0 END) AS terkirim,
         SUM(CASE WHEN courier_state = 'delayed' THEN 1 ELSE 0 END) AS tertunda,
         SUM(CASE WHEN courier_state = 'transferred' THEN 1 ELSE 0 END) AS transfer_paket
       FROM orders
       WHERE status != 'cancelled'`,
      [todayStr]
    );

    res.json({
      success: true,
      data: {
        total_orders: Number(counts?.total_orders || 0),
        today_orders: Number(counts?.today_orders || 0),
        belum_kirim: Number(counts?.belum_kirim || 0),
        sedang_diantar: Number(counts?.sedang_diantar || 0),
        terkirim: Number(counts?.terkirim || 0),
        tertunda: Number(counts?.tertunda || 0),
        transfer_paket: Number(counts?.transfer_paket || 0),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat ringkasan kurir', error: err.message });
  }
});

app.get('/api/courier/daily-folders', authenticateToken, requireAdmin, async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         DATE_FORMAT(created_at, '%Y-%m-%d') AS order_date,
         DATE_FORMAT(created_at, '%d-%m-%Y') AS folder_label,
         COUNT(*) AS total_orders,
         SUM(CASE WHEN shipping_method = 'cod' THEN 1 ELSE 0 END) AS cod_count,
         SUM(CASE WHEN shipping_method != 'cod' THEN 1 ELSE 0 END) AS transfer_count,
         SUM(CASE WHEN status IN ('delivered', 'completed') OR courier_state = 'delivered' THEN 1 ELSE 0 END) AS delivered_count,
         SUM(CASE WHEN status NOT IN ('delivered', 'completed', 'cancelled') THEN 1 ELSE 0 END) AS pending_count,
         COALESCE(SUM(total_amount), 0) AS total_amount
       FROM orders
       WHERE status != 'cancelled'
       GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d'), DATE_FORMAT(created_at, '%d-%m-%Y')
       ORDER BY order_date DESC
       LIMIT 31`
    );

    res.json({
      success: true,
      data: rows.map((r) => ({
        ...r,
        total_orders: Number(r.total_orders || 0),
        cod_count: Number(r.cod_count || 0),
        transfer_count: Number(r.transfer_count || 0),
        delivered_count: Number(r.delivered_count || 0),
        pending_count: Number(r.pending_count || 0),
        total_amount: Number(r.total_amount || 0),
      })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat folder harian order', error: err.message });
  }
});

app.get('/api/courier/orders', authenticateToken, requireCourierOrAdmin, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const date = req.query.date ? String(req.query.date).trim() : '';
    const courierState = req.query.courier_state ? String(req.query.courier_state).trim() : '';
    const assignedOnly = req.query.assigned_to_me === 'true';

    const where = ["o.status != 'cancelled'"];
    const params = [];

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      where.push('DATE(o.created_at) = ?');
      params.push(date);
    }
    if (courierState === 'belum_kirim') {
      where.push("o.status NOT IN ('delivered', 'completed') AND o.courier_state IN ('pending', 'loaded')");
    } else if (courierState === 'sedang_diantar') {
      where.push("(o.status = 'shipped' OR o.courier_state = 'in_transit') AND o.courier_state NOT IN ('delivered', 'delayed', 'transferred')");
    } else if (courierState === 'terkirim') {
      where.push("(o.status IN ('delivered', 'completed') OR o.courier_state = 'delivered')");
    } else if (courierState === 'tertunda') {
      where.push("o.courier_state = 'delayed'");
    } else if (courierState === 'transfer') {
      where.push("o.courier_state = 'transferred'");
    } else if (courierState && ['pending', 'loaded', 'in_transit', 'delivered', 'delayed', 'transferred'].includes(courierState)) {
      where.push('o.courier_state = ?');
      params.push(courierState);
    }

    if (assignedOnly) {
      where.push('o.assigned_courier_id = ?');
      params.push(req.user.id);
    }

    if (search) {
      where.push('(o.order_code LIKE ? OR o.tracking_number LIKE ? OR o.recipient_name LIKE ? OR o.recipient_phone LIKE ? OR o.shipping_address LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM orders o ${whereSql}`, params);

    const [orders] = await pool.query(
      `SELECT o.*, u.name AS buyer_name, u.email AS buyer_email, c.name AS assigned_courier_name
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       LEFT JOIN users c ON o.assigned_courier_id = c.id
       ${whereSql}
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const enriched = await attachOrdersDetails(orders);
    res.json({
      success: true,
      data: enriched,
      pagination: buildPaginationResponse(page, limit, countRow.total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat daftar paket kurir', error: err.message });
  }
});

app.post('/api/courier/scan-input', authenticateToken, requireCourierOrAdmin, async (req, res) => {
  try {
    const code = String(req.body.code || '').trim();
    const location = String(req.body.location || '').trim();
    const note = String(req.body.note || '').trim();
    if (!code) {
      return res.status(400).json({ success: false, message: 'Nomor resi atau kode order wajib diisi' });
    }

    const order = await findOrderByCode(code);
    if (!order) {
      return res.status(404).json({ success: false, message: `Resi "${code}" tidak ditemukan` });
    }
    if (order.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Pesanan ini berstatus dibatalkan' });
    }

    const [[courierUser]] = await pool.query('SELECT id, name, branch_name FROM users WHERE id = ?', [req.user.id]);
    const courierLabel = courierUser?.name || 'Kurir Gercep Expres';
    const branchLabel = location || courierUser?.branch_name || 'Cabang Gercep Expres';

    await pool.query(
      `UPDATE orders
       SET status = 'shipped',
           courier_state = 'in_transit',
           assigned_courier_id = ?,
           courier_name = ?,
           branch_name = COALESCE(?, branch_name)
       WHERE id = ?`,
      [req.user.id, courierLabel, courierUser?.branch_name || null, order.id]
    );

    await pool.query(
      `INSERT INTO order_tracking_logs (order_id, status, title, description, location, scanned_by)
       VALUES (?, 'shipped', 'Scan Input Kurir — Sedang Diantar', ?, ?, ?)`,
      [
        order.id,
        note || `Paket discan input oleh ${courierLabel} dan sedang dibawa menuju alamat pelanggan.`,
        branchLabel,
        req.user.id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM orders WHERE id = ?', [order.id]);
    const [enriched] = await attachOrdersDetails(updated);
    res.json({
      success: true,
      message: `Scan Input berhasil: ${order.order_code} masuk daftar antar`,
      data: enriched,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memproses scan input', error: err.message });
  }
});

app.post(
  '/api/courier/scan-output',
  authenticateToken,
  requireCourierOrAdmin,
  upload.single('delivery_photo'),
  async (req, res) => {
    try {
      const code = String(req.body.code || '').trim();
      const action = String(req.body.action || 'delivered').trim(); // delivered | delayed | transferred
      const note = String(req.body.note || '').trim();
      const targetBranch = String(req.body.branch_name || '').trim();
      const location = String(req.body.location || '').trim();

      if (!code) {
        if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
        return res.status(400).json({ success: false, message: 'Nomor resi atau kode order wajib diisi' });
      }
      if (!['delivered', 'delayed', 'transferred'].includes(action)) {
        if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
        return res.status(400).json({ success: false, message: 'Aksi scan output tidak valid' });
      }

      const order = await findOrderByCode(code);
      if (!order) {
        if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
        return res.status(404).json({ success: false, message: `Resi "${code}" tidak ditemukan` });
      }
      const [[courierUser]] = await pool.query('SELECT id, name, branch_name FROM users WHERE id = ?', [req.user.id]);
      const courierLabel = courierUser?.name || 'Kurir Gercep Expres';
      const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

      if (action === 'delivered') {
        if (photoUrl && order.delivery_photo_url) {
          removeUploadedFile(order.delivery_photo_url);
        }
        await pool.query(
          `UPDATE orders
           SET status = 'delivered',
               courier_state = 'delivered',
               assigned_courier_id = COALESCE(assigned_courier_id, ?),
               delivery_photo_url = COALESCE(?, delivery_photo_url),
               delivery_note = ?,
               delivered_at = NOW()
           WHERE id = ?`,
          [req.user.id, photoUrl, note || 'Paket diterima di alamat tujuan', order.id]
        );
        await pool.query(
          `INSERT INTO order_tracking_logs (order_id, status, title, description, location, scanned_by)
           VALUES (?, 'delivered', 'Scan Output — Paket Terkirim', ?, ?, ?)`,
          [
            order.id,
            note || `Paket telah diantar & discan selesai oleh ${courierLabel}.`,
            location || order.shipping_address?.slice(0, 110) || 'Alamat Tujuan',
            req.user.id,
          ]
        );
      } else if (action === 'delayed') {
        await pool.query(
          `UPDATE orders
           SET courier_state = 'delayed',
               delivery_note = ?,
               assigned_courier_id = COALESCE(assigned_courier_id, ?)
           WHERE id = ?`,
          [note || 'Pengiriman tertunda sementara', req.user.id, order.id]
        );
        await pool.query(
          `INSERT INTO order_tracking_logs (order_id, status, title, description, location, scanned_by)
           VALUES (?, ?, 'Pengiriman Tertunda', ?, ?, ?)`,
          [
            order.id,
            order.status,
            note || `Pengiriman tertunda oleh ${courierLabel}.`,
            location || courierUser?.branch_name || 'Lapangan',
            req.user.id,
          ]
        );
      } else if (action === 'transferred') {
        await pool.query(
          `UPDATE orders
           SET courier_state = 'transferred',
               branch_name = ?,
               delivery_note = ?,
               status = 'ready_to_ship'
           WHERE id = ?`,
          [targetBranch || 'Cabang Lain', note || 'Transfer paket (salah sortir cabang)', order.id]
        );
        await pool.query(
          `INSERT INTO order_tracking_logs (order_id, status, title, description, location, scanned_by)
           VALUES (?, 'ready_to_ship', 'Transfer Paket (Salah Sortir)', ?, ?, ?)`,
          [
            order.id,
            note || `Paket dipindahkan ke ${targetBranch || 'cabang tujuan'} oleh ${courierLabel}.`,
            targetBranch || location || 'Cabang Sortir',
            req.user.id,
          ]
        );
      }

      const [updated] = await pool.query('SELECT * FROM orders WHERE id = ?', [order.id]);
      const [enriched] = await attachOrdersDetails(updated);
      const labelMap = {
        delivered: 'Paket ditandai Terkirim (Scan Output)',
        delayed: 'Paket ditandai Tertunda',
        transferred: 'Paket berhasil ditransfer ke cabang tujuan',
      };
      res.json({ success: true, message: labelMap[action], data: enriched });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Gagal memproses scan output', error: err.message });
    }
  }
);

app.patch('/api/courier/orders/:id/status', authenticateToken, requireCourierOrAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, courier_state, branch_name, scan_location, scan_note } = req.body || {};
    const allowedStatus = [
      'pending',
      'waiting_verification',
      'paid',
      'processing',
      'ready_to_ship',
      'shipped',
      'delivered',
      'completed',
      'cancelled',
    ];
    if (status && !allowedStatus.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status tidak valid' });
    }

    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    const existing = rows[0];
    const nextStatus = status || existing.status;

    let nextCourierState = courier_state || existing.courier_state;
    if (!courier_state && status) {
      if (['delivered', 'completed'].includes(status)) nextCourierState = 'delivered';
      else if (status === 'shipped') nextCourierState = 'in_transit';
      else if (status === 'ready_to_ship') nextCourierState = 'loaded';
      else nextCourierState = 'pending';
    }

    await pool.query(
      `UPDATE orders
       SET status = ?, courier_state = ?, branch_name = COALESCE(?, branch_name), delivery_note = COALESCE(?, delivery_note)
       WHERE id = ?`,
      [nextStatus, nextCourierState, branch_name || null, scan_note || null, id]
    );

    const logMeta = ORDER_TRACKING_DEFAULTS[nextStatus] || { title: `Status: ${nextStatus}`, description: '' };
    await pool.query(
      `INSERT INTO order_tracking_logs (order_id, status, title, description, location, scanned_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        nextStatus,
        logMeta.title,
        scan_note && String(scan_note).trim() ? String(scan_note).trim() : logMeta.description,
        scan_location && String(scan_location).trim() ? String(scan_location).trim() : 'Gercep Expres',
        req.user.id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    const [enriched] = await attachOrdersDetails(updated);
    res.json({ success: true, message: 'Status pengiriman berhasil diperbarui', data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui status', error: err.message });
  }
});

app.post('/api/courier/send-branch-report', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { email, date, branch_name } = req.body || {};
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: 'Alamat email kepala cabang wajib valid' });
    }

    const targetDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().slice(0, 10);
    const [rawOrders] = await pool.query(
      "SELECT * FROM orders WHERE DATE(created_at) = ? AND status != 'cancelled' ORDER BY created_at ASC",
      [targetDate]
    );
    const orders = await attachOrdersDetails(rawOrders);

    const codCount = orders.filter((o) => o.shipping_method === 'cod').length;
    const transferCount = orders.length - codCount;
    const totalSum = orders.reduce((acc, o) => acc + Number(o.total_amount || 0), 0);

    const rowsHtml = orders
      .map((o, idx) => {
        const itemsText = (o.items || [])
          .map((it) => `${it.product_name} (${it.quantity} ${it.unit || 'Pcs'})`)
          .join(', ');
        const payTag = o.shipping_method === 'cod' ? 'COD' : 'Transfer / Lunas';
        return `
          <tr>
            <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${idx + 1}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;font-family:monospace;font-weight:700;">${o.tracking_number || o.order_code}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;"><strong>${o.recipient_name}</strong><br/>${o.recipient_phone}<br/><small>${o.shipping_address}</small></td>
            <td style="border:1px solid #cbd5e1;padding:6px;">${itemsText || '-'}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${payTag}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;text-align:right;font-weight:700;">Rp ${Number(o.total_amount || 0).toLocaleString('id-ID')}</td>
          </tr>
        `;
      })
      .join('');

    const transporter = createMailTransporter();
    await transporter.sendMail({
      from: `"${DEFAULT_EMAIL_CONFIG.senderName}" <${DEFAULT_EMAIL_CONFIG.senderEmail}>`,
      replyTo: DEFAULT_EMAIL_CONFIG.senderEmail,
      to: String(email).trim(),
      subject: `Laporan Order Harian GERCEP EXPRES (${targetDate})${branch_name ? ` - ${branch_name}` : ''}`,
      html: `
        <div style="font-family:Arial,sans-serif;color:#0f172a;">
          <h2 style="color:#00793a;margin:0 0 6px;">Laporan Daftar Resi &amp; Order Harian — GERCEP EXPRES</h2>
          <p style="font-size:13px;margin:0 0 12px;">
            Tanggal: <strong>${targetDate}</strong>${branch_name ? ` • Cabang: <strong>${branch_name}</strong>` : ''}<br/>
            Total Order: <strong>${orders.length} paket</strong> (COD: ${codCount} | Transfer/Lunas: ${transferCount}) • Total Nominal: <strong>Rp ${totalSum.toLocaleString('id-ID')}</strong>
          </p>
          <p style="font-size:12px;color:#475569;margin:0 0 12px;">
            Gunakan laporan ini untuk pengecekan fisik paket vs daftar order di cabang agar jika ada selisih langsung terdeteksi.
          </p>
          <table style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#ecfdf3;color:#064e29;">
                <th style="border:1px solid #cbd5e1;padding:6px;">No</th>
                <th style="border:1px solid #cbd5e1;padding:6px;">No. Resi</th>
                <th style="border:1px solid #cbd5e1;padding:6px;">Nama, HP &amp; Alamat</th>
                <th style="border:1px solid #cbd5e1;padding:6px;">Barang Dibeli</th>
                <th style="border:1px solid #cbd5e1;padding:6px;">Bayar</th>
                <th style="border:1px solid #cbd5e1;padding:6px;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || '<tr><td colspan="6" style="border:1px solid #cbd5e1;padding:10px;text-align:center;">Tidak ada order pada tanggal ini</td></tr>'}
            </tbody>
          </table>
        </div>
      `,
    });

    res.json({
      success: true,
      message: `Laporan order tanggal ${targetDate} (${orders.length} paket) berhasil dikirim ke ${email}`,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Gagal mengirim email laporan ke kepala cabang',
      error: err.message,
    });
  }
});

// Admin Courier Account Management
app.get('/api/admin/couriers', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const search = req.query.search ? String(req.query.search).trim() : '';
    const where = ["role = 'courier'"];
    const params = [];
    if (search) {
      where.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR branch_name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    const [rows] = await pool.query(
      `SELECT id, name, email, phone, role, branch_name, address, created_at
       FROM users
       WHERE ${where.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat daftar kurir', error: err.message });
  }
});

app.post('/api/admin/couriers', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, email, phone, password, branch_name, address } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Nama kurir, email/ID login, dan password wajib diisi' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password minimal 6 karakter' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const [dup] = await pool.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (dup.length > 0) {
      return res.status(409).json({ success: false, message: 'Email / ID login sudah terdaftar' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const [result] = await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role, branch_name, address)
       VALUES (?, ?, ?, ?, 'courier', ?, ?)`,
      [
        String(name).trim(),
        cleanEmail,
        phone ? String(phone).trim() : null,
        passwordHash,
        branch_name ? String(branch_name).trim() : null,
        address ? String(address).trim() : null,
      ]
    );

    const [rows] = await pool.query(
      'SELECT id, name, email, phone, role, branch_name, address, created_at FROM users WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json({ success: true, message: 'Akun kurir berhasil ditambahkan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambah akun kurir', error: err.message });
  }
});

app.delete('/api/admin/couriers/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query("SELECT id FROM users WHERE id = ? AND role = 'courier'", [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Akun kurir tidak ditemukan' });
    }
    await pool.query("DELETE FROM users WHERE id = ? AND role = 'courier'", [id]);
    res.json({ success: true, message: 'Akun kurir berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus akun kurir', error: err.message });
  }
});

// Global Error Handler (including Multer errors)
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
  }
  return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`TOKO UMKM API listening on http://localhost:${PORT}`);
});
