import crypto from 'node:crypto';
import User from '../models/User.js';
import Payment from '../models/Payment.js';
import StripeEvent from '../models/StripeEvent.js';

export async function listPayments(req,res,next){try{
  const payments=await Payment.find({userId:req.user._id}).sort({createdAt:-1}).limit(100).lean();
  return res.json({payments:payments.map(p=>({id:String(p._id),created_at:p.paidAt||p.createdAt,plan_code:p.plan,amount_cents:p.amount,currency:p.currency,status:p.status}))});
}catch(e){return next(e);}}

export async function createCheckout(req,res,next){try{
  if(!process.env.STRIPE_SECRET_KEY||!process.env.STRIPE_PRICE_ID_PREMIUM)return res.status(503).json({code:'payments_not_configured',message:'Stripe is not configured. Set STRIPE_SECRET_KEY and STRIPE_PRICE_ID_PREMIUM on the Backend.'});
  if(req.user.plan_code==='premium')return res.status(409).json({code:'already_premium',message:'This account already has Premium.'});
  const base=(process.env.SITE_URL||process.env.CLIENT_APP_URL||'http://localhost:5173').replace(/\/$/,'');
  const form=new URLSearchParams({mode:'subscription','line_items[0][price]':process.env.STRIPE_PRICE_ID_PREMIUM,'line_items[0][quantity]':'1','success_url':`${base}/app/plan?payment=success`,'cancel_url':`${base}/app/plan?payment=cancelled`,'client_reference_id':String(req.user._id),'metadata[userId]':String(req.user._id),'metadata[plan]':'premium','subscription_data[metadata][userId]':String(req.user._id),'customer_email':req.user.email});
  const response=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:`Bearer ${process.env.STRIPE_SECRET_KEY}`,'Content-Type':'application/x-www-form-urlencoded'},body:form});
  const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.error?.message||'Stripe checkout could not be created.'),{status:502,code:'stripe_checkout_failed'});
  await Payment.findOneAndUpdate({stripeSessionId:data.id},{$setOnInsert:{userId:req.user._id,stripeSessionId:data.id,amount:0,currency:'usd',status:'pending',plan:'premium'}},{upsert:true,new:true});
  return res.json({url:data.url});
}catch(e){return next(e);}}

function verifyStripeSignature(rawBody, header, secret){
  if(!Buffer.isBuffer(rawBody)||!header||!secret)return false;
  const parts=Object.fromEntries(header.split(',').map(x=>x.split('=')));
  const timestamp=Number(parts.t), signature=parts.v1;
  if(!timestamp||!signature||Math.abs(Date.now()/1000-timestamp)>300)return false;
  const expected=crypto.createHmac('sha256',secret).update(`${timestamp}.${rawBody.toString('utf8')}`).digest('hex');
  const a=Buffer.from(expected,'hex'),b=Buffer.from(signature,'hex');return a.length===b.length&&crypto.timingSafeEqual(a,b);
}

export async function stripeWebhook(req,res,next){try{
  if(!process.env.STRIPE_WEBHOOK_SECRET)return res.status(503).send('Webhook is not configured.');
  if(!verifyStripeSignature(req.body,req.headers['stripe-signature'],process.env.STRIPE_WEBHOOK_SECRET))return res.status(400).send('Invalid signature.');
  const event=JSON.parse(req.body.toString('utf8'));
  if(await StripeEvent.exists({id:event.id}))return res.json({received:true,duplicate:true});
  const object=event.data?.object||{};
  if(event.type==='checkout.session.completed'&&object.mode==='subscription'){
    const userId=object.metadata?.userId||object.client_reference_id;
    const user=await User.findById(userId);
    if(user){user.stripeCustomerId=String(object.customer||'');user.stripeSubscriptionId=String(object.subscription||'');user.subscription={status:object.payment_status==='paid'?'active':'incomplete',stripe_subscription_id:String(object.subscription||''),current_period_end:null,cancel_at_period_end:false};if(object.payment_status==='paid')user.plan_code='premium';await user.save();
      await Payment.findOneAndUpdate({stripeSessionId:object.id},{$set:{userId:user._id,amount:object.amount_total||0,currency:object.currency||'usd',status:object.payment_status==='paid'?'paid':'pending',paidAt:object.payment_status==='paid'?new Date():null}},{upsert:true});}
  }
  if(event.type==='invoice.paid'||event.type==='invoice.payment_failed'){
    const user=await User.findOne({stripeCustomerId:String(object.customer||'')});
    if(user){await Payment.findOneAndUpdate({stripeInvoiceId:object.id},{$set:{userId:user._id,stripeInvoiceId:object.id,amount:object.amount_paid||object.amount_due||0,currency:object.currency||'usd',status:event.type==='invoice.paid'?'paid':'failed',paidAt:event.type==='invoice.paid'?new Date():null,plan:'premium'}},{upsert:true});if(event.type==='invoice.paid')user.plan_code='premium';await user.save();}
  }
  if(event.type==='customer.subscription.deleted'||event.type==='customer.subscription.updated'){
    const sub=object;const user=await User.findOne({stripeSubscriptionId:String(sub.id)});
    if(user){const active=['active','trialing'].includes(sub.status);user.plan_code=active?'premium':'free';user.subscription={status:sub.status,current_period_end:sub.current_period_end?new Date(sub.current_period_end*1000):null,cancel_at_period_end:Boolean(sub.cancel_at_period_end),stripe_subscription_id:String(sub.id)};await user.save();}
  }
  await StripeEvent.create({id:event.id,type:event.type});
  return res.json({received:true});
}catch(e){return next(e);}}
/**
 * Development-only payment simulation.
 * This endpoint must never be available in production.
 */
export async function createDemoCheckout(req, res, next) {
  try {
    if (process.env.NODE_ENV !== 'development') {
      return res.status(404).json({
        code: 'not_found',
        message: 'Not found.',
      });
    }

    const outcome = req.body?.outcome;

    if (!['success', 'failure'].includes(outcome)) {
      return res.status(400).json({
        code: 'invalid_demo_outcome',
        message: 'Outcome must be success or failure.',
      });
    }

    if (outcome === 'success' && req.user.plan_code === 'premium') {
      return res.status(409).json({
        code: 'already_premium',
        message: 'This account already has Premium.',
      });
    }

    const paid = outcome === 'success';

    const payment = await Payment.create({
      userId: req.user._id,
      provider: 'demo',
      amount: 0,
      currency: 'usd',
      plan: 'premium',
      status: paid ? 'paid' : 'failed',
      paidAt: paid ? new Date() : null,
    });

    if (paid) {
      req.user.plan_code = 'premium';

      req.user.subscription = {
        status: 'active',
        provider: 'demo',
        demo: true,
        stripe_subscription_id: '',
        current_period_end: null,
        cancel_at_period_end: false,
      };

      await req.user.save();
    }

    return res.json({
      success: true,
      outcome,
      plan_code: req.user.plan_code,
      paymentId: String(payment._id),
    });
  } catch (error) {
    return next(error);
  }
}