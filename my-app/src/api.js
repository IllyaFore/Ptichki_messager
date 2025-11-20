import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5219/api", // або 5000, 5133 і т.д.
});

export function setAuthToken(token) {
  if (token) {
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common["Authorization"];
  }
}

export default api;
