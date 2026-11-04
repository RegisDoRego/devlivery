import { app } from "./app.ts";
import { createServer } from "node:http";
import { Server } from "socket.io";

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log("Client connected", socket.id);

  socket.on("order:join", (orderId: number) => {
    socket.join(`order:${orderId}`);
    console.log(socket.id, "a rejoint", `order:${orderId}`);
  });

  socket.on(
    "message:send",
    ({ orderId, content }: { orderId: number; content: string }) => {
      console.log("Message reçu :", orderId, content);
      io.to(`order:${orderId}`).emit("message:new", content);
    },
  );
});

const port = process.env.PORT || 3001;

httpServer.listen(port, () => {
  console.log(`Server started on port ${port}`);
});
