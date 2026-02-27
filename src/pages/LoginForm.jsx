import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../actions/AuthActions";

const LoginForm = () => {
  const [serviceNo, setServiceNo] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { loading, isAuthenticated, msg } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (msg && (msg.toLowerCase().includes("success") || msg.toLowerCase().includes("successful"))) {
      alert(msg);
    }
  }, [msg]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!serviceNo.trim() || !password.trim()) {
      setLocalError("Service Number and Password are required");
      return;
    }

    try {
      await dispatch(loginUser(serviceNo, password));
    } catch (error) {
      setLocalError("Login failed. Please try again.");
    }
  };

  // ✅ Detect success messages correctly
  const isSuccessMessage =
    msg &&
    (
      msg.toLowerCase().includes("success") ||
      msg.toLowerCase().includes("successful")
    );

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 px-3 sm:px-4">
      <div className="bg-white border border-gray-300 rounded-lg w-full max-w-md p-6 sm:p-8 md:p-10 shadow-lg">

        {/* Header */}
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-blue-900 mb-2">
            Aero View
          </h1>
          <p className="text-gray-700 text-xs sm:text-sm">
            Login to your account
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-5">

          {/* Service Number */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="serviceNo"
              className="text-xs font-semibold text-gray-800 uppercase tracking-wider"
            >
              Service Number
            </label>
            <input
              type="text"
              id="serviceNo"
              value={serviceNo}
              onChange={(e) => {
                const val = e.target.value;
                if (/^\d*$/.test(val) && val.length <= 7) {
                  setServiceNo(val);
                }
              }}
              placeholder="Enter your service number"
              disabled={loading}
              className="px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded
              text-sm sm:text-base focus:outline-none focus:border-blue-900
              focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100
              disabled:cursor-not-allowed transition-colors"
            />
          </div>

          {/* Password */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="password"
              className="text-xs font-semibold text-gray-800 uppercase tracking-wider"
            >
              Password
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              disabled={loading}
              className="px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded
              text-sm sm:text-base focus:outline-none focus:border-blue-900
              focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100
              disabled:cursor-not-allowed transition-colors"
            />
          </div>

          {/* Error Message */}
          {((msg && !isSuccessMessage) || localError) && (
            <div className="px-3 sm:px-4 py-2 sm:py-3 bg-amber-50 border-l-4 border-red-500 rounded text-red-800 text-xs sm:text-sm">
              {msg && !isSuccessMessage ? msg : localError}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="py-2 sm:py-3 bg-blue-900 text-white font-semibold rounded
            text-sm sm:text-base hover:bg-blue-800 disabled:bg-gray-500
            disabled:cursor-not-allowed transition-colors mt-2"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* Footer */}
        <div className="text-center mt-6 pt-4 sm:pt-6 border-t border-gray-300">
          <p className="text-gray-700 text-xs sm:text-sm">
            Don't have an account?{" "}
            <a
              href="/register"
              className="text-blue-600 font-semibold hover:text-blue-900 transition-colors"
            >
              Register here
            </a>
          </p>
        </div>

      </div>
    </div>
  );
};

export default LoginForm;
