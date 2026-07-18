import { useEffect, useMemo, useState } from "react";
import "./PaymentPage.css";
import {
  apiRequest,
  bookingApi,
  getArrayFromResponse,
  paymentApi,
} from "../api/api";

function PaymentPage() {
  const params = new URLSearchParams(window.location.search);
  const bookingIdFromUrl = Number(params.get("bookingId") || 0);

  const loggedInUser = localStorage.getItem("loggedInUser") || "Resident";
  const loggedInUserEmail =
    localStorage.getItem("loggedInUserEmail") || "";
  const loggedInRole =
    localStorage.getItem("loggedInRole") || "";
  const loggedInUserType =
    localStorage.getItem("loggedInUserType") || loggedInRole;
  const loggedInResidentId =
    localStorage.getItem("loggedInResidentId") || "";

  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [selectedBookingId, setSelectedBookingId] = useState(
    bookingIdFromUrl || ""
  );
  const [paymentMethod, setPaymentMethod] = useState("Stripe Checkout");

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const role = String(
      localStorage.getItem("loggedInUserType") ||
        localStorage.getItem("loggedInRole") ||
        ""
    ).toLowerCase();

    if (role !== "student" && role !== "employee" && role !== "resident") {
      window.location.href = "/login";
      return;
    }

    loadPaymentData();
    loadNotifications();
  }, []);

  const logout = (event) => {
    event.preventDefault();

    const confirmLogout = window.confirm("Are you sure you want to log out?");

    if (!confirmLogout) {
      return;
    }

    localStorage.removeItem("authToken");
    localStorage.removeItem("loggedInToken");
    localStorage.removeItem("token");

    localStorage.removeItem("loggedInAdminId");
    localStorage.removeItem("loggedInResidentId");
    localStorage.removeItem("loggedInMaintenanceId");
    localStorage.removeItem("maintenance_id");

    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("loggedInUserEmail");
    localStorage.removeItem("loggedInRole");
    localStorage.removeItem("loggedInUserType");

    window.location.href = "/";
  };

  const formatStatus = (status) => {
    const value = String(status || "Pending").trim().toLowerCase();

    if (value === "pending") return "Pending";
    if (value === "approved") return "Approved";
    if (value === "rejected") return "Rejected";
    if (value === "cancelled") return "Cancelled";
    if (value === "paid") return "Paid";
    if (value === "completed") return "Completed";
    if (value === "refunded") return "Refunded";

    return status || "Pending";
  };

  const getStatusClass = (status) => {
    return String(status || "Pending")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-");
  };

  const getLocalNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
  };

  const saveLocalNotifications = (items) => {
    localStorage.setItem("notifications", JSON.stringify(items));
  };

  const formatDateToday = () => {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const normalizeReadValue = (value) => {
    return (
      value === true ||
      value === 1 ||
      value === "1" ||
      value === "true" ||
      value === "read"
    );
  };

  const normalizeNotification = (notification) => {
    const readValue =
      notification.is_read !== undefined
        ? notification.is_read
        : notification.isRead;

    return {
      ...notification,
      notification_id:
        notification.notification_id ||
        notification.id ||
        notification.notificationId,
      resident_id:
        notification.resident_id || notification.residentId || "",
      email:
        notification.email ||
        notification.userEmail ||
        notification.residentEmail ||
        "",
      title: notification.title || "Notification",
      message: notification.message || "-",
      notification_type:
        notification.notification_type ||
        notification.type ||
        "notification",
      is_read: normalizeReadValue(readValue),
      created_at:
        notification.created_at ||
        notification.date ||
        "",
    };
  };

  const uniqueNotifications = (items) => {
    const seen = new Set();

    return items.filter((item) => {
      const normalized = normalizeNotification(item);

      const key =
        normalized.notification_id ||
        `${normalized.resident_id}-${normalized.email}-${normalized.title}-${normalized.message}`;

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
  };

  const loadNotifications = async () => {
    try {
      const response = await apiRequest("/api/notifications");
      const backendNotifications = getArrayFromResponse(response);
      const localNotifications = getLocalNotifications();

      setNotifications(
        uniqueNotifications([
          ...backendNotifications,
          ...localNotifications,
        ])
      );
    } catch (error) {
      console.warn("Could not load notifications:", error);
      setNotifications(getLocalNotifications());
    }
  };

  const isMyNotification = (notification) => {
    const normalized = normalizeNotification(notification);

    const notificationResidentId = String(
      normalized.resident_id || ""
    );
    const notificationEmail = String(
      normalized.email || ""
    ).toLowerCase();

    return (
      notificationResidentId === String(loggedInResidentId || "") ||
      notificationEmail === loggedInUserEmail.toLowerCase()
    );
  };

  const addLocalNotification = (title, message) => {
    const notificationId =
      Date.now() + Math.floor(Math.random() * 1000);

    const newNotification = {
      notification_id: notificationId,
      resident_id: loggedInResidentId || "",
      email: loggedInUserEmail || "",
      title,
      message,
      notification_type: "payment",
      is_read: false,
      created_at: formatDateToday(),

      id: notificationId,
      userEmail: loggedInUserEmail || "",
      type: "payment",
      isRead: false,
      date: formatDateToday(),
    };

    const updatedNotifications = [
      newNotification,
      ...getLocalNotifications(),
    ];

    saveLocalNotifications(updatedNotifications);

    setNotifications((previous) =>
      uniqueNotifications([
        newNotification,
        ...previous,
      ])
    );
  };

  const getFirstDocument = (booking) => {
    if (
      Array.isArray(booking.documents) &&
      booking.documents.length > 0
    ) {
      return booking.documents[0];
    }

    if (booking.document) {
      return booking.document;
    }

    return {};
  };

  const getFirstPayment = (booking) => {
    if (
      Array.isArray(booking.payments) &&
      booking.payments.length > 0
    ) {
      return booking.payments[0];
    }

    if (booking.payment) {
      return booking.payment;
    }

    const foundPayment = payments.find((payment) => {
      return (
        Number(
          payment.booking_id ||
            payment.bookingId
        ) ===
        Number(
          booking.booking_id ||
            booking.id
        )
      );
    });

    return foundPayment || {};
  };

  const normalizeBooking = (booking) => {
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};
    const resident = booking.resident || {};
    const document = getFirstDocument(booking);
    const payment = getFirstPayment(booking);

    return {
      ...booking,
      booking_id:
        booking.booking_id || booking.id,
      resident_id:
        booking.resident_id ||
        resident.resident_id ||
        resident.id ||
        "",
      resident_name:
        booking.resident_name ||
        booking.residentName ||
        booking.userName ||
        booking.studentName ||
        resident.full_name ||
        resident.name ||
        `${resident.first_name || ""} ${
          resident.last_name || ""
        }`.trim() ||
        "",
      email:
        booking.email ||
        booking.userEmail ||
        booking.studentEmail ||
        booking.residentEmail ||
        resident.email ||
        "",
      dorm_id:
        booking.dorm_id ||
        booking.housingId ||
        dorm.dorm_id ||
        dorm.id ||
        room.dorm_id,
      dorm_name:
        booking.dorm_name ||
        booking.housingName ||
        dorm.dorm_name ||
        dorm.name ||
        "Dorm Name",
      dorm_image:
        booking.dorm_image ||
        booking.housingImage ||
        "images/aub1.jpg",
      city:
        booking.city ||
        dorm.city ||
        "",
      area:
        booking.area ||
        booking.location ||
        dorm.area ||
        dorm.location ||
        "",
      room_id:
        booking.room_id ||
        booking.roomId ||
        room.room_id ||
        room.id ||
        "",
      room_number:
        booking.room_number ||
        booking.roomNumber ||
        room.room_number ||
        "",
      room_type:
        booking.room_type ||
        booking.roomType ||
        room.room_type ||
        "",
      room_price: Number(
        booking.room_price ||
          booking.price ||
          room.room_price ||
          0
      ),
      check_in_date:
        booking.check_in_date ||
        booking.checkInDate ||
        "-",
      check_out_date:
        booking.check_out_date ||
        booking.checkOutDate ||
        "-",
      total_price: Number(
        booking.total_price ||
          booking.totalCost ||
          booking.price ||
          0
      ),
      booking_status: formatStatus(
        booking.booking_status ||
          booking.status
      ),
      document_status: formatStatus(
        booking.document_status ||
          booking.documentStatus ||
          document.document_status ||
          "Pending"
      ),
      payment_status: formatStatus(
        booking.payment_status ||
          booking.paymentStatus ||
          payment.payment_status ||
          "Pending"
      ),
      payment_method:
        booking.payment_method ||
        booking.paymentMethod ||
        payment.payment_method ||
        "Not paid yet",
      payment_date:
        booking.payment_date ||
        booking.paymentDate ||
        payment.created_at ||
        "",
      created_at:
        booking.created_at ||
        booking.createdAt ||
        "",
    };
  };

  const normalizePayment = (payment) => {
    const booking = payment.booking || {};
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};
    const resident = booking.resident || {};

    return {
      ...payment,
      payment_id:
        payment.payment_id ||
        payment.paymentId ||
        payment.id,
      booking_id:
        payment.booking_id ||
        payment.bookingId ||
        booking.booking_id,
      resident_id:
        payment.resident_id ||
        booking.resident_id ||
        resident.resident_id ||
        "",
      resident_name:
        payment.resident_name ||
        payment.userName ||
        payment.studentName ||
        resident.full_name ||
        resident.name ||
        loggedInUser ||
        "",
      email:
        payment.email ||
        payment.userEmail ||
        payment.studentEmail ||
        resident.email ||
        loggedInUserEmail ||
        "",
      dorm_id:
        payment.dorm_id ||
        booking.dorm_id ||
        dorm.dorm_id,
      dorm_name:
        payment.dorm_name ||
        payment.housingName ||
        dorm.dorm_name ||
        dorm.name ||
        "Dorm Name",
      room_id:
        payment.room_id ||
        booking.room_id ||
        room.room_id ||
        "",
      room_number:
        payment.room_number ||
        payment.roomNumber ||
        room.room_number ||
        "",
      room_type:
        payment.room_type ||
        payment.roomType ||
        room.room_type ||
        "",
      amount: Number(payment.amount || 0),
      payment_method:
        payment.payment_method ||
        payment.method ||
        "-",
      payment_status: formatStatus(
        payment.payment_status ||
          payment.status ||
          "Completed"
      ),
      payment_date:
        payment.payment_date ||
        payment.paymentDate ||
        payment.created_at ||
        "-",
    };
  };

  const loadPaymentData = async () => {
    setIsLoading(true);

    try {
      const [
        bookingsResponse,
        paymentsResponse,
      ] = await Promise.all([
        bookingApi.getBookings(),
        paymentApi.getPayments(),
      ]);

      const loadedBookings =
        getArrayFromResponse(bookingsResponse);
      const loadedPayments =
        getArrayFromResponse(paymentsResponse);

      setBookings(loadedBookings);
      setPayments(loadedPayments);
    } catch (error) {
      console.error(
        "Failed to load payment data:",
        error
      );

      if (
        error.message &&
        error.message
          .toLowerCase()
          .includes("unauthorized")
      ) {
        alert(
          "Please login again to continue."
        );
        window.location.href = "/login";
        return;
      }

      alert(
        error.message ||
          "Could not load payment data."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const normalizedBookings = useMemo(() => {
    return bookings.map(normalizeBooking);
  }, [bookings, payments]);

  const myBookings = useMemo(() => {
    return normalizedBookings.filter(
      (booking) => {
        const bookingEmail = String(
          booking.email || ""
        ).toLowerCase();

        const bookingResidentId = String(
          booking.resident_id || ""
        );

        return (
          bookingResidentId ===
            String(
              loggedInResidentId || ""
            ) ||
          bookingEmail ===
            loggedInUserEmail.toLowerCase()
        );
      }
    );
  }, [
    normalizedBookings,
    loggedInResidentId,
    loggedInUserEmail,
  ]);

  const payableBookings = useMemo(() => {
    return myBookings.filter(
      (booking) => {
        const paid =
          booking.payment_status ===
            "Completed" ||
          booking.payment_status ===
            "Paid";

        return (
          booking.booking_status ===
            "Approved" && !paid
        );
      }
    );
  }, [myBookings]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (
      selectedBookingId &&
      !payableBookings.some(
        (booking) =>
          Number(booking.booking_id) ===
          Number(selectedBookingId)
      )
    ) {
      setSelectedBookingId("");
    }

    if (
      !selectedBookingId &&
      bookingIdFromUrl &&
      payableBookings.some(
        (booking) =>
          Number(booking.booking_id) ===
          Number(bookingIdFromUrl)
      )
    ) {
      setSelectedBookingId(
        bookingIdFromUrl
      );
    }
  }, [
    isLoading,
    payableBookings,
    selectedBookingId,
    bookingIdFromUrl,
  ]);

  const selectedBooking =
    payableBookings.find(
      (booking) =>
        Number(booking.booking_id) ===
        Number(selectedBookingId)
    ) || null;

  const normalizedPayments =
    payments.map(normalizePayment);

  const userPayments =
    normalizedPayments
      .filter((payment) => {
        const paymentEmail = String(
          payment.email || ""
        ).toLowerCase();

        const paymentResidentId = String(
          payment.resident_id || ""
        );

        return (
          paymentResidentId ===
            String(
              loggedInResidentId || ""
            ) ||
          paymentEmail ===
            loggedInUserEmail.toLowerCase()
        );
      })
      .sort(
        (a, b) =>
          Number(
            b.payment_id || 0
          ) -
          Number(
            a.payment_id || 0
          )
      );

  const amount = Number(
    selectedBooking?.total_price ||
      selectedBooking?.room_price ||
      0
  );

  const handleBookingSelection = (
    event
  ) => {
    const value = event.target.value;
    setSelectedBookingId(value);

    if (value) {
      const newUrl =
        `/payment?bookingId=${value}`;
      window.history.replaceState(
        {},
        "",
        newUrl
      );
    } else {
      window.history.replaceState(
        {},
        "",
        "/payment"
      );
    }
  };

  const handleSubmit = async (
    event
  ) => {
    event.preventDefault();

    if (!selectedBooking) {
      alert(
        "Please choose an approved unpaid booking first."
      );
      return;
    }

    if (!paymentMethod) {
      alert(
        "Please select a payment method."
      );
      return;
    }

    const paymentAmount = Number(
      selectedBooking.total_price ||
        selectedBooking.room_price ||
        0
    );

    if (paymentAmount <= 0) {
      alert(
        "Payment amount must be greater than zero."
      );
      return;
    }

    const alreadyPaid =
      payments
        .map(normalizePayment)
        .some((payment) => {
          return (
            Number(
              payment.booking_id
            ) ===
              Number(
                selectedBooking.booking_id
              ) &&
            (payment.payment_status ===
              "Completed" ||
              payment.payment_status ===
                "Paid")
          );
        });

    if (alreadyPaid) {
      alert(
        "This booking has already been paid."
      );
      await loadPaymentData();
      return;
    }

    setIsSubmitting(true);

    try {
      if (
        paymentMethod ===
        "Test Payment"
      ) {
        await paymentApi.createPayment({
          booking_id: Number(
            selectedBooking.booking_id
          ),
          amount: paymentAmount,
          payment_method:
            "Test Payment",
          payment_status: "paid",
        });

        addLocalNotification(
          "Payment Completed",
          `Your payment for ${
            selectedBooking.dorm_name ||
            "your booking"
          } has been completed successfully.`
        );

        alert(
          "Test payment completed successfully."
        );

        window.location.href =
          "/my-bookings";
        return;
      }

      const checkoutResponse =
        await paymentApi.createStripeCheckoutSession(
          {
            booking_id: Number(
              selectedBooking.booking_id
            ),
            amount: paymentAmount,
          }
        );

      const checkoutUrl =
        checkoutResponse?.checkout_url ||
        checkoutResponse?.url ||
        checkoutResponse?.data
          ?.checkout_url;

      if (!checkoutUrl) {
        throw new Error(
          "Stripe checkout URL was not returned."
        );
      }

      window.location.assign(
        checkoutUrl
      );
    } catch (error) {
      console.error(
        "Failed to complete payment:",
        error
      );

      alert(
        error.message ||
          "Payment could not be completed."
      );

      setIsSubmitting(false);
    }
  };

  const canShowPaymentForm =
    Boolean(selectedBooking) &&
    (loggedInUserType ===
      "student" ||
      loggedInUserType ===
        "employee" ||
      loggedInUserType ===
        "resident");

  const unreadNotifications =
    notifications
      .map(normalizeNotification)
      .filter((notification) => {
        return (
          isMyNotification(
            notification
          ) &&
          notification.is_read ===
            false
        );
      }).length;

  const totalPaid =
    userPayments
      .filter((payment) => {
        return (
          payment.payment_status ===
            "Completed" ||
          payment.payment_status ===
            "Paid"
        );
      })
      .reduce(
        (sum, payment) =>
          sum +
          Number(
            payment.amount || 0
          ),
        0
      );

  const completedPayments =
    userPayments.filter((payment) => {
      return (
        payment.payment_status ===
          "Completed" ||
        payment.payment_status ===
          "Paid"
      );
    }).length;

  const pendingPayments =
    payableBookings.length;

  return (
    <div className="resident-payment-page payment-layout">
      <aside className="payment-sidebar resident-sidebar">
        <div className="sidebar-logo">
          <h2>Baitly | بيتٌ لي</h2>
          <p>Resident Panel</p>
        </div>

        <ul className="sidebar-menu">
          <li>
            <a href="/student-dashboard">
              <i className="fa-solid fa-house"></i>{" "}
              Dashboard
            </a>
          </li>

          <li>
            <a href="/my-bookings">
              <i className="fa-solid fa-bed"></i>{" "}
              My Bookings
            </a>
          </li>

          <li>
            <a
              href="/payment"
              className="active"
            >
              <i className="fa-solid fa-credit-card"></i>{" "}
              Payment
            </a>
          </li>

          <li>
            <a href="/maintenance">
              <i className="fa-solid fa-screwdriver-wrench"></i>{" "}
              Maintenance
            </a>
          </li>

          <li>
            <a href="/notifications">
              <i className="fa-solid fa-bell"></i>{" "}
              Notifications
            </a>
          </li>

          <li>
            <a href="/profile">
              <i className="fa-solid fa-user"></i>{" "}
              Profile
            </a>
          </li>

          <li>
            <a href="/housings">
              <i className="fa-solid fa-magnifying-glass"></i>{" "}
              Explore Dorms
            </a>
          </li>

          <li>
            <a
              href="/"
              onClick={logout}
            >
              <i className="fa-solid fa-right-from-bracket"></i>{" "}
              Logout
            </a>
          </li>
        </ul>
      </aside>

      <main className="payment-main">
        <div className="payment-topbar">
          <div>
            <span className="eyebrow-text">
              Resident Payment
            </span>

            <h1>Payment</h1>

            <p>
              Choose an approved booking,
              pay securely, and view your
              payment history.
            </p>
          </div>

          <div className="topbar-actions">
            <a
              href="/notifications"
              className="notification-bell"
              title="Notifications"
            >
              <i className="fa-solid fa-bell"></i>

              {unreadNotifications >
                0 && (
                <span className="notification-count">
                  {unreadNotifications >
                  99
                    ? "99+"
                    : unreadNotifications}
                </span>
              )}
            </a>

            <a
              href="/my-bookings"
              className="payment-primary-btn"
            >
              <i className="fa-solid fa-arrow-left"></i>
              My Bookings
            </a>
          </div>
        </div>

        <section className="payment-stats">
          <div className="payment-stat-card">
            <div className="payment-stat-icon total-icon">
              <i className="fa-solid fa-receipt"></i>
            </div>

            <div>
              <h3>
                {userPayments.length}
              </h3>
              <p>Total Payments</p>
            </div>
          </div>

          <div className="payment-stat-card">
            <div className="payment-stat-icon completed-icon">
              <i className="fa-solid fa-circle-check"></i>
            </div>

            <div>
              <h3>
                {completedPayments}
              </h3>
              <p>Completed</p>
            </div>
          </div>

          <div className="payment-stat-card">
            <div className="payment-stat-icon pending-icon">
              <i className="fa-solid fa-clock"></i>
            </div>

            <div>
              <h3>
                {pendingPayments}
              </h3>
              <p>Ready to Pay</p>
            </div>
          </div>

          <div className="payment-stat-card">
            <div className="payment-stat-icon amount-icon">
              <i className="fa-solid fa-dollar-sign"></i>
            </div>

            <div>
              <h3>
                $
                {totalPaid.toFixed(2)}
              </h3>
              <p>Total Paid</p>
            </div>
          </div>
        </section>

        <section className="payable-bookings-section">
          <div className="section-heading">
            <h2>
              Choose a Booking to Pay
            </h2>

            <p>
              Only approved and unpaid
              bookings are shown here.
            </p>
          </div>

          {isLoading ? (
            <div className="payment-warning">
              Loading your bookings...
            </div>
          ) : payableBookings.length ===
            0 ? (
            <div className="payment-empty compact-empty">
              <div className="empty-icon">
                <i className="fa-solid fa-circle-check"></i>
              </div>

              <h3>
                No booking needs payment
              </h3>

              <p>
                You currently have no
                approved unpaid bookings.
              </p>
            </div>
          ) : (
            <div className="booking-picker-grid">
              {payableBookings.map(
                (booking) => {
                  const isSelected =
                    Number(
                      selectedBookingId
                    ) ===
                    Number(
                      booking.booking_id
                    );

                  const bookingAmount =
                    Number(
                      booking.total_price ||
                        booking.room_price ||
                        0
                    );

                  return (
                    <button
                      type="button"
                      className={
                        isSelected
                          ? "booking-payment-option selected"
                          : "booking-payment-option"
                      }
                      key={
                        booking.booking_id
                      }
                      onClick={() => {
                        setSelectedBookingId(
                          booking.booking_id
                        );

                        window.history.replaceState(
                          {},
                          "",
                          `/payment?bookingId=${booking.booking_id}`
                        );
                      }}
                    >
                      <span className="booking-option-check">
                        <i
                          className={
                            isSelected
                              ? "fa-solid fa-circle-check"
                              : "fa-regular fa-circle"
                          }
                        ></i>
                      </span>

                      <span className="booking-option-content">
                        <strong>
                          {booking.dorm_name}
                        </strong>

                        <small>
                          Room{" "}
                          {booking.room_number ||
                            "-"}{" "}
                          ·{" "}
                          {booking.room_type ||
                            "Room"}
                        </small>
                      </span>

                      <span className="booking-option-price">
                        $
                        {bookingAmount.toFixed(
                          2
                        )}
                      </span>
                    </button>
                  );
                }
              )}
            </div>
          )}
        </section>

        <section className="payment-container">
          <div className="payment-summary-card">
            <div className="section-heading">
              <h2>Booking Summary</h2>
              <p>
                Details for the booking
                selected above.
              </p>
            </div>

            {!selectedBooking ? (
              <div className="payment-warning">
                Choose one of your approved
                unpaid bookings to continue.
              </div>
            ) : (
              <>
                <div className="summary-title-row">
                  <div>
                    <h3>
                      {
                        selectedBooking.dorm_name
                      }
                    </h3>

                    <p>
                      {selectedBooking.area ||
                        selectedBooking.city ||
                        "-"}
                    </p>
                  </div>

                  <span className="status-badge approved">
                    Approved
                  </span>
                </div>

                <div className="summary-details-grid">
                  <span>
                    <i className="fa-solid fa-door-open"></i>
                    <strong>
                      Room:
                    </strong>{" "}
                    {selectedBooking.room_number ||
                      "-"}
                  </span>

                  <span>
                    <i className="fa-solid fa-bed"></i>
                    <strong>
                      Type:
                    </strong>{" "}
                    {selectedBooking.room_type ||
                      "-"}
                  </span>

                  <span>
                    <i className="fa-solid fa-calendar-check"></i>
                    <strong>
                      Check-in:
                    </strong>{" "}
                    {selectedBooking.check_in_date ||
                      "-"}
                  </span>

                  <span>
                    <i className="fa-solid fa-calendar-xmark"></i>
                    <strong>
                      Check-out:
                    </strong>{" "}
                    {selectedBooking.check_out_date ||
                      "-"}
                  </span>

                  <span>
                    <i className="fa-solid fa-file-circle-check"></i>
                    <strong>
                      Document:
                    </strong>{" "}
                    {selectedBooking.document_status ||
                      "Pending"}
                  </span>

                  <span>
                    <i className="fa-solid fa-credit-card"></i>
                    <strong>
                      Payment:
                    </strong>{" "}
                    {selectedBooking.payment_status ||
                      "Pending"}
                  </span>
                </div>

                <div className="summary-total-box">
                  <p>Total Cost</p>
                  <h3>
                    ${amount.toFixed(2)}
                  </h3>
                </div>
              </>
            )}
          </div>

          <div className="payment-form-card">
            <div className="section-heading">
              <h2>Online Payment</h2>

              <p>
                Select how you want to
                complete the payment.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="selectedBooking">
                  Selected Booking
                </label>

                <select
                  id="selectedBooking"
                  value={selectedBookingId}
                  onChange={
                    handleBookingSelection
                  }
                  disabled={
                    payableBookings.length ===
                      0 ||
                    isSubmitting
                  }
                >
                  <option value="">
                    Choose a booking
                  </option>

                  {payableBookings.map(
                    (booking) => (
                      <option
                        value={
                          booking.booking_id
                        }
                        key={
                          booking.booking_id
                        }
                      >
                        {booking.dorm_name} -
                        Room{" "}
                        {booking.room_number ||
                          "-"}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="paymentMethod">
                  Payment Method
                </label>

                <select
                  id="paymentMethod"
                  value={paymentMethod}
                  onChange={(event) =>
                    setPaymentMethod(
                      event.target.value
                    )
                  }
                  disabled={
                    !canShowPaymentForm ||
                    isSubmitting
                  }
                  required
                >
                  <option value="Stripe Checkout">
                    Stripe Checkout
                  </option>

                  <option value="Test Payment">
                    Test Payment
                  </option>
                </select>
              </div>

              <div className="payment-total-box">
                <p>Payment Amount</p>

                <h3>
                  ${amount.toFixed(2)}
                </h3>

                {paymentMethod ===
                "Stripe Checkout" ? (
                  <small>
                    You will be redirected
                    to Stripe Checkout. If
                    you cancel, you will
                    return to a clean
                    cancellation page.
                  </small>
                ) : (
                  <small>
                    Test Payment completes
                    the demo workflow without
                    opening Stripe.
                  </small>
                )}
              </div>

              <button
                type="submit"
                className="payment-primary-btn full-width-btn"
                disabled={
                  !canShowPaymentForm ||
                  isSubmitting
                }
              >
                {isSubmitting
                  ? "Processing..."
                  : paymentMethod ===
                    "Stripe Checkout"
                  ? "Pay with Stripe"
                  : "Complete Test Payment"}
              </button>
            </form>
          </div>
        </section>

        <section className="payment-history-section">
          <div className="section-heading">
            <h2>Payment History</h2>

            <p>
              All your previous payment
              records.
            </p>
          </div>

          {userPayments.length === 0 ? (
            <div className="payment-empty">
              <div className="empty-icon">
                <i className="fa-solid fa-receipt"></i>
              </div>

              <h3>No payments yet</h3>

              <p>
                You have not completed any
                payment yet.
              </p>
            </div>
          ) : (
            <div className="payment-history-list">
              {userPayments.map(
                (payment) => (
                  <div
                    className="payment-history-card"
                    key={
                      payment.payment_id
                    }
                  >
                    <div className="history-main">
                      <h3>
                        {
                          payment.dorm_name
                        }
                      </h3>

                      <div className="history-details">
                        <span>
                          <i className="fa-solid fa-receipt"></i>
                          Payment ID:{" "}
                          {
                            payment.payment_id
                          }
                        </span>

                        <span>
                          <i className="fa-solid fa-door-open"></i>
                          Room:{" "}
                          {payment.room_number ||
                            "-"}{" "}
                          -{" "}
                          {payment.room_type ||
                            "-"}
                        </span>

                        <span>
                          <i className="fa-solid fa-money-bill"></i>
                          Amount: $
                          {
                            payment.amount
                          }
                        </span>

                        <span>
                          <i className="fa-solid fa-credit-card"></i>
                          Method:{" "}
                          {
                            payment.payment_method
                          }
                        </span>

                        <span>
                          <i className="fa-solid fa-calendar-days"></i>
                          Date:{" "}
                          {
                            payment.payment_date
                          }
                        </span>
                      </div>
                    </div>

                    <span
                      className={`payment-status ${getStatusClass(
                        payment.payment_status ||
                          "Completed"
                      )}`}
                    >
                      {payment.payment_status ||
                        "Completed"}
                    </span>
                  </div>
                )
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default PaymentPage;
