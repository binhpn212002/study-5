import axios from "axios";

const baseURL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";
export const api = axios.create({ baseURL });

export function clearSession() {
  for (const key of ["access_token", "refresh_token", "isLoggedIn"])
    localStorage.removeItem(key);
}

api.interceptors.request.use((config) => {
  const token =
    typeof window !== "undefined" && localStorage.getItem("access_token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

let refreshing: Promise<void> | undefined;
async function renew(refreshToken: string) {
  const { data } = await axios.post(baseURL + "/auth/refresh-token", {
    refreshToken,
  });
  if (localStorage.getItem("refresh_token") !== refreshToken)
    throw new Error("Session changed");
  localStorage.setItem("access_token", data.accessToken);
  localStorage.setItem("refresh_token", data.refreshToken);
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    if (
      typeof window === "undefined" ||
      error.response?.status !== 401 ||
      !request ||
      request._retry ||
      request.url?.startsWith("/auth/")
    )
      throw error;
    const refreshToken = localStorage.getItem("refresh_token");
    if (!refreshToken) throw error;
    request._retry = true;
    try {
      refreshing ??= renew(refreshToken).finally(() => {
        refreshing = undefined;
      });
      await refreshing;
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        [400, 401].includes(err.response?.status ?? 0) &&
        localStorage.getItem("refresh_token") === refreshToken
      )
        clearSession();
      throw err;
    }
    return api(request);
  },
);
export default api;
