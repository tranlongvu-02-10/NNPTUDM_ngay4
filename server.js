// server.js
import express from 'express';
import { dataRole, dataUser } from './data2.js';

const app = express();
const PORT = 3000;

app.use(express.json());

// ────────────────────────────────────────────────
// Helper function tìm role theo id
// ────────────────────────────────────────────────
function findRoleById(id) {
  return dataRole.find(r => r.id === id);
}

// Helper tìm index của role
function findRoleIndex(id) {
  return dataRole.findIndex(r => r.id === id);
}

// Helper tìm user theo username (unique)
function findUserByUsername(username) {
  return dataUser.find(u => u.username === username);
}

// Helper tìm index của user
function findUserIndex(username) {
  return dataUser.findIndex(u => u.username === username);
}

// ────────────────────────────────────────────────
// CRUD ROLES
// ────────────────────────────────────────────────

// GET /roles - Lấy tất cả roles
app.get('/roles', (req, res) => {
  res.json(dataRole);
});

// GET /roles/:id - Lấy 1 role
app.get('/roles/:id', (req, res) => {
  const role = findRoleById(req.params.id);
  if (!role) return res.status(404).json({ message: 'Role không tồn tại' });
  res.json(role);
});

// POST /roles - Tạo role mới
app.post('/roles', (req, res) => {
  const { id, name, description } = req.body;

  if (!id || !name) {
    return res.status(400).json({ message: 'Cần id và name' });
  }

  if (findRoleById(id)) {
    return res.status(409).json({ message: 'ID role đã tồn tại' });
  }

  const newRole = {
    id,
    name,
    description: description || '',
    creationAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  dataRole.push(newRole);
  res.status(201).json(newRole);
});

// PUT /roles/:id - Cập nhật role
app.put('/roles/:id', (req, res) => {
  const index = findRoleIndex(req.params.id);
  if (index === -1) return res.status(404).json({ message: 'Role không tồn tại' });

  const { name, description } = req.body;

  dataRole[index] = {
    ...dataRole[index],
    name: name ?? dataRole[index].name,
    description: description ?? dataRole[index].description,
    updatedAt: new Date().toISOString()
  };

  res.json(dataRole[index]);
});

// DELETE /roles/:id - Xóa role (chỉ xóa nếu không còn user nào dùng)
app.delete('/roles/:id', (req, res) => {
  const index = findRoleIndex(req.params.id);
  if (index === -1) return res.status(404).json({ message: 'Role không tồn tại' });

  const hasUsers = dataUser.some(u => u.role?.id === req.params.id);
  if (hasUsers) {
    return res.status(400).json({ message: 'Không thể xóa role đang được sử dụng' });
  }

  dataRole.splice(index, 1);
  res.status(204).send();
});

// ────────────────────────────────────────────────
// ĐẶC BIỆT: GET /roles/:id/users - Lấy tất cả user thuộc role
// ────────────────────────────────────────────────
app.get('/roles/:id/users', (req, res) => {
  const role = findRoleById(req.params.id);
  if (!role) return res.status(404).json({ message: 'Role không tồn tại' });

  const usersInRole = dataUser
    .filter(u => u.role?.id === req.params.id)
    .map(u => ({
      username: u.username,
      fullName: u.fullName,
      email: u.email,
      status: u.status,
      loginCount: u.loginCount,
      avatarUrl: u.avatarUrl
      // không trả password
    }));

  res.json({
    role: {
      id: role.id,
      name: role.name,
      description: role.description
    },
    users: usersInRole,
    total: usersInRole.length
  });
});

// ────────────────────────────────────────────────
// CRUD USERS
// ────────────────────────────────────────────────

// GET /users - Lấy tất cả user (không trả password)
app.get('/users', (req, res) => {
  const safeUsers = dataUser.map(u => ({
    username: u.username,
    email: u.email,
    fullName: u.fullName,
    avatarUrl: u.avatarUrl,
    status: u.status,
    loginCount: u.loginCount,
    role: u.role,
    creationAt: u.creationAt,
    updatedAt: u.updatedAt
  }));
  res.json(safeUsers);
});

// GET /users/:username - Lấy 1 user
app.get('/users/:username', (req, res) => {
  const user = findUserByUsername(req.params.username);
  if (!user) return res.status(404).json({ message: 'User không tồn tại' });

  const { password, ...safeUser } = user;
  res.json(safeUser);
});

// POST /users - Tạo user mới
app.post('/users', (req, res) => {
  const {
    username, password, email, fullName, avatarUrl,
    status = true, roleId
  } = req.body;

  if (!username || !password || !email || !fullName || !roleId) {
    return res.status(400).json({ message: 'Thiếu thông tin bắt buộc' });
  }

  if (findUserByUsername(username)) {
    return res.status(409).json({ message: 'Username đã tồn tại' });
  }

  const role = findRoleById(roleId);
  if (!role) return res.status(400).json({ message: 'Role không tồn tại' });

  const newUser = {
    username,
    password,           // trong thực tế nên hash password!
    email,
    fullName,
    avatarUrl: avatarUrl || 'https://i.sstatic.net/l60Hf.png',
    status: !!status,
    loginCount: 0,
    role: {
      id: role.id,
      name: role.name,
      description: role.description
    },
    creationAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  dataUser.push(newUser);
  const { password: _, ...safeUser } = newUser;
  res.status(201).json(safeUser);
});

// PUT /users/:username - Cập nhật user
app.put('/users/:username', (req, res) => {
  const index = findUserIndex(req.params.username);
  if (index === -1) return res.status(404).json({ message: 'User không tồn tại' });

  const { email, fullName, avatarUrl, status, roleId } = req.body;

  if (roleId) {
    const role = findRoleById(roleId);
    if (!role) return res.status(400).json({ message: 'Role không tồn tại' });
    dataUser[index].role = {
      id: role.id,
      name: role.name,
      description: role.description
    };
  }

  dataUser[index] = {
    ...dataUser[index],
    email: email ?? dataUser[index].email,
    fullName: fullName ?? dataUser[index].fullName,
    avatarUrl: avatarUrl ?? dataUser[index].avatarUrl,
    status: status !== undefined ? !!status : dataUser[index].status,
    updatedAt: new Date().toISOString()
  };

  const { password, ...safeUser } = dataUser[index];
  res.json(safeUser);
});

// DELETE /users/:username
app.delete('/users/:username', (req, res) => {
  const index = findUserIndex(req.params.username);
  if (index === -1) return res.status(404).json({ message: 'User không tồn tại' });

  dataUser.splice(index, 1);
  res.status(204).send();
});

// Khởi động server
app.listen(PORT, () => {
  console.log(`Server chạy tại http://localhost:${PORT}`);
});