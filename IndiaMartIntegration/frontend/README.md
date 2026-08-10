# Plivo WebRTC Setup Guide (Frontend & DevOps)

This document outlines the necessary steps to configure the Plivo WebRTC Softphone, specifically focusing on the required API endpoints for incoming calls and the complete React Frontend setup.

---

## 1. DevOps / Backend API Configuration

To enable incoming calls to ring the browser softphone, Plivo requires a specific webhook endpoint to be configured in the Plivo Dashboard.

### Required API Endpoint
When a customer dials your purchased Plivo phone number, Plivo will make a `POST` request to your backend to determine how to route the call.

- **Endpoint:** `POST https://<YOUR_DOMAIN>/api/click-to-call/plivo-webhook/incoming-to-browser`
- **Purpose:** Returns Plivo XML instructing Plivo to route the call to the registered WebRTC SIP endpoint (`agent_demo`) and begin call recording.
- **Plivo Dashboard Setup:** 
  1. Go to Plivo Dashboard > Voice > Applications.
  2. Select your Click-to-Call Application.
  3. Set the **Answer URL** to the endpoint above.
  4. Ensure the **Method** is set to `POST`.

---

## 2. Frontend React Setup

This section covers the integration of the `plivo-browser-sdk` into a React application.

### A. SDK Installation
Install the official Plivo Browser SDK via NPM. Do **not** use the CDN script tag for React applications.

```bash
npm install plivo-browser-sdk
```

### B. JWT Authentication Flow
WebRTC softphones require a JWT token to authenticate securely with the Plivo Voice network. The frontend must fetch this token from the backend.

```javascript
import React, { useState } from 'react';
import Plivo from 'plivo-browser-sdk';

const fetchJwtToken = async (username = 'agent_demo') => {
  // 1. Fetch token from your backend endpoint
  const response = await fetch(`/api/click-to-call/token?username=${username}`);
  const data = await response.json();
  const token = data.data.token;

  // 2. Initialize Plivo SDK
  const PlivoClass = Plivo.default || Plivo;
  const sdkInstance = new PlivoClass({ debug: 'ALL', permAlert: true });
  const client = sdkInstance.client || sdkInstance;

  // 3. Register Events & Login
  registerPlivoEvents(client);
  client.loginWithAccessToken(token);
  
  return client; // Save this client instance in a state or ref
};
```

### C. Handling Incoming Calls
When the frontend is authenticated, it listens for the `onIncomingCall` event. You should display a UI banner allowing the agent to Accept or Reject the call.

```javascript
const registerPlivoEvents = (client) => {
  // Triggered when the browser receives a call
  client.on('onIncomingCall', (callerName, extraHeaders, callInfo) => {
    console.log(`Incoming call from: ${callerName}`);
    // Update UI state to show incoming call banner
    // Play a ringing audio tone using Web Audio API
  });

  // Triggered when call is fully connected
  client.on('onCallAnswered', () => {
    console.log('Call Connected');
    // Stop ringing tone, show active call controls
  });

  client.on('onCallTerminated', (cause) => {
    console.log('Call Ended');
    // Reset UI to idle state
  });
};

// UI Action: Accept Call
const handleAccept = (client) => {
  client.answer();
};

// UI Action: Reject Call
const handleReject = (client) => {
  client.reject();
};
```

### D. Active Call Controls (UI Features)
Once a call is connected (either inbound or outbound), the agent needs standard call controls. These are invoked directly on the active `client` instance.

#### 1. Mute / Unmute
```javascript
const toggleMute = (client, isMuted) => {
  if (isMuted) {
    client.unmute();
  } else {
    client.mute();
  }
};
```

#### 2. Hold / Resume
Places the caller on hold (audio is paused).
```javascript
const toggleHold = (client, isOnHold) => {
  if (isOnHold) {
    client.unhold(); // Resumes audio
  } else {
    client.hold(); // Pauses audio
  }
};
```

#### 3. DTMF Tones (Keypad)
Required for navigating IVR menus (e.g., "Press 1 for Sales").
```javascript
const sendDtmfTone = (client, digit) => {
  // digit must be string: '0'-'9', '*', or '#'
  client.sendDtmf(digit);
};
```

#### 4. Hangup
Terminates the active call.
```javascript
const endCall = (client) => {
  client.hangup();
};
```

> [!IMPORTANT]
> **Browser Permissions:** The browser will prompt the user for Microphone permissions upon login or call initialization. Ensure your application is served over `https://` (or `localhost`), otherwise modern browsers will automatically block microphone access, and WebRTC calls will fail silently.


<!-- https://leachy-grumpily-gita.ngrok-free.dev/api/click-to-call/plivo-webhook/incoming-to-browser -->