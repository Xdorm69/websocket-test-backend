import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import http from "http";
import morgan from "morgan";
import { Server } from "socket.io";

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
  },
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);
app.use(morgan("dev"));

app.get("/", (req, res) => {
  return res.send("hello world");
});

const messages = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join-room", ({ roomId, user }) => {
    socket.join(roomId);

    // ✅ DO NOT reset history
    if (!messages[roomId]) {
      messages[roomId] = [];
    }

    socket.emit("chat-history", messages[roomId]);

    socket.to(roomId).emit("new-message", {
      user: "System",
      text: `${user} has joined the room`,
      time: new Date().toLocaleTimeString(),
    });
  });

  socket.on("send-message", ({ roomId, user, text }) => {
    if (!messages[roomId]) return;

    const msg = {
      user,
      text,
      time: new Date().toLocaleTimeString(),
    };

    messages[roomId].push(msg);

    // ✅ one emit is enough
    io.to(roomId).emit("new-message", msg);
  });

  socket.on("clear-chat", ({ roomId, user }) => {
    if (user === "amitoj") {
      messages[roomId] = [];
    }
    io.to(roomId).emit("chat-history", messages[roomId]);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

server.listen(process.env.PORT, () => {
  console.log(
    `Server is running on port ${process.env.DEV === "1" ? `http://localhost:${process.env.PORT}` : `${process.env.CLIENT_URL}`}`,
  );
});
