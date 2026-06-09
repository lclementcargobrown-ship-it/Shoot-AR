import { io } from 'socket.io-client';

// Use same host as we are running Express and Vite on same port 3000
export const socket = io('/'); 
