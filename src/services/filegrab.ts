import apiClient from "./api";

export const sendFileForTransaction = (ids: string[]) => {
  return apiClient.post("/docprocess/approve", { ids });
};
