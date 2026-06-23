import { createContext } from "react";
import { useContext } from "react";
import { useEffect } from "react";
import { useState } from "react";
 
import axiosClient from "../api/axiosClient";
import endpoints from "../api/endpoints";
 
 
const AuthContext = createContext();
 
 
export const AuthProvider = ({ children }) => {
 
  const [user, setUser] = useState(null);
 
  const [loading, setLoading] = useState(true);
 
 
  const clearAuthStorage = () => {
 
    localStorage.removeItem("access_token");
 
    localStorage.removeItem("user");
  };
 
 
  useEffect(() => {
 
    try {
 
      const storedUser = localStorage.getItem("user");
 
      const token = localStorage.getItem("access_token");
 
      if (
        storedUser &&
        storedUser !== "undefined" &&
        storedUser !== "null" &&
        token &&
        token !== "undefined" &&
        token !== "null"
      ) {
 
        const parsedUser = JSON.parse(storedUser);
 
        if (parsedUser && parsedUser.email) {
 
          setUser(parsedUser);
 
        } else {
 
          clearAuthStorage();
        }
 
      } else {
 
        clearAuthStorage();
      }
 
    } catch (error) {
 
      clearAuthStorage();
 
      setUser(null);
 
    } finally {
 
      setLoading(false);
    }
 
  }, []);
 
 
  const login = async (email, password) => {
 
    try {
 
      const response = await axiosClient.post(
        endpoints.auth.login,
        {
          email,
          password,
        }
      );
 
      const responseData = response.data;
 
      const loginData = responseData.data || responseData;
 
      if (!loginData.access_token || !loginData.user) {
 
        return {
          success: false,
          message: "Invalid login response from server",
        };
      }
 
      localStorage.setItem(
        "access_token",
        loginData.access_token
      );
 
      localStorage.setItem(
        "user",
        JSON.stringify(loginData.user)
      );
 
      setUser(loginData.user);
 
      return {
        success: true,
      };
 
    } catch (error) {
 
      return {
        success: false,
        message:
          error.response?.data?.detail ||
          error.response?.data?.message ||
          "Login failed",
      };
    }
  };
 
 
  const logout = () => {
 
    clearAuthStorage();
 
    setUser(null);
 
    window.location.href = "/login";
  };
 
 
  const refreshProfile = async () => {
 
    try {
 
      const response = await axiosClient.get(
        endpoints.users.me
      );
 
      const profileData = response.data.data || response.data;
 
      if (profileData && profileData.email) {
 
        setUser(profileData);
 
        localStorage.setItem(
          "user",
          JSON.stringify(profileData)
        );
      }
 
    } catch (error) {
 
      console.error(error);
    }
  };
 
 
  return (
 
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        refreshProfile,
        isAuthenticated: !!user,
      }}
>
 
      {children}
 
    </AuthContext.Provider>
  );
};
 
 
export const useAuth = () => {
 
  return useContext(AuthContext);
};