// src/pages/AdminUsers.jsx
import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useSelector } from "react-redux";
import { getAllUsers } from "../services/userService";
import { useNavigate } from "react-router-dom";
import { X, Users, UserPlus, UserCheck, UserMinus, UserCog, Truck, User } from "lucide-react"; 
import AdminHeader from "../components/AdminHeader";
import AdminUserAdd from "./AdminUserAdd";
import AdminUserUpdate from "./AdminUserUpdate";
import trackingWS from "../services/trackingWebSocket"; // Import WebSocket

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedServiceNo, setSelectedServiceNo] = useState(null);

  // Real-time Online Status
  const [onlineUsers, setOnlineUsers] = useState({});

  const navigate = useNavigate();
  const { authKey } = useSelector((state) => state.auth);

  // Filters
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterAvailability, setFilterAvailability] = useState(""); // Online/Offline


  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  // Fetch Users
  const fetchUsers = useCallback(async () => {
    try {
      const data = await getAllUsers(authKey);
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching users:", err);
      setError("❌ Failed to load user data.");
    } finally {
      setLoading(false);
    }
  }, [authKey]);

  useEffect(() => {
    if (authKey) fetchUsers();
  }, [authKey, fetchUsers]);

  // Subscribe to Real-time Status Updates
  useEffect(() => {
    if (!authKey) return;

    const handleStatusUpdate = (data) => {
      // Update online status for driver/employee
      if (data.driverSno) {
        setOnlineUsers((prev) => ({
          ...prev,
          [data.driverSno]: data.isOnline
        }));
      }
    };

    // Connect and subscribe to ALL updates
    trackingWS.connect(authKey);
    const unsubscribe = trackingWS.subscribe("ALL", handleStatusUpdate);

    return () => {
      unsubscribe(); // proper cleanup
    };
  }, [authKey]);

  const handleAddUser = () => setIsAddUserModalOpen(true);
  const handleUpdateUser = (serviceNo) => {
    setSelectedServiceNo(serviceNo);
    setIsUpdateModalOpen(true);
  };

  const handleClearFilters = () => {
    setSearch("");
    setFilterRole("");
    setFilterStatus("");
    setFilterAvailability("");
  };

  // Filtering
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const s = search.toLowerCase();
      const matchSearch =
        (u.ServiceNo || "").toLowerCase().includes(s) ||
        (u.Name || "").toLowerCase().includes(s);
      const matchRole = !filterRole || (u.role || "").toLowerCase() === filterRole.toLowerCase();
      const matchStatus = !filterStatus || (u.status || "").toLowerCase() === filterStatus.toLowerCase();
      
      // Filter Availability (Online/Offline) - Only for Drivers or tracked users
      let matchAvailability = true;
      if (filterAvailability) {
        // "Online" => user must be online
        // "Offline" => user must be NOT online
        const isOnline = !!onlineUsers[u.ServiceNo];
        if (filterAvailability === "Online") {
          matchAvailability = isOnline;
        } else if (filterAvailability === "Offline") {
          // If we filter "Offline", we typically mean Drivers who are offline, 
          // or we can just show anyone offline. 
          // Assuming user implies filter applies to relevant users (Drivers).
          matchAvailability = !isOnline;
        }
      }

      return matchSearch && matchRole && matchStatus && matchAvailability;
    });
  }, [users, search, filterRole, filterStatus, filterAvailability, onlineUsers]);

  const indexOfLast = currentPage * rowsPerPage;
  const indexOfFirst = indexOfLast - rowsPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(filteredUsers.length / rowsPerPage);

  // Badge colors
  const statusColor = (status) =>
    status === "Active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800";

  const roleMeta = {
    Admin: { color: "bg-purple-100 text-purple-800", icon: <UserCog size={20} /> },
    Supervisor: { color: "bg-blue-100 text-blue-800", icon: <UserCheck size={20} /> },
    Engineer: { color: "bg-amber-100 text-amber-800", icon: <User size={20} /> },
    Driver: { color: "bg-teal-100 text-teal-800", icon: <Truck size={20} /> },
    Employee: { color: "bg-gray-100 text-gray-800", icon: <UserMinus size={20} /> },
  };

  // Summary counts
  const totalCount = users.length;
  const activeCount = users.filter((u) => u.status === "Active").length;
  const inactiveCount = users.filter((u) => u.status === "Inactive").length;

  // Real-time Driver Counts
  const driverUsers = users.filter(u => u.role === "Driver");
  const onlineDriverCount = driverUsers.filter(u => onlineUsers[u.ServiceNo]).length;
  const offlineDriverCount = driverUsers.length - onlineDriverCount;

  const roleCounts = useMemo(() => {
    const counts = {};
    users.forEach((u) => {
      counts[u.role] = (counts[u.role] || 0) + 1;
    });
    return counts;
  }, [users]);

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <AdminHeader sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <main
        className={`flex-1 transition-all duration-300 p-4 md:p-8 mt-20 md:mt-6 ${
          sidebarOpen ? "md:ml-64" : "md:ml-20"
        }`}
      >
        {/* HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
          <h2 className="text-2xl font-bold text-blue-900 flex items-center gap-2">
            <Users size={24} /> User Details
          </h2>
          <button
            onClick={handleAddUser}
            className="bg-blue-900 text-white px-4 py-2 rounded-lg hover:bg-blue-700 shadow flex items-center gap-1"
          >
            <UserPlus size={18} /> Add User
          </button>
        </div>

        {/* ADD USER MODAL */}
        <AdminUserAdd 
          isOpen={isAddUserModalOpen} 
          onClose={() => setIsAddUserModalOpen(false)} 
          onSuccess={fetchUsers}
        />

        {/* UPDATE USER MODAL */}
        <AdminUserUpdate
          isOpen={isUpdateModalOpen}
          onClose={() => setIsUpdateModalOpen(false)}
          serviceNo={selectedServiceNo}
          onSuccess={fetchUsers}
        />

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <SummaryCard title="Total Users" value={totalCount} color="border-blue-600 text-blue-700" />
          <SummaryCard title="Active Users" value={activeCount} color="border-green-600 text-green-700" />
          <SummaryCard title="Inactive Users" value={inactiveCount} color="border-red-600 text-red-700" />
          {/* Real-time Driver Stats */}
          <SummaryCard title="Drivers Online" value={onlineDriverCount} color="border-green-500 text-green-600 shadow-[0_0_10px_rgba(34,197,94,0.3)]" />
          <SummaryCard title="Drivers Offline" value={offlineDriverCount} color="border-gray-500 text-gray-600" />
        </div>

        {/* USER ROLE CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {Object.keys(roleMeta).map((role) => (
            <div
              key={role}
              className={`shadow-md rounded-xl p-4 border-l-4 flex items-center gap-4 ${roleMeta[role].color}`}
            >
              <div className="w-12 h-12 rounded-full bg-white/70 flex items-center justify-center text-xl">
                {roleMeta[role].icon}
              </div>
              <div>
                <div className="text-md font-semibold">{role}</div>
                <div className="text-2xl font-bold">{roleCounts[role] || 0}</div>
              </div>
            </div>
          ))}
        </div>

        {/* FILTERS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <FilterInput value={search} onChange={setSearch} placeholder="Search by ID or Name..." />
          <FilterSelect value={filterRole} onChange={(val) => {
            setFilterRole(val);
            // Reset availability filter if rol is not Driver
            if (val !== "Driver") setFilterAvailability("");
          }} options={Object.keys(roleMeta)} placeholder="Filter by Role" />
          <FilterSelect value={filterStatus} onChange={setFilterStatus} options={["Active","Inactive"]} placeholder="Filter by Status" />
          
          {/* Only show Availability Filter if Role is "Driver" */}
          {filterRole === "Driver" && (
            <FilterSelect 
              value={filterAvailability} 
              onChange={setFilterAvailability} 
              options={["Online","Offline"]} 
              placeholder="Filter Availability" 
            />
          )}
          
          <div className="flex items-center md:col-span-4 justify-between mt-2">
            <p className="text-blue-900 font-semibold text-lg">
              Filtered: {filteredUsers.length}
            </p>
            {(search || filterRole || filterStatus || filterAvailability) && (
              <button
                onClick={handleClearFilters}
                className="text-red-600 hover:text-red-800 font-semibold hover:underline text-sm flex items-center gap-1 bg-red-50 px-3 py-1 rounded"
              >
                <X size={16} /> Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* TABLE / CARD VIEW */}
        {loading ? (
          <p className="text-gray-600">Loading...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden md:block overflow-x-auto">
              <div className="overflow-y-auto max-h-[500px] bg-white/70 backdrop-blur-md border border-white/20 rounded-2xl shadow-lg">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-blue-900 text-white sticky top-0 z-10">
                    <tr>
                      <th className="py-3 px-4 text-left">Profile</th>
                      <th className="py-3 px-4 text-left">Service No</th>
                      <th className="py-3 px-4 text-left">Name</th>
                      <th className="py-3 px-4 text-left">Mobile</th>
                      <th className="py-3 px-4 text-left">Role</th>
                      <th className="py-3 px-4 text-left">Status</th>
                      <th className="py-3 px-4 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {currentUsers.map((user, idx) => (
                      <tr key={idx} className={`hover:bg-gray-50 ${user.status === "Inactive" ? "bg-red-50" : ""}`}>
                        <td className="py-2 px-4">
                          <img
                            src={`https://aeroviewbackend.dockyardsoftware.com/User/GetUserImg?Sno=${user.ServiceNo}`}
                            alt="profile"
                            className="w-10 h-10 rounded-full object-cover border"
                          />
                        </td>
                        <td className="py-2 px-4">{user.ServiceNo}</td>
                        <td className="py-2 px-4 flex items-center gap-2">
                          <div className="relative">
                            {user.Name}
                            {/* Status Dot - Only for Drivers */}
                            {user.role === "Driver" && (
                              <span 
                                className={`absolute -right-3 top-1 w-2.5 h-2.5 rounded-full ${
                                  onlineUsers[user.ServiceNo] 
                                    ? "bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.8)] animate-pulse" 
                                    : "bg-gray-300"
                                }`}
                                title={onlineUsers[user.ServiceNo] ? "Online" : "Offline"}
                              />
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-4">{user.MobileNo}</td>
                        <td className="py-2 px-4">
                          <span className={`px-2 py-1 rounded-full text-sm font-semibold ${roleMeta[user.role]?.color || "bg-gray-100 text-gray-800"}`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="py-2 px-4">
                          <span className={`px-2 py-1 rounded-full text-sm font-semibold ${statusColor(user.status)}`}>
                            {user.status}
                          </span>
                        </td>
                        <td className="py-2 px-4">
                          <button
                            onClick={() => handleUpdateUser(user.ServiceNo)}
                            className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                          >
                            Update
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* MOBILE CARD VIEW */}
            <div className="md:hidden space-y-4">
              {currentUsers.map((user, idx) => (
                <div key={idx} className="bg-white/70 backdrop-blur-md rounded-xl p-4 shadow border">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <img
                        src={`https://aeroviewbackend.dockyardsoftware.com/User/GetUserImg?Sno=${user.ServiceNo}`}
                        alt="profile"
                        className="w-10 h-10 rounded-full object-cover border"
                      />
                      <div className="font-bold text-lg flex items-center gap-2">
                        {user.Name}
                        {user.role === "Driver" && (
                          <span 
                            className={`w-3 h-3 rounded-full ${
                              onlineUsers[user.ServiceNo] 
                                ? "bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.8)] animate-pulse" 
                                : "bg-gray-300"
                            }`}
                            title={onlineUsers[user.ServiceNo] ? "Online" : "Offline"}
                          />
                        )}
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-sm font-semibold ${statusColor(user.status)}`}>
                      {user.status}
                    </span>
                  </div>
                  <Info label="Service No" value={user.ServiceNo} />
                  <Info label="Mobile" value={user.MobileNo} />
                  <Info label="Role" value={user.role} />
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => handleUpdateUser(user.ServiceNo)}
                      className="flex-1 bg-green-600 text-white py-2 rounded hover:bg-green-700"
                    >
                      Update
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* PAGINATION */}
            <div className="flex justify-center items-center mt-4 gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className={`px-4 py-2 rounded ${currentPage === 1 ? "bg-gray-300 cursor-not-allowed" : "bg-blue-900 text-white hover:bg-blue-700"}`}
              >
                Prev
              </button>
              <span className="text-blue-900 font-semibold">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className={`px-4 py-2 rounded ${currentPage === totalPages ? "bg-gray-300 cursor-not-allowed" : "bg-blue-900 text-white hover:bg-blue-700"}`}
              >
                Next
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

// COMPONENTS
const SummaryCard = ({ title, value, color, icon }) => (
  <div className={`bg-white p-3 rounded-xl shadow border-l-4 flex items-center gap-2 ${color || ""}`}>
    {icon && <div>{icon}</div>}
    <div>
      <div className="text-sm font-semibold">{title}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  </div>
);

const Info = ({ label, value }) => (
  <div className="flex justify-between text-sm">
    <span className="text-gray-500">{label}</span>
    <span className="font-semibold">{value}</span>
  </div>
);

const FilterInput = ({ value, onChange, placeholder }) => (
  <div className="relative">
    <input
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 pr-8 border rounded shadow-sm"
    />
    {value && (
      <X
        size={18}
        className="absolute right-2 top-2 cursor-pointer text-gray-500 hover:text-red-600"
        onClick={() => onChange("")}
      />
    )}
  </div>
);

const FilterSelect = ({ value, onChange, options, placeholder }) => (
  <div className="relative">
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 pr-8 border rounded shadow-sm appearance-none"
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
    {value && (
      <X
        size={18}
        className="absolute right-2 top-2 cursor-pointer text-gray-500 hover:text-red-600"
        onClick={() => onChange("")}
      />
    )}
  </div>
);

export default AdminUsers;
