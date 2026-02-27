import axios from "axios";

const API = axios.create({
  baseURL: "https://your-api-url.com/api", // change this to your backend URL
  headers: { "Content-Type": "application/json" },
});

// --- DRIVER ACTIONS ---

export const getAssignedBookings = () => API.get("/Booking/GetAssignedBookings");

export const getCompletedTrips = () => API.get("/Driver/GetCompletedTrips");

export const updateDriverLocation = (coords) =>
  API.post("/Driver/UpdateLocation", coords, {
    headers: { "auth-key": "dummy-key" },
  });

export const updateJobStatus = (jobId, status) =>
  API.post("/Driver/UpdateJobStatus", { jobId, status });

export const getJobDetails = (jobId) => API.get(`/Driver/GetJobDetails/${jobId}`);
