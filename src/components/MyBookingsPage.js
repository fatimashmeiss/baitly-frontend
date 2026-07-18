import { useEffect, useState } from "react";
import "./MyBookingsPage.css";
import { apiRequest, bookingApi, getArrayFromResponse } from "../api/api";

function MyBookingsPage() {
  const [refresh, setRefresh] = useState(0);
  const [backendBookings, setBackendBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [expandedBookings, setExpandedBookings] = useState({});

  const API_BASE_URL =
    process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000";

  const getCurrentUserEmailValue = () => {
    return localStorage.getItem("loggedInUserEmail") || "";
  };

  const getCurrentResidentIdValue = () => {
    return localStorage.getItem("loggedInResidentId") || "";
  };

  const getAllBookings = () => {
    return backendBookings;
  };

  const getLocalNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
  };

  const saveNotifications = (items) => {
    localStorage.setItem("notifications", JSON.stringify(items));
  };

  const formatDateToday = () => {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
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

  const getBackendFileUrl = (filePath) => {
    if (!filePath) return "";

    const path = String(filePath);

    if (
      path.startsWith("data:") ||
      path.startsWith("http") ||
      path.startsWith("blob:")
    ) {
      return path;
    }

    if (
      path.startsWith("/storage/") ||
      path.startsWith("storage/") ||
      path.startsWith("/uploads/") ||
      path.startsWith("uploads/")
    ) {
      const cleanBaseUrl = API_BASE_URL.replace(/\/$/, "");
      const cleanPath = path.startsWith("/") ? path : "/" + path;

      return cleanBaseUrl + cleanPath;
    }

    return path;
  };

  const getDormImage = (imagePath) => {
    const path = imagePath || "images/aub1.jpg";

    if (
      String(path).startsWith("http") ||
      String(path).startsWith("data:") ||
      String(path).startsWith("blob:")
    ) {
      return path;
    }

    if (
      String(path).startsWith("/storage/") ||
      String(path).startsWith("storage/") ||
      String(path).startsWith("/uploads/") ||
      String(path).startsWith("uploads/")
    ) {
      return getBackendFileUrl(path);
    }

    if (String(path).startsWith("/")) {
      return path;
    }

    const fileName = String(path).replace("images/", "").split("/").pop();

    try {
      return require(`../assets/images/${fileName}`);
    } catch {
      return require("../assets/images/aub1.jpg");
    }
  };

  const uniqueNotifications = (items) => {
    const seen = new Set();

    return items.filter((item) => {
      const key =
        item.notification_id ||
        item.id ||
        `${item.title}-${item.message}-${item.created_at}`;

      if (seen.has(key)) return false;

      seen.add(key);
      return true;
    });
  };

  const normalizeNotification = (notification) => {
    const readValue =
      notification.is_read !== undefined
        ? notification.is_read
        : notification.isRead;

    return {
      ...notification,

      notification_id: notification.notification_id || notification.id,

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
        notification.notification_type || notification.type || "notification",

      is_read:
        readValue === true ||
        readValue === 1 ||
        readValue === "1" ||
        readValue === "true",

      created_at: notification.created_at || notification.date || "",
    };
  };

  const getMyNotifications = () => {
    const currentEmail = getCurrentUserEmailValue().toLowerCase();
    const currentResidentId = String(getCurrentResidentIdValue());

    return notifications
      .map(normalizeNotification)
      .filter((notification) => {
        const notificationEmail = String(notification.email || "").toLowerCase();
        const notificationResidentId = String(notification.resident_id || "");

        return (
          notificationResidentId === currentResidentId ||
          notificationEmail === currentEmail
        );
      });
  };

  const addNotification = (residentId, notificationType, title, message) => {
    if (!residentId && !getCurrentUserEmailValue()) {
      return;
    }

    const localNotifications = getLocalNotifications();
    const notificationId = Date.now() + Math.floor(Math.random() * 1000);

    const newNotification = {
      notification_id: notificationId,
      resident_id: residentId || "",
      title: title,
      message: message,
      notification_type: notificationType,
      is_read: false,
      created_at: formatDateToday(),

      id: notificationId,
      userEmail: getCurrentUserEmailValue(),
      type: notificationType,
      isRead: false,
      date: formatDateToday(),
    };

    const updatedLocalNotifications = [newNotification, ...localNotifications];

    saveNotifications(updatedLocalNotifications);

    setNotifications((previous) =>
      uniqueNotifications([newNotification, ...previous])
    );
  };

  const getFirstDocument = (booking) => {
    if (Array.isArray(booking.documents) && booking.documents.length > 0) {
      return booking.documents[0];
    }

    if (booking.document) {
      return booking.document;
    }

    return {};
  };

  const getFirstPayment = (booking) => {
    if (Array.isArray(booking.payments) && booking.payments.length > 0) {
      return booking.payments[0];
    }

    if (booking.payment) {
      return booking.payment;
    }

    return {};
  };

  const getFirstImage = (dorm) => {
    const images = Array.isArray(dorm?.images) ? dorm.images : [];

    if (images.length === 0) return "";

    const firstImage = images[0];

    if (typeof firstImage === "string") {
      return firstImage;
    }

    return firstImage.image_url || firstImage.url || firstImage.data || "";
  };

  const normalizeBooking = (booking) => {
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};
    const document = getFirstDocument(booking);
    const payment = getFirstPayment(booking);

    return {
      ...booking,

      booking_id: booking.booking_id || booking.id,

      resident_id: booking.resident_id || booking.resident?.resident_id || "",

      resident_name:
        booking.resident_name ||
        booking.residentName ||
        booking.userName ||
        booking.studentName ||
        booking.resident?.full_name ||
        booking.resident?.name ||
        "",

      email:
        booking.email ||
        booking.userEmail ||
        booking.studentEmail ||
        booking.residentEmail ||
        booking.resident?.email ||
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
        dorm.image_url ||
        getFirstImage(dorm) ||
        "images/aub1.jpg",

      university_name:
        booking.university_name ||
        booking.university ||
        dorm.university_name ||
        dorm.university ||
        "",

      city: booking.city || dorm.city || "",
      area: booking.area || booking.location || dorm.area || dorm.location || "",

      room_id: booking.room_id || booking.roomId || room.room_id || "",
      room_number:
        booking.room_number || booking.roomNumber || room.room_number || "",
      room_type: booking.room_type || booking.roomType || room.room_type || "",
      room_price: Number(
        booking.room_price || booking.price || room.room_price || 0
      ),

      check_in_date:
        booking.check_in_date ||
        booking.checkInDate ||
        booking.moveInDate ||
        "Not selected",

      check_out_date:
        booking.check_out_date || booking.checkOutDate || "Not selected",

      total_price: Number(booking.total_price || booking.totalCost || 0),

      booking_status: formatStatus(booking.booking_status || booking.status),

      admin_note: booking.admin_note || "",

      admin_id: booking.admin_id || null,

      document_type:
        booking.document_type ||
        booking.documentType ||
        document.document_type ||
        "Not uploaded",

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

      created_at: booking.created_at || booking.createdAt || "Not specified",
    };
  };

  const loadBookings = async () => {
    try {
      const response = await bookingApi.getBookings();
      const bookingsFromBackend = getArrayFromResponse(response);

      setBackendBookings(bookingsFromBackend);
    } catch (error) {
      console.error("Failed to load bookings:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again to view your bookings.");
        window.location.href = "/login";
        return;
      }

      alert(error.message || "Could not load bookings from backend.");
    }
  };

  const loadNotifications = async () => {
    try {
      const response = await apiRequest("/api/notifications");
      const backendNotifications = getArrayFromResponse(response);
      const localNotifications = getLocalNotifications();

      setNotifications(
        uniqueNotifications([...backendNotifications, ...localNotifications])
      );
    } catch (error) {
      console.warn("Could not load notifications:", error);
      setNotifications(getLocalNotifications());
    }
  };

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

    loadBookings();
    loadNotifications();
  }, [refresh]);

  const getUserBookings = () => {
    const currentEmail = getCurrentUserEmailValue().toLowerCase();
    const currentResidentId = String(getCurrentResidentIdValue());

    const bookings = getAllBookings();

    return bookings
      .map(normalizeBooking)
      .filter((booking) => {
        const bookingEmail = (booking.email || "").toLowerCase();
        const bookingResidentId = String(booking.resident_id || "");

        return (
          bookingResidentId === currentResidentId || bookingEmail === currentEmail
        );
      })
      .sort((a, b) => Number(b.booking_id || 0) - Number(a.booking_id || 0));
  };

  const toggleBookingDetails = (bookingId) => {
    setExpandedBookings((previous) => ({
      ...previous,
      [bookingId]: !previous[bookingId],
    }));
  };

  const cancelBooking = async (bookingId) => {
    const ok = window.confirm("Are you sure you want to cancel this booking?");

    if (!ok) {
      return;
    }

    const currentEmail = getCurrentUserEmailValue().toLowerCase();
    const currentResidentId = String(getCurrentResidentIdValue());

    const bookings = getAllBookings();

    let cancelledBooking = null;

    bookings.forEach((booking) => {
      const normalized = normalizeBooking(booking);

      const sameBooking = Number(normalized.booking_id) === Number(bookingId);

      const sameResident =
        String(normalized.resident_id || "") === currentResidentId ||
        (normalized.email || "").toLowerCase() === currentEmail;

      if (
        sameBooking &&
        sameResident &&
        normalized.booking_status === "Pending"
      ) {
        cancelledBooking = normalized;
      }
    });

    if (!cancelledBooking) {
      alert("Only pending bookings can be cancelled.");
      return;
    }

    try {
      const updatePayload = {
        resident_id: Number(cancelledBooking.resident_id),
        room_id: Number(cancelledBooking.room_id),
        check_in_date: cancelledBooking.check_in_date,
        check_out_date: cancelledBooking.check_out_date,
        total_price: Number(cancelledBooking.total_price || 0),
        booking_status: "cancelled",
        admin_note: cancelledBooking.admin_note || "",
        admin_id: cancelledBooking.admin_id || null,
      };

      await bookingApi.updateBooking(bookingId, updatePayload);

      addNotification(
        cancelledBooking.resident_id || currentResidentId,
        "booking",
        "Booking Cancelled",
        "Your booking request for " +
          cancelledBooking.dorm_name +
          " has been cancelled."
      );

      alert("Booking cancelled successfully.");
      setRefresh((previous) => previous + 1);
    } catch (error) {
      console.error("Failed to cancel booking:", error);
      alert(error.message || "Could not cancel booking. Please try again.");
    }
  };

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

  const bookings = getUserBookings();
  const myNotifications = getMyNotifications();

  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter(
    (booking) => booking.booking_status === "Pending"
  ).length;
  const approvedBookings = bookings.filter(
    (booking) => booking.booking_status === "Approved"
  ).length;
  const rejectedBookings = bookings.filter(
    (booking) => booking.booking_status === "Rejected"
  ).length;
  const cancelledBookings = bookings.filter(
    (booking) => booking.booking_status === "Cancelled"
  ).length;

  const unreadNotifications = myNotifications.filter(
    (notification) => notification.is_read === false
  ).length;

  return (
    <div className="resident-bookings-page">
      <aside className="bookings-sidebar resident-sidebar">
        <div className="sidebar-logo">
          <h2>Baitly | بيتٌ لي</h2>
          <p>Resident Panel</p>
        </div>

        <ul className="sidebar-menu">
          <li>
            <a href="/student-dashboard">
              <i className="fa-solid fa-house"></i> Dashboard
            </a>
          </li>

          <li>
            <a href="/my-bookings" className="active">
              <i className="fa-solid fa-bed"></i> My Bookings
            </a>
          </li>

          <li>
            <a href="/payment">
              <i className="fa-solid fa-credit-card"></i> Payment
            </a>
          </li>

          <li>
            <a href="/maintenance">
              <i className="fa-solid fa-screwdriver-wrench"></i> Maintenance
            </a>
          </li>

          <li>
            <a href="/notifications">
              <i className="fa-solid fa-bell"></i> Notifications
            </a>
          </li>

          <li>
            <a href="/profile">
              <i className="fa-solid fa-user"></i> Profile
            </a>
          </li>

          <li>
            <a href="/housings">
              <i className="fa-solid fa-magnifying-glass"></i> Explore Dorms
            </a>
          </li>

          <li>
            <a href="/" onClick={logout}>
              <i className="fa-solid fa-right-from-bracket"></i> Logout
            </a>
          </li>
        </ul>
      </aside>

      <main className="bookings-main">
        <div className="bookings-topbar">
          <div>
            <span className="eyebrow-text">Resident Bookings</span>
            <h1>My Bookings</h1>
            <p>Track your dorm booking requests, documents, and payments.</p>
          </div>

          <div className="topbar-actions">
            <a
              href="/notifications"
              className="notification-bell"
              title="Notifications"
            >
              <i className="fa-solid fa-bell"></i>
              {unreadNotifications > 0 && (
                <span className="notification-count">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </a>

            <a href="/housings" className="bookings-primary-btn">
              <i className="fa-solid fa-plus"></i>
              New Booking
            </a>
          </div>
        </div>

        <section className="booking-summary-stats">
          <div className="summary-box">
            <div className="summary-icon">
              <i className="fa-solid fa-list"></i>
            </div>
            <div>
              <h3>{totalBookings}</h3>
              <p>Total Bookings</p>
            </div>
          </div>

          <div className="summary-box">
            <div className="summary-icon pending-icon">
              <i className="fa-solid fa-clock"></i>
            </div>
            <div>
              <h3>{pendingBookings}</h3>
              <p>Pending</p>
            </div>
          </div>

          <div className="summary-box">
            <div className="summary-icon approved-icon">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <div>
              <h3>{approvedBookings}</h3>
              <p>Approved</p>
            </div>
          </div>

          <div className="summary-box">
            <div className="summary-icon rejected-icon">
              <i className="fa-solid fa-circle-xmark"></i>
            </div>
            <div>
              <h3>{rejectedBookings}</h3>
              <p>Rejected</p>
            </div>
          </div>

          <div className="summary-box">
            <div className="summary-icon cancelled-icon">
              <i className="fa-solid fa-ban"></i>
            </div>
            <div>
              <h3>{cancelledBookings}</h3>
              <p>Cancelled</p>
            </div>
          </div>
        </section>

        {bookings.length === 0 ? (
          <div className="empty-bookings">
            <h3>No bookings yet</h3>
            <p>You have not submitted any dorm booking request yet.</p>
            <a href="/housings" className="bookings-primary-btn">
              Explore Dorms
            </a>
          </div>
        ) : (
          <section className="booking-cards">
            {bookings.map((booking) => {
              const bookingId = booking.booking_id;
              const dormId = booking.dorm_id;

              const bookingStatus = booking.booking_status || "Pending";
              const documentStatus = booking.document_status || "Pending";
              const paymentStatus = booking.payment_status || "Pending";

              const checkInDate = booking.check_in_date || "Not selected";
              const checkOutDate = booking.check_out_date || "Not selected";
              const totalPrice = booking.total_price || 0;
              const isExpanded = expandedBookings[bookingId];

              return (
                <div className="booking-card" key={bookingId}>
                  <div className="booking-card-image">
                    <img
                      src={getDormImage(booking.dorm_image)}
                      alt={booking.dorm_name || "Dorm"}
                    />
                  </div>

                  <div className="booking-card-content">
                    <div className="booking-card-header">
                      <div>
                        <h2>{booking.dorm_name || "Dorm Name"}</h2>
                        <p>
                          {booking.area ||
                            booking.city ||
                            "Location not specified"}
                        </p>
                      </div>

                      <span
                        className={`booking-status ${getStatusClass(
                          bookingStatus
                        )}`}
                      >
                        {bookingStatus}
                      </span>
                    </div>

                    <div className="booking-main-details">
                      <span>
                        <i className="fa-solid fa-door-open"></i>
                        Room {booking.room_number || "-"}
                      </span>

                      <span>
                        <i className="fa-solid fa-bed"></i>
                        {booking.room_type || "Room type not specified"}
                      </span>

                      <span>
                        <i className="fa-solid fa-calendar-check"></i>
                        Check-in: {checkInDate}
                      </span>

                      <span>
                        <i className="fa-solid fa-money-bill"></i>
                        Total: ${totalPrice}
                      </span>

                      <span>
                        <i className="fa-solid fa-credit-card"></i>
                        Payment: {paymentStatus}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="details-toggle-btn"
                      onClick={() => toggleBookingDetails(bookingId)}
                    >
                      {isExpanded ? "Hide Details" : "Show More Details"}
                      <i
                        className={
                          isExpanded
                            ? "fa-solid fa-chevron-up"
                            : "fa-solid fa-chevron-down"
                        }
                      ></i>
                    </button>

                    {isExpanded && (
                      <div className="booking-extra-details">
                        <div className="extra-details-grid">
                          <p>
                            <i className="fa-solid fa-school"></i>
                            <strong>Near:</strong>{" "}
                            {booking.university_name || "Nearby university"}
                          </p>

                          <p>
                            <i className="fa-solid fa-dollar-sign"></i>
                            <strong>Price/month:</strong> $
                            {booking.room_price || 0}
                          </p>

                          <p>
                            <i className="fa-solid fa-calendar-xmark"></i>
                            <strong>Check-out:</strong> {checkOutDate}
                          </p>

                          <p>
                            <i className="fa-solid fa-receipt"></i>
                            <strong>Payment Method:</strong>{" "}
                            {booking.payment_method || "Not paid yet"}
                          </p>

                          <p>
                            <i className="fa-solid fa-file"></i>
                            <strong>Document:</strong>{" "}
                            {booking.document_type || "Not uploaded"}
                          </p>

                          <p>
                            <i className="fa-solid fa-file-circle-check"></i>
                            <strong>Document Status:</strong> {documentStatus}
                          </p>

                          <p>
                            <i className="fa-solid fa-clock"></i>
                            <strong>Submitted:</strong>{" "}
                            {booking.created_at || "Not specified"}
                          </p>
                        </div>

                        {booking.admin_note && (
                          <div className="admin-note-box">
                            <strong>Admin Note:</strong>
                            <p>{booking.admin_note}</p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="booking-actions">
                      <a
                        href={`/housing-details?id=${dormId}`}
                        className="view-btn"
                      >
                        Dorm Details
                      </a>

                      {bookingStatus === "Pending" && (
                        <button
                          type="button"
                          onClick={() => cancelBooking(bookingId)}
                          className="cancel-btn"
                        >
                          Cancel Booking
                        </button>
                      )}

                      {bookingStatus === "Approved" &&
                        (paymentStatus === "Completed" ||
                        paymentStatus === "Paid" ? (
                          <>
                            <button
                              type="button"
                              className="disabled-btn"
                              disabled
                            >
                              Paid
                            </button>

                            <a
                              href={`/review?bookingId=${bookingId}`}
                              className="review-btn"
                            >
                              Write Review
                            </a>
                          </>
                        ) : (
                          <a
                            href={`/payment?bookingId=${bookingId}`}
                            className="success-btn"
                          >
                            Pay Now
                          </a>
                        ))}

                      {(bookingStatus === "Rejected" ||
                        bookingStatus === "Cancelled") && (
                        <button type="button" className="disabled-btn" disabled>
                          {bookingStatus}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

export default MyBookingsPage;