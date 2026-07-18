import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ManageStudentsPage.css";
import { apiRequest, bookingApi, getArrayFromResponse } from "../api/api";
 
function ManageStudentsPage() {
  const navigate = useNavigate();
 
  const [residents, setResidents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
 
  const [roleFilter, setRoleFilter] = useState("All");
  const [searchValue, setSearchValue] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editEmail, setEditEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [expandedResidentKey, setExpandedResidentKey] = useState("");
 
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    user_type: "",
    university_name: "",
    major: "",
    company_name: "",
    job_position: "",
    resident_status: "Active",
  });
 
  useEffect(() => {
    const role = localStorage.getItem("loggedInRole");
 
    if (role !== "admin") {
      navigate("/login");
      return;
    }
 
    loadResidentsData();
  }, [navigate]);
 
  const formatDateToday = () => {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };
 
  const normalizeUserType = (userType) => {
    const value = String(userType || "student").toLowerCase();
    return value === "employee" ? "employee" : "student";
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
    if (value === "visible") return "Visible";
    if (value === "hidden") return "Hidden";
 
    return status || "Pending";
  };
 
  const splitFullName = (fullName) => {
    const parts = String(fullName || "")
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
 
  const getResidentStatuses = () => {
    return JSON.parse(localStorage.getItem("residentStatuses")) || {};
  };
 
  const saveResidentStatuses = (items) => {
    localStorage.setItem("residentStatuses", JSON.stringify(items));
  };
 
  const getLocalResidents = () => {
    const storedResidents = JSON.parse(localStorage.getItem("residents"));
    const storedUsers = JSON.parse(localStorage.getItem("users"));
 
    if (Array.isArray(storedResidents)) return storedResidents;
    if (Array.isArray(storedUsers)) return storedUsers;
 
    return [];
  };
 
  const saveLocalResidents = (items) => {
    localStorage.setItem("residents", JSON.stringify(items));
    localStorage.setItem("users", JSON.stringify(items));
  };
 
  const getResidentFullName = (resident) => {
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
 
    return fullName || "Resident";
  };
 
  const normalizeResident = (resident) => {
    const user = resident.user || {};
 
    const oldFullName =
      resident.full_name ||
      resident.fullName ||
      resident.name ||
      user.full_name ||
      user.name ||
      "";
 
    const splitName = splitFullName(oldFullName);
 
    const first_name =
      resident.first_name ||
      resident.firstName ||
      user.first_name ||
      splitName.first_name ||
      "";
 
    const last_name =
      resident.last_name ||
      resident.lastName ||
      user.last_name ||
      splitName.last_name ||
      "";
 
    const user_type = normalizeUserType(
      resident.user_type || resident.role || resident.type
    );
 
    const residentId = resident.resident_id || resident.id || "";
 
    const email = resident.email || user.email || "";
    const statusMap = getResidentStatuses();
 
    const status =
      statusMap[String(residentId)] ||
      statusMap[String(email).toLowerCase()] ||
      resident.resident_status ||
      resident.status ||
      "Active";
 
    return {
      ...resident,
 
      resident_id: residentId,
      first_name,
      last_name,
 
      email,
      password: resident.password || "123456",
      phone: resident.phone || user.phone || "",
 
      user_type,
 
      university_name:
        user_type === "student"
          ? resident.university_name ||
            resident.university ||
            user.university_name ||
            user.university ||
            ""
          : "",
 
      major:
        user_type === "student"
          ? resident.major || user.major || ""
          : "",
 
      company_name:
        user_type === "employee"
          ? resident.company_name ||
            resident.company ||
            user.company_name ||
            user.company ||
            ""
          : "",
 
      job_position:
        user_type === "employee"
          ? resident.job_position ||
            resident.jobTitle ||
            user.job_position ||
            user.job_title ||
            ""
          : "",
 
      profile_image: resident.profile_image || resident.profileImage || "",
      resident_status: status,
      created_at: resident.created_at || resident.createdAt || formatDateToday(),
      updated_at: resident.updated_at || resident.updatedAt || "",
 
      id: residentId,
      fullName: getResidentFullName({
        ...resident,
        first_name,
        last_name,
      }),
      name: getResidentFullName({
        ...resident,
        first_name,
        last_name,
      }),
      role: user_type,
      university:
        user_type === "student"
          ? resident.university_name ||
            resident.university ||
            user.university ||
            ""
          : "",
      company:
        user_type === "employee"
          ? resident.company_name ||
            resident.company ||
            user.company ||
            ""
          : "",
      jobTitle:
        user_type === "employee"
          ? resident.job_position ||
            resident.jobTitle ||
            user.job_position ||
            ""
          : "",
      profileImage: resident.profile_image || resident.profileImage || "",
      status,
      createdAt: resident.created_at || resident.createdAt || formatDateToday(),
      updatedAt: resident.updated_at || resident.updatedAt || "",
    };
  };
 
  const getLocalItemIdentity = (item) => {
    return String(item.email || item.userEmail || "").toLowerCase();
  };
 
  const mergeResidents = (backendItems, localItems) => {
    const backendResidents = backendItems.map((item) => ({
      ...item,
      is_backend: true,
    }));
 
    const localOnly = localItems
      .map((item) => ({
        ...item,
        is_backend: false,
      }))
      .filter((localItem) => {
        const localEmail = getLocalItemIdentity(localItem);
 
        if (!localEmail) return false;
 
        return !backendResidents.some((backendItem) => {
          const backendEmail = getLocalItemIdentity(
            normalizeResident(backendItem)
          );
 
          return backendEmail === localEmail;
        });
      });
 
    return [...backendResidents, ...localOnly];
  };
 
  const loadResidentsData = async () => {
    setIsLoading(true);
 
    try {
      const residentsResponse = await apiRequest("/api/residents");
      const backendResidents = getArrayFromResponse(residentsResponse);
      const localResidents = getLocalResidents();
 
      const mergedResidents = mergeResidents(backendResidents, localResidents);
 
      setResidents(mergedResidents);
      saveLocalResidents(mergedResidents);
    } catch (error) {
      console.error("Failed to load residents:", error);
 
      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again as admin.");
        navigate("/login");
        return;
      }
 
      setResidents(getLocalResidents());
    }
 
    try {
      const bookingsResponse = await bookingApi.getBookings();
      setBookings(getArrayFromResponse(bookingsResponse));
    } catch (error) {
      console.warn("Could not load bookings:", error);
      setBookings([]);
    }
 
    try {
      const paymentsResponse = await apiRequest("/api/payments");
      setPayments(getArrayFromResponse(paymentsResponse));
    } catch (error) {
      console.warn("Could not load payments:", error);
      setPayments([]);
    }
 
    try {
      const maintenanceResponse = await apiRequest("/api/maintenance-requests");
      setMaintenanceRequests(getArrayFromResponse(maintenanceResponse));
    } catch (error) {
      console.warn("Could not load maintenance requests:", error);
      setMaintenanceRequests([]);
    }
 
    try {
      const reviewsResponse = await apiRequest("/api/reviews");
      setReviews(getArrayFromResponse(reviewsResponse));
    } catch (error) {
      console.warn("Could not load reviews:", error);
      setReviews([]);
    }
 
    setIsLoading(false);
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
        "Dorm",
      room_id: booking.room_id || booking.roomId || room.room_id || "",
      room_number:
        booking.room_number || booking.roomNumber || room.room_number || "",
      room_type: booking.room_type || booking.roomType || room.room_type || "",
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
    const resident = booking.resident || {};
    const residentUser = resident.user || {};
 
    return {
      ...payment,
      payment_id: payment.payment_id || payment.id || payment.paymentId,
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
        "",
      email:
        payment.email ||
        payment.userEmail ||
        payment.studentEmail ||
        resident.email ||
        residentUser.email ||
        "",
      payment_status: formatStatus(payment.payment_status || payment.status),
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
      request_status: formatStatus(request.request_status || request.status),
    };
  };
 
  const normalizeReview = (review) => {
    const resident = review.resident || {};
    const residentUser = resident.user || {};
 
    return {
      ...review,
      review_id: review.review_id || review.id,
      resident_id:
        review.resident_id || resident.resident_id || resident.id || "",
      resident_name:
        review.resident_name ||
        review.residentName ||
        review.userName ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        "",
      email:
        review.email ||
        review.userEmail ||
        review.residentEmail ||
        resident.email ||
        residentUser.email ||
        "",
    };
  };
 
  const isPaid = (value) => {
    const status = formatStatus(value);
    return status === "Completed" || status === "Paid";
  };
 
  const isSameResidentByIdOrEmail = (item, resident) => {
    const itemResidentId = String(item.resident_id || "");
    const residentId = String(resident.resident_id || "");
    const itemEmail = String(item.email || "").toLowerCase();
    const residentEmail = String(resident.email || "").toLowerCase();
 
    return (
      (itemResidentId && residentId && itemResidentId === residentId) ||
      (itemEmail && residentEmail && itemEmail === residentEmail)
    );
  };
 
  const getResidents = () => {
    return residents.map(normalizeResident).filter((resident) => {
      const userType = normalizeUserType(resident.user_type);
      return userType === "student" || userType === "employee";
    });
  };
 
  const getBookingsForResident = (resident) => {
    return bookings
      .map(normalizeBooking)
      .filter((booking) => isSameResidentByIdOrEmail(booking, resident))
      .sort((a, b) => Number(b.booking_id || 0) - Number(a.booking_id || 0));
  };
 
  const getPaymentsForResident = (resident) => {
    return payments
      .map(normalizePayment)
      .filter((payment) => isSameResidentByIdOrEmail(payment, resident));
  };
 
  const getMaintenanceForResident = (resident) => {
    return maintenanceRequests
      .map(normalizeMaintenanceRequest)
      .filter((request) => isSameResidentByIdOrEmail(request, resident));
  };
 
  const getReviewsForResident = (resident) => {
    return reviews
      .map(normalizeReview)
      .filter((review) => isSameResidentByIdOrEmail(review, resident));
  };
 
  const getLatestBookingForResident = (resident) => {
    const myBookings = getBookingsForResident(resident);
    return myBookings.length > 0 ? myBookings[0] : null;
  };
 
  const getResidentStatus = (resident) => {
    return resident.resident_status || resident.status || "Active";
  };
 
  const allResidents = getResidents();
 
  const filteredResidents = useMemo(() => {
    let result = allResidents;
 
    if (roleFilter !== "All") {
      result = result.filter(
        (resident) => normalizeUserType(resident.user_type) === roleFilter
      );
    }
 
    const value = searchValue.trim().toLowerCase();
 
    if (value) {
      result = result.filter((resident) => {
        const name = getResidentFullName(resident).toLowerCase();
        const email = String(resident.email || "").toLowerCase();
        const phone = String(resident.phone || "").toLowerCase();
        const university = String(resident.university_name || "").toLowerCase();
        const company = String(resident.company_name || "").toLowerCase();
 
        return (
          name.includes(value) ||
          email.includes(value) ||
          phone.includes(value) ||
          university.includes(value) ||
          company.includes(value)
        );
      });
    }
 
    return result;
  }, [residents, bookings, payments, maintenanceRequests, reviews, roleFilter, searchValue]);
 
  const studentsCount = allResidents.filter(
    (resident) => normalizeUserType(resident.user_type) === "student"
  ).length;
 
  const employeesCount = allResidents.filter(
    (resident) => normalizeUserType(resident.user_type) === "employee"
  ).length;
 
  const assignedCount = allResidents.filter((resident) => {
    const latestBooking = getLatestBookingForResident(resident);
    return latestBooking && latestBooking.booking_status === "Approved";
  }).length;
 
  const openAddResidentModal = () => {
    setEditEmail("");
    setForm({
      fullName: "",
      email: "",
      phone: "",
      user_type: "",
      university_name: "",
      major: "",
      company_name: "",
      job_position: "",
      resident_status: "Active",
    });
    setShowModal(true);
  };
 
  const openEditResidentModal = (email) => {
    const resident = allResidents.find(
      (item) => String(item.email || "").toLowerCase() === email.toLowerCase()
    );
 
    if (!resident) {
      alert("Resident not found.");
      return;
    }
 
    const userType = normalizeUserType(resident.user_type);
 
    setEditEmail(resident.email);
    setForm({
      fullName: getResidentFullName(resident),
      email: resident.email || "",
      phone: resident.phone || "",
      user_type: userType,
      university_name: resident.university_name || "",
      major: resident.major || "",
      company_name: resident.company_name || "",
      job_position: resident.job_position || "",
      resident_status: getResidentStatus(resident),
    });
 
    setShowModal(true);
  };
 
  const closeResidentModal = () => {
    setShowModal(false);
  };
 
  const buildResidentPayload = (createdByAdmin = false) => {
    const fullName = form.fullName.trim();
    const nameParts = splitFullName(fullName);
    const userType = normalizeUserType(form.user_type);
 
    return {
      first_name: nameParts.first_name,
      last_name: nameParts.last_name,
      full_name: fullName,
      name: fullName,
 
      email: form.email.trim().toLowerCase(),
      password: "123456",
      password_confirmation: "123456",
      confirm_password: "123456",
 
      phone: cleanPhoneNumber(form.phone),
 
      role: userType,
      user_type: userType,
 
      university_name: userType === "student" ? form.university_name.trim() : "",
      university: userType === "student" ? form.university_name.trim() : "",
      major: userType === "student" ? form.major.trim() : "",
 
      company_name: userType === "employee" ? form.company_name.trim() : "",
      company: userType === "employee" ? form.company_name.trim() : "",
      job_position: userType === "employee" ? form.job_position.trim() : "",
      job_title: userType === "employee" ? form.job_position.trim() : "",

      created_by_admin: createdByAdmin,
      admin_created: createdByAdmin,
    };
  };
 
  const buildResidentUpdatePayload = (resident) => {
    const payload = buildResidentPayload();
 
    return {
      ...payload,
      resident_id: resident.resident_id,
      email: resident.email,
      password: resident.password || "123456",
      password_confirmation: resident.password || "123456",
      confirm_password: resident.password || "123456",
    };
  };
 
  const updateLocalResidentStatus = (resident, status) => {
    const statuses = getResidentStatuses();
 
    if (resident.resident_id) {
      statuses[String(resident.resident_id)] = status;
    }
 
    if (resident.email) {
      statuses[String(resident.email).toLowerCase()] = status;
    }
 
    saveResidentStatuses(statuses);
  };
 
  const saveResidentToLocal = (resident) => {
    const normalizedResident = normalizeResident(resident);
    const localResidents = getLocalResidents();
 
    const existingIndex = localResidents.findIndex((item) => {
      const normalized = normalizeResident(item);
 
      return (
        String(normalized.resident_id || "") ===
          String(normalizedResident.resident_id || "") ||
        String(normalized.email || "").toLowerCase() ===
          String(normalizedResident.email || "").toLowerCase()
      );
    });
 
    if (existingIndex >= 0) {
      localResidents[existingIndex] = {
        ...localResidents[existingIndex],
        ...normalizedResident,
      };
    } else {
      localResidents.unshift(normalizedResident);
    }
 
    saveLocalResidents(localResidents);
  };
 
  const getSavedResidentFromResponse = (response) => {
    if (!response) return {};
    if (response.data && !Array.isArray(response.data)) return response.data;
    if (response.resident) return response.resident;
    if (response.user) return response.user;
    return response;
  };
 
  const handleSubmit = async (e) => {
    e.preventDefault();
 
    const oldEmail = editEmail.trim().toLowerCase();
 
    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const userType = form.user_type;
    const universityName = form.university_name.trim();
    const major = form.major.trim();
    const companyName = form.company_name.trim();
    const jobPosition = form.job_position.trim();
    const residentStatus = form.resident_status;
 
    if (!fullName || !email || !phone || !userType) {
      alert("Please fill all required fields.");
      return;
    }
 
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
 
    if (!emailRegex.test(email)) {
      alert("Please enter a valid email address.");
      return;
    }
 
    const cleanedPhone = cleanPhoneNumber(phone);
 
    if (cleanedPhone.length < 6 || cleanedPhone.length > 15) {
      alert("Please enter a valid phone number.");
      return;
    }
 
    if (userType === "student" && (!universityName || !major)) {
      alert("Please fill university and major fields.");
      return;
    }
 
    if (userType === "employee" && (!companyName || !jobPosition)) {
      alert("Please fill company and job title fields.");
      return;
    }
 
    const emailExists = allResidents.find((resident) => {
      const residentEmail = String(resident.email || "").toLowerCase();
      return residentEmail === email && residentEmail !== oldEmail;
    });
 
    if (emailExists) {
      alert("This email is already used by another account.");
      return;
    }
 
    setIsSaving(true);
 
    try {
      if (!oldEmail) {
        const response = await apiRequest("/api/residents", {
          method: "POST",
          body: JSON.stringify(buildResidentPayload(true)),
        });
 
        const savedResident = getSavedResidentFromResponse(response);
        const normalizedSavedResident = normalizeResident({
          ...buildResidentPayload(true),
          ...savedResident,
          resident_status: residentStatus,
          created_at: formatDateToday(),
        });
 
        updateLocalResidentStatus(normalizedSavedResident, residentStatus);
        saveResidentToLocal(normalizedSavedResident);
 
        alert("Resident added successfully. Default password is 123456.");
      } else {
        const resident = allResidents.find((item) => {
          return String(item.email || "").toLowerCase() === oldEmail;
        });
 
        if (!resident) {
          alert("Resident not found.");
          setIsSaving(false);
          return;
        }
 
        await apiRequest(`/api/residents/${resident.resident_id}`, {
          method: "PUT",
          body: JSON.stringify(buildResidentUpdatePayload(resident)),
        });
 
        const updatedResident = normalizeResident({
          ...resident,
          ...buildResidentUpdatePayload(resident),
          resident_status: residentStatus,
          updated_at: formatDateToday(),
        });
 
        updateLocalResidentStatus(updatedResident, residentStatus);
        saveResidentToLocal(updatedResident);
 
        alert("Resident updated successfully.");
      }
 
      closeResidentModal();
      await loadResidentsData();
    } catch (error) {
      console.error("Failed to save resident:", error);
      alert(error.message || "Could not save resident.");
    }
 
    setIsSaving(false);
  };
 
  const toggleResidentStatus = (email) => {
    const resident = allResidents.find((item) => {
      return String(item.email || "").toLowerCase() === email.toLowerCase();
    });
 
    if (!resident) {
      alert("Resident not found.");
      return;
    }
 
    const oldStatus = getResidentStatus(resident);
    const newStatus = oldStatus === "Inactive" ? "Active" : "Inactive";
 
    updateLocalResidentStatus(resident, newStatus);
 
    const updatedResident = normalizeResident({
      ...resident,
      resident_status: newStatus,
      status: newStatus,
      updated_at: formatDateToday(),
      updatedAt: formatDateToday(),
    });
 
    saveResidentToLocal(updatedResident);
 
    setResidents((previousResidents) =>
      previousResidents.map((item) => {
        const normalized = normalizeResident(item);
 
        if (
          String(normalized.email || "").toLowerCase() === email.toLowerCase()
        ) {
          return updatedResident;
        }
 
        return item;
      })
    );
  };
 
  const getResidentKey = (resident) => {
    return String(resident.resident_id || resident.email || "").toLowerCase();
  };

  const viewResidentDetails = (email) => {
    const resident = allResidents.find(
      (item) => String(item.email || "").toLowerCase() === email.toLowerCase()
    );

    if (!resident) {
      alert("Resident not found.");
      return;
    }

    const residentKey = getResidentKey(resident);
    setExpandedResidentKey((currentKey) =>
      currentKey === residentKey ? "" : residentKey
    );
  };

  const deleteResident = async (email) => {
    const resident = allResidents.find((item) => {
      return String(item.email || "").toLowerCase() === email.toLowerCase();
    });
 
    if (!resident) {
      alert("Resident not found.");
      return;
    }
 
    const ok = window.confirm(
      "Are you sure you want to delete this resident?\n\n" +
        "If this resident has bookings, the backend may prevent deletion to keep historical records."
    );
 
    if (!ok) return;
 
    try {
      await apiRequest(`/api/residents/${resident.resident_id}`, {
        method: "DELETE",
      });
 
      const localResidents = getLocalResidents().filter((item) => {
        const normalized = normalizeResident(item);
 
        return (
          String(normalized.resident_id || "") !==
            String(resident.resident_id || "") &&
          String(normalized.email || "").toLowerCase() !==
            String(email).toLowerCase()
        );
      });
 
      saveLocalResidents(localResidents);
 
      alert("Resident deleted successfully.");
      await loadResidentsData();
    } catch (error) {
      console.error("Failed to delete resident:", error);
      alert(
        error.message ||
          "Could not delete resident. This resident may have related bookings, payments, maintenance requests, or reviews."
      );
    }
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
    localStorage.removeItem("loggedInRole");
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("loggedInUserEmail");
    localStorage.removeItem("loggedInUserType");
 
    navigate("/login");
  };
 
  return (
    <div className="manage-students-page students-layout">
      <aside className="students-sidebar admin-sidebar">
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
            <Link to="/manage-students" className="active">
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
            <Link to="/reports">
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
 
      <main className="students-main">
        <div className="students-topbar">
          <div>
            <h1>Manage Residents</h1>
            <p>
              {isLoading
                ? "Loading residents..."
                : "Review student and employee accounts, contact details, and booking assignments."}
            </p>
          </div>
 
          <button className="add-btn" onClick={openAddResidentModal}>
            <i className="fa-solid fa-plus"></i> Add Resident
          </button>
        </div>
 
        <section className="student-stats">
          <div className="stat-card">
            <h3>{allResidents.length}</h3>
            <p>Total Residents</p>
          </div>
 
          <div className="stat-card">
            <h3>{studentsCount}</h3>
            <p>Students</p>
          </div>
 
          <div className="stat-card">
            <h3>{employeesCount}</h3>
            <p>Employees</p>
          </div>
 
          <div className="stat-card">
            <h3>{assignedCount}</h3>
            <p>Assigned Dorm</p>
          </div>
        </section>
 
        <section className="filter-card">
          <div className="filter-group">
            <label>
              <i className="fa-solid fa-filter"></i>
              Filter by Role
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="All">All Residents</option>
              <option value="student">Students</option>
              <option value="employee">Employees</option>
            </select>
          </div>
 
          <div className="filter-group">
            <label>
              <i className="fa-solid fa-magnifying-glass"></i>
              Search Resident
            </label>
            <input
              type="text"
              placeholder="Search by name, email, phone, university, or company"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
          </div>
        </section>
 
        {filteredResidents.length === 0 ? (
          <div className="empty-students">
            <h3>No residents found</h3>
            <p>
              {isLoading
                ? "Loading residents..."
                : "No student or employee accounts match your search."}
            </p>
          </div>
        ) : (
          <section className="student-list">
            {filteredResidents.map((resident) => {
              const userType = normalizeUserType(resident.user_type);
              const status = getResidentStatus(resident);
              const fullName = getResidentFullName(resident);
              const email = resident.email || "-";
              const phone = resident.phone || "-";
 
              const latestBooking = getLatestBookingForResident(resident);
              const residentBookings = getBookingsForResident(resident);
              const residentPayments = getPaymentsForResident(resident);
              const residentMaintenance = getMaintenanceForResident(resident);
              const residentReviews = getReviewsForResident(resident);
 
              const approvedBookings = residentBookings.filter(
                (booking) => booking.booking_status === "Approved"
              ).length;
 
              const completedPayments = residentPayments.filter((payment) =>
                isPaid(payment.payment_status)
              ).length;
 
              const openMaintenance = residentMaintenance.filter((request) => {
                return (
                  request.request_status === "Pending" ||
                  request.request_status === "In Progress"
                );
              }).length;
 
              const dorm = latestBooking
                ? latestBooking.dorm_name || "Dorm"
                : "Not assigned";
 
              const room = latestBooking
                ? `${latestBooking.room_type || "-"} - Room ${
                    latestBooking.room_number || "-"
                  }`
                : "-";
 
              const bookingStatus = latestBooking
                ? latestBooking.booking_status || "Pending"
                : "No Booking";
 
              const residentKey = getResidentKey(resident);
              const isExpanded = expandedResidentKey === residentKey;

              return (
                <div className={`student-card ${isExpanded ? "expanded" : ""}`} key={residentKey}>
                  <div className="student-main">
                    <div className="student-title-row">
                      <h2>{fullName}</h2>
                      <span className={`role-badge ${userType}`}>{userType}</span>
                    </div>
 
                    <div className="student-info-grid compact-info-grid">
                      <p>
                        <i className="fa-solid fa-envelope"></i>{" "}
                        <strong>Email:</strong> {email}
                      </p>

                      <p>
                        <i className="fa-solid fa-phone"></i>{" "}
                        <strong>Phone:</strong> {phone}
                      </p>

                      <p>
                        <i className="fa-solid fa-house"></i>{" "}
                        <strong>Dorm:</strong> {dorm}
                      </p>

                      <p>
                        <i className="fa-solid fa-circle-check"></i>{" "}
                        <strong>Booking:</strong> {bookingStatus}
                      </p>
                    </div>

                    <div className="resident-mini-stats">
                      <span>
                        <strong>{residentBookings.length}</strong> Bookings
                      </span>
                      <span>
                        <strong>{approvedBookings}</strong> Approved
                      </span>
                      <span>
                        <strong>{completedPayments}</strong> Payments
                      </span>
                      <span>
                        <strong>{openMaintenance}</strong> Open Maintenance
                      </span>
                      <span>
                        <strong>{residentReviews.length}</strong> Reviews
                      </span>
                    </div>

                    {isExpanded && (
                      <div className="resident-details-panel">
                        <div className="details-panel-header">
                          <div>
                            <h3>Resident Details</h3>
                            <p>Detailed resident information and related activity.</p>
                          </div>

                          <button
                            type="button"
                            className="close-details-btn"
                            onClick={() => setExpandedResidentKey("")}
                          >
                            Close
                          </button>
                        </div>

                        <div className="details-summary-grid">
                          <div>
                            <span>Full Name</span>
                            <strong>{fullName}</strong>
                          </div>

                          <div>
                            <span>Role</span>
                            <strong>{userType}</strong>
                          </div>

                          <div>
                            <span>Status</span>
                            <strong>{status}</strong>
                          </div>

                          <div>
                            <span>Created</span>
                            <strong>{resident.created_at || "-"}</strong>
                          </div>
                        </div>

                        <div className="details-accordion-grid">
                          <details open>
                            <summary>
                              <span>
                                <i className="fa-solid fa-id-card"></i>
                                Personal Information
                              </span>
                              <i className="fa-solid fa-chevron-down"></i>
                            </summary>

                            <div className="details-list">
                              <p>
                                <strong>Email:</strong> {email}
                              </p>
                              <p>
                                <strong>Phone:</strong> {phone}
                              </p>

                              {userType === "student" ? (
                                <>
                                  <p>
                                    <strong>University:</strong>{" "}
                                    {resident.university_name || "-"}
                                  </p>
                                  <p>
                                    <strong>Major:</strong>{" "}
                                    {resident.major || "-"}
                                  </p>
                                </>
                              ) : (
                                <>
                                  <p>
                                    <strong>Company:</strong>{" "}
                                    {resident.company_name || "-"}
                                  </p>
                                  <p>
                                    <strong>Job Title:</strong>{" "}
                                    {resident.job_position || "-"}
                                  </p>
                                </>
                              )}
                            </div>
                          </details>

                          <details>
                            <summary>
                              <span>
                                <i className="fa-solid fa-bed"></i>
                                Booking Information
                              </span>
                              <i className="fa-solid fa-chevron-down"></i>
                            </summary>

                            <div className="details-list">
                              <p>
                                <strong>Current Dorm:</strong> {dorm}
                              </p>
                              <p>
                                <strong>Room:</strong> {room}
                              </p>
                              <p>
                                <strong>Latest Booking Status:</strong>{" "}
                                {bookingStatus}
                              </p>
                              <p>
                                <strong>Total Bookings:</strong>{" "}
                                {residentBookings.length}
                              </p>
                            </div>
                          </details>

                          <details>
                            <summary>
                              <span>
                                <i className="fa-solid fa-chart-simple"></i>
                                Activity Summary
                              </span>
                              <i className="fa-solid fa-chevron-down"></i>
                            </summary>

                            <div className="details-list">
                              <p>
                                <strong>Approved Bookings:</strong>{" "}
                                {approvedBookings}
                              </p>
                              <p>
                                <strong>Completed Payments:</strong>{" "}
                                {completedPayments}
                              </p>
                              <p>
                                <strong>Open Maintenance Requests:</strong>{" "}
                                {openMaintenance}
                              </p>
                              <p>
                                <strong>Reviews:</strong>{" "}
                                {residentReviews.length}
                              </p>
                            </div>
                          </details>
                        </div>
                      </div>
                    )}
                  </div>
 
                  <div className="student-side">
                    <span
                      className={`status-badge ${
                        status === "Active" ? "active-status" : "inactive-status"
                      }`}
                    >
                      {status}
                    </span>
 
                    <div className="student-actions">
                      <button
                        className="view-btn"
                        onClick={() => viewResidentDetails(email)}
                      >
                        {isExpanded ? "Hide Details" : "View Details"}
                      </button>
 
                      <button
                        className="edit-btn"
                        onClick={() => openEditResidentModal(email)}
                      >
                        Edit
                      </button>
 
                      <button
                        className="toggle-btn"
                        onClick={() => toggleResidentStatus(email)}
                      >
                        {status === "Active" ? "Deactivate" : "Activate"}
                      </button>
 
                      <button
                        className="delete-btn"
                        onClick={() => deleteResident(email)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>
 
      <div
        className={`modal-overlay ${showModal ? "show" : ""}`}
        onClick={(e) => {
          if (e.target.classList.contains("modal-overlay")) {
            closeResidentModal();
          }
        }}
      >
        <div className="modal-card">
          <div className="modal-header">
            <h2>{editEmail ? "Edit Resident" : "Add Resident"}</h2>
            <button className="close-btn" onClick={closeResidentModal}>
              &times;
            </button>
          </div>
 
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="Enter full name"
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                  required
                  disabled={isSaving}
                />
              </div>
 
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  placeholder="Enter email"
                  value={form.email}
                  disabled={!!editEmail || isSaving}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
 
              <div className="form-group">
                <label>Phone</label>
                <input
                  type="text"
                  placeholder="Example: 71123456"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                  disabled={isSaving}
                />
              </div>
 
              <div className="form-group">
                <label>Role</label>
                <select
                  value={form.user_type}
                  disabled={!!editEmail || isSaving}
                  onChange={(e) =>
                    setForm({ ...form, user_type: e.target.value })
                  }
                  required
                >
                  <option value="">Select role</option>
                  <option value="student">Student</option>
                  <option value="employee">Employee</option>
                </select>
              </div>
 
              {form.user_type === "student" && (
                <>
                  <div className="form-group student-field">
                    <label>University</label>
                    <input
                      type="text"
                      placeholder="Example: AUB, LAU, LU"
                      value={form.university_name}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          university_name: e.target.value,
                        })
                      }
                      disabled={isSaving}
                    />
                  </div>
 
                  <div className="form-group student-field">
                    <label>Major</label>
                    <input
                      type="text"
                      placeholder="Enter major"
                      value={form.major}
                      onChange={(e) =>
                        setForm({ ...form, major: e.target.value })
                      }
                      disabled={isSaving}
                    />
                  </div>
                </>
              )}
 
              {form.user_type === "employee" && (
                <>
                  <div className="form-group employee-field">
                    <label>Company</label>
                    <input
                      type="text"
                      placeholder="Enter company"
                      value={form.company_name}
                      onChange={(e) =>
                        setForm({ ...form, company_name: e.target.value })
                      }
                      disabled={isSaving}
                    />
                  </div>
 
                  <div className="form-group employee-field">
                    <label>Job Title</label>
                    <input
                      type="text"
                      placeholder="Enter job title"
                      value={form.job_position}
                      onChange={(e) =>
                        setForm({ ...form, job_position: e.target.value })
                      }
                      disabled={isSaving}
                    />
                  </div>
                </>
              )}
 
              <div className="form-group">
                <label>Status</label>
                <select
                  value={form.resident_status}
                  onChange={(e) =>
                    setForm({ ...form, resident_status: e.target.value })
                  }
                  required
                  disabled={isSaving}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
 
            <div className="modal-note">
              <p>
                Default password for admin-created accounts is{" "}
                <strong>123456</strong>.
              </p>
            </div>
 
            <div className="modal-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={closeResidentModal}
                disabled={isSaving}
              >
                Cancel
              </button>
 
              <button type="submit" className="save-btn" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Resident"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
 
export default ManageStudentsPage;
