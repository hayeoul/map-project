// src/App.js
import React, { useState } from 'react';
import LandingPage from './components/LandingPage';
import MapPage from './components/MapPage';
import TestPage from './components/TestPage'; // TestPage를 새로 import
import './style/App.css';

function App() {
  const [view, setView] = useState('landing');
  // 테스트 결과를 저장할 state 추가
  const [personalityType, setPersonalityType] = useState(null); 

  // 테스트 완료 시 호출될 함수
  const handleTestComplete = (result) => {
    setPersonalityType(result); // 결과 저장
    setView('map'); // 맵 페이지로 이동
  };

  if (view === 'landing') {
    // onNavigate 대신 onStartTest를 넘겨주고, setView를 'test'로 변경
    return <LandingPage onStartTest={() => setView('test')} />;
  }

  if (view === 'test') {
    // TestPage 렌더링, 완료 시 handleTestComplete 함수 실행
    return <TestPage onTestComplete={handleTestComplete} />;
  }
  
  if (view === 'map') {
    // MapPage에 personalityType을 prop으로 전달
    return <MapPage personalityType={personalityType} onNavigate={() => setView('landing')} />;
  }
}

export default App;