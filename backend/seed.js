require("dotenv").config();
const mongoose = require("mongoose");
const Category = require("./models/Category");
const Center = require("./models/Center");
(async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/ecotrack");
  await Category.deleteMany(); await Center.deleteMany();
  await Category.insertMany([
    { name: "Organic", description: "Food scraps and garden trimmings.", tags: ["Compostable"], frequency: "Daily" },
    { name: "Plastic", description: "Bottles, wrappers and containers.", tags: ["Recyclable"], frequency: "Twice weekly" },
    { name: "Paper", description: "Dry paper and cardboard.", tags: ["Recyclable"], frequency: "Weekly" },
    { name: "Glass", description: "Bottles and jars.", tags: ["Recyclable"], frequency: "Weekly" },
    { name: "Electronic", description: "Devices and batteries.", tags: ["Hazardous"], frequency: "On request", hazardous: true },
  ]);
  await Center.insertMany([
    { name: "Green Hub Andheri", address: "12 MIDC Road, Andheri East", hours: "Mon-Sat 8am-6pm", phone: "022 4000 1101", accepts: ["Plastic", "Paper", "Electronic"], capacityUsed: 72 },
    { name: "EcoCycle Bandra", address: "8 Hill Road, Bandra West", hours: "Mon-Sun 7am-7pm", phone: "022 4000 1102", accepts: ["Glass", "Plastic", "Organic"], capacityUsed: 45 },
    { name: "Renew Point Borivali", address: "5 SV Road, Borivali West", hours: "Mon-Fri 9am-4pm", phone: "022 4000 1103", accepts: ["Paper", "Electronic"], capacityUsed: 91 },
  ]);
  console.log("Seeded categories and centers"); process.exit(0);
})();
