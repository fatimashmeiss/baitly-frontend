import { useEffect, useState } from "react";
import "./MaintenancePage.css";
import {
  apiRequest,
  bookingApi,
  getArrayFromResponse,
  notificationApi,
} from "../api/api";

function MaintenancePage() {
  const [relatedBooking, setRelatedBooking] = useState("");
  const [requestTitle, setRequestTitle] = useState("");
  const [maintenanceCategory, setMaintenanceCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [description, setDescription] = useState("");
  const [uploadedImages, setUploadedImages] = useState([]);

  const [bookings, setBookings] = useState([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loggedInResidentId = localStorage.getItem("loggedInResidentId") || "";
  const currentEmail = (localStorage.getItem("loggedInUserEmail") || "").toLowerCase();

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

    loadMaintenanceData();
    loadNotifications();

    const refreshResidentMaintenance = () => {
      loadMaintenanceData(false);
      loadNotifications(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshResidentMaintenance();
      }
    };

    window.addEventListener("focus", refreshResidentMaintenance);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshResidentMaintenance();
      }
    }, 5000);

    return () => {
      window.removeEventListener("focus", refreshResidentMaintenance);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(refreshInterval);
    };
  }, []);

  const getCurrentUserEmailValue = () => {
    return localStorage.getItem("loggedInUserEmail") || "";
  };

  const getCurrentUserNameValue = () => {
    return localStorage.getItem("loggedInUser") || "Resident";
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

  const formatDateToday = () => {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatBookingStatus = (status) => {
    const value = String(status || "Pending").trim().toLowerCase();

    if (value === "pending") return "Pending";
    if (value === "approved") return "Approved";
    if (value === "rejected") return "Rejected";
    if (value === "cancelled") return "Cancelled";

    return status || "Pending";
  };

  const formatMaintenanceStatus = (status) => {
    const value = String(status || "Pending").trim().toLowerCase();

    if (value === "pending") return "Pending";
    if (value === "in_progress") return "In Progress";
    if (value === "in progress") return "In Progress";
    if (value === "completed") return "Resolved";
    if (value === "resolved") return "Resolved";

    return status || "Pending";
  };

  const normalizePriority = (priorityValue) => {
    const value = String(priorityValue || "Medium").trim().toLowerCase();

    if (value === "low") return "Low";
    if (value === "high") return "High";
    if (value === "urgent") return "Urgent";

    return "Medium";
  };

  const getNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
  };

  const saveNotifications = (items) => {
    localStorage.setItem("notifications", JSON.stringify(items));
  };

  const getLocalMaintenanceRequests = () => {
    return JSON.parse(localStorage.getItem("maintenanceRequests")) || [];
  };

  const saveLocalMaintenanceRequests = (requests) => {
    localStorage.setItem("maintenanceRequests", JSON.stringify(requests));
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

      resident_id: notification.resident_id || notification.residentId || "",
      email:
        notification.email ||
        notification.userEmail ||
        notification.residentEmail ||
        "",

      title: notification.title || "Notification",
      message: notification.message || "-",
      notification_type:
        notification.notification_type || notification.type || "notification",

      is_read: normalizeReadValue(readValue),
      created_at: notification.created_at || notification.date || "",
    };
  };

  const uniqueNotifications = (items) => {
    const seen = new Set();

    return items.filter((item) => {
      const normalized = normalizeNotification(item);

      const key =
        normalized.notification_id ||
        `${normalized.resident_id}-${normalized.email}-${normalized.title}-${normalized.message}`;

      if (seen.has(key)) return false;

      seen.add(key);
      return true;
    });
  };

  const loadNotifications = async (showLoading = true) => {
    try {
      const response = await apiRequest("/api/notifications");
      const backendNotifications = getArrayFromResponse(response);
      const localNotifications = getNotifications();

      setNotifications(
        uniqueNotifications([...backendNotifications, ...localNotifications])
      );
    } catch (error) {
      console.warn("Could not load notifications:", error);
      setNotifications(getNotifications());
    }
  };

  const isMyNotification = (notification) => {
    const normalized = normalizeNotification(notification);

    const notificationResidentId = String(normalized.resident_id || "");
    const notificationEmail = String(normalized.email || "").toLowerCase();

    return (
      notificationResidentId === String(loggedInResidentId || "") ||
      notificationEmail === currentEmail
    );
  };

  const getRequestText = (request) => {
    return String(
      request.request_description ||
        request.issue_description ||
        request.description ||
        request.title ||
        request.request_title ||
        ""
    )
      .trim()
      .toLowerCase();
  };

  const getRequestIdentity = (request) => {
    return `${request.booking_id || request.bookingId || ""}|${getRequestText(
      request
    )}`;
  };

  const mergeMaintenanceRequests = (backendItems, localItems) => {
    const merged = backendItems.map((backendRequest) => {
      const backendKey = getRequestIdentity(backendRequest);

      const matchingLocal = localItems.find((localRequest) => {
        return getRequestIdentity(localRequest) === backendKey;
      });

      if (!matchingLocal) {
        return backendRequest;
      }

      return {
        ...matchingLocal,
        ...backendRequest,
        images: matchingLocal.images || [],
        imageName: matchingLocal.imageName || "",
        category:
          backendRequest.maintenance_category ||
          matchingLocal.category ||
          matchingLocal.issueType ||
          "",
        priority:
          backendRequest.priority ||
          matchingLocal.priority ||
          "Medium",
        title:
          backendRequest.request_title ||
          matchingLocal.title ||
          matchingLocal.request_title ||
          "Maintenance Request",
      };
    });

    localItems.forEach((localRequest) => {
      const localKey = getRequestIdentity(localRequest);

      const exists = merged.some((item) => {
        return getRequestIdentity(item) === localKey;
      });

      if (!exists) {
        merged.push(localRequest);
      }
    });

    return merged;
  };

  const addNotification = async (userEmail, type, title, message) => {
    if (!userEmail && !loggedInResidentId) return;

    const notificationId = Date.now() + Math.floor(Math.random() * 1000);

    const newNotification = {
      id: notificationId,
      userEmail: userEmail,
      type: type,
      title: title,
      message: message,
      isRead: false,
      date: formatDateToday(),

      notification_id: notificationId,
      resident_id: loggedInResidentId || "",
      email: userEmail,
      notification_type: type,
      is_read: false,
      created_at: formatDateToday(),
    };

    const updatedNotifications = [newNotification, ...getNotifications()];
    saveNotifications(updatedNotifications);

    setNotifications((previous) =>
      uniqueNotifications([newNotification, ...previous])
    );

    try {
      await notificationApi.createNotification({
        resident_id: loggedInResidentId ? Number(loggedInResidentId) : null,
        title: title,
        message: message,
        notification_type: type,
        is_read: false,
      });
    } catch (error) {
      console.warn("Notification was saved locally only:", error);
    }
  };

  const loadMaintenanceData = async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }

    try {
      const bookingsResponse = await bookingApi.getBookings();
      setBookings(getArrayFromResponse(bookingsResponse));
    } catch (error) {
      console.error("Failed to load bookings:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again to continue.");
        window.location.href = "/login";
        return;
      }

      setBookings([]);
    }

    try {
      const maintenanceResponse = await apiRequest("/api/maintenance-requests");
      const backendRequests = getArrayFromResponse(maintenanceResponse);
      const localRequests = getLocalMaintenanceRequests();

      setMaintenanceRequests(
        mergeMaintenanceRequests(backendRequests, localRequests)
      );
    } catch (error) {
      console.warn("Could not load maintenance requests:", error);
      setMaintenanceRequests(getLocalMaintenanceRequests());
    }

    if (showLoading) {
      setIsLoading(false);
    }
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
    const resident = booking.resident || {};
    const residentUser = resident.user || {};

    return {
      ...booking,

      id: booking.id || booking.booking_id,
      booking_id: booking.booking_id || booking.id,

      resident_id:
        booking.resident_id || resident.resident_id || resident.id || "",

      userEmail:
        booking.userEmail ||
        booking.studentEmail ||
        booking.residentEmail ||
        booking.email ||
        resident.email ||
        residentUser.email ||
        "",

      studentEmail:
        booking.studentEmail ||
        booking.userEmail ||
        booking.residentEmail ||
        booking.email ||
        resident.email ||
        residentUser.email ||
        "",

      status: formatBookingStatus(booking.status || booking.booking_status),
      booking_status: formatBookingStatus(
        booking.booking_status || booking.status
      ),

      housingId:
        booking.housingId ||
        booking.dorm_id ||
        dorm.dorm_id ||
        dorm.id ||
        room.dorm_id,

      housingName:
        booking.housingName ||
        booking.dorm_name ||
        dorm.dorm_name ||
        dorm.name ||
        "Dorm Name",

      dormImage:
        booking.dorm_image ||
        booking.housingImage ||
        dorm.image_url ||
        getFirstImage(dorm) ||
        "images/aub1.jpg",

      roomId: booking.roomId || booking.room_id || room.room_id || room.id || "",
      roomNumber:
        booking.roomNumber || booking.room_number || room.room_number || "",
      roomType: booking.roomType || booking.room_type || room.room_type || "",

      room_id: booking.room_id || booking.roomId || room.room_id || room.id || "",
      room_number:
        booking.room_number || booking.roomNumber || room.room_number || "",
      room_type: booking.room_type || booking.roomType || room.room_type || "",
    };
  };

  const parseRequestDescription = (request) => {
    const fullText = String(
      request.issue_description ||
        request.request_description ||
        request.description ||
        ""
    );

    const lines = fullText.split("\n");

    const getLineValue = (label) => {
      const line = lines.find((item) => {
        return item.toLowerCase().startsWith(label.toLowerCase() + ":");
      });

      if (!line) return "";

      return line.substring(line.indexOf(":") + 1).trim();
    };

    const parsedTitle =
      request.request_title || request.title || getLineValue("Title");

    const parsedCategory =
      request.maintenance_category ||
      request.category ||
      request.issueType ||
      getLineValue("Category");

    const parsedPriority =
      request.priority ||
      request.request_priority ||
      getLineValue("Priority") ||
      "Medium";

    const parsedDescription =
      request.description || getLineValue("Description") || fullText;

    return {
      parsedTitle: parsedTitle || "Maintenance Request",
      parsedCategory: parsedCategory || "-",
      parsedPriority: normalizePriority(parsedPriority),
      parsedDescription: parsedDescription || "-",
    };
  };

  const normalizeMaintenanceRequest = (request) => {
    const booking = request.booking || {};
    const normalizedBooking = normalizeBooking(booking);
    const matchingBooking = bookings.map(normalizeBooking).find((item) => {
      return (
        Number(item.booking_id) ===
        Number(request.booking_id || request.bookingId)
      );
    });

    const finalBooking =
      matchingBooking && matchingBooking.booking_id
        ? matchingBooking
        : normalizedBooking;

    const resident = request.resident || booking.resident || {};
    const residentUser = resident.user || {};
    const parsed = parseRequestDescription(request);

    return {
      ...request,

      id:
        request.maintenance_request_id ||
        request.request_id ||
        request.id ||
        Date.now(),

      request_id:
        request.maintenance_request_id ||
        request.request_id ||
        request.id ||
        Date.now(),

      booking_id: request.booking_id || request.bookingId || finalBooking.booking_id,
      bookingId: request.bookingId || request.booking_id || finalBooking.booking_id,

      resident_id:
        request.resident_id ||
        finalBooking.resident_id ||
        resident.resident_id ||
        "",

      userName:
        request.userName ||
        request.residentName ||
        request.resident_name ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        getCurrentUserNameValue(),

      residentName:
        request.residentName ||
        request.resident_name ||
        request.userName ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        getCurrentUserNameValue(),

      resident_name:
        request.resident_name ||
        request.residentName ||
        request.userName ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        getCurrentUserNameValue(),

      userEmail:
        request.userEmail ||
        request.residentEmail ||
        request.email ||
        finalBooking.userEmail ||
        resident.email ||
        residentUser.email ||
        "",

      residentEmail:
        request.residentEmail ||
        request.userEmail ||
        request.email ||
        finalBooking.userEmail ||
        resident.email ||
        residentUser.email ||
        "",

      email:
        request.email ||
        request.userEmail ||
        request.residentEmail ||
        finalBooking.userEmail ||
        resident.email ||
        residentUser.email ||
        "",

      housingId:
        request.housingId ||
        request.dorm_id ||
        finalBooking.housingId ||
        finalBooking.dorm_id,

      housingName:
        request.housingName ||
        request.dorm_name ||
        finalBooking.housingName ||
        finalBooking.dorm_name ||
        "Dorm Name",

      dorm_id:
        request.dorm_id ||
        request.housingId ||
        finalBooking.housingId ||
        finalBooking.dorm_id,

      dorm_name:
        request.dorm_name ||
        request.housingName ||
        finalBooking.housingName ||
        finalBooking.dorm_name ||
        "Dorm Name",

      roomId: request.roomId || request.room_id || finalBooking.roomId || "",
      roomNumber:
        request.roomNumber || request.room_number || finalBooking.roomNumber || "",
      roomType: request.roomType || request.room_type || finalBooking.roomType || "",

      room_id: request.room_id || request.roomId || finalBooking.roomId || "",
      room_number:
        request.room_number || request.roomNumber || finalBooking.roomNumber || "",
      room_type: request.room_type || request.roomType || finalBooking.roomType || "",

      title: parsed.parsedTitle,
      request_title: parsed.parsedTitle,

      category: parsed.parsedCategory,
      issueType: parsed.parsedCategory,

      priority: parsed.parsedPriority,
      description: parsed.parsedDescription,

      imageName: request.imageName || "",
      images: request.images || [],

      status: formatMaintenanceStatus(request.status || request.request_status),
      request_status: formatMaintenanceStatus(
        request.request_status || request.status
      ),

      submittedDate:
        request.submittedDate ||
        request.created_at ||
        request.createdAt ||
        request.request_date ||
        "",

      createdAt:
        request.createdAt ||
        request.created_at ||
        request.submittedDate ||
        request.request_date ||
        "",

      request_date:
        request.request_date ||
        request.created_at ||
        request.createdAt ||
        request.submittedDate ||
        "",
    };
  };

  const approvedBookings = bookings
    .map(normalizeBooking)
    .filter((booking) => {
      const bookingEmail = (
        booking.userEmail ||
        booking.studentEmail ||
        ""
      ).toLowerCase();

      const bookingResidentId = String(booking.resident_id || "");

      return (
        (bookingResidentId === String(loggedInResidentId) ||
          bookingEmail === currentEmail) &&
        booking.status === "Approved"
      );
    });

  const myRequests = maintenanceRequests
    .map(normalizeMaintenanceRequest)
    .filter((request) => {
      const requestEmail = (
        request.userEmail ||
        request.residentEmail ||
        request.email ||
        ""
      ).toLowerCase();

      const requestResidentId = String(request.resident_id || "");

      return (
        requestResidentId === String(loggedInResidentId) ||
        requestEmail === currentEmail
      );
    })
    .sort((a, b) => Number(b.request_id || 0) - Number(a.request_id || 0));

  const totalRequests = myRequests.length;

  const pendingRequests = myRequests.filter((request) => {
    return request.status === "Pending";
  }).length;

  const progressRequests = myRequests.filter((request) => {
    return request.status === "In Progress";
  }).length;

  const resolvedRequests = myRequests.filter((request) => {
    return request.status === "Resolved";
  }).length;

  const urgentRequests = myRequests.filter((request) => {
    return normalizePriority(request.priority) === "Urgent";
  }).length;

  const unreadNotifications = notifications
    .map(normalizeNotification)
    .filter((notification) => {
      return isMyNotification(notification) && notification.is_read === false;
    }).length;

  const getStatusClass = (status) => {
    const value = formatMaintenanceStatus(status);

    if (value === "Pending") return "pending";
    if (value === "In Progress") return "progress";
    if (value === "Resolved") return "resolved";

    return "pending";
  };

  const getPriorityClass = (priorityValue) => {
    const value = normalizePriority(priorityValue);

    if (value === "Low") return "low";
    if (value === "High") return "high";
    if (value === "Urgent") return "urgent";

    return "medium";
  };

  const previewMaintenanceImages = (event) => {
    const files = Array.from(event.target.files);

    if (files.length === 0) {
      setUploadedImages([]);
      return;
    }

    const hasInvalidFile = files.some((file) => {
      return !file.type.startsWith("image/");
    });

    if (hasInvalidFile) {
      alert("Please upload image files only.");
      event.target.value = "";
      setUploadedImages([]);
      return;
    }

    const imageFiles = [];

    files.forEach((file) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        imageFiles.push({
          name: file.name,
          data: e.target.result,
        });

        if (imageFiles.length === files.length) {
          setUploadedImages(imageFiles);
        }
      };

      reader.readAsDataURL(file);
    });
  };

  const buildRequestDescription = () => {
    return (
      "Title: " +
      requestTitle +
      "\nCategory: " +
      maintenanceCategory +
      "\nPriority: " +
      priority +
      "\nDescription: " +
      description
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const bookingId = Number(relatedBooking);

    if (!bookingId) {
      alert("Please select an approved booking.");
      return;
    }

    const selectedBooking = approvedBookings.find((booking) => {
      return Number(booking.id) === Number(bookingId);
    });

    if (!selectedBooking) {
      alert("Selected booking not found or not approved.");
      return;
    }

    if (!requestTitle || !maintenanceCategory || !priority || !description) {
      alert("Please fill all required fields.");
      return;
    }

    if (!selectedBooking.roomId && !selectedBooking.room_id) {
      alert("Room is missing for this booking. Cannot submit request.");
      return;
    }

    setIsSubmitting(true);

    const requestDescription = buildRequestDescription();
    const today = formatDateToday();

    try {
      const requestPayload = {
        booking_id: Number(selectedBooking.booking_id || selectedBooking.id),
        room_id: Number(selectedBooking.roomId || selectedBooking.room_id),
        request_title: requestTitle,
        maintenance_category: maintenanceCategory,
        priority: priority,
        request_description: requestDescription,
        request_status: "pending",
      };

      await apiRequest("/api/maintenance-requests", {
        method: "POST",
        body: JSON.stringify(requestPayload),
      });

      const localRequests = getLocalMaintenanceRequests();

      const localRequest = {
        id: Date.now(),

        request_id: Date.now(),
        booking_id: selectedBooking.booking_id || selectedBooking.id,
        bookingId: selectedBooking.id,

        resident_id: loggedInResidentId || selectedBooking.resident_id || "",

        userName: getCurrentUserNameValue(),
        residentName: getCurrentUserNameValue(),
        resident_name: getCurrentUserNameValue(),

        userEmail: getCurrentUserEmailValue(),
        residentEmail: getCurrentUserEmailValue(),
        email: getCurrentUserEmailValue(),

        housingId: selectedBooking.housingId,
        housingName: selectedBooking.housingName,

        dorm_id: selectedBooking.housingId,
        dorm_name: selectedBooking.housingName,

        roomId: selectedBooking.roomId || "",
        roomNumber: selectedBooking.roomNumber || "",
        roomType: selectedBooking.roomType || "",

        room_id: selectedBooking.roomId || "",
        room_number: selectedBooking.roomNumber || "",
        room_type: selectedBooking.roomType || "",

        title: requestTitle,
        request_title: requestTitle,

        category: maintenanceCategory,
        issueType: maintenanceCategory,
        maintenance_category: maintenanceCategory,

        priority: priority,
        description: description,
        request_description: requestDescription,

        imageName: uploadedImages.length > 0 ? uploadedImages[0].name : "",
        images: uploadedImages,

        status: "Pending",
        request_status: "Pending",

        submittedDate: today,
        createdAt: today,
        request_date: today,
      };

      localRequests.unshift(localRequest);
      saveLocalMaintenanceRequests(localRequests);

      await addNotification(
        getCurrentUserEmailValue(),
        "maintenance",
        "Maintenance Request Submitted",
        "Your maintenance request for " +
          selectedBooking.housingName +
          " has been submitted and is pending review."
      );

      setRelatedBooking("");
      setRequestTitle("");
      setMaintenanceCategory("");
      setPriority("");
      setDescription("");
      setUploadedImages([]);

      alert("Maintenance request submitted successfully.");
      await loadMaintenanceData();
    } catch (error) {
      console.error("Failed to submit maintenance request:", error);
      alert(error.message || "Could not submit maintenance request.");
    }

    setIsSubmitting(false);
  };

  return (
    <div className="resident-maintenance-page maintenance-layout">
      <aside className="maintenance-sidebar resident-sidebar">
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
            <a href="/maintenance" className="active">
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

      <main className="maintenance-main">
        <div className="maintenance-topbar">
          <div>
            <span className="eyebrow-text">Resident Maintenance</span>
            <h1>Maintenance Requests</h1>
            <p>
              {isLoading
                ? "Loading your maintenance data..."
                : "Submit and track maintenance issues related to your approved bookings."}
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
          </div>
        </div>

        <section className="maintenance-stats">
          <div className="maintenance-stat-card">
            <div className="maintenance-stat-icon total-icon">
              <i className="fa-solid fa-list"></i>
            </div>
            <div>
              <h3>{totalRequests}</h3>
              <p>Total Requests</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="maintenance-stat-icon pending-icon">
              <i className="fa-solid fa-clock"></i>
            </div>
            <div>
              <h3>{pendingRequests}</h3>
              <p>Pending</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="maintenance-stat-icon progress-icon">
              <i className="fa-solid fa-spinner"></i>
            </div>
            <div>
              <h3>{progressRequests}</h3>
              <p>In Progress</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="maintenance-stat-icon resolved-icon">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <div>
              <h3>{resolvedRequests}</h3>
              <p>Resolved</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="maintenance-stat-icon urgent-icon">
              <i className="fa-solid fa-triangle-exclamation"></i>
            </div>
            <div>
              <h3>{urgentRequests}</h3>
              <p>Urgent</p>
            </div>
          </div>
        </section>

        <section className="maintenance-grid">
          <div className="maintenance-card">
            <div className="card-header">
              <h2>New Maintenance Request</h2>
              <p>Select an approved booking and describe the maintenance issue.</p>
            </div>

            <form className="maintenance-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="relatedBooking">Related Booking</label>

                <select
                  id="relatedBooking"
                  value={relatedBooking}
                  onChange={(event) => setRelatedBooking(event.target.value)}
                  required
                  disabled={isSubmitting}
                >
                  <option value="">Select approved booking</option>

                  {approvedBookings.map((booking) => (
                    <option key={booking.id} value={booking.id}>
                      {booking.housingName} - Room {booking.roomNumber || "-"} (
                      {booking.roomType || "-"})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="requestTitle">Request Title</label>

                <input
                  type="text"
                  id="requestTitle"
                  placeholder="Example: Broken window"
                  value={requestTitle}
                  onChange={(event) => setRequestTitle(event.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className="form-group">
                <label htmlFor="maintenanceCategory">
                  Maintenance Category
                </label>

                <select
                  id="maintenanceCategory"
                  value={maintenanceCategory}
                  onChange={(event) =>
                    setMaintenanceCategory(event.target.value)
                  }
                  required
                  disabled={isSubmitting}
                >
                  <option value="">Select category</option>
                  <option value="Electricity">Electricity</option>
                  <option value="Water">Water</option>
                  <option value="Internet">Internet</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Bathroom">Bathroom</option>
                  <option value="Air Conditioning">Air Conditioning</option>
                  <option value="Cleaning">Cleaning</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="priority">Priority</label>

                <select
                  id="priority"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                  required
                  disabled={isSubmitting}
                >
                  <option value="">Select priority</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="description">Detailed Issue Description</label>

                <textarea
                  id="description"
                  rows="5"
                  placeholder="Describe the issue clearly..."
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  required
                  disabled={isSubmitting}
                ></textarea>
              </div>

              <div className="form-group">
                <label htmlFor="maintenanceImages">Upload Issue Images</label>

                <input
                  type="file"
                  id="maintenanceImages"
                  accept="image/*"
                  multiple
                  onChange={previewMaintenanceImages}
                  disabled={isSubmitting}
                />

                <div className="maintenance-images-preview">
                  {uploadedImages.length === 0 ? (
                    <span>No images selected</span>
                  ) : (
                    uploadedImages.map((image, index) => (
                      <img
                        key={index}
                        src={image.data}
                        alt={image.name || "Maintenance"}
                      />
                    ))
                  )}
                </div>
              </div>

              <button type="submit" className="submit-btn" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Request"}
              </button>
            </form>
          </div>

          <div className="maintenance-card requests-card">
            <div className="card-header">
              <h2>My Requests</h2>
              <p>Track the progress of your submitted maintenance requests.</p>
            </div>

            <div className="request-list">
              {myRequests.map((request) => {
                const requestPriority = normalizePriority(
                  request.priority || "Medium"
                );

                return (
                  <div className="request-item" key={request.request_id}>
                    <div className="request-header-row">
                      <div>
                        <h3>{request.title || "Maintenance Request"}</h3>
                        <p>{request.description || "-"}</p>
                      </div>

                      <span
                        className={`status ${getStatusClass(
                          request.status || "Pending"
                        )}`}
                      >
                        {request.status || "Pending"}
                      </span>
                    </div>

                    <div className="request-meta">
                      <span>
                        <i className="fa-solid fa-building"></i>
                        Dorm: {request.housingName || request.dorm_name || "-"}
                      </span>

                      <span>
                        <i className="fa-solid fa-door-open"></i>
                        Room: {request.roomNumber || request.room_number || "-"}
                      </span>

                      <span>
                        <i className="fa-solid fa-screwdriver-wrench"></i>
                        Category: {request.category || request.issueType || "-"}
                      </span>

                      <span>
                        <i className="fa-solid fa-triangle-exclamation"></i>
                        Priority:{" "}
                        <b className={`priority ${getPriorityClass(requestPriority)}`}>
                          {requestPriority}
                        </b>
                      </span>

                      <span>
                        <i className="fa-solid fa-calendar-days"></i>
                        Submitted: {request.submittedDate || request.createdAt || "-"}
                      </span>

                      <span>
                        <i className="fa-solid fa-image"></i>
                        Image: {request.imageName || "No image uploaded"}
                      </span>
                    </div>

                    {Array.isArray(request.images) &&
                      request.images.length > 0 && (
                        <div className="maintenance-image-gallery">
                          {request.images.map((image, index) => (
                            <img
                              key={index}
                              src={image.data}
                              alt={image.name || "Maintenance"}
                            />
                          ))}
                        </div>
                      )}
                  </div>
                );
              })}

              {myRequests.length === 0 && (
                <div className="empty-requests-message">
                  <div className="empty-icon">
                    <i className="fa-solid fa-screwdriver-wrench"></i>
                  </div>
                  <p>
                    {isLoading
                      ? "Loading maintenance requests..."
                      : "No maintenance requests yet."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default MaintenancePage;