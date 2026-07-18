import { useEffect, useState } from "react";
import "./ProfilePage.css";
import { apiRequest, bookingApi, getArrayFromResponse } from "../api/api";

function ProfilePage() {
  const currentEmail = (
    localStorage.getItem("loggedInUserEmail") || ""
  ).toLowerCase();

  const currentResidentId = localStorage.getItem("loggedInResidentId") || "";
  const loggedInName = localStorage.getItem("loggedInUser") || "Resident";
  const loggedInUserType =
    localStorage.getItem("loggedInUserType") ||
    localStorage.getItem("loggedInRole") ||
    "student";

  const [currentUser, setCurrentUser] = useState(null);
  const [latestBooking, setLatestBooking] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [fullName, setFullName] = useState("Resident");
  const [phone, setPhone] = useState("");
  const [university, setUniversity] = useState("");
  const [major, setMajor] = useState("");
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [bio, setBio] = useState("");
  const [profileImageData, setProfileImageData] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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

    loadProfileData();
    loadNotifications();
  }, []);

  const getUsers = () => {
    return JSON.parse(localStorage.getItem("users")) || [];
  };

  const saveUsers = (users) => {
    localStorage.setItem("users", JSON.stringify(users));
  };

  const getResidents = () => {
    return JSON.parse(localStorage.getItem("residents")) || [];
  };

  const saveResidents = (residents) => {
    localStorage.setItem("residents", JSON.stringify(residents));
  };

  const getBookings = () => {
    return JSON.parse(localStorage.getItem("studentBookings")) || [];
  };

  const saveBookings = (bookings) => {
    localStorage.setItem("studentBookings", JSON.stringify(bookings));
  };

  const getMaintenanceRequests = () => {
    return JSON.parse(localStorage.getItem("maintenanceRequests")) || [];
  };

  const saveMaintenanceRequests = (requests) => {
    localStorage.setItem("maintenanceRequests", JSON.stringify(requests));
  };

  const getPayments = () => {
    return JSON.parse(localStorage.getItem("payments")) || [];
  };

  const savePayments = (payments) => {
    localStorage.setItem("payments", JSON.stringify(payments));
  };

  const getReviews = () => {
    return JSON.parse(localStorage.getItem("reviews")) || [];
  };

  const saveReviews = (reviews) => {
    localStorage.setItem("reviews", JSON.stringify(reviews));
  };

  const getLocalNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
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

  const isMyNotification = (notification) => {
    const normalized = normalizeNotification(notification);

    const notificationResidentId = String(normalized.resident_id || "");
    const notificationEmail = String(normalized.email || "").toLowerCase();

    return (
      notificationResidentId === String(currentResidentId || "") ||
      notificationEmail === currentEmail
    );
  };

  const formatDateToday = () => {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const splitFullName = (name) => {
    const parts = String(name || "")
      .trim()
      .split(" ")
      .filter((part) => part !== "");

    return {
      first_name: parts[0] || "",
      last_name: parts.length > 1 ? parts.slice(1).join(" ") : "",
    };
  };

  const cleanPhoneNumber = (phoneNumber) => {
    return String(phoneNumber || "").replace(/\D/g, "");
  };

  const getResidentFullName = (resident) => {
    const user = resident?.user || {};

    const firstName =
      resident?.first_name || resident?.firstName || user.first_name || "";
    const lastName =
      resident?.last_name || resident?.lastName || user.last_name || "";

    const foundFullName =
      resident?.full_name ||
      resident?.fullName ||
      resident?.name ||
      user.full_name ||
      user.name ||
      `${firstName} ${lastName}`.trim();

    return foundFullName || loggedInName || "Resident";
  };

  const normalizeUserType = (userType) => {
    const value = String(userType || "student").toLowerCase();

    if (value === "employee") return "employee";
    if (value === "resident") return "student";

    return "student";
  };

  const getUserType = (resident) => {
    return normalizeUserType(
      resident?.user_type ||
        resident?.role ||
        resident?.type ||
        loggedInUserType ||
        "student"
    );
  };

  const getLocalProfileExtra = () => {
    const allExtras = JSON.parse(localStorage.getItem("profileExtras")) || {};
    const key = currentResidentId || currentEmail;

    return allExtras[key] || {};
  };

  const saveLocalProfileExtra = (extraData) => {
    const allExtras = JSON.parse(localStorage.getItem("profileExtras")) || {};
    const key = currentResidentId || currentEmail;

    allExtras[key] = {
      ...(allExtras[key] || {}),
      ...extraData,
    };

    localStorage.setItem("profileExtras", JSON.stringify(allExtras));
  };

  const normalizeResident = (resident) => {
    const user = resident?.user || {};
    const userType = getUserType(resident);
    const localExtra = getLocalProfileExtra();

    return {
      ...resident,

      resident_id:
        resident?.resident_id || resident?.id || currentResidentId || "",

      full_name: getResidentFullName(resident),
      fullName: getResidentFullName(resident),
      name: getResidentFullName(resident),

      email: resident?.email || user.email || currentEmail,
      phone: resident?.phone || user.phone || "",

      user_type: userType,
      role: userType,

      university_name:
        userType === "student"
          ? resident?.university_name ||
            resident?.university ||
            user.university_name ||
            user.university ||
            ""
          : "",

      major:
        userType === "student" ? resident?.major || user.major || "" : "",

      company_name:
        userType === "employee"
          ? resident?.company_name ||
            resident?.company ||
            user.company_name ||
            user.company ||
            ""
          : "",

      job_position:
        userType === "employee"
          ? resident?.job_position ||
            resident?.jobTitle ||
            user.job_position ||
            user.job_title ||
            ""
          : "",

      bio: localExtra.bio || resident?.bio || user.bio || "",
      profile_image:
        localExtra.profile_image ||
        resident?.profile_image ||
        resident?.profileImage ||
        user.profile_image ||
        "",

      created_at: resident?.created_at || resident?.createdAt || "",
      updated_at: resident?.updated_at || resident?.updatedAt || "",
      password: resident?.password || "",
    };
  };

  const normalizeBooking = (booking = {}) => {
  const room = booking.room || {};
  const dorm = booking.dorm || room.dorm || {};
  const resident = booking.resident || {};
  const residentUser = resident.user || {};

  return {
    ...booking,

    booking_id: booking.booking_id || booking.id || "",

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

    dorm_name:
      booking.dorm_name ||
      booking.housingName ||
      dorm.dorm_name ||
      dorm.name ||
      "",

    room_type:
      booking.room_type || booking.roomType || room.room_type || "",

    room_number:
      booking.room_number || booking.roomNumber || room.room_number || "",

    booking_status: booking.booking_status || booking.status || "Pending",
  };
};

  const isSameResident = (item) => {
    const itemResidentId = String(item.resident_id || "");
    const itemEmail = String(item.email || "").toLowerCase();

    return (
      itemResidentId === String(currentResidentId) || itemEmail === currentEmail
    );
  };

  const findCurrentResident = (items) => {
    return items.map(normalizeResident).find((resident) => {
      return (
        String(resident.resident_id || "") === String(currentResidentId) ||
        String(resident.email || "").toLowerCase() === currentEmail
      );
    });
  };

  const createFallbackResident = () => {
    return normalizeResident({
      resident_id: currentResidentId,
      full_name: loggedInName,
      email: currentEmail,
      phone: "",
      user_type: loggedInUserType,
      role: loggedInUserType,
      university_name: "",
      major: "",
      company_name: "",
      job_position: "",
    });
  };

  const findLatestBooking = (items) => {
    const myBookings = items
      .map(normalizeBooking)
      .filter(isSameResident)
      .sort((a, b) => {
        return Number(b.booking_id || 0) - Number(a.booking_id || 0);
      });

    return myBookings.find((booking) => {
      const bookingStatus = String(
        booking.booking_status || "Pending"
      ).toLowerCase();

      return bookingStatus === "approved" || bookingStatus === "pending";
    });
  };

  const syncFormWithUser = (resident) => {
    const normalized = normalizeResident(resident);
    const userType = getUserType(normalized);

    setFullName(getResidentFullName(normalized));
    setPhone(normalized.phone || "");

    setUniversity(userType === "student" ? normalized.university_name || "" : "");
    setMajor(userType === "student" ? normalized.major || "" : "");

    setCompany(userType === "employee" ? normalized.company_name || "" : "");
    setJobTitle(userType === "employee" ? normalized.job_position || "" : "");

    setBio(normalized.bio || "");
    setProfileImageData(normalized.profile_image || "");
  };

  const saveCurrentUserLocally = (resident) => {
    const normalized = normalizeResident(resident);

    const updateList = (items) => {
      const exists = items.some((item) => {
        const normalizedItem = normalizeResident(item);

        return (
          String(normalizedItem.resident_id || "") ===
            String(normalized.resident_id || "") ||
          String(normalizedItem.email || "").toLowerCase() ===
            String(normalized.email || "").toLowerCase()
        );
      });

      if (!exists) {
        return [normalized, ...items];
      }

      return items.map((item) => {
        const normalizedItem = normalizeResident(item);

        const sameResident =
          String(normalizedItem.resident_id || "") ===
            String(normalized.resident_id || "") ||
          String(normalizedItem.email || "").toLowerCase() ===
            String(normalized.email || "").toLowerCase();

        if (sameResident) {
          return {
            ...item,
            ...normalized,
          };
        }

        return item;
      });
    };

    saveUsers(updateList(getUsers()));
    saveResidents(updateList(getResidents()));
  };

  const loadProfileData = async () => {
    setIsLoading(true);

    let loadedResident = null;

    try {
      if (currentResidentId) {
        const singleResponse = await apiRequest(
          `/api/residents/${currentResidentId}`
        );

        const singleResident =
          singleResponse?.data ||
          singleResponse?.resident ||
          singleResponse;

        if (singleResident) {
          loadedResident = normalizeResident(singleResident);
        }
      }
    } catch (error) {
      console.warn("Could not load single resident profile:", error);
    }

    if (!loadedResident) {
      try {
        const response = await apiRequest("/api/residents");
        const residentsFromDatabase = getArrayFromResponse(response);

        loadedResident = findCurrentResident(residentsFromDatabase);
      } catch (error) {
        console.warn("Could not load residents list for profile:", error);
      }
    }

    if (!loadedResident) {
      const localResident = findCurrentResident([
        ...getUsers(),
        ...getResidents(),
      ]);

      if (localResident) {
        loadedResident = localResident;
      }
    }

    if (!loadedResident) {
      loadedResident = createFallbackResident();
    }

    setCurrentUser(loadedResident);
    syncFormWithUser(loadedResident);
    saveCurrentUserLocally(loadedResident);

    try {
      const bookingsResponse = await bookingApi.getBookings();
      const bookingsFromDatabase = getArrayFromResponse(bookingsResponse);
      const selectedBooking = findLatestBooking(bookingsFromDatabase);

      setLatestBooking(selectedBooking || null);
      saveBookings(bookingsFromDatabase);
    } catch (error) {
      console.warn("Could not load latest booking:", error);
      setLatestBooking(findLatestBooking(getBookings()) || null);
    }

    setIsLoading(false);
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

  const updateRelatedData = (newName) => {
    const bookings = getBookings().map((booking) => {
      const normalized = normalizeBooking(booking);

      if (isSameResident(normalized)) {
        return {
          ...booking,
          resident_name: newName,
          userName: newName,
          studentName: newName,
          residentName: newName,
        };
      }

      return booking;
    });

    saveBookings(bookings);

    const requests = getMaintenanceRequests().map((request) => {
      const requestResidentId = String(request.resident_id || "");
      const requestEmail = (
        request.email ||
        request.userEmail ||
        request.studentEmail ||
        request.residentEmail ||
        ""
      ).toLowerCase();

      if (
        requestResidentId === String(currentResidentId) ||
        requestEmail === currentEmail
      ) {
        return {
          ...request,
          resident_name: newName,
          userName: newName,
          studentName: newName,
          residentName: newName,
        };
      }

      return request;
    });

    saveMaintenanceRequests(requests);

    const payments = getPayments().map((payment) => {
      const paymentResidentId = String(payment.resident_id || "");
      const paymentEmail = (
        payment.email ||
        payment.userEmail ||
        payment.studentEmail ||
        ""
      ).toLowerCase();

      if (
        paymentResidentId === String(currentResidentId) ||
        paymentEmail === currentEmail
      ) {
        return {
          ...payment,
          resident_name: newName,
          userName: newName,
          studentName: newName,
          residentName: newName,
        };
      }

      return payment;
    });

    savePayments(payments);

    const reviews = getReviews().map((review) => {
      const reviewResidentId = String(review.resident_id || "");
      const reviewEmail = (
        review.email ||
        review.userEmail ||
        review.residentEmail ||
        ""
      ).toLowerCase();

      if (
        reviewResidentId === String(currentResidentId) ||
        reviewEmail === currentEmail
      ) {
        return {
          ...review,
          resident_name: newName,
          userName: newName,
          residentName: newName,
        };
      }

      return review;
    });

    saveReviews(reviews);
  };

  const handleImageChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file only.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
      setProfileImageData(e.target.result);
    };

    reader.readAsDataURL(file);
  };

  const buildProfilePayload = (resident, shouldChangePassword) => {
    const userType = getUserType(resident);
    const nameParts = splitFullName(fullName);

    const payload = {
      first_name: nameParts.first_name,
      last_name: nameParts.last_name,
      email: resident.email || currentEmail,
      phone: cleanPhoneNumber(phone),
      user_type: userType,
      university_name: userType === "student" ? university.trim() : "",
      major: userType === "student" ? major.trim() : "",
      company_name: userType === "employee" ? company.trim() : "",
      job_position: userType === "employee" ? jobTitle.trim() : "",
    };

    if (shouldChangePassword) {
      payload.password = newPassword;
    }

    return payload;
  };

  const getUpdatedResidentFromResponse = (response) => {
    if (!response) return {};
    if (response.data && !Array.isArray(response.data)) return response.data;
    if (response.resident) return response.resident;
    if (response.user) return response.user;
    return response;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!currentUser) {
      alert("User not found.");
      return;
    }

    if (!fullName.trim() || !phone.trim()) {
      alert("Please fill all required fields.");
      return;
    }

    const cleanedPhone = cleanPhoneNumber(phone);

    if (cleanedPhone.length < 6 || cleanedPhone.length > 15) {
      alert("Please enter a valid phone number.");
      return;
    }

    const userType = getUserType(currentUser);

    if (userType === "student" && (!university.trim() || !major.trim())) {
      alert("Please fill university and major fields.");
      return;
    }

    if (userType === "employee" && (!company.trim() || !jobTitle.trim())) {
      alert("Please fill company and job title fields.");
      return;
    }

    const wantsPasswordChange =
      currentPassword || newPassword || confirmPassword;

    if (wantsPasswordChange) {
      if (!currentPassword || !newPassword || !confirmPassword) {
        alert("Please fill all password fields to change your password.");
        return;
      }

      if (newPassword.length < 6) {
        alert("New password must be at least 6 characters.");
        return;
      }

      if (newPassword !== confirmPassword) {
        alert("New password and confirmation do not match.");
        return;
      }
    }

    setIsSaving(true);

    saveLocalProfileExtra({
      bio: bio.trim(),
      profile_image: profileImageData,
    });

    try {
      const payload = buildProfilePayload(currentUser, wantsPasswordChange);

      let updatedFromBackend = {};

      if (currentUser.resident_id) {
        const response = await apiRequest(
          `/api/residents/${currentUser.resident_id}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );

        updatedFromBackend = getUpdatedResidentFromResponse(response);
      }

      const updatedResident = normalizeResident({
        ...currentUser,
        ...payload,
        ...updatedFromBackend,
        bio: bio.trim(),
        profile_image: profileImageData,
        updated_at: formatDateToday(),
      });

      setCurrentUser(updatedResident);
      syncFormWithUser(updatedResident);
      saveCurrentUserLocally(updatedResident);
      updateRelatedData(fullName.trim());

      localStorage.setItem("loggedInUser", fullName.trim());
      localStorage.setItem("loggedInUserType", userType);
      localStorage.setItem("loggedInRole", userType);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setIsSaving(false);
      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Failed to update profile:", error);

      const payload = buildProfilePayload(currentUser, wantsPasswordChange);

      const updatedResident = normalizeResident({
        ...currentUser,
        ...payload,
        bio: bio.trim(),
        profile_image: profileImageData,
        updated_at: formatDateToday(),
      });

      setCurrentUser(updatedResident);
      syncFormWithUser(updatedResident);
      saveCurrentUserLocally(updatedResident);
      updateRelatedData(fullName.trim());

      localStorage.setItem("loggedInUser", fullName.trim());
      localStorage.setItem("loggedInUserType", userType);
      localStorage.setItem("loggedInRole", userType);

      setIsSaving(false);

      alert(
        error.message ||
          "Profile was saved locally, but the backend blocked this update."
      );
    }
  };

  const initialUserType = getUserType(currentUser);

  const readableRole =
    initialUserType.charAt(0).toUpperCase() + initialUserType.slice(1);

  const tagAffiliation =
    initialUserType === "student"
      ? university || "University"
      : initialUserType === "employee"
      ? company || "Company"
      : "Affiliation";

  const unreadNotifications = notifications
    .map(normalizeNotification)
    .filter((notification) => {
      return isMyNotification(notification) && notification.is_read === false;
    }).length;

  if (isLoading) {
    return (
      <div className="resident-profile-page profile-layout">
        <main className="profile-main loading-main">
          <div className="profile-card loading-card">
            <div className="empty-icon">
              <i className="fa-solid fa-user"></i>
            </div>
            <h2>Loading profile...</h2>
            <p>Please wait.</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="resident-profile-page profile-layout">
      <aside className="profile-sidebar resident-sidebar">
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
            <a href="/profile" className="active">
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

      <main className="profile-main">
        <div className="profile-topbar">
          <div>
            <span className="eyebrow-text">Resident Profile</span>
            <h1>My Profile</h1>
            <p>View and manage your resident information.</p>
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

        <section className="profile-summary-strip">
          <div className="summary-pill">
            <i className="fa-solid fa-user-check"></i>
            <span>{readableRole}</span>
          </div>

          <div className="summary-pill">
            <i className="fa-solid fa-house-user"></i>
            <span>{latestBooking?.dorm_name || "No active dorm yet"}</span>
          </div>

          <div className="summary-pill">
            <i className="fa-solid fa-bed"></i>
            <span>{latestBooking?.room_type || "No room selected"}</span>
          </div>
        </section>

        <section className="profile-grid">
          <div className="profile-card profile-info-card">
            <div className="profile-avatar">
              {profileImageData ? (
                <img src={profileImageData} alt="Profile" />
              ) : (
                fullName.charAt(0).toUpperCase()
              )}
            </div>

            <h2>{fullName || "Resident Name"}</h2>
            <p className="profile-role">Active {readableRole}</p>

            <div className="profile-tags">
              <span>{readableRole}</span>
              <span>{tagAffiliation}</span>
              <span>{phone || "Phone"}</span>
            </div>

            <div className="mini-profile-details">
              <p>
                <i className="fa-solid fa-envelope"></i>
                {currentUser.email || currentEmail}
              </p>

              <p>
                <i className="fa-solid fa-phone"></i>
                {phone || "No phone yet"}
              </p>

              <p>
                <i className="fa-solid fa-building"></i>
                {latestBooking?.dorm_name || "No active booking yet"}
              </p>
            </div>
          </div>

          <div className="profile-card">
            <div className="card-header">
              <div>
                <h2>Personal Information</h2>
                <p>Update your resident details and account information.</p>
              </div>
            </div>

            <form className="profile-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="profileImage">Profile Image</label>
                <input
                  type="file"
                  id="profileImage"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={isSaving}
                />
                <small className="form-note">
                  Upload a profile image from your device.
                </small>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="fullName">Full Name</label>
                  <input
                    type="text"
                    id="fullName"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                    disabled={isSaving}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="residentEmail">Email</label>
                  <input
                    type="email"
                    id="residentEmail"
                    value={currentUser.email || currentEmail}
                    readOnly
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="phone">Phone Number</label>
                  <input
                    type="text"
                    id="phone"
                    placeholder="Example: 71123456"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    required
                    disabled={isSaving}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="role">Role</label>
                  <input type="text" id="role" value={readableRole} disabled />
                </div>
              </div>

              {initialUserType === "student" && (
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="university">University</label>
                    <input
                      type="text"
                      id="university"
                      value={university}
                      onChange={(event) => setUniversity(event.target.value)}
                      disabled={isSaving}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="major">Major</label>
                    <input
                      type="text"
                      id="major"
                      value={major}
                      onChange={(event) => setMajor(event.target.value)}
                      disabled={isSaving}
                    />
                  </div>
                </div>
              )}

              {initialUserType === "employee" && (
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="company">Company</label>
                    <input
                      type="text"
                      id="company"
                      value={company}
                      onChange={(event) => setCompany(event.target.value)}
                      disabled={isSaving}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="jobTitle">Job Title</label>
                    <input
                      type="text"
                      id="jobTitle"
                      value={jobTitle}
                      onChange={(event) => setJobTitle(event.target.value)}
                      disabled={isSaving}
                    />
                  </div>
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="currentHousing">Current Dorm</label>
                  <input
                    type="text"
                    id="currentHousing"
                    value={latestBooking ? latestBooking.dorm_name || "" : ""}
                    disabled
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="roomType">Room Type</label>
                  <input
                    type="text"
                    id="roomType"
                    value={latestBooking ? latestBooking.room_type || "" : ""}
                    disabled
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="bio">Short Bio</label>
                <textarea
                  id="bio"
                  rows="5"
                  placeholder="Write something about yourself..."
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  disabled={isSaving}
                ></textarea>
              </div>

              <div className="password-section">
                <h3>Change Password</h3>
                <p>
                  Leave these fields empty if you do not want to change your
                  password.
                </p>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="currentPassword">Current Password</label>
                    <input
                      type="password"
                      id="currentPassword"
                      placeholder="Current password"
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
                      disabled={isSaving}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="newPassword">New Password</label>
                    <input
                      type="password"
                      id="newPassword"
                      placeholder="New password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      disabled={isSaving}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm New Password</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    disabled={isSaving}
                  />
                </div>
              </div>

              <button type="submit" className="save-btn" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}

export default ProfilePage;