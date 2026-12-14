import api from "./api";
import { notifyNotificationsChanged } from "./notificationService";

export const createBooking = async (bookingData) => {
  const response = await api.post("/bookings", bookingData);
  notifyNotificationsChanged();
  return response.data;
};

export const getMyBookings = async () => {
  const response = await api.get("/bookings/my");
  return response.data;
};

export const getBookingById = async (bookingId) => {
  const response = await api.get(`/bookings/${bookingId}`);
  return response.data;
};

export const signOffBooking = async (bookingId, payload = {}) => {
  const response = await api.patch(`/bookings/${bookingId}/sign-off`, payload);
  notifyNotificationsChanged();
  return response.data;
};
