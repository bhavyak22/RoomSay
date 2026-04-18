import { useEffect, useRef, useState } from 'react';
import { FiMic, FiMicOff, FiVideo, FiVideoOff, FiPhoneOff, FiMessageSquare } from 'react-icons/fi';
import { db } from '../firebase';
import { 
  collection, doc, setDoc, getDoc, updateDoc, 
  onSnapshot, addDoc 
} from 'firebase/firestore';

const servers = {
  iceServers: [
    { urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }
  ],
  iceCandidatePoolSize: 10,
};

export default function Room({ roomId, onLeave }) {
  const [micActive, setMicActive] = useState(true);
  const [videoActive, setVideoActive] = useState(true);
  const [connected, setConnected] = useState(false);
  const [statusText, setStatusText] = useState('Initializing...');
  
  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const roomDocRef = useRef(null);
  
  // Track listeners for cleanup
  const unsubscribeRefs = useRef([]);

  useEffect(() => {
    let isSetupComplete = false;

    const setup = async () => {
      setStatusText('Requesting camera & mic...');
      let localStream;
      try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = localStream;
        if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
      } catch (err) {
        console.error('Error accessing media devices.', err);
        setStatusText('Error: Need camera/mic permissions');
        return;
      }

      setStatusText('Connecting to signaling server...');
      const pc = new RTCPeerConnection(servers);
      pcRef.current = pc;

      localStream.getTracks().forEach((track) => {
        pc.addTrack(track, localStream);
      });

      remoteStreamRef.current = new MediaStream();
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current;
      }

      pc.ontrack = (event) => {
        event.streams[0].getTracks().forEach((track) => {
          remoteStreamRef.current.addTrack(track);
        });
        setConnected(true);
        setStatusText('Connected to peer');
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
          setStatusText('Peer disconnected.');
          setConnected(false);
        }
      };

      roomDocRef.current = doc(db, 'rooms', roomId);
      const roomSnapshot = await getDoc(roomDocRef.current);

      if (!roomSnapshot.exists()) {
        setStatusText('Waiting for someone to join...');
        
        const callerCandidatesCollection = collection(roomDocRef.current, 'callerCandidates');
        const calleeCandidatesCollection = collection(roomDocRef.current, 'calleeCandidates');

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            addDoc(callerCandidatesCollection, event.candidate.toJSON());
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const roomWithOffer = {
          offer: { type: offer.type, sdp: offer.sdp },
          createdAt: new Date()
        };
        await setDoc(roomDocRef.current, roomWithOffer);

        const unsubRoom = onSnapshot(roomDocRef.current, (snapshot) => {
          const data = snapshot.data();
          if (!pc.currentRemoteDescription && data?.answer) {
            const rtcSessionDescription = new RTCSessionDescription(data.answer);
            pc.setRemoteDescription(rtcSessionDescription);
            setStatusText('Connecting...');
          }
        });
        unsubscribeRefs.current.push(unsubRoom);

        const unsubCallee = onSnapshot(calleeCandidatesCollection, (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const candidate = new RTCIceCandidate(change.doc.data());
              pc.addIceCandidate(candidate);
            }
          });
        });
        unsubscribeRefs.current.push(unsubCallee);

      } else {
        setStatusText('Joining room...');
        const roomData = roomSnapshot.data();
        
        if (roomData.answer) {
          setStatusText('Room is already full or busy.');
          return;
        }

        const callerCandidatesCollection = collection(roomDocRef.current, 'callerCandidates');
        const calleeCandidatesCollection = collection(roomDocRef.current, 'calleeCandidates');

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            addDoc(calleeCandidatesCollection, event.candidate.toJSON());
          }
        };

        const offerDescription = roomData.offer;
        await pc.setRemoteDescription(new RTCSessionDescription(offerDescription));

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        const roomWithAnswer = { answer: { type: answer.type, sdp: answer.sdp } };
        await updateDoc(roomDocRef.current, roomWithAnswer);

        const unsubCaller = onSnapshot(callerCandidatesCollection, (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const candidate = new RTCIceCandidate(change.doc.data());
              pc.addIceCandidate(candidate);
            }
          });
        });
        unsubscribeRefs.current.push(unsubCaller);
      }
      isSetupComplete = true;
    };

    setup();

    return () => {
      // Unsubscribe from all Firestore listeners
      unsubscribeRefs.current.forEach(unsub => unsub());
      
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (pcRef.current) {
        pcRef.current.close();
      }
    };
  }, [roomId]);

  const toggleMic = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !micActive;
      });
      setMicActive(!micActive);
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !videoActive;
      });
      setVideoActive(!videoActive);
    }
  };

  return (
    <div className="room-container">
      <div className="room-header glass-panel">
        <div className="room-info">
          <h2>Room: <span className="room-id">{roomId}</span></h2>
          <div className="status-indicator-wrap" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: '1rem' }}>
            <div className={`status-indicator ${connected ? 'connected' : 'waiting-pulse'}`}></div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{statusText}</span>
          </div>
        </div>
        <button className="btn-danger" onClick={onLeave} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FiPhoneOff /> Leave
        </button>
      </div>

      <div className="video-grid">
        <div className="video-wrapper local">
          <video ref={localVideoRef} autoPlay playsInline muted />
          <div className="video-label">
            <FiVideo /> You
          </div>
        </div>
        <div className={`video-wrapper remote ${connected ? '' : 'waiting-pulse'}`}>
          <video ref={remoteVideoRef} autoPlay playsInline />
          <div className="video-label">
            {connected ? <><FiVideo /> Remote Peer</> : 'Waiting for connection...'}
          </div>
        </div>
      </div>

      <div className="controls glass-panel">
        <button className={`control-btn ${!micActive ? 'danger' : 'active'}`} onClick={toggleMic}>
          {micActive ? <FiMic /> : <FiMicOff />}
        </button>
        <button className={`control-btn ${!videoActive ? 'danger' : 'active'}`} onClick={toggleVideo}>
          {videoActive ? <FiVideo /> : <FiVideoOff />}
        </button>
        <button className="control-btn" style={{ borderColor: 'var(--glass-border)', color: 'var(--text-main)', background: 'var(--bg-card)' }} onClick={() => alert('Text chat coming soon!')}>
          <FiMessageSquare />
        </button>
      </div>
    </div>
  );
}
