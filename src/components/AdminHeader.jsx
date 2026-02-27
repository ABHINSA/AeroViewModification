import React, { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { logoutUser } from "../actions/AuthActions";
import {
  X,
  Menu,
  Clock,
  Users,
  Truck,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import dockyardImg from "../assets/dockyard.png";

const navLinks = [
  { name: "Dashboard", path: "/admin/dashboard", icon: Calendar },
  { name: "Users", path: "/admin/users", icon: Users },
  { name: "Vehicles", path: "/admin/vehicles", icon: Truck },
  { name: "Bookings", path: "/admin/bookings", icon: Calendar },
];

export default function AdminHeader({ sidebarOpen, setSidebarOpen }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.auth || { loading: false });
  const [time, setTime] = useState(new Date());
  const [mobileOpen, setMobileOpen] = useState(false);
  const hamburgerRef = useRef(null);

  // Clock timer
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => date.toLocaleTimeString([], { hour12: false });

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to log out?")) {
      dispatch(logoutUser());
      navigate("/login");
    }
  };

  // Escape closes sidebar on mobile
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Focus control when mobile opens
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
      document.getElementById("mobile-close-btn")?.focus();
    } else {
      document.body.style.overflow = "";
    }
  }, [mobileOpen]);

  return (
    <>
      {/* ================= Desktop Sidebar ================= */}
      <aside
        className={`hidden md:flex flex-col fixed left-0 top-0 h-screen
        bg-blue-900/95 backdrop-blur-xl text-white shadow-2xl rounded-tr-2xl rounded-br-2xl
        border-r border-white/20 p-4 sm:p-6 md:p-6 z-30 transition-all duration-300
        ${sidebarOpen ? "w-64" : "w-20"}`}
      >
        {/* Logo + Title */}
        <div className="flex flex-col items-center gap-3 mb-6">
          <img
            src={dockyardImg}
            alt="Logo"
            className={`h-14 w-14 object-cover rounded-xl shadow-xl border border-white/30 transition-all 
            ${sidebarOpen ? "block" : "hidden"}`}
          />

          {sidebarOpen && (
            <h1 className="text-xl sm:text-2xl font-extrabold text-center tracking-tight">
              Aero View Admin
            </h1>
          )}

          {sidebarOpen && (
            <span className="px-3 py-1 bg-blue-800/70 rounded-xl font-mono text-xs sm:text-sm flex items-center gap-1 shadow">
              <Clock size={12} /> {formatTime(time)}
            </span>
          )}
        </div>

        {/* ================= NAVIGATION ================= */}
        <nav className="flex flex-col gap-2 flex-1 overflow-auto scrollbar-thin scrollbar-thumb-blue-700 scrollbar-track-blue-900/20">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.name}
                to={link.path}
                className={`flex items-center 
                  rounded-xl hover:bg-blue-800 shadow-lg transition-all text-white
                  ${sidebarOpen ? "gap-3 px-4 py-2" : "justify-center p-2"}`}
                title={!sidebarOpen ? link.name : undefined}
              >
                {/* Make icons bigger when sidebar collapsed */}
                <Icon size={sidebarOpen ? 20 : 48} />
                {sidebarOpen && <span className="truncate">{link.name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Collapse / Logout */}
        <div className="mt-auto flex flex-col items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 bg-blue-800 hover:bg-blue-700 rounded-full shadow"
          >
            {sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={22} />}
          </button>

          {sidebarOpen && (
            <button
              onClick={handleLogout}
              disabled={loading}
              className="mt-2 w-full px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 shadow-lg text-sm sm:text-base"
            >
              {loading ? "Logging out..." : "Logout"}
            </button>
          )}
        </div>
      </aside>

      {/* ================= Mobile Hamburger Button ================= */}
      <motion.button
        ref={hamburgerRef}
        aria-label="Open menu"
        onClick={() => setMobileOpen(true)}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        className="md:hidden fixed top-4 left-4 z-40 p-3 rounded-2xl
        bg-blue-900 text-white shadow-2xl border border-white/20 backdrop-blur-xl"
      >
        <Menu size={22} />
      </motion.button>

      {/* ================= Mobile Sidebar Drawer ================= */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black z-45"
              onClick={() => setMobileOpen(false)}
            />

            <motion.aside
              key="drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
              className="md:hidden fixed top-0 left-0 h-screen w-full max-w-xs
              bg-blue-900/95 backdrop-blur-xl text-white rounded-tr-2xl rounded-br-2xl shadow-2xl
              border-r border-white/20 p-4 sm:p-6 overflow-auto z-50"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <img
                    src={dockyardImg}
                    alt="logo"
                    className="h-10 w-10 rounded-xl border border-white/20 shadow-md"
                  />
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold">Aero View Admin</h2>
                    <p className="text-xs sm:text-sm font-mono">{formatTime(time)}</p>
                  </div>
                </div>

                <button
                  id="mobile-close-btn"
                  className="p-2 rounded-xl bg-blue-800 hover:bg-blue-700 shadow"
                  onClick={() => setMobileOpen(false)}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Mobile Nav */}
              <nav className="flex flex-col gap-3">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.name}
                      to={link.path}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-blue-800 shadow transition-all"
                    >
                      <Icon size={20} />
                      <span className="truncate">{link.name}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-6 border-t border-white/20 pt-4">
                <button
                  onClick={handleLogout}
                  disabled={loading}
                  className="w-full px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 shadow-lg text-sm sm:text-base"
                >
                  {loading ? "Logging out..." : "Logout"}
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
