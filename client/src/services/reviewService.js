import api from "./api";
import { notifyNotificationsChanged } from "./notificationService";
import { notifyReviewsChanged } from "./publicReviewService";

// Submit review
export const submitReview = async (
  bookingId,
  rating,
  comment
) => {
  const response = await api.post(
    "/reviews",
    {
      bookingId,
      rating,
      comment,
    }
  );
  notifyNotificationsChanged();
  notifyReviewsChanged();

  return response.data;
};

// Get customer's reviews
export const getMyReviews = async () => {
  const response = await api.get(
    "/reviews/my"
  );

  return response.data;
};

// Delete customer's own review
export const deleteReview = async (reviewId) => {
  const response = await api.delete(`/reviews/${reviewId}`);
  notifyNotificationsChanged();
  notifyReviewsChanged();

  return response.data;
};