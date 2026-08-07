const express = require("express");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
  console.log("Wedding Invite Studio running on http://localhost:" + PORT);
});
