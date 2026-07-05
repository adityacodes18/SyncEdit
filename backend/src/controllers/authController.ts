import { Request, Response } from 'express';
import { authService } from '../services/authService';
import { asyncHandler } from '../utils/asyncHandler';
import { COOKIE_NAMES } from '../constants';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import ms from '../utils/ms';

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: 'lax' as const,
  path: '/api/auth',
  maxAge: ms(env.jwt.refreshExpiresIn),
};

export const authController = {
  signup: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.signup(req.body);
    res.cookie(COOKIE_NAMES.REFRESH_TOKEN, result.refreshToken, refreshCookieOptions);
    res.status(201).json({
      success: true,
      data: { user: result.user, accessToken: result.accessToken },
    });
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    res.cookie(COOKIE_NAMES.REFRESH_TOKEN, result.refreshToken, refreshCookieOptions);
    res.status(200).json({
      success: true,
      data: { user: result.user, accessToken: result.accessToken },
    });
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const token = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
    if (!token) throw AppError.unauthorized('Refresh token missing');

    const result = await authService.refresh(token);
    res.cookie(COOKIE_NAMES.REFRESH_TOKEN, result.refreshToken, refreshCookieOptions);
    res.status(200).json({
      success: true,
      data: { user: result.user, accessToken: result.accessToken },
    });
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const token = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
    await authService.logout(token);
    res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, { path: '/api/auth' });
    res.status(200).json({ success: true, data: { message: 'Logged out successfully' } });
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json({ success: true, data: { user: req.user } });
  }),
};
