# Plivo Browser SDK Integration - Technical POC & Implementation Plan

## Executive Summary & Overview

The **Plivo Browser SDK** enables real-time, browser-based voice communications directly using WebRTC (Web Real-Time Communication). Unlike traditional PSTN Click-to-Call (where Plivo dials an agent's mobile phone first and then dials the lead), the Browser SDK converts the agent's web application directly into a softphone endpoint. Agents can receive and make voice calls directly within their browser tab using standard headsets, bypassing PSTN cellular legs on the agent side.

---

## Technical Concept & Architecture

```
                                  JWT Token Generation
+------------------+             +--------------------+            +-------------------+
|  Agent Web App   | ----------> |  Node.js Backend   | ---------> |   Plivo Servers   |
|  (Plivo Web SDK) | <---------- | (JWT Signing Key)  |            +-------------------+
+------------------+  Signed JWT +--------------------+                      |
         |                                                                   |
         | WebRTC Audio Stream (Direct In-Browser Voice)                     | WebRTC / SIP
         +-------------------------------------------------------------------+
```

1. **Authentication Flow (JWT-based)**:
   - To secure endpoints without exposing static SIP passwords or credentials in client-side JS, the backend issues short-lived **JSON Web Tokens (JWT)**.
   - The frontend initializes `Plivo.Client` with the JWT token.
   - The token contains claims specifying `sub` (Plivo Endpoint Username), validity duration (`exp`), and allowed permissions (`incoming_calls`, `outgoing_calls`).

2. **Call Handling**:
   - **Outbound**: Agent clicks "Call" in the CRM web UI -> Browser SDK initiates WebRTC session to Plivo -> Plivo executes XML Application to dial destination PSTN phone number (`<Dial>`).
   - **Inbound**: Customer calls Plivo Virtual Number -> Plivo XML forwards call to Plivo Endpoint (`<Dial><User>agent_endpoint_username</User></Dial>`) -> Agent's browser rings and displays incoming call UI.

---

## Architectural Comparison: Browser SDK vs. PSTN Click-to-Call

| Feature / Criteria | PSTN Click-to-Call (Current Setup) | Plivo Browser SDK (Proposed) |
| :--- | :--- | :--- |
| **Agent Experience** | Agent receives an incoming phone call on their mobile phone. | Agent calls directly from browser tab with 1-click audio interface. |
| **PSTN Legs & Cost** | 2 PSTN Legs (Agent Call + Lead Call) = Double cost per minute. | 1 PSTN Leg (Lead Call only) + WebRTC = Up to 50% lower telephony costs. |
| **Call Setup Latency** | High (5–15 seconds while agent's physical phone rings). | Low (< 2 seconds instant connection). |
| **In-Call Controls** | Limited (DTMF/keypad keypresses on mobile phone). | Rich JS API (Mute, Hold, Unhold, Send DTMF, Transfer, Volume Controls). |
| **Hardware Requirement**| Any mobile/landline phone. | Computer/Laptop with Microphone/Headset & HTTPS browser. |
| **Network Reliance** | Standard cellular GSM network. | Stable internet connection (WebRTC requires bandwidth & low jitter). |

---

## Pros, Cons & Best Use Cases

### Pros (Advantages)
- 💰 **Significant Cost Savings**: Eliminates the outbound PSTN leg to the agent's mobile phone, cutting voice telephony charges in half for agent-driven operations.
- ⚡ **Instant Connection Latency**: Eliminates the multi-step ringing process (no waiting for the agent's mobile phone to ring before calling the customer).
- 🎛️ **Rich In-App Call Controls**: Real-time events available in JS (`onCallAnswered`, `onCallTerminated`, `onMediaPermissionDenied`, audio input/output device selection).
- 🔒 **Enterprise-Grade Security**: Uses RSA256 / HS256 JWT tokens with configurable TTL, keeping API keys and account secrets completely hidden from the browser.

### Cons (Trade-offs & Considerations)
- 🎧 **Device & Audio Permission Dependence**: Requires agents to grant browser microphone permissions and use decent headsets to avoid echo.
- 🌐 **Network Stability Requirement**: Requires reliable broadband internet (VoIP quality depends on network latency, packet loss, and WebRTC port permissions).
- 🔒 **HTTPS Requirement**: Browsers block WebRTC microphone access on insecure HTTP (requires SSL/TLS certificates in production and localhost/ngrok during testing).

### "Best For" Scenarios
- **Inside Sales & Tele-calling Teams**: Agents working from laptops/desktops with CRM open continuously.
- **Support & Call Centers**: High-volume outbound dialers and inbound support desks.
- **Privacy-Sensitive Operations**: Companies wanting to completely eliminate agent personal mobile numbers from the call flow.

---

## Proposed Technical Implementation Plan

### Component 1: Node.js Backend Engine (Authentication & Webhook Updates)
- Add Plivo JWT token generator endpoint (`/api/click-to-call/token`).
- Utilize `plivo.JWT` token builder specifying `app_id` / Plivo Endpoint credentials.
- Add Plivo Endpoint management or static endpoint binding for agent browser sessions.

### Component 2: Plivo XML Webhook Service
- Update XML response logic for Browser-initiated calls to handle WebRTC SIP URIs and routing.

### Component 3: Frontend Client Integration (POC Demo Page)
- Integrate Plivo Browser SDK (`plivo.min.js`).
- Implement initialization, JWT retrieval, event listeners (`onIncomingCall`, `onCallAnswered`, `onCallEnded`).
- UI controls: Call, Answer, Reject, Mute, Unmute, Hangup buttons.

