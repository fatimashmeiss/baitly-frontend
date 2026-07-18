import { useEffect, useState } from "react";
import "./StudentDashboardPage.css";
import { apiRequest, bookingApi, getArrayFromResponse } from "../api/api";

function StudentDashboardPage() {
  const loggedInResidentId = localStorage.getItem("loggedInResidentId") || "";
  const loggedInUserEmail = (
    localStorage.getItem("loggedInUserEmail") || ""
  ).toLowerCase();
  const loggedInUserName = localStorage.getItem("loggedInUser") || "Resident";
  const loggedInUserType =
    localStorage.getItem("loggedInUserType") ||
    localStorage.getItem("loggedInRole") ||
    "student";

  const [residents, setResidents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (
      loggedInUserType !== "student" &&
      loggedInUserType !== "employee" &&
      localStorage.getItem("loggedInRole") !== "resident"
    ) {
      window.location.href = "/login";
      return;
    }

    loadDashboardData();
  }, []);

  const getDormImage = (imagePath) => {
    const path = imagePath || "images/aub1.jpg";

    if (
      String(path).startsWith("data:") ||
      String(path).startsWith("http") ||
      String(path).startsWith("/")
    ) {
      return path;
    }

    const fileName = String(path).replace("images/", "");

    try {
      return require(`../assets/images/${fileName}`);
    } catch {
      return require("../assets/images/aub1.jpg");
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

  const formatStatus = (status) => {
    const value = String(status || "Pending").trim().toLowerCase();

    if (value === "pending") return "Pending";
    if (value === "approved") return "Approved";
    if (value === "rejected") return "Rejected";
    if (value === "cancelled") return "Cancelled";
    if (value === "paid") return "Paid";
    if (value === "completed") return "Completed";
    if (value === "refunded") return "Refunded";
    if (value === "in_progress") return "In Progress";
    if (value === "in progress") return "In Progress";

    return status || "Pending";
  };

  const getLocalNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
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

  const loadDashboardData = async () => {
    setIsLoading(true);

    try {
      const bookingsResponse = await bookingApi.getBookings();
      setBookings(getArrayFromResponse(bookingsResponse));
    } catch (error) {
      console.error("Failed to load dashboard bookings:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again to continue.");
        window.location.href = "/login";
        return;
      }
    }

    try {
      const paymentsResponse = await apiRequest("/api/payments");
      setPayments(getArrayFromResponse(paymentsResponse));
    } catch (error) {
      console.warn("Could not load payments:", error);
      setPayments([]);
    }

    try {
      const residentsResponse = await apiRequest("/api/residents");
      setResidents(getArrayFromResponse(residentsResponse));
    } catch (error) {
      console.warn("Could not load residents:", error);
      setResidents([]);
    }

    try {
      const maintenanceResponse = await apiRequest("/api/maintenance-requests");
      setMaintenanceRequests(getArrayFromResponse(maintenanceResponse));
    } catch (error) {
      console.warn("Could not load maintenance requests:", error);
      setMaintenanceRequests([]);
    }

    try {
      const notificationsResponse = await apiRequest("/api/notifications");
      const backendNotifications = getArrayFromResponse(notificationsResponse);
      const localNotifications = getLocalNotifications();

      setNotifications(
        uniqueNotifications([...backendNotifications, ...localNotifications])
      );
    } catch (error) {
      console.warn("Could not load notifications:", error);
      setNotifications(getLocalNotifications());
    }

    setIsLoading(false);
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

    const foundPayment = payments.find((payment) => {
      return (
        Number(payment.booking_id || payment.bookingId) ===
        Number(booking.booking_id || booking.id)
      );
    });

    return foundPayment || {};
  };

  const normalizeResident = (resident) => {
    const user = resident.user || {};

    const firstName =
      resident.first_name || resident.firstName || user.first_name || "";
    const lastName =
      resident.last_name || resident.lastName || user.last_name || "";

    const fullName =
      (firstName + " " + lastName).trim() ||
      resident.full_name ||
      resident.fullName ||
      resident.name ||
      user.full_name ||
      user.name ||
      loggedInUserName;

    return {
      ...resident,
      resident_id: resident.resident_id || resident.id,
      first_name: firstName,
      last_name: lastName,
      full_name: fullName,
      email: resident.email || user.email || "",
      phone: resident.phone || user.phone || "",
      user_type: resident.user_type || resident.role || "student",
      university_name:
        resident.university_name || resident.university || user.university || "",
      major: resident.major || user.major || "",
      company_name:
        resident.company_name ||
        resident.company ||
        user.company_name ||
        user.company ||
        "",
      job_position:
        resident.job_position || resident.jobTitle || user.job_position || "",
    };
  };

  const normalizeBooking = (booking) => {
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};
    const resident = booking.resident || {};
    const residentUser = resident.user || {};
    const document = getFirstDocument(booking);
    const payment = getFirstPayment(booking);

    return {
      ...booking,

      booking_id: booking.booking_id || booking.id,

      resident_id:
        booking.resident_id || resident.resident_id || resident.id || "",

      resident_name:
        booking.resident_name ||
        booking.residentName ||
        booking.userName ||
        booking.studentName ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        residentUser.name ||
        "",

      email:
        booking.email ||
        booking.userEmail ||
        booking.studentEmail ||
        booking.residentEmail ||
        resident.email ||
        residentUser.email ||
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

      room_id: booking.room_id || booking.roomId || room.room_id || room.id || "",
      room_number:
        booking.room_number || booking.roomNumber || room.room_number || "",
      room_type: booking.room_type || booking.roomType || room.room_type || "",
      room_price: Number(
        booking.room_price || booking.price || room.room_price || 0
      ),

      check_in_date: booking.check_in_date || booking.checkInDate || "-",
      check_out_date: booking.check_out_date || booking.checkOutDate || "-",

      total_price: Number(booking.total_price || booking.totalCost || 0),

      booking_status: formatStatus(booking.booking_status || booking.status),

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

      created_at:
        booking.created_at ||
        booking.createdAt ||
        booking.bookingDate ||
        booking.checkInDate ||
        "",
    };
  };

  const normalizePayment = (payment) => {
    const booking = payment.booking || {};
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};
    const resident = booking.resident || {};
    const residentUser = resident.user || {};

    return {
      ...payment,

      payment_id: payment.payment_id || payment.paymentId || payment.id,
      booking_id: payment.booking_id || payment.bookingId || booking.booking_id,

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
        residentUser.full_name ||
        loggedInUserName ||
        "",

      email:
        payment.email ||
        payment.userEmail ||
        payment.studentEmail ||
        resident.email ||
        residentUser.email ||
        loggedInUserEmail ||
        "",

      dorm_id: payment.dorm_id || payment.housingId || booking.dorm_id,
      dorm_name:
        payment.dorm_name ||
        payment.housingName ||
        dorm.dorm_name ||
        dorm.name ||
        "Dorm",

      amount: Number(payment.amount || 0),
      payment_method: payment.payment_method || payment.method || "",
      payment_status: formatStatus(
        payment.payment_status || payment.status || "Pending"
      ),
      payment_date:
        payment.payment_date || payment.paymentDate || payment.created_at || "",
    };
  };

  const normalizeMaintenanceRequest = (request) => {
    const booking = request.booking || {};
    const room = request.room || booking.room || {};
    const dorm = request.dorm || booking.dorm || room.dorm || {};
    const resident = request.resident || booking.resident || {};
    const residentUser = resident.user || {};

    return {
      ...request,

      request_id:
        request.maintenance_request_id ||
        request.request_id ||
        request.id,

      booking_id: request.booking_id || request.bookingId || booking.booking_id,

      resident_id:
        request.resident_id ||
        booking.resident_id ||
        resident.resident_id ||
        "",

      resident_name:
        request.resident_name ||
        request.residentName ||
        request.userName ||
        request.studentName ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        "",

      email:
        request.email ||
        request.userEmail ||
        request.studentEmail ||
        request.residentEmail ||
        resident.email ||
        residentUser.email ||
        "",

      dorm_id: request.dorm_id || request.housingId || dorm.dorm_id,
      dorm_name:
        request.dorm_name ||
        request.housingName ||
        request.currentHousing ||
        dorm.dorm_name ||
        dorm.name ||
        "Dorm",

      request_title:
        request.request_title ||
        request.title ||
        request.request_description ||
        "Maintenance Request",

      request_status: formatStatus(request.request_status || request.status),

      request_date:
        request.request_date ||
        request.submittedDate ||
        request.created_at ||
        request.createdAt ||
        request.date ||
        "",
    };
  };

  const normalizeNotification = (notification) => {
    const readValue =
      notification.is_read !== undefined
        ? notification.is_read
        : notification.isRead;

    return {
      ...notification,

      notification_id: notification.notification_id || notification.id,

      resident_id: notification.resident_id || "",
      email: notification.email || notification.userEmail || "",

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

  const isPaid = (value) => {
    const status = formatStatus(value);
    return status === "Completed" || status === "Paid";
  };

  const isMineByResidentOrEmail = (item) => {
    const itemResidentId = String(item.resident_id || "");
    const itemEmail = String(item.email || "").toLowerCase();

    return (
      itemResidentId === String(loggedInResidentId) ||
      itemEmail === loggedInUserEmail
    );
  };

  const sortNewest = (items, idField) => {
    return items.slice().sort((a, b) => {
      return Number(b[idField] || 0) - Number(a[idField] || 0);
    });
  };

  const getMyBookings = () => {
    return sortNewest(
      bookings.map(normalizeBooking).filter(isMineByResidentOrEmail),
      "booking_id"
    );
  };

  const getMyPayments = () => {
    return sortNewest(
      payments.map(normalizePayment).filter(isMineByResidentOrEmail),
      "payment_id"
    );
  };

  const getMyMaintenanceRequests = () => {
    return sortNewest(
      maintenanceRequests
        .map(normalizeMaintenanceRequest)
        .filter(isMineByResidentOrEmail),
      "request_id"
    );
  };

  const getMyNotifications = () => {
    return sortNewest(
      notifications.map(normalizeNotification).filter(isMineByResidentOrEmail),
      "notification_id"
    );
  };

  const normalizedResidents = residents.map(normalizeResident);

  const resident = normalizedResidents.find((item) => {
    const sameId = String(item.resident_id || "") === String(loggedInResidentId);
    const sameEmail = (item.email || "").toLowerCase() === loggedInUserEmail;

    return sameId || sameEmail;
  });

  const fullName = resident?.full_name || loggedInUserName;
  const finalUserType = resident?.user_type || loggedInUserType;

  const myBookings = getMyBookings();
  const myPayments = getMyPayments();
  const myRequests = getMyMaintenanceRequests();
  const myNotifications = getMyNotifications();

  const approvedBookings = myBookings.filter(
    (booking) => booking.booking_status === "Approved"
  ).length;

  const pendingBookings = myBookings.filter(
    (booking) => booking.booking_status === "Pending"
  ).length;

  const completedPayments = myPayments.filter((payment) =>
    isPaid(payment.payment_status)
  ).length;

  const unreadNotifications = myNotifications.filter(
    (notification) => notification.is_read === false
  ).length;

  const activeBooking = myBookings.find((booking) => {
    return (
      booking.booking_status === "Approved" ||
      booking.booking_status === "Pending"
    );
  });

  const recentActivities = [];

  myBookings.slice(0, 2).forEach((booking) => {
    recentActivities.push({
      text: `Booking ${booking.booking_status || "Pending"} for ${
        booking.dorm_name || "Dorm"
      }`,
      dotClass: "blue-dot",
    });
  });

  myPayments.slice(0, 1).forEach((payment) => {
    recentActivities.push({
      text: `Payment ${payment.payment_status || "Completed"}: $${
        payment.amount || 0
      } for ${payment.dorm_name || "Dorm"}`,
      dotClass: "green-dot",
    });
  });

  myRequests.slice(0, 2).forEach((request) => {
    recentActivities.push({
      text: `Maintenance request "${
        request.request_title || "Request"
      }" is ${request.request_status || "Pending"}`,
      dotClass: "purple-dot",
    });
  });

  const firstName = fullName.split(" ")[0] || "Resident";
  const avatarLetter = fullName.charAt(0).toUpperCase() || "R";

  return (
    <div className="dashboard-layout">
      <aside className="sidebar resident-sidebar">
        <div className="sidebar-logo">
          <h2>Baitly | بيتٌ لي</h2>
          <p>Resident Panel</p>
        </div>

        <ul className="sidebar-menu">
          <li>
            <a href="/student-dashboard" className="active">
              <i className="fa-solid fa-house"></i> Dashboard
            </a>
          </li>

          <li>
            <a href="/my-bookings">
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

      <main className="dashboard-main">
        <div className="topbar">
          <div className="topbar-copy">
            <span className="eyebrow-text">Resident Dashboard</span>
            <h1>Welcome Back, {firstName}</h1>
            <p>
              {isLoading
                ? "Loading your dashboard data..."
                : "Manage your bookings, payments, maintenance requests, and notifications."}
            </p>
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

            <div className="topbar-user">
              <div className="user-avatar">{avatarLetter}</div>
            </div>
          </div>
        </div>

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon navy">
              <i className="fa-solid fa-list"></i>
            </div>
            <div>
              <h3>{myBookings.length}</h3>
              <p>Total Bookings</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon blue">
              <i className="fa-solid fa-bed"></i>
            </div>
            <div>
              <h3>{approvedBookings}</h3>
              <p>Approved Bookings</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon cyan">
              <i className="fa-solid fa-clock"></i>
            </div>
            <div>
              <h3>{pendingBookings}</h3>
              <p>Pending Bookings</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <i className="fa-solid fa-credit-card"></i>
            </div>
            <div>
              <h3>{completedPayments}</h3>
              <p>Completed Payments</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange">
              <i className="fa-solid fa-screwdriver-wrench"></i>
            </div>
            <div>
              <h3>{myRequests.length}</h3>
              <p>Maintenance Requests</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon purple">
              <i className="fa-solid fa-bell"></i>
            </div>
            <div>
              <h3>{unreadNotifications}</h3>
              <p>Unread Notifications</p>
            </div>
          </div>
        </section>

        <section className="dashboard-grid simple-dashboard-grid">
          <div className="dashboard-card current-booking-card">
            <div className="card-header">
              <div>
                <h2>Current Booking</h2>
                <p>Your latest active dorm booking overview.</p>
              </div>

              <span
                className={`status-badge ${
                  activeBooking
                    ? (activeBooking.booking_status || "Pending").toLowerCase()
                    : "rejected"
                }`}
              >
                {activeBooking ? activeBooking.booking_status : "No Booking"}
              </span>
            </div>

            <div className="booking-info">
              <div className="booking-image">
                <img
                  src={getDormImage(activeBooking?.dorm_image)}
                  alt={activeBooking?.dorm_name || "Dorm"}
                />
              </div>

              <div className="booking-details">
                <h3>{activeBooking?.dorm_name || "No booking yet"}</h3>

                <div className="booking-detail-chips">
                  <span>
                    <i className="fa-solid fa-location-dot"></i>
                    {activeBooking?.area || activeBooking?.city || "-"}
                  </span>

                  <span>
                    <i className="fa-solid fa-door-open"></i>
                    {activeBooking
                      ? `${activeBooking.room_type || "-"} - Room ${
                          activeBooking.room_number || "-"
                        }`
                      : "-"}
                  </span>

                  <span>
                    <i className="fa-solid fa-dollar-sign"></i>
                    {activeBooking
                      ? `$${activeBooking.room_price || 0} / month`
                      : "-"}
                  </span>

                  <span>
                    <i className="fa-solid fa-calendar-check"></i>
                    {activeBooking
                      ? `Check-in: ${activeBooking.check_in_date || "-"}`
                      : "-"}
                  </span>

                  <span>
                    <i className="fa-solid fa-credit-card"></i>
                    {activeBooking
                      ? `Payment: ${activeBooking.payment_status || "Pending"}`
                      : "-"}
                  </span>
                </div>

                <div className="booking-actions">
                  <a href="/my-bookings" className="primary-btn">
                    View Details
                  </a>

                  <a href="/maintenance" className="secondary-btn">
                    Request Maintenance
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-card recent-activity-card">
            <div className="card-header">
              <div>
                <h2>Recent Activity</h2>
                <p>Latest actions related to your account.</p>
              </div>
            </div>

            <ul className="activity-list">
              {recentActivities.length === 0 ? (
                <li>
                  <span className="dot blue-dot"></span>{" "}
                  {isLoading
                    ? "Loading recent activity..."
                    : "No recent activity yet"}
                </li>
              ) : (
                recentActivities.map((activity, index) => (
                  <li key={index}>
                    <span className={`dot ${activity.dotClass}`}></span>{" "}
                    {activity.text}
                  </li>
                ))
              )}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}

export default StudentDashboardPage;