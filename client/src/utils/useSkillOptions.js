import { useEffect, useState } from "react";
import api from "../services/api";

export const useSkillOptions = () => {
  const [options, setOptions] = useState([]);

  useEffect(() => {
    api
      .get("/categories")
      .then((res) =>
        setOptions(
          res.data.data.filter((c) => !c.status || c.status === "Active").map((c) => c.name)
        )
      )
      .catch(() => {});
  }, []);

  return options;
};