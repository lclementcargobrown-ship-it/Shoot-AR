import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';

async function startServer() {
  const app = express();
  const PORT = 3000;

  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: '*' }
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  const rooms: Record<string, { mode: string, players: any[] }> = {};

  io.on('connection', (socket) => {
    console.log('client connected:', socket.id);
    
    socket.on('join_match', (data: { userId: string, mode: string }) => {
       // Matchmaking logic
       let foundRoom = null;
       for (const roomId in rooms) {
          if (rooms[roomId].mode === data.mode && rooms[roomId].players.length < getModeMaxPlayers(data.mode)) {
             foundRoom = roomId;
             break;
          }
       }
       if (!foundRoom) {
          foundRoom = 'room_' + Math.random().toString(36).substr(2, 9);
          rooms[foundRoom] = { mode: data.mode, players: [] };
       }
       
       socket.join(foundRoom);
       rooms[foundRoom].players.push({ socketId: socket.id, userId: data.userId, ready: false });
       
       if (rooms[foundRoom].players.length === getModeMaxPlayers(data.mode)) {
          rooms[foundRoom].status = 'playing';
       } else {
          rooms[foundRoom].status = 'waiting';
       }
       
       // notify room
       io.to(foundRoom).emit('match_state', rooms[foundRoom]);
    });

    socket.on('disconnect', () => {
        // Remove from rooms
        for (const roomId in rooms) {
            const idx = rooms[roomId].players.findIndex(p => p.socketId === socket.id);
            if (idx !== -1) {
                rooms[roomId].players.splice(idx, 1);
                io.to(roomId).emit('match_state', rooms[roomId]);
                if (rooms[roomId].players.length === 0) {
                    delete rooms[roomId];
                }
            }
        }
    });
  });

  function getModeMaxPlayers(mode: string) {
      switch(mode) {
         case '1v1': return 2;
         case '2v2': return 4;
         case '3v3': return 6;
         case '4v4': return 8;
         default: return 2;
      }
  }

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
