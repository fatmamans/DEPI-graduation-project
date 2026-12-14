import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PlanStrip } from '../../components/profile/PortfolioItems.jsx';
import { Alert } from '../../components/common/Bits.jsx';
import Icon from '../../components/common/Icon.jsx';
import { usePlan } from '../../context/PlanContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { ApiError, friendlyError } from '../../lib/errors.js';
import { listMyPayments, listPlans } from '../../services/catalogService.js';
import {
  startCheckout,
  simulateDemoCheckout,
} from '../../services/billingService.js';

const money = (c, cur) => new Intl.NumberFormat('en-US', { style: 'currency', currency: cur || 'USD' }).format(c / 100);
const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

export default function PlanPage() {
  const { plan, refresh } = usePlan();
  const [params, setParams] = useSearchParams();
  const payment = params.get('payment');
  const plans = useAsync(listPlans, []);
  const payments = useAsync(listMyPayments, []);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [waiting, setWaiting] = useState(payment === 'success');
  const tries = useRef(0);

  // After returning from the payment page we do NOT trust the URL. We poll the server, which
  // only changes after the provider's signed webhook has been verified.
  useEffect(() => {
    if (payment !== 'success' || plan?.plan_code === 'premium') { setWaiting(false); return undefined; }
    const id = setInterval(async () => {
      tries.current += 1;
      await refresh();
      if (tries.current >= 12) { clearInterval(id); setWaiting(false); }
    }, 3000);
    return () => clearInterval(id);
  }, [payment, plan?.plan_code, refresh]);

  useEffect(() => { if (plan?.plan_code === 'premium' && payment === 'success') payments.reload(); }, [plan?.plan_code]); // eslint-disable-line

  const upgrade = async () => {
    setBusy(true); setNotice(null);
    try { await startCheckout(); }
    catch (e) { setNotice({ type: e instanceof ApiError && e.code === 'payments_not_configured' ? 'info' : 'error', text: friendlyError(e) }); setBusy(false); }
  };
const runDemoCheckout = async (outcome) => {
  setBusy(true);
  setNotice(null);

  try {
    const result = await simulateDemoCheckout(outcome);

    await refresh();
    await payments.reload();

    setNotice({
      type: outcome === 'success' ? 'success' : 'info',
      text:
        outcome === 'success'
          ? 'Demo payment successful. Premium has been activated.'
          : 'Demo payment failed. Your current plan remains unchanged.',
    });

    return result;
  } catch (error) {
    setNotice({
      type: 'error',
      text: friendlyError(error),
    });
  } finally {
    setBusy(false);
  }
};
  const sub = plan?.subscription;
  const premium = plans.data?.find((p) => p.code === 'premium');
  const free = plans.data?.find((p) => p.code === 'free');
  const isPremium = plan?.plan_code === 'premium';
  const expired = sub && ['expired', 'canceled'].includes(sub.status) && !isPremium;

  return (
    <>
      <div className="nf-page-head"><div><h1>My Plan</h1><p>Your plan, monthly AI usage and subscription status.</p></div></div>

      {payment === 'success' && (isPremium
        ? <Alert type="success">Payment confirmed — Premium is active. Thank you!</Alert>
        : waiting ? <Alert type="info"><span className="nf-spin" style={{ display: 'inline-block', marginInlineEnd: 8 }} />Payment received. Waiting for confirmation from the payment provider… this usually takes a few seconds.</Alert>
          : <Alert type="warn">We have not received confirmation yet. If you were charged, Premium will activate automatically once the provider confirms — you do not need to pay again. <button className="nf-linkbtn" onClick={() => { tries.current = 0; setWaiting(true); refresh(); }}>Check again</button></Alert>)}
      {payment === 'cancelled' && <Alert type="info">Checkout was cancelled. You have not been charged.</Alert>}
      {payment === 'failed' && <Alert type="error">The payment failed. Please try again or use a different method.</Alert>}
      {(payment) && <div style={{ height: 24 }} />}

      <section className="nf-block"><PlanStrip plan={plan} /></section>

      {expired && (
        <section className="nf-block"><Alert type="warn">Your Premium subscription {sub.status === 'canceled' ? 'was canceled' : `ended on ${fmt(sub.current_period_end)}`}. You are on the Free plan: Premium templates are locked and portfolios built on them are hidden from visitors until you renew. Your content is safe.</Alert></section>
      )}
      {isPremium && sub && (
        <section className="nf-block"><div className="nf-card nf-card--pad">
          <h2 style={{ fontSize: 18 }}>Subscription</h2>
          <p className="nf-muted nf-mt-8">Status: <strong style={{ color: 'var(--nf-green)' }}>{sub.status}</strong> · {sub.cancel_at_period_end ? `Ends on ${fmt(sub.current_period_end)} (won't renew)` : `Renews / expires on ${fmt(sub.current_period_end)}`}</p>
          <p className="nf-hint nf-mt-8">To cancel or change payment details, use the link in your payment receipt emails.</p>
        </div></section>
      )}

      <section className="nf-block">
        <div className="nf-block-head"><h2>Compare plans</h2></div>
        <div className="nf-two-col">
          <article className="nf-card nf-plan" style={{ height: '100%' }}>
            <div className="nf-plan-head"><h3>Free Plan</h3>{!isPremium && <span className="nf-badge nf-badge--ok">Current</span>}</div>
            <div className="nf-plan-price">$0</div>
            <ul className="nf-checks nf-mt-24">{[`${free?.monthly_generation_limit ?? 3} new AI generations per month`, 'Free templates', 'Basic customization', 'Unlimited manual editing'].map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}</ul>
          </article>
          <article className="nf-card nf-plan nf-plan--premium" style={{ height: '100%' }}>
            <div className="nf-plan-head"><h3>Premium Plan</h3>{isPremium ? <span className="nf-badge nf-badge--ok">Current</span> : <span className="nf-badge nf-badge--premium-solid"><Icon name="award" size={12} />Premium</span>}</div>
            <div className="nf-plan-price">{premium?.price_cents == null ? 'Configured Plan' : `${money(premium.price_cents, premium.currency)}/mo`}</div>
            <ul className="nf-checks nf-mt-24">{[`${premium?.monthly_generation_limit ?? 'Expanded'} AI generations per month`, 'All Premium templates', 'Advanced AI generation from scratch', 'Advanced visual customization'].map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}</ul>
            {!isPremium && (
  <>
    <button
      type="button"
      className="nf-btn nf-btn--primary nf-btn--block"
      onClick={upgrade}
      disabled={busy}
    >
      {busy && <span className="nf-spin" />}
      Upgrade to Premium
    </button>

    {import.meta.env.DEV && (
      <div className="nf-mt-16">
        <p className="nf-hint">
          Development testing only — no real payment will be processed.
        </p>

        <button
          type="button"
          className="nf-btn nf-btn--block"
          onClick={() => runDemoCheckout('success')}
          disabled={busy}
        >
          Simulate Successful Payment
        </button>

        <button
          type="button"
          className="nf-btn nf-btn--block nf-mt-8"
          onClick={() => runDemoCheckout('failure')}
          disabled={busy}
        >
          Simulate Failed Payment
        </button>
      </div>
    )}
  </>
)}
          </article>
        </div>
        {notice && <div className="nf-mt-16"><Alert type={notice.type}>{notice.text}</Alert></div>}
      </section>

      {payments.data?.length > 0 && (
        <section className="nf-block">
          <div className="nf-block-head"><h2>Payment history</h2></div>
          <div className="nf-card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead><tr style={{ textAlign: 'start', color: 'var(--nf-muted)' }}><th style={{ padding: 14, textAlign: 'start' }}>Date</th><th style={{ textAlign: 'start' }}>Plan</th><th style={{ textAlign: 'start' }}>Amount</th><th style={{ textAlign: 'start' }}>Status</th></tr></thead>
              <tbody>{payments.data.map((p) => <tr key={p.id} style={{ borderTop: '1px solid var(--nf-border)' }}><td style={{ padding: 14 }}>{fmt(p.created_at)}</td><td>{p.plan_code}</td><td>{money(p.amount_cents, p.currency)}</td><td>{p.status}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
      {payment && <button className="nf-linkbtn" onClick={() => setParams({})}>Dismiss payment message</button>}
    </>
  );
}
