import api from "./api";

let pendingContactFetch = null;

export const getContactDetails = async () => {
  if (!pendingContactFetch) {
    pendingContactFetch = api
      .get("/contact")
      .then((response) => response.data)
      .finally(() => {
        pendingContactFetch = null;
      });
  }
  return pendingContactFetch;
};
