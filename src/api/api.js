const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000";

export const apiRequest = async (endpoint, options = {}) => {
  const cleanBaseUrl = API_BASE_URL.replace(/\/$/, "");
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

  const token =
    localStorage.getItem("authToken") ||
    localStorage.getItem("token") ||
    localStorage.getItem("loggedInToken");

  const headers = {
    Accept: "application/json",
    ...(options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${cleanBaseUrl}${cleanEndpoint}`, {
    ...options,
    headers,
  });

  const text = await response.text();

  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.reply ||
      data?.error ||
      data?.errors?.email?.[0] ||
      data?.errors?.password?.[0] ||
      data?.errors?.booking_id?.[0] ||
      data?.errors?.amount?.[0] ||
      data?.errors?.payment_method?.[0] ||
      data?.errors?.payment_status?.[0] ||
      data?.errors?.session_id?.[0] ||
      data?.errors?.token?.[0] ||
      "Something went wrong while connecting to the backend.";

    const error = new Error(message);
    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
};

export const getArrayFromResponse = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.dorms)) return response.dorms;
  if (Array.isArray(response?.housings)) return response.housings;
  if (Array.isArray(response?.bookings)) return response.bookings;
  if (Array.isArray(response?.documents)) return response.documents;
  if (Array.isArray(response?.residents)) return response.residents;
  if (Array.isArray(response?.rooms)) return response.rooms;
  if (Array.isArray(response?.payments)) return response.payments;
  if (Array.isArray(response?.notifications)) return response.notifications;
  if (Array.isArray(response?.reviews)) return response.reviews;
  if (Array.isArray(response?.maintenance_requests)) return response.maintenance_requests;
  if (Array.isArray(response?.maintenanceRequests)) return response.maintenanceRequests;

  return [];
};

export const getObjectFromResponse = (response) => {
  if (!response) return {};

  if (response.data && !Array.isArray(response.data)) {
    return response.data;
  }

  return response;
};

export const getTokenFromResponse = (response) => {
  return (
    response?.token ||
    response?.api_token ||
    response?.access_token ||
    response?.data?.token ||
    response?.data?.api_token ||
    response?.data?.access_token ||
    response?.resident?.token ||
    response?.resident?.api_token ||
    response?.admin?.token ||
    response?.admin?.api_token ||
    response?.maintenance_staff?.token ||
    response?.maintenance_staff?.api_token ||
    ""
  );
};

export const dormApi = {
  getDorms: () => apiRequest("/api/dorms"),
};

export const aiChatApi = {
  sendMessage: (chatData) =>
    apiRequest("/api/ai-chat", {
      method: "POST",
      body: JSON.stringify(chatData),
    }),
};

export const authApi = {
  registerResident: (residentData) =>
    apiRequest("/api/residents", {
      method: "POST",
      body: JSON.stringify(residentData),
    }),

  loginResident: (credentials) =>
    apiRequest("/api/residents/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),

  loginAdmin: (credentials) =>
    apiRequest("/api/admins/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),

  loginMaintenanceStaff: (credentials) =>
    apiRequest("/api/maintenance-staff/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),

  forgotPassword: (emailData) =>
    apiRequest("/api/forgot-password", {
      method: "POST",
      body: JSON.stringify(emailData),
    }),

  resetPassword: (resetData) =>
    apiRequest("/api/reset-password", {
      method: "POST",
      body: JSON.stringify(resetData),
    }),

  verifyEmail: (email, token) =>
    apiRequest(
      `/api/verify-email?email=${encodeURIComponent(
        email
      )}&token=${encodeURIComponent(token)}`
    ),

  resendVerification: (emailData) =>
    apiRequest("/api/residents/resend-verification", {
      method: "POST",
      body: JSON.stringify(emailData),
    }),
};

export const bookingApi = {
  getBookings: () => apiRequest("/api/bookings"),

  createBooking: (bookingData) =>
    apiRequest("/api/bookings", {
      method: "POST",
      body: JSON.stringify(bookingData),
    }),

  updateBooking: (bookingId, bookingData) =>
    apiRequest(`/api/bookings/${bookingId}`, {
      method: "PUT",
      body: JSON.stringify(bookingData),
    }),

  deleteBooking: (bookingId) =>
    apiRequest(`/api/bookings/${bookingId}`, {
      method: "DELETE",
    }),
};

export const documentApi = {
  getDocuments: () => apiRequest("/api/documents"),

  createDocument: (documentData) =>
    apiRequest("/api/documents", {
      method: "POST",
      body: JSON.stringify(documentData),
    }),

  updateDocument: (documentId, documentData) =>
    apiRequest(`/api/documents/${documentId}`, {
      method: "PUT",
      body: JSON.stringify(documentData),
    }),
};

export const paymentApi = {
  getPayments: () => apiRequest("/api/payments"),

  createPayment: (paymentData) =>
    apiRequest("/api/payments", {
      method: "POST",
      body: JSON.stringify(paymentData),
    }),

  updatePayment: (paymentId, paymentData) =>
    apiRequest(`/api/payments/${paymentId}`, {
      method: "PUT",
      body: JSON.stringify(paymentData),
    }),

  createStripeCheckoutSession: (paymentData) =>
    apiRequest("/api/payments/create-checkout-session", {
      method: "POST",
      body: JSON.stringify(paymentData),
    }),

  confirmStripePayment: (paymentData) =>
    apiRequest("/api/payments/confirm-stripe-payment", {
      method: "POST",
      body: JSON.stringify(paymentData),
    }),
};

export const notificationApi = {
  createNotification: (notificationData) =>
    apiRequest("/api/notifications", {
      method: "POST",
      body: JSON.stringify(notificationData),
    }),
};
