import api from "./api";

let cachedCategoriesPromise = null;

export const getServices = async () => {
  const response = await api.get("/services");
  return response.data;
};

export const getServiceCategories = async () => {
  if (!cachedCategoriesPromise) {
    cachedCategoriesPromise = api
      .get("/services/categories")
      .then((response) => response.data)
      .catch((err) => {
        cachedCategoriesPromise = null;
        throw err;
      });
  }
  return cachedCategoriesPromise;
};

export const getServiceById = async (serviceId) => {
  const response = await api.get(`/services/${serviceId}`);
  return response.data;
};
