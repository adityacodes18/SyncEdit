import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { userRepository } from '../repositories/userRepository';
import { tokenRepository } from '../repositories/tokenRepository';
import { AppError } from '../utils/AppError';
import { BCRYPT_SALT_ROUNDS } from '../constants';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { env } from '../config/env';
import ms from '../utils/ms';

interface SignupInput {
  name: string;
  email: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
}

const issueTokenPair = async (userId: string, email: string) => {
  const accessToken = signAccessToken({ userId, email });

  const tokenId = crypto.randomUUID();
  const refreshToken = signRefreshToken({ userId, tokenId });
  const expiresAt = new Date(Date.now() + ms(env.jwt.refreshExpiresIn));

  await tokenRepository.create({ token: refreshToken, userId, expiresAt });

  return { accessToken, refreshToken };
};

export const authService = {
  async signup({ name, email, password }: SignupInput) {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw AppError.conflict('An account with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const user = await userRepository.create({ name, email, password: hashedPassword });

    const tokens = await issueTokenPair(user.id, user.email);
    return { user: userRepository.toPublic(user), ...tokens };
  },

  async login({ email, password }: LoginInput) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const tokens = await issueTokenPair(user.id, user.email);
    return { user: userRepository.toPublic(user), ...tokens };
  },

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw AppError.unauthorized('Refresh token missing');
    }

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw AppError.unauthorized('Invalid or expired refresh token');
    }

    const stored = await tokenRepository.findByToken(refreshToken);
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw AppError.unauthorized('Refresh token is no longer valid');
    }

    const user = await userRepository.findById(payload.userId);
    if (!user) {
      throw AppError.unauthorized('User no longer exists');
    }

    // Rotate: revoke old token, issue a new pair
    await tokenRepository.revoke(refreshToken);
    const tokens = await issueTokenPair(user.id, user.email);

    return { user: userRepository.toPublic(user), ...tokens };
  },

  async logout(refreshToken: string | undefined) {
    if (refreshToken) {
      try {
        await tokenRepository.revoke(refreshToken);
      } catch {
        // Token may already be invalid/removed — logout should still succeed.
      }
    }
  },
};
