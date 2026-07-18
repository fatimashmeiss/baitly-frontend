import { Link, useNavigate } from "react-router-dom";
import "./AboutPage.css";

function AboutPage() {
  const navigate = useNavigate();

  const role = String(localStorage.getItem("loggedInRole") || "").toLowerCase();
  const userType = String(
    localStorage.getItem("loggedInUserType") || role || ""
  ).toLowerCase();

  const isLoggedIn = Boolean(
    localStorage.getItem("authToken") ||
      localStorage.getItem("loggedInToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("loggedInAdminId") ||
      localStorage.getItem("loggedInResidentId") ||
      localStorage.getItem("loggedInMaintenanceId") ||
      localStorage.getItem("maintenance_id") ||
      role ||
      userType
  );

  const getDashboardPath = () => {
    if (role === "admin" || userType === "admin") {
      return "/admin-dashboard";
    }

    if (
      role === "maintenance_staff" ||
      userType === "maintenance_staff" ||
      role === "maintenance" ||
      userType === "maintenance"
    ) {
      return "/maintenance-staff-dashboard";
    }

    return "/student-dashboard";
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

    localStorage.removeItem("loggedInRole");
    localStorage.removeItem("loggedInUserType");
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("loggedInUserEmail");
    localStorage.removeItem("loggedInUserId");

    navigate("/");
  };

  return (
    <div className="about-page">
      <header className="about-navbar">
        <Link to="/" className="about-logo">
          <span>Baitly</span>
          <small>بيتٌ لي</small>
        </Link>

        <nav>
          <ul className="about-nav-links">
            <li>
              <Link to="/">Home</Link>
            </li>

            <li>
              <Link to="/housings">Dorms</Link>
            </li>

            <li>
              <Link to="/about" className="active">
                About
              </Link>
            </li>

            {isLoggedIn && (
              <li>
                <Link to={getDashboardPath()}>Dashboard</Link>
              </li>
            )}

            {isLoggedIn ? (
              <li>
                <button
                  type="button"
                  onClick={logout}
                  className="about-logout-link"
                >
                  Logout
                </button>
              </li>
            ) : (
              <li>
                <Link to="/login" className="about-login-link">
                  Login
                </Link>
              </li>
            )}
          </ul>
        </nav>
      </header>

      <section className="about-hero">
        <div className="about-hero-glow about-hero-glow-one"></div>
        <div className="about-hero-glow about-hero-glow-two"></div>

        <div className="hero-content">
          <span className="hero-badge">About Baitly | بيتٌ لي</span>

          <h1>Find the Stay That Feels Like Home</h1>

          <p>
            Baitly helps students and employees find safe, comfortable, and
            affordable dorms that match their needs, lifestyle, and budget.
          </p>
        </div>
      </section>

      <section className="about-section">
        <div className="about-text">
          <span className="section-eyebrow">Who we are</span>
          <h2>A simpler way to search, book, and manage dorms</h2>

          <p>
            Baitly | بيتٌ لي is a modern housing platform created to make the
            dorm search process easier, safer, and more organized. Users can
            browse available dorms, book rooms, track payments, submit
            maintenance requests, and share reviews.
          </p>
        </div>

        <div className="features">
          <div className="box">
            <i className="fa-solid fa-house"></i>
            <h3>Safe Housing</h3>
            <p>
              Organized dorm listings with clear room details, prices,
              facilities, and availability.
            </p>
          </div>

          <div className="box">
            <i className="fa-solid fa-location-dot"></i>
            <h3>Best Locations</h3>
            <p>
              Find dorm options near universities, workplaces, and preferred
              cities across Lebanon.
            </p>
          </div>

          <div className="box">
            <i className="fa-solid fa-dollar-sign"></i>
            <h3>Affordable Options</h3>
            <p>
              Compare prices and choose accommodation based on budget, room
              type, and needs.
            </p>
          </div>
        </div>
      </section>

      <section className="mission-section">
        <div className="mission-card">
          <i className="fa-solid fa-bullseye"></i>
          <h2>Our Mission</h2>
          <p>
            Our mission is to simplify dorm search and management by connecting
            residents with suitable dorms, while giving administrators tools to
            manage bookings, payments, reviews, and maintenance requests.
          </p>
        </div>

        <div className="mission-card">
          <i className="fa-solid fa-eye"></i>
          <h2>Our Vision</h2>
          <p>
            Baitly aims to become a reliable digital platform for finding dorms
            that feel comfortable, personal, and close to home.
          </p>
        </div>
      </section>

      <section className="why-section">
        <span className="section-eyebrow">Why choose us?</span>
        <h2>Everything residents need in one place</h2>

        <div className="why-grid">
          <div>
            <i className="fa-solid fa-bed"></i>
            <span>Easy dorm booking</span>
          </div>

          <div>
            <i className="fa-solid fa-credit-card"></i>
            <span>Payment tracking</span>
          </div>

          <div>
            <i className="fa-solid fa-screwdriver-wrench"></i>
            <span>Maintenance requests</span>
          </div>

          <div>
            <i className="fa-solid fa-star"></i>
            <span>Resident reviews</span>
          </div>
        </div>
      </section>

      <footer className="about-footer">
        <div>
          <h3>Baitly | بيتٌ لي</h3>
          <p>
            A modern dorm booking platform that helps students and employees
            find safe, comfortable, and affordable accommodation.
          </p>
        </div>

        <div>
          <h4>Quick Links</h4>
          <Link to="/">Home</Link>
          <Link to="/housings">Dorms</Link>
          <Link to="/about">About</Link>
        </div>

        <div>
          <h4>Contact</h4>
          <p>
            <i className="fa-solid fa-envelope"></i> support@baitly.com
          </p>
          <p>
            <i className="fa-solid fa-phone"></i> +961 76 741 699
          </p>
          <p>
            <i className="fa-solid fa-phone"></i> +961 81 894 380
          </p>
        </div>
      </footer>
    </div>
  );
}

export default AboutPage;
