import { useState } from "react";
import "./RegisterPage.css";
import { authApi } from "../api/api";

function RegisterPage() {
  const [role, setRole] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formatDateToday = () => {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const splitFullName = (fullName) => {
    const parts = fullName
      .trim()
      .split(" ")
      .filter((part) => part !== "");

    const firstName = parts[0] || "";
    const lastName = parts.length > 1 ? parts.slice(1).join(" ") : "";

    return {
      first_name: firstName,
      last_name: lastName,
    };
  };

  const cleanPhoneNumber = (phone) => {
    return phone.replace(/\D/g, "");
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    const fullName = event.target.fullname.value.trim();
    const email = event.target.email.value.trim().toLowerCase();
    const phoneInput = event.target.phone.value.trim();
    const phone = cleanPhoneNumber(phoneInput);
    const userType = event.target.role.value;

    const universityName = event.target.university?.value.trim() || "";
    const major = event.target.major?.value.trim() || "";

    const companyName = event.target.company?.value.trim() || "";
    const jobPosition = event.target.jobTitle?.value.trim() || "";

    const password = event.target.password.value.trim();
    const confirmPassword = event.target.confirmPassword.value.trim();

    if (!fullName || !email || !phoneInput || !userType || !password || !confirmPassword) {
      alert("Please fill all required fields.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      alert("Please enter a valid email address.");
      return;
    }

    if (phone.length < 6 || phone.length > 15) {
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

    if (password.length < 6) {
      alert("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    if (email === "admin@uninest.com" || email === "admin@baitly.com") {
      alert("This account already exists. Please login.");
      return;
    }

    const nameParts = splitFullName(fullName);

    const residentPayload = {
      first_name: nameParts.first_name,
      last_name: nameParts.last_name,
      full_name: fullName,

      email: email,
      password: password,
      password_confirmation: confirmPassword,
      confirm_password: confirmPassword,

      phone: phone,

      role: userType,
      user_type: userType,

      university_name: userType === "student" ? universityName : "",
      university: userType === "student" ? universityName : "",
      major: userType === "student" ? major : "",

      company_name: userType === "employee" ? companyName : "",
      company: userType === "employee" ? companyName : "",
      job_position: userType === "employee" ? jobPosition : "",
      job_title: userType === "employee" ? jobPosition : "",

      profile_image: "",

      created_at: formatDateToday(),
      updated_at: "",
    };

    setIsSubmitting(true);

    try {
      await authApi.registerResident(residentPayload);

      alert(
        "Registered successfully! Please check your email and verify your account before logging in. Check Spam if you do not see it."
      );

      window.location.href = "/login";
    } catch (error) {
      alert(error.message || "Registration failed. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="register-wrapper">
      <div className="register-brand">
        <a href="/" className="brand-logo">
          <i className="fa-solid fa-house-user"></i>
          Baitly | بيتٌ لي
        </a>

        <h1>Create Your Account</h1>

        <p>
          Join Baitly to book dorms, manage payments, submit maintenance
          requests, and review your housing experience.
        </p>

        <div className="brand-features">
          <div>
            <i className="fa-solid fa-user-graduate"></i>
            <span>For students and employees</span>
          </div>

          <div>
            <i className="fa-solid fa-house"></i>
            <span>Find nearby dorms easily</span>
          </div>

          <div>
            <i className="fa-solid fa-bell"></i>
            <span>Receive booking notifications</span>
          </div>
        </div>
      </div>

      <div className="register-container">
        <div className="register-card">
          <div className="register-page-header">
            <h2>Register</h2>
            <p>Create your Baitly resident account</p>
          </div>

          <form id="registerForm" onSubmit={handleRegister}>
            <div className="form-group">
              <label htmlFor="fullname">Full Name</label>

              <div className="input-box">
                <i className="fa-solid fa-user"></i>
                <input
                  type="text"
                  id="fullname"
                  name="fullname"
                  placeholder="Enter your full name"
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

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
              <label htmlFor="phone">Phone Number</label>

              <div className="input-box">
                <i className="fa-solid fa-phone"></i>
                <input
                  type="text"
                  id="phone"
                  name="phone"
                  placeholder="Example: 71123456"
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="role">Register As</label>

              <div className="input-box">
                <i className="fa-solid fa-users"></i>
                <select
                  id="role"
                  name="role"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  required
                  disabled={isSubmitting}
                >
                  <option value="">Select role</option>
                  <option value="student">Student</option>
                  <option value="employee">Employee</option>
                </select>
              </div>
            </div>

            {role === "student" && (
              <div className="role-fields">
                <div className="form-group">
                  <label htmlFor="university">University</label>

                  <div className="input-box">
                    <i className="fa-solid fa-school"></i>
                    <input
                      type="text"
                      id="university"
                      name="university"
                      placeholder="Example: AUB, LAU, LU"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="major">Major</label>

                  <div className="input-box">
                    <i className="fa-solid fa-book"></i>
                    <input
                      type="text"
                      id="major"
                      name="major"
                      placeholder="Enter your major"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>
            )}

            {role === "employee" && (
              <div className="role-fields">
                <div className="form-group">
                  <label htmlFor="company">Company</label>

                  <div className="input-box">
                    <i className="fa-solid fa-building"></i>
                    <input
                      type="text"
                      id="company"
                      name="company"
                      placeholder="Enter your company name"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="jobTitle">Job Title</label>

                  <div className="input-box">
                    <i className="fa-solid fa-briefcase"></i>
                    <input
                      type="text"
                      id="jobTitle"
                      name="jobTitle"
                      placeholder="Enter your job title"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>
            )}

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

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>

              <div className="input-box">
                <i className="fa-solid fa-shield-halved"></i>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <button type="submit" disabled={isSubmitting}>
              <i className="fa-solid fa-user-plus"></i>
              {isSubmitting ? "Creating Account..." : "Register"}
            </button>
          </form>

          <div className="register-links">
            <p>
              Already have an account?
              <a href="/login"> Login</a>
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

export default RegisterPage;