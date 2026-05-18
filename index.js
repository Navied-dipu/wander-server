const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

const uri = process.env.MONGO_URI;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});
const JWKS = createRemoteJWKSet(new URL(`${process.env.CLIENT_URL}/api/auth/jwks`));
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader.split(" ")[1];

  try {
    const { payload } = await jwtVerify(token, JWKS);
    next();
  } catch (error) {
    console.error("Token validation failed:", error);
    throw error;
  }
};
async function run() {
  try {
  //   await client.connect();
    const db = client.db("wanderlust");
    const destinationsCollection = db.collection("destinations");
    const bookingCollection = db.collection("bookings");
    app.get("/destinations", async (req, res) => {
      const result = await destinationsCollection.find().toArray();
      res.send(result);
    });
    app.get("/destinations/:id", verifyToken, async (req, res) => {
      const id = req.params.id;

      const result = await destinationsCollection.findOne({
        _id: new ObjectId(id),
      });
      res.json(result);
    });
    app.patch("/destinations/:id", async (req, res) => {
      const { id } = req.params;
      const updateData = req.body;
      const result = await destinationsCollection.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: updateData,
        },
      );
      res.send(result);
    });
    app.post("/destinations", async (req, res) => {
      const desti = req.body;
      const result = await destinationsCollection.insertOne(desti);
      res.send(result);
    });
    app.delete("/destinations/:id", async (req, res) => {
      const { id } = req.params;
      const result = await destinationsCollection.deleteOne({
        _id: new ObjectId(id),
      });
      res.send(result);
    });

    // booking
    app.delete("/booking/:bookingId",verifyToken, async (req, res) => {
      const { bookingId } = req.params;
      const result = await bookingCollection.deleteOne({
        _id: new ObjectId(bookingId),
      });

      res.json(result);
    });
    app.get("/booking/:userId",verifyToken, async (req, res) => {
      const { userId } = req.params;
      const result = await bookingCollection.find({ userId: userId }).toArray();

      res.json(result);
    });
    app.post("/bookings",verifyToken, async (req, res) => {
      const bookings = req.body;
      const result = await bookingCollection.insertOne(bookings);
      res.json(result);
    });
    // await client.db("admin").command({ ping: 1 });

    console.log("✅ Connected to MongoDB");

    app.get("/", (req, res) => {
      res.send("Server is running");
    });
  } catch (error) {
    console.log(error);
  }
}

run();

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
