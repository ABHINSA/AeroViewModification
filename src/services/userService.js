
import api from "./api";
import { store } from "../store";
import { defaultUserImg } from "../assets/defaultUser";


// ✅ Base URL is already set globally in main.jsx
// axios.defaults.baseURL = "https://aeroview.idikadasecret.top/";

export const getAllUsers = async () => {
  try {
    // ✅ Get auth key from Redux store
    const state = store.getState();
    const authKey = state.auth?.authKey;

    if (!authKey) {
      console.warn("⚠️ Auth key not found. Please log in first.");
      return [];
    }

    // ✅ Call the API using the shared api instance
    const response = await api.get("/UserDetails/GetUserDetails");

    console.log("✅ API Response:", response.data);

    const data = response.data;

    // ✅ Handle response formats safely
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.resultSet)) return data.resultSet;

    console.warn("⚠️ Unexpected response format:", data);
    return [];
  } catch (error) {
    console.error("❌ Error fetching users:", error);
    throw error;
  }
};

// Upload profile picture
export const uploadProfilePicture = async (serviceNo, file) => {
  try {
    const formData = new FormData();
    formData.append("file", file);  // backend expects "file"
    formData.append("ServiceNo", serviceNo);

    const response = await api.post("/User/Fileupload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    console.log("✅ Profile picture uploaded:", response.data);
    return response.data;
  } catch (error) {
    console.error("❌ Error uploading profile picture:", error);
    throw error;
  }
};

// Get profile picture URL
export const getProfilePictureUrl = (serviceNo) => {
  if (!serviceNo) {
    console.log("⚠️ No ServiceNo provided for profile picture");
    return defaultUserImg;
  }
  
  const url = `https://aeroviewbackend.dockyardsoftware.com/User/GetUserImg?Sno=${serviceNo}`;
  console.log("📸 Loading profile picture for ServiceNo:", serviceNo, "URL:", url);
  return url;
};

// Get user details with image
export const getUserWithImage = async (serviceNo) => {
  try {
    const response = await api.get("/UserDetails/GetUserDetails");
    
    if (response.data?.statusCode === 200 && response.data?.resultSet) {
      const user = response.data.resultSet.find(u => u.ServiceNo === serviceNo);
      if (user) {
        // If user has file_path or ImageFile, construct the image URL
        if (user.file_path || user.ImageFile) {
          return {
            ...user,
            profilePicUrl: getProfilePictureUrl(serviceNo)
          };
        }
        return user;
      }
    }
    return null;
  } catch (error) {
    console.error("❌ Error fetching user with image:", error);
    throw error;
  }
};

// Update user mobile number (same endpoint as AdminUserUpdate)
export const updateUserMobileNumber = async (serviceNo, newMobileNumber) => {
  try {
    const payload = [{
      ServiceNo: serviceNo,
      MobileNo: newMobileNumber,
    }];

    const response = await api.post("/UserRegister/PostUserDetails", payload);
    console.log("✅ Mobile number updated:", response.data);
    return response.data;
  } catch (error) {
    console.error("❌ Error updating mobile number:", error);
    throw error;
  }
};
