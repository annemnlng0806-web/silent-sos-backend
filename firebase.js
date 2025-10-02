// firebase.js
const admin = require("firebase-admin");
const serviceAccount = require("./firebase-service-account.json"); // make sure nasa root!

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

module.exports = admin;
