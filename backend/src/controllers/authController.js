const bcrypt = require('bcryptjs');
const UserModel = require('../models/userModel');
const RoleModel = require('../models/roleModel');
const { generateToken } = require('../utils/jwt');
const { successResponse, errorResponse } = require('../utils/response');

const resetCodeStore = new Map();

const AuthController = {
  async register(req, res, next) {
    try {
      const { nama_lengkap, email, password } = req.body;

      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return errorResponse(res, 'Email is already registered.', null, 409);
      }

      const userRole = await RoleModel.findByName('user');
      if (!userRole) {
        return errorResponse(res, 'Default role "user" not found in system.', null, 500);
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const newUserId = await UserModel.create({
        id_role: userRole.id_role,
        nama_lengkap,
        email,
        password: hashedPassword
      });

      const newUser = await UserModel.findById(newUserId);

      const token = generateToken({
        id_user: newUser.id_user,
        id_role: newUser.id_role,
        nama_role: newUser.nama_role
      });

      const sanitizedUser = {
        id_user: newUser.id_user,
        nama_lengkap: newUser.nama_lengkap,
        email: newUser.email,
        id_role: newUser.id_role,
        nama_role: newUser.nama_role,
        created_at: newUser.created_at,
        updated_at: newUser.updated_at
      };

      return successResponse(
        res,
        'Account registered successfully.',
        {
          user: sanitizedUser,
          token
        },
        201
      );
    } catch (error) {
      next(error);
    }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      const user = await UserModel.findByEmail(email);
      if (!user) {
        return errorResponse(res, 'Invalid email or password.', null, 401);
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return errorResponse(res, 'Invalid email or password.', null, 401);
      }

      const token = generateToken({
        id_user: user.id_user,
        id_role: user.id_role,
        nama_role: user.nama_role
      });

      const sanitizedUser = {
        id_user: user.id_user,
        nama_lengkap: user.nama_lengkap,
        email: user.email,
        foto_profil: user.foto_profil,
        id_role: user.id_role,
        nama_role: user.nama_role,
        created_at: user.created_at,
        updated_at: user.updated_at
      };

      return successResponse(res, 'Login successful.', {
        user: sanitizedUser,
        token
      });
    } catch (error) {
      next(error);
    }
  },

  async getMe(req, res, next) {
    try {
      const user = await UserModel.findById(req.user.id_user);
      if (!user) {
        return errorResponse(res, 'User not found.', null, 404);
      }

      const sanitizedUser = {
        id_user: user.id_user,
        nama_lengkap: user.nama_lengkap,
        email: user.email,
        foto_profil: user.foto_profil,
        id_role: user.id_role,
        nama_role: user.nama_role,
        created_at: user.created_at,
        updated_at: user.updated_at
      };

      return successResponse(res, 'User profile retrieved successfully.', {
        user: sanitizedUser
      });
    } catch (error) {
      next(error);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const id_user = req.user.id_user;
      const user = await UserModel.findById(id_user);

      if (!user) {
        return errorResponse(res, 'User not found.', null, 404);
      }

      const { nama_lengkap, email, password, foto_profil, avatar, avatarUrl } = req.body;
      const updateData = {};

      if (nama_lengkap !== undefined && nama_lengkap.trim() !== '') {
        updateData.nama_lengkap = nama_lengkap.trim();
      }

      if (email !== undefined && email.trim() !== '' && email !== user.email) {
        const existing = await UserModel.findByEmail(email.trim());
        if (existing && existing.id_user !== id_user) {
          return errorResponse(res, 'Email is already in use by another user.', null, 409);
        }
        updateData.email = email.trim();
      }

      if (foto_profil !== undefined || avatar !== undefined || avatarUrl !== undefined) {
        updateData.foto_profil = foto_profil ?? avatar ?? avatarUrl;
      }

      if (password) {
        const salt = await bcrypt.genSalt(10);
        updateData.password = await bcrypt.hash(password, salt);
      }

      await UserModel.update(id_user, updateData);
      const updatedUser = await UserModel.findById(id_user);

      const sanitizedUser = {
        id_user: updatedUser.id_user,
        nama_lengkap: updatedUser.nama_lengkap,
        email: updatedUser.email,
        foto_profil: updatedUser.foto_profil,
        id_role: updatedUser.id_role,
        nama_role: updatedUser.nama_role,
        created_at: updatedUser.created_at,
        updated_at: updatedUser.updated_at
      };

      return successResponse(res, 'Profile updated successfully.', {
        user: sanitizedUser
      });
    } catch (error) {
      next(error);
    }
  },

  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      const normalizedEmail = String(email || '').trim().toLowerCase();

      const user = await UserModel.findByEmail(normalizedEmail);
      if (!user) {
        return errorResponse(res, 'Akun dengan alamat email tersebut tidak terdaftar.', null, 404);
      }

      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresInMinutes = 15;
      const expiresAt = Date.now() + expiresInMinutes * 60 * 1000;

      resetCodeStore.set(normalizedEmail, {
        code,
        expiresAt
      });

      console.log(`[AUTH] Password reset code for ${normalizedEmail}: ${code}`);

      return successResponse(
        res,
        'Kode pemulihan kata sandi telah dibuat.',
        {
          email: normalizedEmail,
          reset_code: code,
          expires_in_minutes: expiresInMinutes
        }
      );
    } catch (error) {
      next(error);
    }
  },

  async verifyResetCode(req, res, next) {
    try {
      const { email, code } = req.body;
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const enteredCode = String(code || '').trim();

      const record = resetCodeStore.get(normalizedEmail);
      if (!record) {
        return errorResponse(res, 'Permintaan pemulihan tidak ditemukan atau sudah kadaluarsa. Silakan kirim ulang kode.', null, 400);
      }

      if (Date.now() > record.expiresAt) {
        resetCodeStore.delete(normalizedEmail);
        return errorResponse(res, 'Kode verifikasi telah kadaluarsa. Silakan kirim ulang kode baru.', null, 400);
      }

      if (record.code !== enteredCode) {
        return errorResponse(res, 'Kode verifikasi yang dimasukkan tidak cocok.', null, 400);
      }

      return successResponse(res, 'Kode verifikasi valid.', {
        email: normalizedEmail,
        valid: true
      });
    } catch (error) {
      next(error);
    }
  },

  async resetPassword(req, res, next) {
    try {
      const { email, code, password } = req.body;
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const enteredCode = String(code || '').trim();

      const record = resetCodeStore.get(normalizedEmail);
      if (!record) {
        return errorResponse(res, 'Permintaan pemulihan tidak ditemukan atau sudah kadaluarsa. Silakan minta kode baru.', null, 400);
      }

      if (Date.now() > record.expiresAt) {
        resetCodeStore.delete(normalizedEmail);
        return errorResponse(res, 'Kode verifikasi telah kadaluarsa. Silakan minta kode baru.', null, 400);
      }

      if (record.code !== enteredCode) {
        return errorResponse(res, 'Kode verifikasi salah.', null, 400);
      }

      const user = await UserModel.findByEmail(normalizedEmail);
      if (!user) {
        return errorResponse(res, 'Pengguna tidak ditemukan.', null, 404);
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      await UserModel.update(user.id_user, { password: hashedPassword });
      resetCodeStore.delete(normalizedEmail);

      return successResponse(res, 'Kata sandi berhasil diatur ulang. Silakan masuk dengan kata sandi baru Anda.', {
        email: normalizedEmail
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = AuthController;