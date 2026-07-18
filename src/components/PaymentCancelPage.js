import "./PaymentCancelPage.css";

function PaymentCancelPage() {
  const params = new URLSearchParams(window.location.search);
  const bookingId = params.get("bookingId");

  const retryUrl = bookingId
    ? `/payment?bookingId=${bookingId}`
    : "/payment";

  return (
    <div className="payment-cancel-page">
      <div className="payment-cancel-decoration decoration-one"></div>
      <div className="payment-cancel-decoration decoration-two"></div>

      <main className="payment-cancel-card">
        <div className="payment-cancel-logo">
          <span className="logo-english">Baitly</span>
          <span className="logo-divider"></span>
          <span className="logo-arabic">بيتٌ لي</span>
        </div>

        <div className="payment-cancel-icon">
          <i className="fa-solid fa-xmark"></i>
        </div>

        <span className="payment-cancel-eyebrow">Payment Not Completed</span>

        <h1>Payment Cancelled</h1>

        <p className="payment-cancel-message">
          The Stripe checkout was closed before the payment was completed.
          No payment was recorded and you were not charged.
        </p>

        {bookingId && (
          <div className="payment-cancel-booking">
            <i className="fa-solid fa-receipt"></i>
            <span>
              Booking reference: <strong>#{bookingId}</strong>
            </span>
          </div>
        )}

        <div className="payment-cancel-actions">
          <a href={retryUrl} className="cancel-primary-btn">
            <i className="fa-solid fa-rotate-right"></i>
            Try Payment Again
          </a>

          <a href="/my-bookings" className="cancel-secondary-btn">
            <i className="fa-solid fa-arrow-left"></i>
            Return to My Bookings
          </a>
        </div>

        <a href="/student-dashboard" className="cancel-dashboard-link">
          Go to Resident Dashboard
        </a>
      </main>
    </div>
  );
}

export default PaymentCancelPage;
