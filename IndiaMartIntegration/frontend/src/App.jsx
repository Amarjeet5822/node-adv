import React, { useState, useEffect, useRef } from 'react';
import Plivo from 'plivo-browser-sdk';
import { Phone, PhoneOff, Mic, MicOff, Key, ShieldCheck, Activity, Volume2, AlertCircle, PhoneIncoming, Pause, Play } from 'lucide-react';
import './App.css';

export default function App() {
  const [token, setToken] = useState('');
  const [username, setUsername] = useState('agent_demo');
  const [sdkStatus, setSdkStatus] = useState('Idle');
  const [callStatus, setCallStatus] = useState('Disconnected'); // Disconnected, Ringing, IncomingRinging, Connected
  const [targetNumber, setTargetNumber] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [logs, setLogs] = useState([]);
  const [callTimer, setCallTimer] = useState(0);
  const [incomingCall, setIncomingCall] = useState(null); // { callerName, callInfo }

  const plivoSdkRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const ringtoneRef = useRef(null);

  const addLog = (msg, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [{ id: Date.now(), timestamp, msg, type }, ...prev]);
  };

  // Ringtone using Web Audio API (generates a beep ring pattern)
  const startRingtone = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      let stopped = false;
      const ringInterval = setInterval(() => {
        if (stopped) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 440;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
      }, 1000);

      ringtoneRef.current = {
        stop: () => {
          stopped = true;
          clearInterval(ringInterval);
          try { ctx.close(); } catch(_) {}
        }
      };
    } catch (e) {
      console.warn('Ringtone error:', e);
    }
  };

  const stopRingtone = () => {
    if (ringtoneRef.current) {
      ringtoneRef.current.stop();
      ringtoneRef.current = null;
    }
  };

  // 1. Fetch JWT Token from Express Backend (via Plivo REST API)
  const fetchJwtToken = async () => {
    try {
      setSdkStatus('Fetching Token...');
      addLog(`Requesting Plivo REST API JWT for endpoint: ${username}`, 'info');

      const response = await fetch(`/api/click-to-call/token?username=${username}`);
      const data = await response.json();

      if (data.status && data.data?.token) {
        setToken(data.data.token);
        addLog('JWT Token issued via Plivo REST API successfully', 'success');
        initPlivoSdk(data.data.token);
      } else {
        throw new Error(data.message || 'Failed to generate token');
      }
    } catch (err) {
      setSdkStatus('Token Error');
      addLog(`Token Error: ${err.message}`, 'error');
    }
  };

  // 2. Initialize Plivo Browser SDK
  const initPlivoSdk = (jwtToken) => {
    try {
      setSdkStatus('Initializing WebRTC...');
      addLog('Instantiating plivo-browser-sdk Client...', 'info');

      const options = {
        debug: 'ALL',
        permAlert: true,
        enableTracking: true
      };

      const PlivoClass = Plivo.default || Plivo;
      const sdkInstance = new PlivoClass(options);
      const client = sdkInstance.client || sdkInstance;
      plivoSdkRef.current = client;

      // ── Event Listeners ──────────────────────────────────────────────
      client.on('onWebrtcNotSupported', () => {
        setSdkStatus('WebRTC Unsupported');
        addLog('WebRTC is not supported in this browser environment', 'error');
      });

      client.on('onLogin', () => {
        setSdkStatus('Connected & Ready');
        addLog(`SDK Authenticated & WebRTC Registered as '${username}'`, 'success');
      });

      client.on('onLoginFailed', (reason) => {
        setSdkStatus('Login Failed');
        addLog(`SDK Authentication Failed: ${reason}`, 'error');
      });

      // Incoming Call Event
      client.on('onIncomingCall', (callerName, extraHeaders, callInfo) => {
        addLog(`📲 Incoming call from: ${callerName}`, 'warning');
        setCallStatus('IncomingRinging');
        setIncomingCall({ callerName, callInfo });
        startRingtone();
      });

      client.on('onCallAnswered', () => {
        setCallStatus('Connected');
        setIncomingCall(null);
        stopRingtone();
        addLog('Call Answered & WebRTC Audio Stream Active', 'success');
        startTimer();
      });

      client.on('onCallTerminated', (cause) => {
        setCallStatus('Disconnected');
        setIncomingCall(null);
        stopRingtone();
        addLog(`Call Terminated. Reason: ${cause || 'Normal Hangup'}`, 'info');
        stopTimer();
        setIsMuted(false);
        setIsOnHold(false);
      });

      client.on('onMediaPermission', (result) => {
        addLog(`Microphone Permission: ${result ? 'Granted' : 'Denied'}`, result ? 'success' : 'error');
      });

      // Login via JWT
      client.loginWithAccessToken(jwtToken);

    } catch (err) {
      setSdkStatus('SDK Init Error');
      addLog(`SDK Exception: ${err.message}`, 'error');
    }
  };

  // ── Timer Helpers ───────────────────────────────────────────────────
  const startTimer = () => {
    setCallTimer(0);
    clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = setInterval(() => {
      setCallTimer(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    clearInterval(timerIntervalRef.current);
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  // ── Call Handlers ───────────────────────────────────────────────────
  const handleMakeCall = () => {
    if (!targetNumber.trim()) {
      alert('Please enter a target phone number in E.164 format (e.g. +919919035822)');
      return;
    }
    if (!plivoSdkRef.current) {
      alert('SDK is not authenticated. Click "Authenticate & Connect" first.');
      return;
    }

    const formattedNum = targetNumber.startsWith('+') ? targetNumber : '+' + targetNumber;
    addLog(`Initiating outbound WebRTC call to ${formattedNum}...`, 'info');
    setCallStatus('Ringing');

    const extraHeaders = { 'X-PH-Header': 'WebRTC-React-Demo' };
    plivoSdkRef.current.call(formattedNum, extraHeaders);
  };

  const handleAcceptIncoming = () => {
    if (plivoSdkRef.current) {
      addLog('Accepting incoming call...', 'success');
      stopRingtone();
      plivoSdkRef.current.answer();
    }
  };

  const handleRejectIncoming = () => {
    if (plivoSdkRef.current) {
      addLog('Rejected incoming call.', 'warning');
      stopRingtone();
      try { plivoSdkRef.current.reject(); } catch(_) {}
      setCallStatus('Disconnected');
      setIncomingCall(null);
    }
  };

  const handleHangup = () => {
    if (plivoSdkRef.current) {
      addLog('Hanging up / cancelling call...', 'info');
      try { plivoSdkRef.current.hangup(); } catch(_) {}
      try { plivoSdkRef.current.reject(); } catch(_) {}
      setCallStatus('Disconnected');
      setIncomingCall(null);
      stopRingtone();
      stopTimer();
      setIsMuted(false);
      setIsOnHold(false);
    }
  };

  const handleToggleMute = () => {
    if (plivoSdkRef.current) {
      if (isMuted) {
        plivoSdkRef.current.unmute();
        setIsMuted(false);
        addLog('Microphone Unmuted', 'info');
      } else {
        plivoSdkRef.current.mute();
        setIsMuted(true);
        addLog('Microphone Muted', 'warning');
      }
    }
  };

  const handleToggleHold = () => {
    if (plivoSdkRef.current && callStatus === 'Connected') {
      if (isOnHold) {
        try { plivoSdkRef.current.unhold(); } catch(_) {}
        setIsOnHold(false);
        addLog('Call Resumed', 'info');
      } else {
        try { plivoSdkRef.current.hold(); } catch(_) {}
        setIsOnHold(true);
        addLog('Call On Hold', 'warning');
      }
    }
  };

  const sendDtmf = (digit) => {
    if (callStatus === 'Connected' && plivoSdkRef.current) {
      plivoSdkRef.current.sendDtmf(digit);
      addLog(`Sent DTMF Signal: ${digit}`, 'info');
    } else {
      setTargetNumber(prev => prev + digit);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearInterval(timerIntervalRef.current);
      stopRingtone();
    };
  }, []);

  return (
    <div className="app-container min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8 flex justify-center items-center font-sans">
      <div className="w-full max-w-5xl space-y-6">

        {/* ── Incoming Call Banner ─────────────────────────────────────── */}
        {callStatus === 'IncomingRinging' && incomingCall && (
          <div className="glass-card p-5 rounded-2xl border border-amber-500/40 bg-amber-500/10 backdrop-blur-xl shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-pulse-slow">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
                <PhoneIncoming className="w-6 h-6 text-amber-400 animate-bounce" />
              </div>
              <div>
                <p className="text-xs text-amber-400 font-semibold uppercase tracking-widest">Incoming Call</p>
                <p className="text-white font-bold text-lg">{incomingCall.callerName || 'Unknown Caller'}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                id="btn-accept-call"
                onClick={handleAcceptIncoming}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2 transition shadow-lg shadow-emerald-600/20"
              >
                <Phone className="w-4 h-4" /> Accept
              </button>
              <button
                id="btn-reject-call"
                onClick={handleRejectIncoming}
                className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2 transition shadow-lg shadow-rose-600/20"
              >
                <PhoneOff className="w-4 h-4" /> Reject
              </button>
            </div>
          </div>
        )}

        {/* ── Top Header Card ──────────────────────────────────────────── */}
        <header className="glass-card p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 border border-slate-800 bg-slate-900/60 backdrop-blur-xl shadow-2xl">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Activity className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                Plivo WebRTC Softphone <span className="text-xs bg-indigo-500/20 text-indigo-400 px-2.5 py-0.5 rounded-full border border-indigo-500/30">React App</span>
              </h1>
              <p className="text-xs text-slate-400">NPM Package Integration • Direct In-Browser Audio Stream</p>
            </div>
          </div>

          <div className="flex items-center space-x-3 bg-slate-950/80 px-4 py-2 rounded-xl border border-slate-800">
            <span className={`w-3 h-3 rounded-full ${sdkStatus.includes('Ready') ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`}></span>
            <span className="text-xs font-medium text-slate-300">Status: <strong className="text-white">{sdkStatus}</strong></span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* ── Main Controls Section ────────────────────────────────── */}
          <div className="lg:col-span-7 space-y-6">

            {/* Step 1: JWT Token Login */}
            <div className="glass-card p-6 rounded-2xl space-y-4 border border-slate-800 bg-slate-900/60 backdrop-blur-xl">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-400" /> 1. JWT Authentication
              </h2>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Agent Endpoint Username"
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 text-white font-mono"
                />
                <button
                  id="btn-authenticate"
                  onClick={fetchJwtToken}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                >
                  <Key className="w-4 h-4" /> Authenticate & Connect
                </button>
              </div>
            </div>

            {/* Step 2: Softphone Dialer & In-Call View */}
            <div className="glass-card p-6 rounded-2xl space-y-6 border border-slate-800 bg-slate-900/60 backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-400" /> 2. WebRTC Softphone Dialer
                </h2>
                {callStatus === 'Connected' && (
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs px-3 py-1 rounded-full font-mono font-bold flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 animate-bounce" /> LIVE • {formatTime(callTimer)}
                  </span>
                )}
                {callStatus === 'Ringing' && (
                  <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs px-3 py-1 rounded-full font-mono font-bold flex items-center gap-1.5">
                    Calling...
                  </span>
                )}
              </div>

              {/* Number Input Display */}
              <div>
                <input
                  type="text"
                  value={targetNumber}
                  onChange={e => setTargetNumber(e.target.value)}
                  placeholder="+919919035822"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-5 py-3.5 text-xl font-mono text-center text-emerald-400 placeholder-slate-600 focus:outline-none focus:border-emerald-500/40"
                />
              </div>

              {/* DTMF Keypad Grid */}
              <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto">
                {['1','2','3','4','5','6','7','8','9','*','0','#'].map(key => (
                  <button
                    key={key}
                    id={`btn-dtmf-${key}`}
                    onClick={() => sendDtmf(key)}
                    className="bg-slate-800/60 hover:bg-slate-700/60 border border-slate-700/50 text-white text-lg font-semibold py-3 rounded-xl transition active:scale-95 shadow-sm"
                  >
                    {key}
                  </button>
                ))}
              </div>

              {/* Call Buttons */}
              <div className="space-y-3">
                {callStatus === 'Disconnected' && (
                  <button
                    id="btn-start-call"
                    onClick={handleMakeCall}
                    disabled={!token}
                    className={`w-full py-4 rounded-xl font-bold flex items-center justify-center space-x-2 text-white transition-all shadow-xl ${
                      token
                        ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/25 active:scale-[0.99]'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-800'
                    }`}
                  >
                    <Phone className="w-5 h-5" />
                    <span>Start In-Browser Call</span>
                  </button>
                )}

                {(callStatus === 'Ringing' || callStatus === 'Connected') && (
                  <div className="space-y-3">
                    {/* Mute + Hold row */}
                    <div className="flex gap-3">
                      <button
                        id="btn-toggle-mute"
                        onClick={handleToggleMute}
                        disabled={callStatus !== 'Connected'}
                        className={`flex-1 py-3 rounded-xl font-semibold border flex items-center justify-center gap-2 transition ${
                          isMuted
                            ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                            : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                        } ${callStatus !== 'Connected' ? 'opacity-40 cursor-not-allowed' : ''}`}
                      >
                        {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                      </button>

                      <button
                        id="btn-toggle-hold"
                        onClick={handleToggleHold}
                        disabled={callStatus !== 'Connected'}
                        className={`flex-1 py-3 rounded-xl font-semibold border flex items-center justify-center gap-2 transition ${
                          isOnHold
                            ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                            : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                        } ${callStatus !== 'Connected' ? 'opacity-40 cursor-not-allowed' : ''}`}
                      >
                        {isOnHold ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                        <span>{isOnHold ? 'Resume' : 'Hold'}</span>
                      </button>
                    </div>

                    {/* Hangup */}
                    <button
                      id="btn-hangup"
                      onClick={handleHangup}
                      className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-rose-600/25 flex items-center justify-center gap-2 transition"
                    >
                      <PhoneOff className="w-5 h-5" />
                      <span>End Call</span>
                    </button>
                  </div>
                )}
              </div>

            </div>

          </div>

          {/* ── Right Log Drawer Section ─────────────────────────────── */}
          <div className="lg:col-span-5">
            <div className="glass-card p-6 rounded-2xl h-full flex flex-col min-h-[460px] border border-slate-800 bg-slate-900/60 backdrop-blur-xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">WebRTC Event Stream</h2>
                <button onClick={() => setLogs([])} className="text-xs text-slate-500 hover:text-slate-300">Clear Logs</button>
              </div>

              <div className="flex-1 overflow-y-auto mt-4 space-y-2 max-h-[480px] pr-1 font-mono text-xs">
                {logs.length === 0 ? (
                  <div className="text-center py-16 text-slate-600 space-y-2">
                    <AlertCircle className="w-8 h-8 mx-auto opacity-40" />
                    <p className="italic">No events logged yet.<br/>Click "Authenticate & Connect" to begin.</p>
                  </div>
                ) : (
                  logs.map(log => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-start space-x-2 leading-relaxed">
                      <span className="text-slate-500 shrink-0">{log.timestamp}</span>
                      <span className={`flex-1 ${
                        log.type === 'error' ? 'text-rose-400 font-semibold' :
                        log.type === 'success' ? 'text-emerald-400 font-semibold' :
                        log.type === 'warning' ? 'text-amber-400 font-semibold' : 'text-slate-300'
                      }`}>
                        {log.msg}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
