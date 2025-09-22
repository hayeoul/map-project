import React, { useState } from 'react';
import LandingPage from './components/LandingPage';
import MapPage from './components/MapPage';
import './style/App.css';

function App() {
  // 현재 보여줄 페이지를 상태로 관리 ('landing' 또는 'map')
  const [view, setView] = useState('landing');

  // 'landing' 상태일 경우 LandingPage를 렌더링
  if (view === 'landing') {
    // onNavigate 함수를 통해 'map'으로 상태 변경
    return <LandingPage onNavigate={() => setView('map')} />;
  }
  
  // 'map' 상태일 경우 MapPage를 렌더링
  if (view === 'map') {
    // onNavigate 함수를 통해 'landing'으로 상태 변경
    return <MapPage onNavigate={() => setView('landing')} />;
  }
}

export default App;

