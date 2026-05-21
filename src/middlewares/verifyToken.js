const jwt = require('jsonwebtoken');

const getBearerToken = (req) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return null;
  }

  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return null;
  }

  return token;
};

const verifyToken = (req, res, next) => {
  const token = getBearerToken(req) || req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'No access token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.token_type && decoded.token_type !== 'access') {
      return res.status(401).json({ error: 'Invalid access token' });
    }

    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired access token' });
  }
};

module.exports = verifyToken;
