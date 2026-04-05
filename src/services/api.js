import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:1337/api',
});

export const getKategori = () => api.get('/kategoris');
export const postAspirasi = (data) => api.post('/input-aspirasis', { data });
export const getRiwayatAspirasi = (nis) => 
  api.get(`/input-aspirasis?filters[nis][$eq]=${nis}&populate=*`);

export default api;