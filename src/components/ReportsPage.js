import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./ReportsPage.css";
import { apiRequest, bookingApi, getArrayFromResponse } from "../api/api";

function ReportsPage() {
  const navigate = useNavigate();

  const [residents, setResidents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [dorms, setDorms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const chartColors = {
    blue: "#2563eb",
    cyan: "#06b6d4",
    green: "#22c55e",
    orange: "#f59e0b",
    red: "#ef4444",
    purple: "#8b5cf6",
    gray: "#64748b",
    darkBlue: "#1e3a8a",
  };

  useEffect(() => {
    const role = localStorage.getItem("loggedInRole");

    if (role !== "admin") {
      navigate("/login");
      return;
    }

    loadReportsData();
  }, [navigate]);

  const getLocalResidents = () => {
    const localResidents = JSON.parse(localStorage.getItem("residents"));
    const localUsers = JSON.parse(localStorage.getItem("users"));

    if (Array.isArray(localResidents)) return localResidents;
    if (Array.isArray(localUsers)) return localUsers;

    return [];
  };

  const getLocalBookings = () => {
    return JSON.parse(localStorage.getItem("studentBookings")) || [];
  };

  const getLocalPayments = () => {
    return JSON.parse(localStorage.getItem("payments")) || [];
  };

  const getLocalMaintenanceRequests = () => {
    return JSON.parse(localStorage.getItem("maintenanceRequests")) || [];
  };

  const getLocalReviews = () => {
    return JSON.parse(localStorage.getItem("reviews")) || [];
  };

  const getLocalDorms = () => {
    const localDorms = JSON.parse(localStorage.getItem("dorms"));
    const localHousings = JSON.parse(localStorage.getItem("housings"));

    if (Array.isArray(localDorms)) return localDorms;
    if (Array.isArray(localHousings)) return localHousings;

    return [];
  };

  const saveLocalData = (key, items) => {
    localStorage.setItem(key, JSON.stringify(items));
  };

  const loadReportsData = async () => {
    setIsLoading(true);

    try {
      const residentsResponse = await apiRequest("/api/residents");
      const residentsData = getArrayFromResponse(residentsResponse);
      setResidents(residentsData.map(normalizeResident));
      saveLocalData("residents", residentsData);
      saveLocalData("users", residentsData);
    } catch (error) {
      console.warn("Could not load residents from backend:", error);
      setResidents(getLocalResidents().map(normalizeResident));
    }

    try {
      const bookingsResponse = await bookingApi.getBookings();
      const bookingsData = getArrayFromResponse(bookingsResponse);
      setBookings(bookingsData.map(normalizeBooking));
      saveLocalData("studentBookings", bookingsData);
    } catch (error) {
      console.warn("Could not load bookings from backend:", error);
      setBookings(getLocalBookings().map(normalizeBooking));
    }

    try {
      const paymentsResponse = await apiRequest("/api/payments");
      const paymentsData = getArrayFromResponse(paymentsResponse);
      setPayments(paymentsData.map(normalizePayment));
      saveLocalData("payments", paymentsData);
    } catch (error) {
      console.warn("Could not load payments from backend:", error);
      setPayments(getLocalPayments().map(normalizePayment));
    }

    try {
      const maintenanceResponse = await apiRequest("/api/maintenance-requests");
      const maintenanceData = getArrayFromResponse(maintenanceResponse);
      setMaintenanceRequests(maintenanceData.map(normalizeMaintenanceRequest));
      saveLocalData("maintenanceRequests", maintenanceData);
    } catch (error) {
      console.warn("Could not load maintenance requests from backend:", error);
      setMaintenanceRequests(
        getLocalMaintenanceRequests().map(normalizeMaintenanceRequest)
      );
    }

    try {
      const reviewsResponse = await apiRequest("/api/reviews");
      const reviewsData = getArrayFromResponse(reviewsResponse);
      setReviews(reviewsData.map(normalizeReview));
      saveLocalData("reviews", reviewsData);
    } catch (error) {
      console.warn("Could not load reviews from backend:", error);
      setReviews(getLocalReviews().map(normalizeReview));
    }

    try {
      const dormsResponse = await apiRequest("/api/dorms");
      const dormsData = getArrayFromResponse(dormsResponse);
      setDorms(dormsData.map(normalizeDorm));
      saveLocalData("dorms", dormsData);
      saveLocalData("housings", dormsData);
    } catch (error) {
      console.warn("Could not load dorms from backend:", error);
      setDorms(getLocalDorms().map(normalizeDorm));
    }

    setIsLoading(false);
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
    if (value === "resolved") return "Resolved";
    if (value === "visible") return "Visible";
    if (value === "hidden") return "Hidden";
    if (value === "full") return "Full";
    if (value === "available") return "Available";

    return status || "Pending";
  };

  const normalizeResident = (resident) => {
    const user = resident.user || {};

    const firstName =
      resident.first_name || resident.firstName || user.first_name || "";
    const lastName =
      resident.last_name || resident.lastName || user.last_name || "";

    const fullName =
      resident.full_name ||
      resident.fullName ||
      resident.name ||
      user.full_name ||
      user.name ||
      `${firstName} ${lastName}`.trim();

    return {
      ...resident,
      resident_id: resident.resident_id || resident.id,
      first_name: firstName,
      last_name: lastName,
      full_name: fullName || "Resident",
      email: resident.email || user.email || "",
      user_type: resident.user_type || resident.role || "student",
      university_name:
        resident.university_name ||
        resident.university ||
        user.university_name ||
        user.university ||
        "",
    };
  };

  const normalizeDorm = (dorm) => {
    return {
      ...dorm,
      dorm_id: dorm.dorm_id || dorm.id,
      dorm_name: dorm.dorm_name || dorm.name || "Dorm Name",
      university_name: dorm.university_name || dorm.university || "",
      availability_status: formatStatus(
        dorm.availability_status || dorm.status || dorm.availability || "Available"
      ),

      rooms: Array.isArray(dorm.rooms)
        ? dorm.rooms.map((room) => {
            const roomCapacity = Number(room.room_capacity || room.capacity || 1);
            const occupancyLimit = Number(
              room.occupancy_limit ||
                room.occupancyLimit ||
                room.room_capacity ||
                room.capacity ||
                1
            );
            const currentOccupancy = Number(
              room.current_occupancy || room.currentOccupancy || 0
            );

            return {
              ...room,
              room_id: room.room_id || room.roomId,
              room_number: room.room_number || room.roomNumber || "",
              room_type: room.room_type || room.type || "",
              room_capacity: roomCapacity,
              current_occupancy: currentOccupancy,
              occupancy_limit: occupancyLimit,
              room_price: Number(room.room_price || room.price || 0),
              availability_status: formatStatus(
                currentOccupancy >= occupancyLimit
                  ? "Full"
                  : room.availability_status || room.status || "Available"
              ),
            };
          })
        : [],
    };
  };

  const normalizeBooking = (booking) => {
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};
    const resident = booking.resident || {};
    const residentUser = resident.user || {};

    const firstPayment =
      Array.isArray(booking.payments) && booking.payments.length > 0
        ? booking.payments[0]
        : booking.payment || {};

    return {
      ...booking,
      booking_id: booking.booking_id || booking.id,
      resident_id:
        booking.resident_id || resident.resident_id || resident.id || "",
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
      room_id: booking.room_id || booking.roomId || room.room_id || "",
      room_number:
        booking.room_number || booking.roomNumber || room.room_number || "",
      total_price: Number(booking.total_price || booking.totalCost || 0),
      booking_status: formatStatus(booking.booking_status || booking.status),
      payment_status: formatStatus(
        booking.payment_status ||
          booking.paymentStatus ||
          firstPayment.payment_status ||
          "Pending"
      ),
      created_at: booking.created_at || booking.createdAt || "",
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
      email:
        payment.email ||
        payment.userEmail ||
        payment.studentEmail ||
        resident.email ||
        residentUser.email ||
        "",
      dorm_id:
        payment.dorm_id ||
        booking.dorm_id ||
        dorm.dorm_id ||
        room.dorm_id ||
        "",
      amount: Number(payment.amount || 0),
      payment_method: payment.payment_method || payment.method || "",
      payment_status: formatStatus(payment.payment_status || payment.status),
      payment_date:
        payment.payment_date ||
        payment.paymentDate ||
        payment.created_at ||
        payment.createdAt ||
        "",
    };
  };

  const normalizeMaintenanceRequest = (request) => {
    const booking = request.booking || {};
    const resident = request.resident || booking.resident || {};
    const residentUser = resident.user || {};

    return {
      ...request,
      request_id:
        request.maintenance_request_id || request.request_id || request.id,
      booking_id: request.booking_id || request.bookingId || booking.booking_id,
      resident_id:
        request.resident_id ||
        booking.resident_id ||
        resident.resident_id ||
        "",
      email:
        request.email ||
        request.userEmail ||
        request.studentEmail ||
        request.residentEmail ||
        resident.email ||
        residentUser.email ||
        "",
      request_status: formatStatus(request.request_status || request.status),
      request_date:
        request.request_date ||
        request.submittedDate ||
        request.created_at ||
        request.createdAt ||
        "",
    };
  };

  const normalizeReview = (review) => {
    const resident = review.resident || {};
    const dorm = review.dorm || {};

    return {
      ...review,
      review_id: review.review_id || review.id,
      resident_id: review.resident_id || resident.resident_id || "",
      dorm_id: review.dorm_id || review.housingId || dorm.dorm_id,
      rating: Number(review.rating || 0),
      review_comment: review.review_comment || review.comment || "",
      review_status: formatStatus(review.review_status || review.status || "Visible"),
      created_at: review.created_at || review.createdAt || review.date || "",
    };
  };

  const percent = (part, total) => {
    if (!total || total === 0) return 0;
    return Math.round((part / total) * 100);
  };

  const isPaid = (value) => {
    const status = formatStatus(value);
    return status === "Completed" || status === "Paid";
  };

  const getUniversityFromResident = (resident) => {
    const universityName = String(resident.university_name || "").toUpperCase();
    const email = String(resident.email || "").toLowerCase();

    if (universityName.includes("AUB") || email.endsWith("@aub.edu.lb")) {
      return "AUB";
    }

    if (universityName.includes("LAU") || email.endsWith("@lau.edu")) {
      return "LAU";
    }

    if (universityName.includes("USJ") || email.endsWith("@usj.edu.lb")) {
      return "USJ";
    }

    return "Other";
  };

  const calculateTotalRevenue = (items) => {
    return items.reduce((total, payment) => {
      if (isPaid(payment.payment_status)) {
        return total + Number(payment.amount || 0);
      }

      return total;
    }, 0);
  };

  const calculateAverageRating = (items) => {
    if (items.length === 0) return "0.0";

    const total = items.reduce((sum, review) => {
      return sum + Number(review.rating || 0);
    }, 0);

    return (total / items.length).toFixed(1);
  };

  const countRooms = (items) => {
    return items.reduce((total, dorm) => {
      if (Array.isArray(dorm.rooms)) {
        return total + dorm.rooms.length;
      }

      return total;
    }, 0);
  };

  const countOccupiedRooms = (dormItems, bookingItems) => {
    let occupiedFromRooms = 0;

    dormItems.forEach((dorm) => {
      if (Array.isArray(dorm.rooms)) {
        dorm.rooms.forEach((room) => {
          occupiedFromRooms += Number(room.current_occupancy || 0);
        });
      }
    });

    if (occupiedFromRooms > 0) return occupiedFromRooms;

    return bookingItems.filter((booking) => {
      return booking.booking_status === "Approved";
    }).length;
  };

  const getBookingMonthIndex = (booking) => {
    if (booking.created_at) {
      const createdDate = new Date(booking.created_at);

      if (!isNaN(createdDate.getMonth())) {
        return createdDate.getMonth();
      }
    }

    return new Date().getMonth();
  };

  const getMonthlyOverview = (items) => {
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const monthCounts = new Array(12).fill(0);

    items.forEach((booking) => {
      const monthIndex = getBookingMonthIndex(booking);

      if (monthIndex >= 0 && monthIndex <= 11) {
        monthCounts[monthIndex]++;
      }
    });

    return months.map((month, index) => ({
      month,
      bookings: monthCounts[index],
    }));
  };

  const getRatingDistribution = (items) => {
    const counts = {
      "1 Star": 0,
      "2 Stars": 0,
      "3 Stars": 0,
      "4 Stars": 0,
      "5 Stars": 0,
    };

    items.forEach((review) => {
      const rating = Number(review.rating || 0);

      if (rating === 1) counts["1 Star"]++;
      if (rating === 2) counts["2 Stars"]++;
      if (rating === 3) counts["3 Stars"]++;
      if (rating === 4) counts["4 Stars"]++;
      if (rating === 5) counts["5 Stars"]++;
    });

    return Object.keys(counts).map((label) => ({
      rating: label,
      count: counts[label],
    }));
  };

  const getDormOccupancyChartData = (items) => {
    return items.slice(0, 6).map((dorm) => {
      const rooms = Array.isArray(dorm.rooms) ? dorm.rooms : [];

      const totalDormCapacity = rooms.reduce((sum, room) => {
        return sum + Number(room.occupancy_limit || room.room_capacity || 1);
      }, 0);

      const occupied = rooms.reduce((sum, room) => {
        return sum + Number(room.current_occupancy || 0);
      }, 0);

      return {
        dorm: dorm.dorm_name,
        occupied,
        available: Math.max(0, totalDormCapacity - occupied),
      };
    });
  };

  const getPaymentMethodData = (items) => {
    const methodCounts = {};

    items.forEach((payment) => {
      const method = payment.payment_method || "Unknown";
      methodCounts[method] = (methodCounts[method] || 0) + 1;
    });

    return Object.keys(methodCounts).map((method) => ({
      method,
      count: methodCounts[method],
    }));
  };

  const logout = () => {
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
    localStorage.removeItem("loggedInRole");
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("loggedInUserEmail");
    localStorage.removeItem("loggedInUserType");

    navigate("/login");
  };

  const residentList = residents.filter((resident) => {
    const userType = String(resident.user_type || "").toLowerCase();
    return userType === "student" || userType === "employee";
  });

  const approvedBookings = bookings.filter(
    (booking) => booking.booking_status === "Approved"
  ).length;

  const pendingBookings = bookings.filter(
    (booking) => booking.booking_status === "Pending"
  ).length;

  const rejectedBookings = bookings.filter(
    (booking) => booking.booking_status === "Rejected"
  ).length;

  const cancelledBookings = bookings.filter(
    (booking) => booking.booking_status === "Cancelled"
  ).length;

  const paidBookings = bookings.filter((booking) =>
    isPaid(booking.payment_status)
  ).length;

  const completedPayments = payments.filter((payment) =>
    isPaid(payment.payment_status)
  ).length;

  const totalRevenue = calculateTotalRevenue(payments);

  const pendingMaintenance = maintenanceRequests.filter(
    (request) => request.request_status === "Pending"
  ).length;

  const progressMaintenance = maintenanceRequests.filter(
    (request) => request.request_status === "In Progress"
  ).length;

  const resolvedMaintenance = maintenanceRequests.filter((request) => {
    return (
      request.request_status === "Resolved" ||
      request.request_status === "Completed"
    );
  }).length;

  const openMaintenance = pendingMaintenance + progressMaintenance;

  const visibleReviews = reviews.filter(
    (review) => (review.review_status || "Visible") === "Visible"
  ).length;

  const hiddenReviews = reviews.filter(
    (review) => review.review_status === "Hidden"
  ).length;

  const averageRating = calculateAverageRating(reviews);

  const totalRooms = countRooms(dorms);
  const occupiedRooms = countOccupiedRooms(dorms, bookings);
  const availableRooms = Math.max(0, totalRooms - occupiedRooms);

  const universityCounts = {
    AUB: 0,
    LAU: 0,
    USJ: 0,
    Others: 0,
  };

  residentList.forEach((resident) => {
    const university = getUniversityFromResident(resident);

    if (university === "AUB") {
      universityCounts.AUB++;
    } else if (university === "LAU") {
      universityCounts.LAU++;
    } else if (university === "USJ") {
      universityCounts.USJ++;
    } else {
      universityCounts.Others++;
    }
  });

  const bookingStatusData = [
    { name: "Approved", value: approvedBookings, color: chartColors.green },
    { name: "Pending", value: pendingBookings, color: chartColors.orange },
    { name: "Rejected", value: rejectedBookings, color: chartColors.red },
    { name: "Cancelled", value: cancelledBookings, color: chartColors.gray },
  ];

  const paymentStatusData = [
    { name: "Completed", value: completedPayments, color: chartColors.green },
    {
      name: "Pending",
      value: Math.max(0, payments.length - completedPayments),
      color: chartColors.orange,
    },
  ];

  const maintenanceStatusData = [
    { name: "Pending", value: pendingMaintenance, color: chartColors.orange },
    { name: "In Progress", value: progressMaintenance, color: chartColors.blue },
    { name: "Resolved", value: resolvedMaintenance, color: chartColors.green },
  ];

  const universityData = [
    { name: "AUB", value: universityCounts.AUB, color: chartColors.blue },
    { name: "LAU", value: universityCounts.LAU, color: chartColors.cyan },
    { name: "USJ", value: universityCounts.USJ, color: chartColors.green },
    { name: "Others", value: universityCounts.Others, color: chartColors.orange },
  ];

  const roomStatusData = [
    { name: "Occupied", value: occupiedRooms, color: chartColors.blue },
    { name: "Available", value: availableRooms, color: chartColors.cyan },
  ];

  const reviewVisibilityData = [
    { name: "Visible", value: visibleReviews, color: chartColors.green },
    { name: "Hidden", value: hiddenReviews, color: chartColors.red },
  ];

  const monthlyOverview = getMonthlyOverview(bookings);
  const ratingDistribution = getRatingDistribution(reviews);
  const dormOccupancyChartData = getDormOccupancyChartData(dorms);
  const paymentMethodData = getPaymentMethodData(payments);

  return (
    <div className="reports-page reports-layout">
      <aside className="reports-sidebar">
        <div className="sidebar-logo">
          <h2>Baitly | بيتٌ لي</h2>
          <p>Admin Panel</p>
        </div>

        <ul className="sidebar-menu">
          <li>
            <Link to="/admin-dashboard">
              <i className="fa-solid fa-chart-line"></i> Dashboard
            </Link>
          </li>

          <li>
            <Link to="/manage-housings">
              <i className="fa-solid fa-building"></i> Manage Dorms
            </Link>
          </li>

          <li>
            <Link to="/manage-bookings">
              <i className="fa-solid fa-bed"></i> Manage Bookings
            </Link>
          </li>

          <li>
            <Link to="/manage-students">
              <i className="fa-solid fa-users"></i> Manage Residents
            </Link>
          </li>

          <li>
            <Link to="/manage-maintenance">
              <i className="fa-solid fa-screwdriver-wrench"></i> Maintenance
            </Link>
          </li>

          <li>
            <Link to="/manage-reviews">
              <i className="fa-solid fa-star"></i> Manage Reviews
            </Link>
          </li>

          <li>
            <Link to="/reports" className="active">
              <i className="fa-solid fa-chart-pie"></i> Reports
            </Link>
          </li>

          <li>
            <button type="button" className="logout-link" onClick={logout}>
              <i className="fa-solid fa-right-from-bracket"></i> Logout
            </button>
          </li>
        </ul>
      </aside>

      <main className="reports-main">
        <div className="reports-topbar">
          <div>
            <h1>Reports & Analytics</h1>
            <p>
              {isLoading
                ? "Loading live report data..."
                : "Visual analytics for bookings, payments, dorm occupancy, reviews, residents, and maintenance requests."}
            </p>
          </div>

          <button type="button" className="refresh-report-btn" onClick={loadReportsData}>
            <i className="fa-solid fa-rotate"></i> Refresh
          </button>
        </div>

        <section className="report-stats">
          <ReportStatCard
            icon="fa-solid fa-users"
            number={residentList.length}
            label="Total Residents"
          />

          <ReportStatCard
            icon="fa-solid fa-bed"
            number={bookings.length}
            label="Total Bookings"
          />

          <ReportStatCard
            icon="fa-solid fa-building"
            number={dorms.length}
            label="Total Dorms"
          />

          <ReportStatCard
            icon="fa-solid fa-door-open"
            number={totalRooms}
            label="Total Rooms"
          />

          <ReportStatCard
            icon="fa-solid fa-screwdriver-wrench"
            number={openMaintenance}
            label="Open Maintenance"
          />

          <ReportStatCard
            icon="fa-solid fa-credit-card"
            number={payments.length}
            label="Total Payments"
          />

          <ReportStatCard
            icon="fa-solid fa-dollar-sign"
            number={`$${totalRevenue}`}
            label="Total Revenue"
          />

          <ReportStatCard
            icon="fa-solid fa-star"
            number={averageRating}
            label="Average Rating"
          />
        </section>

        <section className="reports-grid">
          <ChartCard
            title="Booking Status Distribution"
            subtitle="Approved, pending, rejected, and cancelled bookings."
          >
            <PieChartBox data={bookingStatusData} />
          </ChartCard>

          <ChartCard
            title="Payment Status"
            subtitle="Completed payments compared with pending payment records."
          >
            <PieChartBox data={paymentStatusData} />
          </ChartCard>

          <ChartCard
            title="Maintenance Request Status"
            subtitle="Current maintenance workflow progress."
          >
            <PieChartBox data={maintenanceStatusData} />
          </ChartCard>

          <ChartCard
            title="Room Availability"
            subtitle="Occupied rooms compared with available rooms."
          >
            <PieChartBox data={roomStatusData} />
          </ChartCard>

          <ChartCard
            title="University Distribution"
            subtitle="Residents grouped by university."
          >
            <PieChartBox data={universityData} />
          </ChartCard>

          <ChartCard
            title="Review Visibility"
            subtitle="Visible and hidden review statistics."
          >
            <PieChartBox data={reviewVisibilityData} />
          </ChartCard>

          <ChartCard
            title="Monthly Booking Overview"
            subtitle="Number of bookings created per month."
            full
          >
            <ResponsiveContainer width="100%" height={330}>
              <BarChart data={monthlyOverview}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="bookings" name="Bookings" fill={chartColors.blue} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Dorm Occupancy Comparison"
            subtitle="Occupied and available capacity for the first six dorms."
            full
          >
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={dormOccupancyChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dorm" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="occupied" name="Occupied" fill={chartColors.darkBlue} radius={[8, 8, 0, 0]} />
                <Bar dataKey="available" name="Available" fill={chartColors.cyan} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Review Rating Distribution"
            subtitle="How residents rated dorms from 1 to 5 stars."
          >
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={ratingDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="rating" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Reviews" fill={chartColors.orange} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Payment Methods"
            subtitle="Stripe, test payments, cash, or other used methods."
          >
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={paymentMethodData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="method" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Payments"
                  stroke={chartColors.purple}
                  strokeWidth={3}
                  activeDot={{ r: 8 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </section>
      </main>
    </div>
  );
}

function ReportStatCard({ icon, number, label }) {
  return (
    <div className="report-stat-card">
      <div className="stat-icon">
        <i className={icon}></i>
      </div>

      <div>
        <h3>{number}</h3>
        <p>{label}</p>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children, full }) {
  return (
    <div className={`report-card ${full ? "full-card" : ""}`}>
      <div className="chart-card-header">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="chart-holder">{children}</div>
    </div>
  );
}

function PieChartBox({ data }) {
  const filteredData = data.filter((item) => Number(item.value || 0) > 0);
  const chartData = filteredData.length > 0 ? filteredData : data;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={58}
          outerRadius={98}
          paddingAngle={3}
          label={({ name, percent }) =>
            `${name} ${(percent * 100).toFixed(0)}%`
          }
        >
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>

        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export default ReportsPage;