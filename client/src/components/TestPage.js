// src/components/TestPage.js
import React, { useState, useEffect } from 'react';
import '../style/TestPage.css'; 

const TestPage = ({ onTestComplete }) => {
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [isComplete, setIsComplete] = useState(false); // 테스트 완료 상태

  // 1. 질문지 불러오기
  useEffect(() => {
    fetch('http://localhost:5000/api/test/questions')
      .then(res => res.json())
      .then(data => setQuestions(data))
      .catch(error => console.error("Error fetching questions:", error));
  }, []); // 컴포넌트 마운트 시 1회만 실행

  // ------------------------------------
  // ▼▼▼ [수정] 핵심 로직 변경 ▼▼▼
  // ------------------------------------

  // 2. 'isComplete' 상태가 true로 변경되면, 
  //    최종 점수를 계산하고 App.js로 전달합니다.
  useEffect(() => {
    // isComplete가 false일 때는 아무것도 하지 않습니다.
    if (isComplete) {
      // 'answers' 상태가 모두 업데이트된 후에 점수를 계산합니다.
      const totalScore = answers.reduce((acc, score) => acc + score, 0);
      onTestComplete(totalScore);
    }
  }, [isComplete, answers, onTestComplete]); // isComplete가 변경될 때만 실행

  // 3. 답변 버튼 클릭 시
  const handleAnswer = (trait) => {
    // 이미 테스트가 완료되었으면(연타 방지)
    if (isComplete) return; 

    // 1. 현재 답변을 answers 배열에 추가합니다 (상태 업데이트 예약)
    setAnswers(prevAnswers => [...prevAnswers, trait]);

    // 2. 다음 질문이 있는지 확인합니다.
    if (currentQuestionIndex < questions.length - 1) {
      // 다음 질문으로 인덱스를 넘깁니다.
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      // 3. 마지막 질문이면, 'isComplete' 상태만 true로 변경하고
      //    즉시 계산을 호출하지 않습니다. (useEffect가 처리)
      setIsComplete(true); 
    }
  };

  // ------------------------------------
  // ▲▲▲ [수정] 핵심 로직 변경 끝 ▲▲▲
  // ------------------------------------


  // --- 렌더링 로직 ---

  // 1. 질문을 로딩 중일 때
  if (questions.length === 0) {
    return <div>테스트를 불러오는 중입니다...</div>;
  }

  // 2. 테스트가 완료되어 결과 계산을 기다릴 때 (useEffect가 실행될 것임)
  if (isComplete) {
    return <div>결과를 계산 중입니다...</div>;
  }

  // 3. 현재 질문을 표시
  const currentQuestion = questions[currentQuestionIndex];

  // (안전장치) 혹시 모를 오류 방지
  if (!currentQuestion) {
    return <div>질문을 불러오는 중 오류가 발생했습니다.</div>; 
  }

  return (
    <div className="test-page">
      <h2>성향 테스트 ({currentQuestionIndex + 1} / {questions.length})</h2>
      <h1>{currentQuestion.text}</h1>
      <div className="options-container">
        {currentQuestion.options && currentQuestion.options.map((option, index) => (
          <button key={index} onClick={() => handleAnswer(option.trait)}>
            {option.text}
          </button>
        ))}
      </div>
    </div>
  );
};

export default TestPage;