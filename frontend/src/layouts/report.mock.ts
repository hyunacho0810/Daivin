import type { Report } from '@/components/features/report/type';

export const MOCK_REPORT: Report = {
  interviewId: 1,
  overallAnalysis: {
    feedback:
      '면접 전반에서 차분하고 일관된 태도를 유지했고, 자기소개서의 핵심 가치(따뜻한 기술·배려·꼼꼼함)를 답변 전반에 자연스럽게 연결했습니다. 후반부로 갈수록 자신감이 올라간 점이 인상적입니다.',
    summary: {
      score: 80,
      headline: '직무와 인재상에 대한 깊은 이해와 열정을 갖춘 지원자',
      positivePoints: [
        '자소서 핵심 가치(따뜻한 기술, 배려, 꼼꼼함)를 답변 전반에 일관되게 연결',
        '인재상(인성·사용자 중심 문제 해결)과의 합치가 뚜렷함',
        '학과·진로 조사 및 계획이 구체적이고 학습 의지가 높음',
        '무언가를 만들 때 ‘꼼꼼함과 배려’를 중시한다는 가치관이 명확',
      ],
      negativePoints: [
        '일부 답변 시작 전 약간의 머뭇거림으로 유창성이 다소 저하',
        '‘창의’ 요소의 직접적 어필은 상대적으로 약함',
        '면접관 질문(Q5)에서 진행이 다소 예상 밖으로 흘러 잠깐 당황 가능성',
      ],
    },
    scores: {
      jobExpertise: {
        score: 80,
        cohortAverage: 76.8,
        feedback:
          '사용자 중심 문제 해결과 학습 의지는 분명했으나, ICT 기술에 대한 심화 지식·경험 근거는 상대적으로 부족했습니다.',
      },
      logicalThinking: {
        score: 85,
        cohortAverage: 77.2,
        feedback:
          '질문 의도 파악 후 가치관·경험을 구조화해 연결하는 능력이 우수했습니다. 게임/면접관 질문에서 논리 전개가 특히 돋보였습니다.',
      },
      communicationSkills: {
        score: 80,
        cohortAverage: 79.1,
        feedback:
          '차분하고 명확한 전달로 전반적인 의사소통은 원활했습니다. 다만 초반 머뭇거림이 간헐적으로 관찰되었습니다.',
      },
      voice: {
        scale: 4, // '좋음'
        feedback:
          '톤이 안정적이고 발음이 명확합니다. 시작 전 잠깐의 망설임이 자신감 인상에 가끔 영향을 줌.',
      },
      behavior: {
        scale: 4, // '좋음'
        feedback:
          '안정된 자세와 적절한 시선 유지로 신뢰감을 주었습니다. 제스처는 과하지 않게 사용되었습니다.',
      },
      vocabulary: {
        scale: 4, // '좋음'
        feedback:
          '전문 용어 비중은 낮았으나 핵심 가치와 메시지를 전달하기엔 충분했습니다.',
      },
    },
    interviewFlow: {
      timeline: [
        { scale: 4 }, // 00:00
        { scale: 4 }, // 00:15
        { scale: 5 }, // 00:30
        { scale: 5 }, // 00:53
        { scale: 4 }, // 01:24
      ],
      feedback:
        '전반적으로 차분하고 일관된 흐름을 유지했고, 후반부로 갈수록 자신감이 올라가며 좋은 인상을 남겼습니다.',
    },
    responseCredibility: {
      scale: 5, // '매우 좋음'
      consistencyScore: 90,
      relevanceScore: 90,
      credibilityFeedback:
        '자소서의 핵심 가치가 대부분의 답변에서 자연스럽게 확인되었고, 직무·인재상과의 관련성도 높았습니다.',
    },
  },
  detailedAnalysis: [
    {
      questionId: 1,
      question: '우리 학교에 처음 와 보셨는데, 학교의 첫인상이 어떤가요?',
      intent: '학교에 대한 관심과 적응력, 표현력을 확인하기 위한 질문입니다.',
      videoAnalysis: {
        voice: {
          scale: 4,
          headline: '차분하고 안정적인 목소리',
          feedback:
            '긴장 기색은 있었지만 안정적인 톤으로 편안하게 전달했습니다.',
        },
        behavior: {
          scale: 3,
          headline: '약간의 긴장 속에서도 시선 유지',
          feedback:
            '가벼운 긴장감이 있었으나 면접관과 시선을 유지했고 제스처는 절제되어 있었습니다.',
        },
        vocabulary: {
          scale: 4,
          headline: '긍정적인 어휘 사용',
          feedback:
            '‘웅장하다’, ‘설렘’, ‘기대’ 등 긍정적 인상을 잘 표현했습니다.',
        },
      },
      answerEvaluation: {
        score: 60,
        strengths: [
          '자소서의 ‘첫 방문 설렘’과 연결하여 일관성 확보',
          '학업 기대감도 함께 표현하여 태도가 긍정적',
        ],
        weaknesses: [
          '구체 사례·지점이 부족하여 깊이가 아쉬움',
          '차별화 포인트 전달 미흡',
        ],
      },
      modelAnswer:
        '캠퍼스의 현대적 건물과 자연환경 조화가 인상 깊었습니다. 특히 ICT학부 시설을 보며 ‘사람을 위한 따뜻한 기술’을 배우고 실현할 수 있겠다는 설렘을 느꼈습니다.',
      predictedFollowUps: [
        '캠퍼스에서 가장 인상 깊었던 장소는?',
        'ICT학부 시설에 대한 인상은?',
      ],
    },
    {
      questionId: 2,
      question: '좋아하는 컴퓨터 게임이 있나요?',
      intent:
        '관심사·성향과 예상치 못한 질문에 대한 순발력을 확인하고, IT와의 간접 연결을 파악하기 위함입니다.',
      videoAnalysis: {
        voice: {
          scale: 4,
          headline: '자신감 있는 시작',
          feedback: '질문 의도 파악 후 명확하고 활기 있게 설명했습니다.',
        },
        behavior: {
          scale: 4,
          headline: '여유로운 표정과 시선',
          feedback: '당황하지 않고 편안하게 시선을 유지했습니다.',
        },
        vocabulary: {
          scale: 4,
          headline: '핵심이 또렷한 표현',
          feedback:
            '‘남녀노소 누구나 즐길 수 있다’, ‘불만사항이 없다’ 등 사용자 중심 관점을 드러냈습니다.',
        },
      },
      answerEvaluation: {
        score: 70,
        strengths: [
          '단순함의 가치와 사용자 중심을 연결',
          '순발력 있는 솔직한 응답',
        ],
        weaknesses: [
          '게임에서 얻은 인사이트/학습 포인트 보강 필요',
          '기술·디자인 관점 언급 시 직무 연관성 상승',
        ],
      },
      modelAnswer:
        '‘바운스볼’처럼 단순한 게임도 조작성이 높고 본질적 재미에 집중하게 합니다. 복잡하지 않아도 사용자에게 즐거움을 주는 설계가 ‘사용자 중심’과 통합니다.',
      predictedFollowUps: ['그 게임에서 배운 점은?', '개선하고 싶은 요소는?'],
    },
    {
      questionId: 3,
      question: '만약 자신이 게임 속에 있다면 어떤 역할을 하고 싶은가요?',
      intent:
        '창의력과 자아 인식, 가치관을 통해 직무 역량을 간접적으로 평가합니다.',
      videoAnalysis: {
        voice: {
          scale: 5,
          headline: '확신에 찬 톤',
          feedback: '앞선 답변을 자연스럽게 연결하며 자신감 있게 설명했습니다.',
        },
        behavior: {
          scale: 4,
          headline: '자신감 있는 태도',
          feedback: '미소와 가벼운 전경 자세로 적극성을 보였습니다.',
        },
        vocabulary: {
          scale: 5,
          headline: '핵심 가치와 연결된 어휘',
          feedback:
            '‘주체적’, ‘예측 가능’, ‘불편함 없는 경험’ 등 가치 중심 표현이 명확했습니다.',
        },
      },
      answerEvaluation: {
        score: 80,
        strengths: [
          '‘꼼꼼함·배려’를 역할과 직접 연결',
          '책임감과 목표 의식이 또렷함',
        ],
        weaknesses: ['실행 방법(어떻게 불만이 없게 할지) 구체화 필요'],
      },
      modelAnswer:
        '게임의 흐름을 좌우하는 ‘공’이 되고 싶습니다. 예측 가능하고 정확해야 몰입을 해치지 않기에, 꼼꼼함으로 불편 없는 경험을 제공하고자 합니다.',
      predictedFollowUps: [
        '불만 없는 ‘공’을 위해 어떤 노력을?',
        '공의 핵심 역할은 무엇이라 생각하나요?',
      ],
    },
    {
      questionId: 4,
      question:
        '지원 학과의 교육 내용과 졸업 후 진로는 어떻게 파악했고, 어떤 준비를 했나요?',
      intent:
        '학과에 대한 진정한 관심과 열정, 구체적 계획을 통해 적극적 학습 태도를 확인합니다.',
      videoAnalysis: {
        voice: {
          scale: 5,
          headline: '명확하고 진정성 있는 전달',
          feedback: '경험 기반 설명으로 설득력이 높았습니다.',
        },
        behavior: {
          scale: 4,
          headline: '정돈된 자세와 안정적 시선',
          feedback: '신뢰감 있는 태도로 진지하게 임했습니다.',
        },
        vocabulary: {
          scale: 5,
          headline: '구체적 어휘 사용',
          feedback:
            '‘봉사활동’, ‘커리큘럼’, ‘자격증’ 등 준비 과정을 명확히 드러냈습니다.',
        },
      },
      answerEvaluation: {
        score: 85,
        strengths: [
          '자소서·경험과의 일관성이 높음',
          '학습 계획과 진로 목표가 구체적',
        ],
        weaknesses: ['커리큘럼 세부 사례를 조금 더 보강하면 좋음'],
      },
      modelAnswer:
        '어르신 스마트폰 봉사활동을 계기로 ‘사람을 위한 기술’에 관심을 가졌고, ICT 커리큘럼·설명회를 통해 진로를 구체화했습니다. UX·모바일 개발 과목에 특히 관심이 큽니다.',
      predictedFollowUps: [
        '독학한 프로그래밍 언어는?',
        '가장 기대되는 과목은?',
      ],
    },
    {
      questionId: 5,
      question: '본인이 면접관이라면 어떤 질문을 할 것 같나요?',
      intent: '자기 이해도·비판적 사고·직무 가치관을 심층적으로 평가합니다.',
      videoAnalysis: {
        voice: {
          scale: 5,
          headline: '초반 머뭇거림 후 강한 자신감',
          feedback: '생각 정리 후 확신 있는 톤으로 답변했습니다.',
        },
        behavior: {
          scale: 5,
          headline: '적극적인 제스처와 시선',
          feedback: '적절한 손동작과 시선으로 자신감을 드러냈습니다.',
        },
        vocabulary: {
          scale: 5,
          headline: '핵심 키워드를 활용한 완성도 높은 답변',
          feedback:
            '‘꼼꼼함·배려’를 중심 키워드로 완결성 있는 메시지를 전달했습니다.',
        },
      },
      answerEvaluation: {
        score: 90,
        strengths: [
          '스스로 질문·답변 구조로 주체성 강조',
          '가치의 일관성·설득력이 뛰어남',
        ],
        weaknesses: ['일부 면접관에게는 의외의 흐름으로 느껴질 수 있음'],
      },
      modelAnswer:
        '제가 면접관이라면 ‘무엇을 가장 중요시하나?’를 묻겠습니다. 저는 ‘꼼꼼함과 배려’를 가장 중시하며, 잠재적 불편을 사전 제거하려 노력하겠습니다.',
      predictedFollowUps: [
        '‘꼼꼼함’·‘배려’를 보여준 경험은?',
        '불만 사항을 어떻게 예측·해결하나요?',
      ],
    },
  ],
  progressAnalysis: {
    experienceAnalysis: {
      softSkills: {
        score: 85,
        feedback:
          '사용자 중심 사고, 공감·배려, 적극적 학습 태도가 강점입니다. 간헐적 망설임은 경험 축적으로 개선 가능합니다.',
        myKeywords: [
          '사용자 중심',
          '공감/배려',
          '적극적 학습',
          '책임감',
          '꼼꼼함',
        ],
        requiredKeywords: [
          'IT 관심과 열정',
          '사용자 문제 해결',
          '협업 커뮤니케이션',
          '성실한 실행력',
        ],
      },
      hardSkills: {
        score: 60,
        feedback:
          '직접적인 개발 경험·기술 스택 언급은 제한적입니다. 커리큘럼 기반의 준비 의지는 높아 향후 성장 잠재력이 있습니다.',
        myKeywords: ['앱 관심', '커리큘럼 분석', '자격증 준비 의지', 'UX 관점'],
        requiredKeywords: [
          '기초 프로그래밍',
          '버전관리',
          '문제 해결',
          'UI/UX 기초',
        ],
      },
    },
    recommendedExperiences: [
      {
        experience: 'ICT 동아리 및 소규모 프로젝트 참여',
        reason:
          '실제 결과물을 통해 사용자 중심 설계를 구현하고 협업 커뮤니케이션을 강화할 수 있습니다.',
      },
      {
        experience: 'UX/UI 심화 학습·워크숍 참가',
        reason:
          '배려·사용자 중심 가치를 인터랙션·프로토타이핑으로 구체화합니다.',
      },
      {
        experience: '오픈소스 참여 또는 개인 포트폴리오 개발',
        reason:
          '관심 분야의 깊이를 키우고 꼼꼼함·창의성을 결과물로 증명합니다.',
      },
    ],
    otherCandidatesExperiences: [
      '코딩 대회·해커톤 참여 및 수상',
      '주요 언어 자격증 취득(Python/Java/C 등)',
      '웹/앱 개인 프로젝트 포트폴리오',
      'IT 세미나·밋업 참여 통한 네트워킹',
    ],
  },
};
