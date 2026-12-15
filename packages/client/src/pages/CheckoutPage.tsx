import { ArrowLeft, CreditCard } from 'lucide-react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { packByPages } from '../lib/view-as';

export function CheckoutPage() {
  useDocumentTitle('Checkout preview');
  const { setViewAs } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const pack = packByPages(params.get('pages'));
  const scan = params.get('scan');
  if (!pack) return <Navigate to="/pricing" replace />;

  const completeTestPurchase = () => {
    setViewAs(`buyer-${pack.pages}`);
    navigate(scan ? `/scans/${encodeURIComponent(scan)}/report` : '/');
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="tile flex flex-wrap items-center gap-3">
        <Link to={scan ? `/pricing?scan=${encodeURIComponent(scan)}` : '/pricing'} className="btn-icon" aria-label="Back to pricing">
          <ArrowLeft className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <p className="caps">Test checkout, visible only to you</p>
          <h1 className="text-section-heading">Checkout</h1>
        </div>
      </div>

      <div className="tiles">
        <section aria-labelledby="order-heading" className="tile flex-[1_1_340px]">
          <h2 id="order-heading" className="text-section-heading">Your order</h2>
          <dl className="divided mt-4 flex flex-col text-[14px]">
            <div className="flex justify-between gap-4 py-3"><dt>Full report, up to {pack.pages} pages</dt><dd className="font-semibold">${pack.price}</dd></div>
            <div className="flex justify-between gap-4 py-3"><dt>Billing</dt><dd className="font-semibold">Once</dd></div>
            <div className="flex items-baseline justify-between gap-4 py-3"><dt className="font-semibold">Total</dt><dd className="stat-num">${pack.price}</dd></div>
          </dl>
        </section>

        <section aria-labelledby="payment-heading" className="tile tile-butter flex flex-[1_1_340px] flex-col gap-4">
          <h2 id="payment-heading" className="flex items-center gap-2 text-section-heading">
            <CreditCard className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />Payments are off
          </h2>
          <p className="max-w-[52ch]">
            The card form would go here. This is a test, so no card is asked for and nothing is charged. Finishing it switches you to the buyer&rsquo;s view.
          </p>
          <button type="button" onClick={completeTestPurchase} className="btn btn-dark mt-auto !h-[46px] self-start !px-[22px]">
            Finish test purchase
          </button>
        </section>
      </div>
    </div>
  );
}
