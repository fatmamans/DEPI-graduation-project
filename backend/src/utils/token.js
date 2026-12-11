import jwt from 'jsonwebtoken';
export function createToken(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET to a random secret of at least 32 characters.');
  }
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}
export function safeUser(user) {
  return { id: user.id, fullName: user.fullName, email: user.email, profile: user.profile };
}
