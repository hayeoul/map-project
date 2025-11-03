// src/App.js
import React, { useState } from 'react'; // useState import 확인
import LandingPage from './components/LandingPage';
import MapPage from './components/MapPage';
import TestPage from './components/TestPage';
import CreateStoryPage from './components/CreateStoryPage';
import StoryListPage from './components/StoryListPage'; // StoryListPage import
import StoryDetailPage from './components/StoryDetailPage'; // StoryDetailPage import
import EditStoryPage from './components/EditStoryPage'; // ★ 이 줄을 추가하세요!
import './style/App.css'; // App.css import

function App() {
  // 현재 보여줄 페이지 상태 ('landing', 'test', 'map', 'createStory', 'storyList', 'storyDetail', 'editStory')
  const [view, setView] = useState('landing');
  // 성향 테스트 결과 (점수)를 저장할 상태
  const [personalityType, setPersonalityType] = useState(null);
  // 현재 보고 있는 이야기 상세/수정 페이지의 ID를 저장할 상태
  const [currentStoryId, setCurrentStoryId] = useState(null);

  // TestPage에서 테스트 완료 시 호출될 함수
  const handleTestComplete = (result) => {
    setPersonalityType(result); // 결과 점수 저장
    setView('map'); // 맵 페이지로 이동
  };

  // 페이지 이동 함수 (상세/수정 페이지 ID 처리 포함)
  const handleNavigate = (targetView, params = null) => {
    // 'storyDetail' 또는 'editStory'로 이동 시 두 번째 파라미터(params)를 storyId로 저장
    if ((targetView === 'storyDetail' || targetView === 'editStory') && params) {
      setCurrentStoryId(params);
    } else {
      // 다른 페이지로 이동할 때는 storyId를 초기화 (null)
      setCurrentStoryId(null);
    }
    // 보여줄 페이지 상태(view) 업데이트
    setView(targetView);
  };


  // 현재 view 상태에 따라 다른 컴포넌트를 렌더링
  if (view === 'landing') {
    // LandingPage: '성향 테스트 시작' 버튼 클릭 시 handleNavigate 함수 호출
    return <LandingPage onStartTest={() => handleNavigate('test')} />;
  }

  if (view === 'test') {
    // TestPage: 테스트 완료 시 handleTestComplete 함수 실행
    return <TestPage onTestComplete={handleTestComplete} />;
  }

  if (view === 'map') {
    // MapPage: 성향 점수(personalityType)와 페이지 이동 함수(handleNavigate) 전달
    return <MapPage personalityType={personalityType} onNavigate={handleNavigate} />;
  }

  if (view === 'createStory') {
    // CreateStoryPage: 페이지 이동 함수(handleNavigate) 전달
    return <CreateStoryPage onNavigate={handleNavigate} />;
  }

  if (view === 'storyList') {
    // StoryListPage: 페이지 이동 함수(handleNavigate) 전달
    return <StoryListPage onNavigate={handleNavigate} />;
  }

  if (view === 'storyDetail' && currentStoryId) {
    // StoryDetailPage: 현재 이야기 ID(currentStoryId)와 페이지 이동 함수(handleNavigate) 전달
    return <StoryDetailPage storyId={currentStoryId} onNavigate={handleNavigate} />;
  }

  if (view === 'editStory' && currentStoryId) {
    // EditStoryPage: 현재 이야기 ID(currentStoryId)와 페이지 이동 함수(handleNavigate) 전달
    return <EditStoryPage storyId={currentStoryId} onNavigate={handleNavigate} />;
  }

  // 혹시 모를 예외 처리: 기본적으로 랜딩 페이지 보여주기
  return <LandingPage onStartTest={() => handleNavigate('test')} />;
}

export default App;