import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, Lock, Mail, User, Phone, ArrowLeft, Key } from "lucide-react";
import axiosClient from "../api/axiosClient";
import toast from "react-hot-toast";

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  // Login states
  const [email, setEmail] = useState("admin@genintel.in");
  const [password, setPassword] = useState("Admin@123");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Register states
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    full_name: "",
    email: "",
    mobile: "",
    password: "",
    confirm_password: "",
  });
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [registerError, setRegisterError] = useState("");
  const [registerLoading, setRegisterLoading] = useState(false);

  // Forgot Password states
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetToken, setResetToken] = useState(null);
  const [showOtpVerification, setShowOtpVerification] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");

  const setRegister = (k, v) => setRegisterForm(f => ({ ...f, [k]: v }));

  // Login handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      navigate("/dashboard");
    } else {
      setError(result.message);
    }
  };

  // Register handler
  const handleRegister = async (e) => {
    e.preventDefault();
    setRegisterError("");

    // Validation
    if (!registerForm.full_name.trim()) {
      setRegisterError("Full name is required");
      return;
    }
    if (!registerForm.email.trim()) {
      setRegisterError("Email is required");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(registerForm.email)) {
      setRegisterError("Invalid email format");
      return;
    }
    if (!registerForm.password) {
      setRegisterError("Password is required");
      return;
    }
    if (registerForm.password.length < 6) {
      setRegisterError("Password must be at least 6 characters");
      return;
    }
    if (registerForm.password !== registerForm.confirm_password) {
      setRegisterError("Passwords do not match");
      return;
    }

    setRegisterLoading(true);
    try {
      const response = await axiosClient.post("/auth/register", {
        full_name: registerForm.full_name.trim(),
        email: registerForm.email.trim(),
        mobile: registerForm.mobile.trim() || null,
        password: registerForm.password,
        role: "SALES_EXECUTIVE",
        status: "ACTIVE",
      });

      if (response.data.status === "success") {
        toast.success("Registration successful! Please login.");
        setIsRegisterMode(false);
        setRegisterForm({
          full_name: "",
          email: "",
          mobile: "",
          password: "",
          confirm_password: "",
        });
        setEmail(registerForm.email);
      } else {
        setRegisterError(response.data.detail || "Registration failed");
      }
    } catch (err) {
      console.error("Registration error:", err);
      if (err.response?.data?.detail) {
        if (typeof err.response.data.detail === "string") {
          setRegisterError(err.response.data.detail);
        } else if (Array.isArray(err.response.data.detail)) {
          setRegisterError(err.response.data.detail[0]?.msg || "Registration failed");
        } else {
          setRegisterError("Registration failed. Please try again.");
        }
      } else {
        setRegisterError("Registration failed. Please try again.");
      }
    } finally {
      setRegisterLoading(false);
    }
  };

  // Forgot Password Handlers
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!forgotEmail) {
      setForgotError("Please enter your email");
      return;
    }
    setForgotLoading(true);
    setForgotError("");
    try {
      await axiosClient.post("/auth/forgot-password", { email: forgotEmail });
      toast.success("OTP sent to your email!");
      setShowOtpVerification(true);
    } catch (err) {
      setForgotError(err.response?.data?.detail || "Failed to send OTP");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp) {
      setForgotError("Please enter OTP");
      return;
    }
    setForgotLoading(true);
    setForgotError("");
    try {
      const res = await axiosClient.post("/auth/verify-otp", {
        email: forgotEmail,
        otp: otp,
      });
      setResetToken(res.data.reset_token);
      toast.success("OTP verified! Set your new password.");
      setShowOtpVerification(false);
      setShowResetPassword(true);
    } catch (err) {
      setForgotError(err.response?.data?.detail || "Invalid OTP");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setForgotError("Password must be at least 6 characters");
      return;
    }
    setForgotLoading(true);
    setForgotError("");
    try {
      await axiosClient.post("/auth/reset-password", {
        email: forgotEmail,
        reset_token: resetToken,
        new_password: newPassword,
      });
      toast.success("Password reset successfully! Please login.");
      // Reset all forgot password states
      setIsForgotPasswordMode(false);
      setForgotEmail("");
      setOtp("");
      setNewPassword("");
      setResetToken(null);
      setShowOtpVerification(false);
      setShowResetPassword(false);
    } catch (err) {
      setForgotError(err.response?.data?.detail || "Failed to reset password");
    } finally {
      setForgotLoading(false);
    }
  };

  const cancelForgotPassword = () => {
    setIsForgotPasswordMode(false);
    setForgotEmail("");
    setOtp("");
    setNewPassword("");
    setResetToken(null);
    setShowOtpVerification(false);
    setShowResetPassword(false);
    setForgotError("");
    setForgotLoading(false);
  };

  // Switch to login mode
  const switchToLogin = () => {
    setIsRegisterMode(false);
    setRegisterError("");
    setRegisterForm({
      full_name: "",
      email: "",
      mobile: "",
      password: "",
      confirm_password: "",
    });
  };

  // Switch to register mode
  const switchToRegister = () => {
    setIsRegisterMode(true);
    setError("");
  };

  // Forgot Password View
  if (isForgotPasswordMode) {
    return (
      <div className="min-h-screen flex bg-lightbg">
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary via-blue-700 to-accent p-12 text-white flex-col justify-between">
          <div>
            <h1 className="text-4xl font-bold">SmartCRM</h1>
            <p className="text-blue-100 mt-2">GenIntel Technologies</p>
          </div>
          <div>
            <h2 className="text-5xl font-bold leading-tight">
              Reset Your Password
            </h2>
            <p className="text-lg text-blue-100 mt-6 max-w-xl">
              Don't worry, we'll help you get back into your account.
            </p>
          </div>
          <div className="text-sm text-blue-100">
            Built for SolarNova sales operations
          </div>
        </div>

        <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-borderclr p-8">
            <div className="mb-6">
              <button
                type="button"
                onClick={cancelForgotPassword}
                className="flex items-center gap-2 text-slate-500 hover:text-slate-700 mb-4"
              >
                <ArrowLeft size={18} /> Back to Login
              </button>
              <h2 className="text-3xl font-bold text-secondary">Reset Password</h2>
              <p className="text-muted mt-2">We'll send you an OTP to reset your password</p>
            </div>

            {forgotError && (
              <div className="mb-5 bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm">
                {forgotError}
              </div>
            )}

            {!showOtpVerification && !showResetPassword ? (
              <form onSubmit={handleSendOtp}>
                <div>
                  <label className="text-sm font-medium text-slate-700">Email Address</label>
                  <div className="relative mt-2">
                    <Mail size={18} className="absolute left-4 top-3 text-slate-400" />
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="input-box pl-11"
                      placeholder="Enter your registered email"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full bg-primary hover:bg-blue-700 text-white py-3 rounded-xl font-semibold transition disabled:opacity-60 mt-6"
                >
                  {forgotLoading ? "Sending..." : "Send OTP"}
                </button>
              </form>
            ) : showOtpVerification && !showResetPassword ? (
              <form onSubmit={handleVerifyOtp}>
                <div>
                  <label className="text-sm font-medium text-slate-700">Enter OTP</label>
                  <div className="relative mt-2">
                    <Key size={18} className="absolute left-4 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="input-box pl-11 text-center text-2xl tracking-widest"
                      placeholder="000000"
                      maxLength={6}
                      required
                    />
                  </div>
                  <p className="text-xs text-slate-400 mt-2">Enter the 6-digit OTP sent to {forgotEmail}</p>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full bg-primary hover:bg-blue-700 text-white py-3 rounded-xl font-semibold transition disabled:opacity-60 mt-6"
                >
                  {forgotLoading ? "Verifying..." : "Verify OTP"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword}>
                <div>
                  <label className="text-sm font-medium text-slate-700">New Password</label>
                  <div className="relative mt-2">
                    <Lock size={18} className="absolute left-4 top-3 text-slate-400" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-box pl-11 pr-11"
                      placeholder="Minimum 6 characters"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full bg-primary hover:bg-blue-700 text-white py-3 rounded-xl font-semibold transition disabled:opacity-60 mt-6"
                >
                  {forgotLoading ? "Resetting..." : "Reset Password"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Login View
  if (!isRegisterMode) {
    return (
      <div className="min-h-screen flex bg-lightbg">
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary via-blue-700 to-accent p-12 text-white flex-col justify-between">
          <div>
            <h1 className="text-4xl font-bold">SmartCRM</h1>
            <p className="text-blue-100 mt-2">GenIntel Technologies</p>
          </div>
          <div>
            <h2 className="text-5xl font-bold leading-tight">
              Manage SolarNova leads smarter.
            </h2>
            <p className="text-lg text-blue-100 mt-6 max-w-xl">
              Track leads, demos, proposals, deals and customer onboarding from one clean CRM dashboard.
            </p>
          </div>
          <div className="text-sm text-blue-100">
            Built for SolarNova sales operations
          </div>
        </div>

        <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-borderclr p-8">
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-secondary">Welcome Back</h2>
              <p className="text-muted mt-2">Login to your SmartCRM account</p>
            </div>

            {error && (
              <div className="mb-5 bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-sm font-medium text-slate-700">Email Address</label>
                <div className="relative mt-2">
                  <Mail size={18} className="absolute left-4 top-3 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-box pl-11"
                    placeholder="admin@genintel.in"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">Password</label>
                <div className="relative mt-2">
                  <Lock size={18} className="absolute left-4 top-3 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-box pl-11 pr-11"
                    placeholder="Enter password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-3 text-slate-400"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="text-right">
                <button
                  type="button"
                  onClick={() => setIsForgotPasswordMode(true)}
                  className="text-sm text-primary hover:text-blue-700 font-medium"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-blue-700 text-white py-3 rounded-xl font-semibold transition disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Login"}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-slate-500">
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={switchToRegister}
                  className="text-primary hover:text-blue-700 font-semibold"
                >
                  Register here
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Register View
  return (
    <div className="min-h-screen flex bg-lightbg">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary via-blue-700 to-accent p-12 text-white flex-col justify-between">
        <div>
          <h1 className="text-4xl font-bold">SmartCRM</h1>
          <p className="text-blue-100 mt-2">GenIntel Technologies</p>
        </div>
        <div>
          <h2 className="text-5xl font-bold leading-tight">
            Join SmartCRM today
          </h2>
          <p className="text-lg text-blue-100 mt-6 max-w-xl">
            Create your account and start managing leads, demos, proposals, deals and customers efficiently.
          </p>
        </div>
        <div className="text-sm text-blue-100">
          Built for SolarNova sales operations
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-borderclr p-8">
          <div className="mb-6">
            <button
              type="button"
              onClick={switchToLogin}
              className="flex items-center gap-2 text-slate-500 hover:text-slate-700 mb-4"
            >
              <ArrowLeft size={18} /> Back to Login
            </button>
            <h2 className="text-3xl font-bold text-secondary">Create Account</h2>
            <p className="text-muted mt-2">Register to get started with SmartCRM</p>
          </div>

          {registerError && (
            <div className="mb-5 bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm">
              {registerError}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Full Name *</label>
              <div className="relative mt-2">
                <User size={18} className="absolute left-4 top-3 text-slate-400" />
                <input
                  type="text"
                  value={registerForm.full_name}
                  onChange={(e) => setRegister("full_name", e.target.value)}
                  className="input-box pl-11"
                  placeholder="John Doe"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700">Email Address *</label>
              <div className="relative mt-2">
                <Mail size={18} className="absolute left-4 top-3 text-slate-400" />
                <input
                  type="email"
                  value={registerForm.email}
                  onChange={(e) => setRegister("email", e.target.value)}
                  className="input-box pl-11"
                  placeholder="john@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700">Mobile Number (Optional)</label>
              <div className="relative mt-2">
                <Phone size={18} className="absolute left-4 top-3 text-slate-400" />
                <input
                  type="tel"
                  value={registerForm.mobile}
                  onChange={(e) => setRegister("mobile", e.target.value)}
                  className="input-box pl-11"
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700">Password *</label>
              <div className="relative mt-2">
                <Lock size={18} className="absolute left-4 top-3 text-slate-400" />
                <input
                  type={showRegisterPassword ? "text" : "password"}
                  value={registerForm.password}
                  onChange={(e) => setRegister("password", e.target.value)}
                  className="input-box pl-11 pr-11"
                  placeholder="Minimum 6 characters"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                  className="absolute right-4 top-3 text-slate-400"
                >
                  {showRegisterPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700">Confirm Password *</label>
              <div className="relative mt-2">
                <Lock size={18} className="absolute left-4 top-3 text-slate-400" />
                <input
                  type={showRegisterPassword ? "text" : "password"}
                  value={registerForm.confirm_password}
                  onChange={(e) => setRegister("confirm_password", e.target.value)}
                  className="input-box pl-11"
                  placeholder="Confirm your password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={registerLoading}
              className="w-full bg-primary hover:bg-blue-700 text-white py-3 rounded-xl font-semibold transition disabled:opacity-60 mt-2"
            >
              {registerLoading ? "Creating account..." : "Register"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Already have an account?{" "}
              <button
                type="button"
                onClick={switchToLogin}
                className="text-primary hover:text-blue-700 font-semibold"
              >
                Login here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;