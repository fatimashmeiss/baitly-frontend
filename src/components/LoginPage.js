import { useState } from "react";
import "./LoginPage.css";
import { authApi, getObjectFromResponse, getTokenFromResponse } from "../api/api";

function LoginPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getResidentFullName = (resident) => {
    const firstName = resident.first_name || resident.firstName || "";
    const lastName = resident.last_name || resident.lastName || "";

    const fullName = (firstName + " " + lastName).trim();

    return (
      fullName ||
      resident.full_name ||
      resident.fullName ||
      resident.name ||
      "Resident"
    );
  };

  const shouldRedirectToBooking = () => {
    const pendingBooking = localStorage.getItem("pendingBooking");
    const redirectAfterLogin = localStorage.getItem("redirectAfterLogin");

    return pendingBooking && redirectAfterLogin === "booking";
  };

  const saveResidentLogin = (response, email) => {
    const token = getTokenFromResponse(response);

    const responseObject = getObjectFromResponse(response);

    const resident =
      response.resident ||
      responseObject.resident ||
      response.user ||
      responseObject.user ||
      response.data ||
      responseObject ||
      {};

    const residentId = resident.resident_id || resident.id || response.resident_id || "";
    const residentName = getResidentFullName(resident);
    const residentEmail = resident.email || response.email || email;

    const userType = String(
      resident.user_type ||
        resident.role ||
        response.user_type ||
        response.role ||
        "student"
    ).toLowerCase();

    localStorage.setItem("authToken", token);
    localStorage.setItem("loggedInToken", token);

    localStorage.setItem("loggedInResidentId", residentId);
    localStorage.setItem("loggedInUser", residentName);
    localStorage.setItem("loggedInUserEmail", residentEmail);
    localStorage.setItem("loggedInRole", userType);
    localStorage.setItem("loggedInUserType", userType);

    localStorage.removeItem("loggedInAdminId");
    localStorage.removeItem("loggedInMaintenanceId");
    localStorage.removeItem("maintenance_id");

    if (
      shouldRedirectToBooking() &&
      (userType === "student" ||
        userType === "employee" ||
        userType === "resident")
    ) {
      const pendingBooking = JSON.parse(localStorage.getItem("pendingBooking"));

      pendingBooking.resident_id = residentId;
      pendingBooking.resident_name = residentName;
      pendingBooking.email = residentEmail;

      pendingBooking.userName = residentName;
      pendingBooking.studentName = residentName;
      pendingBooking.residentName = residentName;

      pendingBooking.userEmail = residentEmail;
      pendingBooking.studentEmail = residentEmail;
      pendingBooking.residentEmail = residentEmail;

      localStorage.setItem("pendingBooking", JSON.stringify(pendingBooking));
      localStorage.removeItem("redirectAfterLogin");

      window.location.href = "/booking";
      return;
    }

    localStorage.removeItem("redirectAfterLogin");

    window.location.href = "/student-dashboard";
  };

  const saveAdminLogin = (response, email) => {
    const token = getTokenFromResponse(response);

    const responseObject = getObjectFromResponse(response);

    const admin =
      response.admin ||
      responseObject.admin ||
      response.user ||
      responseObject.user ||
      response.data ||
      responseObject ||
      {};

    const adminId = admin.admin_id || admin.id || response.admin_id || "";
    const adminName =
      admin.full_name ||
      admin.name ||
      `${admin.first_name || ""} ${admin.last_name || ""}`.trim() ||
      "Admin";
    const adminEmail = admin.email || response.email || email;

    localStorage.setItem("authToken", token);
    localStorage.setItem("loggedInToken", token);

    localStorage.setItem("loggedInAdminId", adminId);
    localStorage.setItem("loggedInUser", adminName);
    localStorage.setItem("loggedInUserEmail", adminEmail);
    localStorage.setItem("loggedInRole", "admin");
    localStorage.setItem("loggedInUserType", "admin");

    localStorage.removeItem("loggedInResidentId");
    localStorage.removeItem("loggedInMaintenanceId");
    localStorage.removeItem("maintenance_id");
    localStorage.removeItem("redirectAfterLogin");

    window.location.href = "/admin-dashboard";
  };

  const saveMaintenanceLogin = (response, email) => {
    const token = getTokenFromResponse(response);

    const responseObject = getObjectFromResponse(response);

    const staff =
      response.maintenance_staff ||
      response.maintenanceStaff ||
      responseObject.maintenance_staff ||
      responseObject.maintenanceStaff ||
      response.user ||
      responseObject.user ||
      response.data ||
      responseObject ||
      {};

    const maintenanceId =
      staff.maintenance_id ||
      staff.staff_id ||
      staff.id ||
      response.maintenance_id ||
      response.staff_id ||
      "";

    const staffName =
      staff.full_name ||
      staff.name ||
      `${staff.first_name || ""} ${staff.last_name || ""}`.trim() ||
      "Maintenance Staff";

    const staffEmail = staff.email || response.email || email;

    localStorage.setItem("authToken", token);
    localStorage.setItem("loggedInToken", token);

    localStorage.setItem("loggedInMaintenanceId", maintenanceId);
    localStorage.setItem("maintenance_id", maintenanceId);
    localStorage.setItem("loggedInUser", staffName);
    localStorage.setItem("loggedInUserEmail", staffEmail);
    localStorage.setItem("loggedInRole", "maintenance_staff");
    localStorage.setItem("loggedInUserType", "maintenance_staff");

    localStorage.removeItem("loggedInResidentId");
    localStorage.removeItem("loggedInAdminId");
    localStorage.removeItem("redirectAfterLogin");

    window.location.href = "/maintenance-staff-dashboard";
  };

  const isAccountNotFoundError = (error) => {
    const message = String(error?.message || "").toLowerCase();

    return (
      error?.status === 404 ||
      message.includes("account not found") ||
      message.includes("not found") ||
      message.includes("please register first")
    );
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    const email = event.target.email.value.trim().toLowerCase();
    const password = event.target.password.value.trim();

    if (!email || !password) {
      alert("Please fill all fields.");
      return;
    }

    const credentials = {
      email: email,
      password: password,
    };

    setIsSubmitting(true);

    try {
      const residentResponse = await authApi.loginResident(credentials);
      saveResidentLogin(residentResponse, email);
      return;
    } catch (residentError) {
      if (!isAccountNotFoundError(residentError)) {
        alert(residentError.message || "Invalid email or password.");
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const adminResponse = await authApi.loginAdmin(credentials);
      saveAdminLogin(adminResponse, email);
      return;
    } catch (adminError) {
      if (!isAccountNotFoundError(adminError)) {
        alert(adminError.message || "Invalid email or password.");
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const maintenanceResponse = await authApi.loginMaintenanceStaff(credentials);
      saveMaintenanceLogin(maintenanceResponse, email);
      return;
    } catch (maintenanceError) {
      if (!isAccountNotFoundError(maintenanceError)) {
        alert(maintenanceError.message || "Invalid email or password.");
        setIsSubmitting(false);
        return;
      }

      alert("Account not found. Please check your email or register first.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-brand">
        <a href="/" className="brand-logo">
          <i className="fa-solid fa-house-user"></i>
          Baitly | بيتٌ لي
        </a>

        <h1>Welcome Back</h1>

        <p>
          Login to continue managing your dorm bookings, payments, maintenance
          requests, and reviews.
        </p>

        <div className="brand-features">
          <div>
            <i className="fa-solid fa-bed"></i>
            <span>Book dorm rooms easily</span>
          </div>

          <div>
            <i className="fa-solid fa-credit-card"></i>
            <span>Track payments safely</span>
          </div>

          <div>
            <i className="fa-solid fa-screwdriver-wrench"></i>
            <span>Submit maintenance requests</span>
          </div>
        </div>
      </div>

      <div className="login-container">
        <div className="login-card">
          <div className="login-page-header">
            <h2>Login</h2>
            <p>Access your Baitly account</p>
          </div>

          <form id="loginForm" onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>

              <div className="input-box">
                <i className="fa-solid fa-envelope"></i>
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="Enter your email"
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>

              <div className="input-box">
                <i className="fa-solid fa-lock"></i>
                <input
                  type="password"
                  id="password"
                  name="password"
                  placeholder="Enter your password"
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="forgot-password-box">
              <a href="/forgot-password">Forgot Password?</a>
            </div>

            <button type="submit" disabled={isSubmitting}>
              <i className="fa-solid fa-right-to-bracket"></i>
              {isSubmitting ? "Logging in..." : "Login"}
            </button>
          </form>

          <div className="login-links">
            <p>
              Don't have an account?
              <a href="/register"> Register</a>
            </p>

            <p>
              <a href="/">Back to Home</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;