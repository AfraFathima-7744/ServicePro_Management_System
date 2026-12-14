import api from "./api";

export const REVIEWS_UPDATED_EVENT = "servicepro:reviews-updated";

let pendingApprovedReviewsRequest = null;

export const getApprovedReviews = async () => {
  if (!pendingApprovedReviewsRequest) {
    pendingApprovedReviewsRequest = api
      .get("/reviews/approved")
      .then((response) => response.data)
      .finally(() => {
        pendingApprovedReviewsRequest = null;
      });
  }

  return pendingApprovedReviewsRequest;
};

export const notifyReviewsChanged = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT));
  }
};