const jwt = require('jsonwebtoken');

const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN || '60m';
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '180d';
const REFRESH_TOKEN_COOKIE_NAME = 'refreshToken';
const REFRESH_TOKEN_COOKIE_MAX_AGE = 180 * 24 * 60 * 60 * 1000;

const getRefreshTokenSecret = () => {
  return process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET;
};

const buildAccessTokenPayload = (user) => ({
  user_id: user.user_id,
  email: user.email,
  role: user.role,
  token_type: 'access',
});

const signAccessToken = (user) => {
  return jwt.sign(buildAccessTokenPayload(user), process.env.JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
  });
};

const signRefreshToken = (user) => {
  return jwt.sign(
    {
      user_id: user.user_id,
      token_type: 'refresh',
    },
    getRefreshTokenSecret(),
    {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN,
    }
  );
};

const setRefreshTokenCookie = (res, refreshToken) => {
  res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: REFRESH_TOKEN_COOKIE_MAX_AGE,
  });
};

const clearRefreshTokenCookie = (res) => {
  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });
};

const buildAuthResponse = (user, accessToken) => ({
  accessToken,
  expiresIn: ACCESS_TOKEN_EXPIRES_IN,
  tokenType: 'Bearer',
  user: {
    user_id: user.user_id,
    email: user.email,
    role: user.role,
    first_name: user.first_name,
    last_name: user.last_name,
  },
});

module.exports = {
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_COOKIE_NAME,
  buildAuthResponse,
  clearRefreshTokenCookie,
  getRefreshTokenSecret,
  setRefreshTokenCookie,
  signAccessToken,
  signRefreshToken,
};
