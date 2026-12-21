import {Server} from 'socket.io';
import {auth} from './auth.js';

export function initSocket(httpServer) {
    const io = new Server(httpServer, { 
        cors:{origin: process.env.CLIENT_ORIGIN},
    });

    io.use(async(socket,next) => {
        try{
            const decoded = await auth.verifyIdToken(socket.handshake.auth.token);
            socket.data.uid = decoded.uid;
            next();
        }
        catch{
            next(new Error('Authentication error'));
        }
    });

    io.on("connection", (socket) => {
        socket.join('user:${socket.data.uid}');
    });

    return io;
}