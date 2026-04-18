import { useState } from 'react';
import { FiVideo, FiGlobe, FiArrowRight } from 'react-icons/fi';

const REGIONS = ['Global', 'North America', 'Europe', 'Asia', 'South America'];

export default function Landing({ onJoinRoom }) {
  const [roomId, setRoomId] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('Global');

  const handleCustomJoin = (e) => {
    e.preventDefault();
    if (roomId.trim()) {
      onJoinRoom(roomId.trim().toLowerCase());
    }
  };

  const handleRandomJoin = () => {
    // Generate a random room ID (in a real app, the server would match users)
    const randomId = Math.random().toString(36).substring(2, 9);
    onJoinRoom(`random-${selectedRegion.toLowerCase().replace(' ', '-')}-${randomId}`);
  };

  return (
    <div className="hero">
      <h1 className="hero-title">
        Anonymous <span className="neon-text-magenta">Connections</span>. <br/>
        Zero <span className="neon-text-cyan">Latency</span>.
      </h1>
      <p className="hero-subtitle">
        Connect instantly with strangers around the world using highly optimized WebRTC peer-to-peer streaming. No login required.
      </p>

      <div className="connection-options">
        {/* Random Match Card */}
        <div className="option-card glass-panel">
          <FiGlobe size={48} className="neon-text-cyan" />
          <h2 className="option-title">Meet Someone New</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Select a region and jump into a random secure chat.
          </p>
          
          <div className="region-selector">
            {REGIONS.map(region => (
              <button 
                key={region}
                className={`region-btn ${selectedRegion === region ? 'active' : ''}`}
                onClick={() => setSelectedRegion(region)}
              >
                {region}
              </button>
            ))}
          </div>

          <button className="btn-primary" style={{ marginTop: '1rem', width: '100%' }} onClick={handleRandomJoin}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <FiVideo /> Start Video Chat
            </span>
          </button>
        </div>

        {/* Custom Room Card */}
        <div className="option-card glass-panel">
          <FiHexagonIcon />
          <h2 className="option-title">Join Specific Room</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Have a room ID? Enter it below to connect directly.
          </p>
          
          <form onSubmit={handleCustomJoin} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input 
              type="text" 
              className="input-neon" 
              placeholder="e.g. secret-base-99"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
            />
            <button type="submit" className="btn-primary" style={{ marginTop: 'auto', width: '100%' }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                Join Room <FiArrowRight />
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// Just a tiny helper to avoid importing from react-icons again in this file if we don't need to
const FiHexagonIcon = () => (
  <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" className="neon-text-magenta" height="48" width="48" xmlns="http://www.w3.org/2000/svg"><polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"></polygon></svg>
);
