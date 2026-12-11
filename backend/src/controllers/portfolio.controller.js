import Portfolio from '../models/Portfolio.js';
import { sendPublishConfirmation } from '../services/notification.service.js';
const dto=p=>({id:p.id,title:p.title,slug:p.slug,status:p.status,creation_method:p.creation_method,template_id:p.template_id,prompt:p.prompt,content:p.content,published_at:p.published_at,created_at:p.createdAt,updated_at:p.updatedAt});
export async function listPortfolios(req,res,next){try{const rows=await Portfolio.find({userId:req.user._id}).sort({updatedAt:-1});return res.json({portfolios:rows.map(dto)});}catch(e){return next(e);}}
export async function createPortfolio(req,res,next){try{const{title,creation_method='template',template_id=null,prompt=null,content={}}=req.body;if(!title||!String(title).trim())return res.status(400).json({message:'Title is required.'});const p=await Portfolio.create({userId:req.user._id,title,creation_method,template_id,prompt,content});return res.status(201).json({portfolio:dto(p)});}catch(e){return next(e);}}
export async function getPortfolio(req,res,next){try{const p=await Portfolio.findOne({_id:req.params.id,userId:req.user._id});if(!p)return res.status(404).json({message:'Portfolio not found.'});return res.json({portfolio:dto(p)});}catch(e){return next(e);}}
export async function updatePortfolio(req,res,next){try{const p=await Portfolio.findOne({_id:req.params.id,userId:req.user._id});if(!p)return res.status(404).json({message:'Portfolio not found.'});if(req.body.title!==undefined)p.title=String(req.body.title).slice(0,120);if(req.body.content!==undefined)p.content=req.body.content;await p.save();return res.json({portfolio:dto(p)});}catch(e){return next(e);}}
export async function deletePortfolio(req,res,next){try{const p=await Portfolio.findOneAndDelete({_id:req.params.id,userId:req.user._id});if(!p)return res.status(404).json({message:'Portfolio not found.'});return res.json({success:true});}catch(e){return next(e);}}
export async function publishPortfolio(req,res,next){try{const slug=String(req.body.slug||'').trim().toLowerCase();if(!/^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$/.test(slug)||slug.includes('--'))return res.status(400).json({message:'Slug must be 3–40 characters, lowercase letters, numbers or hyphens.'});const reserved=['admin','api','app','auth','login','signup','logout','dashboard','settings','templates','pricing','p','static','assets','www','support','help','about','terms','privacy','new','edit','preview'];if(reserved.includes(slug))return res.status(400).json({message:'This slug is reserved.'});if(await Portfolio.findOne({slug,_id:{$ne:req.params.id}}))return res.status(409).json({message:'Slug is already taken.'});const p=await Portfolio.findOne({_id:req.params.id,userId:req.user._id});if(!p)return res.status(404).json({message:'Portfolio not found.'});p.slug=slug;p.status='published';p.published_content=p.content;p.published_at=new Date();await p.save();const base=(process.env.SITE_URL||process.env.CLIENT_APP_URL||'').replace(/\/$/,'');const publicUrl=base?`${base}/p/${encodeURIComponent(p.slug)}`:'';void sendPublishConfirmation(req.user._id,p.title,publicUrl);return res.json({portfolio:dto(p)});}catch(e){return next(e);}}
export async function unpublishPortfolio(req,res,next){try{const p=await Portfolio.findOne({_id:req.params.id,userId:req.user._id});if(!p)return res.status(404).json({message:'Portfolio not found.'});p.status='draft';p.published_at=null;p.published_content=null;await p.save();return res.json({portfolio:dto(p)});}catch(e){return next(e);}}

export async function checkPortfolioSlug(req, res, next) {
  try {
    const slug = String(req.query.slug || '').trim().toLowerCase();
    if (!/^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$/.test(slug) || slug.includes('--')) return res.json({ available: false });
    const filter = { slug, ...(req.query.portfolioId ? { _id: { $ne: req.query.portfolioId } } : {}) };
    return res.json({ available: !(await Portfolio.exists(filter)) });
  } catch (error) { return next(error); }
}
export async function duplicatePortfolio(req, res, next) {
  try {
    const source = await Portfolio.findOne({ _id: req.params.id, userId: req.user._id });
    if (!source) return res.status(404).json({ message: 'Portfolio not found.' });
    const copy = await Portfolio.create({ userId: req.user._id, title: `${source.title} (Copy)`.slice(0, 120), creation_method: source.creation_method, template_id: source.template_id, prompt: source.prompt, content: source.content, status: 'draft' });
    return res.status(201).json({ portfolio: dto(copy) });
  } catch (error) { return next(error); }
}
