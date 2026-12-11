import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import User from '../models/User.js';
import { createToken, safeUser } from '../utils/token.js';
import { sendEmail } from '../services/email.service.js';

const hashToken = (value) => crypto.createHash('sha256').update(value).digest('hex');
const makeToken = () => crypto.randomBytes(32).toString('hex');
const appUrl = () => (process.env.CLIENT_APP_URL || 'http://localhost:5173').replace(/\/$/, '');
const emailHtml = (message, url, action) => `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto"><h2>NuraFolio</h2><p>${message}</p><p><a href="${url}" style="display:inline-block;padding:12px 20px;background:#7256d8;color:#fff;text-decoration:none;border-radius:8px">${action}</a></p><p>If you did not request this, you can ignore this email.</p></div>`;

export async function register(req,res,next){try{
  const fullName=String(req.body.fullName||'').trim(), email=String(req.body.email||'').trim().toLowerCase(), password=String(req.body.password||'');
  if(fullName.length<2)return res.status(400).json({message:'Full name is required.'});
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({message:'Valid email is required.'});
  if(password.length<8)return res.status(400).json({message:'Password must be at least 8 characters.'});
  if(await User.exists({email}))return res.status(409).json({message:'Email already registered.'});
  const token=makeToken();
  const user=await User.create({fullName,email,passwordHash:await bcrypt.hash(password,12),emailVerified:false,emailVerificationTokenHash:hashToken(token),emailVerificationExpires:new Date(Date.now()+24*60*60*1000),profile:{full_name:fullName,email}});
  const verifyUrl=`${process.env.PUBLIC_API_BASE_URL || 'http://localhost:5000/api'}/auth/verify-email?token=${token}`;
  try { await sendEmail({to:email,subject:'Verify your NuraFolio email',html:emailHtml('Please verify your email address to activate your account.',verifyUrl,'Verify email')}); }
  catch(error){ await User.deleteOne({_id:user._id}); throw error; }
  return res.status(201).json({needsVerification:true,message:'Verification email sent.'});
}catch(e){return next(e);}}

export async function login(req,res,next){try{
  const email=String(req.body.email||'').trim().toLowerCase(), password=String(req.body.password||'');
  const user=await User.findOne({email}).select('+passwordHash');
  if(!user||!(await bcrypt.compare(password,user.passwordHash)))return res.status(401).json({message:'Email or password is incorrect.'});
  if(user.emailVerified === false)return res.status(403).json({code:'email_not_verified',message:'Email not confirmed. Please verify your email first.'});
  return res.json({token:createToken(user),user:safeUser(user)});
}catch(e){return next(e);}}
export function getMe(req,res){return res.json({user:safeUser(req.user)});}

export async function verifyEmail(req,res,next){try{
  const token=String(req.query.token||'');
  if(!token)return res.redirect(`${appUrl()}/login?verified=invalid`);
  const user=await User.findOne({emailVerificationTokenHash:hashToken(token),emailVerificationExpires:{$gt:new Date()}});
  if(!user)return res.redirect(`${appUrl()}/login?verified=invalid`);
  user.emailVerified=true; user.emailVerificationTokenHash=undefined; user.emailVerificationExpires=undefined; await user.save();
  return res.redirect(`${appUrl()}/login?verified=success`);
}catch(e){return next(e);}}

export async function resendVerification(req,res,next){try{
  const email=String(req.body.email||'').trim().toLowerCase();
  const user=await User.findOne({email});
  if(user&&!user.emailVerified){const token=makeToken();user.emailVerificationTokenHash=hashToken(token);user.emailVerificationExpires=new Date(Date.now()+86400000);await user.save();const url=`${process.env.PUBLIC_API_BASE_URL || 'http://localhost:5000/api'}/auth/verify-email?token=${token}`;await sendEmail({to:email,subject:'Verify your NuraFolio email',html:emailHtml('Please verify your email address.',url,'Verify email')});}
  return res.json({ok:true});
}catch(e){return next(e);}}

export async function requestPasswordReset(req,res,next){try{
  const email=String(req.body.email||'').trim().toLowerCase(), user=await User.findOne({email});
  if(user){const token=makeToken();user.passwordResetTokenHash=hashToken(token);user.passwordResetExpires=new Date(Date.now()+60*60*1000);await user.save();const url=`${appUrl()}/reset-password?token=${token}`;await sendEmail({to:email,subject:'Reset your NuraFolio password',html:emailHtml('Use this link to choose a new password. The link expires in one hour.',url,'Reset password')});}
  return res.json({ok:true});
}catch(e){return next(e);}}

export async function resetPassword(req,res,next){try{
  const token=String(req.body.token||''), password=String(req.body.password||'');
  if(password.length<8)return res.status(400).json({message:'Password must be at least 8 characters.'});
  const user=await User.findOne({passwordResetTokenHash:hashToken(token),passwordResetExpires:{$gt:new Date()}}).select('+passwordHash');
  if(!user)return res.status(400).json({code:'invalid_reset_token',message:'Reset link is invalid or expired.'});
  user.passwordHash=await bcrypt.hash(password,12);user.passwordResetTokenHash=undefined;user.passwordResetExpires=undefined;await user.save();
  return res.json({ok:true});
}catch(e){return next(e);}}

export async function changePassword(req,res,next){try{
  const current=String(req.body.currentPassword||''), nextPassword=String(req.body.newPassword||'');
  if(nextPassword.length<8)return res.status(400).json({message:'New password must be at least 8 characters.'});
  const user=await User.findById(req.user._id).select('+passwordHash');
  if(!await bcrypt.compare(current,user.passwordHash))return res.status(400).json({code:'current_password_incorrect',message:'Current password is incorrect.'});
  user.passwordHash=await bcrypt.hash(nextPassword,12);await user.save();return res.json({ok:true});
}catch(e){return next(e);}}
