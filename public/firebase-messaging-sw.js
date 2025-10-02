// public/firebase-messaging-sw.js
importScripts('https://www.gstatic.com/firebasejs/9.22.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.1/firebase-messaging-compat.js');

// Put same firebase config here:
firebase.initializeApp({
  apiKey: "AIzaSyAwWA2ySs6redkCchF2HQjuymf11fLb1SY",
  authDomain: "silentsos-2a969.firebaseapp.com",
  projectId: "silentsos-2a969",
  messagingSenderId: "708952928399",
  appId: "1:708952928399:web:82c63e4970c84d9b2ac0fa"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const title = payload.notification?.title || 'Silent SOS';
  const options = {
    body: payload.notification?.body || '',
    vibrate: [200, 100, 200],
    data: payload.data || {}
  };
  self.registration.showNotification(title, options);
});
