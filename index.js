const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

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

async function run() {
  try {
    await client.connect();
    const db = client.db("wanderlust");
    const destinationsCollection = db.collection("destinations");
    app.get("/destinations", async (req, res) => {
      const result = await destinationsCollection.find().toArray();
      res.send(result);
    });
    app.get("/destinations/:id", async (req, res) => {
      const id = req.params.id;
      console.log(id);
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
    await client.db("admin").command({ ping: 1 });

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
