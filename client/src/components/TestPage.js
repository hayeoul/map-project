// src/components/TestPage.js
import React, { useState, useEffect } from 'react';
import '../style/TestPage.css'; 
const TestPage = ({ onTestComplete }) => {
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState([]);

  // 컴포넌트가 처음 로드될 때 서버에서 질문을 가져옵니다.
  useEffect(() => {
    fetch('http://localhost:5000/api/test/questions')
      .then(res => res.json())
      .then(data => setQuestions(data))
      .catch(error => console.error("Error fetching questions:", error));
  }, []);

  // 답변 버튼을 클릭했을 때 실행될 함수
  const handleAnswer = (trait) => {
    const newAnswers = [...answers, trait];
    setAnswers(newAnswers);

    // 다음 질문이 있으면 다음 질문으로 넘어감
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      // 마지막 질문이면 결과 계산
      calculateResult(newAnswers);
    }
  };

  // 가장 많이 선택된 성향(trait)을 찾는 함수
  const calculateResult = (finalAnswers) => {
    if (finalAnswers.length === 0) return onTestComplete(null);

    const traitCounts = finalAnswers.reduce((acc, trait) => {
      acc[trait] = (acc[trait] || 0) + 1;
      return acc;
    }, {});

    const resultTrait = Object.keys(traitCounts).reduce((a, b) => 
      traitCounts[a] > traitCounts[b] ? a : b
    );
    
    // 계산된 결과를 App.js로 전달
    onTestComplete(resultTrait);
  };

  // 로딩 중이거나 질문이 없을 때의 처리
  if (questions.length === 0) {
    return <div>테스트를 불러오는 중입니다...</div>;
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <div className="test-page">
      <h2>성향 테스트 ({currentQuestionIndex + 1} / {questions.length})</h2>
      <h1>{currentQuestion.text}</h1>
      <div className="options-container">
        {currentQuestion.options.map((option, index) => (
          <button key={index} onClick={() => handleAnswer(option.trait)}>
            {option.text}
          </button>
        ))}
      </div>
    </div>
  );
};

export default TestPage;