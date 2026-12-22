import apiClient from "../api";

export const fetchPdfFile = async (bucket: string, key: string) => {
  return await apiClient.get(`/storage/objects/${bucket}/${key}`, {
    responseType: "blob",
  });
};
