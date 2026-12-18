import { useContext } from "react";
import { AuthContext } from "../context/contextInstances";

export const useAuth = () => useContext(AuthContext);
