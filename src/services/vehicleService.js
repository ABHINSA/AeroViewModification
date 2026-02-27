// src/services/vehicleService.js
import axios from "axios";
import { store } from "../store";

axios.defaults.baseURL = "https://aeroviewbackend.dockyardsoftware.com";

export const getAllVehicles = async () => {
  try {
    const state = store.getState();
    const authKey = state.auth?.authKey;
    if (!authKey) {
      return {
        data: {
          statusCode: 401,
          resultSet: [],
          result: "Auth key missing"
        }
      };
    }

    const res = await axios.get("/VehicleDetails/GetVehicleDetails", {
      headers: { "auth-key": authKey },
    });

    return res;
  } catch (err) {
    console.error(err);
    throw err;
  }
};

// ✅ New POST-based update function
export const postUpdateVehicleStatus = async (vehicleObj) => {
  try {
    const state = store.getState();
    const authKey = state.auth?.authKey;
    if (!authKey) throw new Error("Auth key missing");

    const payload = [vehicleObj]; // backend expects array

    const res = await axios.post(
      "/VehicleRegister/PostVehicleDetails",
      payload,
      { headers: { "Content-Type": "application/json", "auth-key": authKey } }
    );

    return res.data;
  } catch (err) {
    console.error("Error in postUpdateVehicleStatus:", err);
    throw err;
  }
};

// Emergency Alert Update
export const updateEmergency = async (vehicleId, eCode, eDescription) => {
  try {
    const state = store.getState();
    const authKey = state.auth?.authKey;
    if (!authKey) throw new Error("Auth key missing");

    // Paylod expected as an Array
    const payload = [{
      vehicleId: vehicleId,
      ecode: eCode,
      ediscription: eDescription
    }];

    const res = await axios.post(
      "/VehicleRegister/UpdateEmergency",
      payload,
      { headers: { "Content-Type": "application/json", "auth-key": authKey } }
    );
    return res.data;
  } catch (err) {
    console.error("Error in updateEmergency:", err);
    throw err;
  }
};

export default {
  getAllVehicles,
  postUpdateVehicleStatus,
  updateEmergency,
};
