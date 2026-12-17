import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  headers: {
    // Tell the server that our application always wants to receive data back in JSON format.
    'Content-Type': 'application/json', 
    'Accept': 'application/json',
  },
  // The free demo server can need a minute to wake up; normal requests take well under a second
  timeout: 90000,
});

export default apiClient;                                                                             